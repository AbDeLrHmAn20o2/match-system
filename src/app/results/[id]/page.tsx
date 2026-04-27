'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader } from 'lucide-react';
import { analyzeCompatibility, generateMeme } from '@/lib/ai-matching';
import { getRoom, getRoomPlayers, saveMatchResults } from '@/lib/firestore';
import { MatchResult, Room, User } from '@/lib/types';

type Pairing = {
  a: User;
  b: User | null;
  score: number;
  reason: string;
  icebreaker: string;
  label: string;
  symbol: string;
  pairMessage: string;
  groupId: string;
};

type GroupBucket = {
  id: string;
  members: User[];
};

const pairSymbols = ['🌟', '🔥', '🧩', '🎯', '🎵', '🪄', '💫', '🎉', '⚡', '🌙', '🛸', '🦋', '🍀', '🧠', '💎'];
const MIN_GROUP_COUNT = 4;
const MAX_GROUP_SIZE = 6;

type AnalysisResult = Awaited<ReturnType<typeof analyzeCompatibility>>;

function fallbackAnalysis(): AnalysisResult {
  return {
    score: 50,
    reason: 'You share a surprisingly compatible vibe and conversational energy.',
    icebreaker: 'If you could plan a perfect weekend together, what would it look like?',
    label: 'Good Vibes',
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('Timed out')), timeoutMs);
    }),
  ]);
}

function playRevealTone() {
  try {
    const context = new AudioContext();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 520;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + 0.15);
  } catch {
    // Ignore if browser blocks autoplay audio.
  }
}

function buildPairMessage(a: User, b: User, label: string, reason: string, icebreaker: string, styleIndex: number): string {
  const templates = [
    `${a.name} and ${b.name} just unlocked a duo arc: ${label}. ${reason}`,
    `${a.name} + ${b.name}: certified vibe twins. ${reason}`,
    `${a.name} and ${b.name} match like playlist and headphones. ${reason}`,
    `${a.name} with ${b.name}: this pair feels suspiciously natural. ${reason}`,
    `${a.name} and ${b.name} are giving main-character duo energy. ${reason}`,
  ];
  const base = templates[styleIndex % templates.length];
  return `${base} Starter move: ${icebreaker}`;
}

function animateScore(target: number, setValue: (v: number) => void) {
  let frame = 0;
  const totalFrames = 36;
  const tick = () => {
    frame += 1;
    const progress = frame / totalFrames;
    setValue(Math.round(target * Math.min(1, progress)));
    if (frame < totalFrames) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function deriveSharedTraits(a: User, b: User): string[] {
  const joinedA = Object.values(a.answers).filter(Boolean).join(' ').toLowerCase();
  const joinedB = Object.values(b.answers).filter(Boolean).join(' ').toLowerCase();

  const buckets: Array<{ hints: string[]; label: string }> = [
    { hints: ['batman', 'spider', 'marvel', 'dc', 'hero'], label: 'Superhero Taste' },
    { hints: ['movie', 'film', 'series', 'cinema'], label: 'Screen Story Lovers' },
    { hints: ['music', 'song', 'band', 'artist', 'playlist'], label: 'Music Driven' },
    { hints: ['travel', 'trip', 'adventure', 'explore'], label: 'Explorer Mindset' },
    { hints: ['friends', 'party', 'group', 'talk'], label: 'Social Energy' },
  ];

  const labels = buckets
    .filter((bucket) => bucket.hints.some((h) => joinedA.includes(h)) && bucket.hints.some((h) => joinedB.includes(h)))
    .map((bucket) => bucket.label);

  return labels.length ? labels : ['Shared Conversation Style', 'Mutual Curiosity'];
}

function getPairKey(id1: string, id2: string): string {
  return id1 < id2 ? `${id1}__${id2}` : `${id2}__${id1}`;
}

function normalizeAnswer(answer: string | null | undefined): string {
  if (!answer) return '';
  return answer.toLowerCase().trim();
}

function toTokens(value: string): string[] {
  return value
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function tokenSimilarity(a: string, b: string): number {
  const ta = new Set(toTokens(a));
  const tb = new Set(toTokens(b));
  if (ta.size === 0 || tb.size === 0) return 0;

  let overlap = 0;
  ta.forEach((t) => {
    if (tb.has(t)) overlap += 1;
  });

  return overlap / Math.max(ta.size, tb.size);
}

function labelFromScore(score: number): string {
  if (score >= 80) return 'Twin Energy';
  if (score >= 65) return 'Strong Match';
  if (score >= 50) return 'Good Vibes';
  return 'Different Energy';
}

function buildHeuristicAnalysis(a: User, b: User, questions: Room['questions']): AnalysisResult {
  let compared = 0;
  let exactMatches = 0;
  let semanticAccum = 0;

  questions.forEach((q) => {
    const answerA = normalizeAnswer(a.answers[q.id]);
    const answerB = normalizeAnswer(b.answers[q.id]);
    if (!answerA || !answerB) return;

    compared += 1;
    if (answerA === answerB) {
      exactMatches += 1;
      semanticAccum += 1;
      return;
    }

    semanticAccum += tokenSimilarity(answerA, answerB);
  });

  const exactRatio = compared > 0 ? exactMatches / compared : 0;
  const semanticRatio = compared > 0 ? semanticAccum / compared : 0;
  const score = Math.min(
    95,
    Math.max(42, Math.round(40 + exactRatio * 35 + semanticRatio * 25 + compared * 1.5)),
  );

  return {
    score,
    reason:
      compared > 0
        ? `${a.name} and ${b.name} share similar answer patterns and conversation themes.`
        : `${a.name} and ${b.name} likely connect through a compatible social style.`,
    icebreaker: 'Pick one answer you both gave and explain why it fits your personality.',
    label: labelFromScore(score),
  };
}

function buildGroupMap(
  players: User[],
  analysisByPair: Map<string, AnalysisResult>,
  minGroups: number,
  maxGroupSize: number,
): Map<string, string> {
  const result = new Map<string, string>();
  if (players.length === 0) return result;

  const groupCount = Math.min(
    players.length,
    Math.max(minGroups, Math.ceil(players.length / maxGroupSize)),
  );
  const ids = players.map((p) => p.id);
  const scoreBetween = (a: string, b: string) => {
    if (a === b) return 100;
    return analysisByPair.get(getPairKey(a, b))?.score ?? 0;
  };

  const avgSimilarity = (id: string) => {
    if (players.length <= 1) return 100;
    const total = ids.reduce((acc, other) => (other === id ? acc : acc + scoreBetween(id, other)), 0);
    return total / (players.length - 1);
  };

  const seeds: string[] = [];
  const firstSeed = [...ids].sort((a, b) => avgSimilarity(b) - avgSimilarity(a))[0];
  seeds.push(firstSeed);

  while (seeds.length < groupCount) {
    const remaining = ids.filter((id) => !seeds.includes(id));
    if (remaining.length === 0) break;

    let candidate = remaining[0];
    let candidateDistance = -1;
    remaining.forEach((id) => {
      const minDistance = Math.min(...seeds.map((seedId) => 100 - scoreBetween(id, seedId)));
      if (minDistance > candidateDistance) {
        candidateDistance = minDistance;
        candidate = id;
      }
    });

    seeds.push(candidate);
  }

  // Initialize each group with one seed so every group starts around a distinct style.
  const groups: string[][] = seeds.map((seed) => [seed]);
  const remainingIds = ids.filter((id) => !seeds.includes(id));

  const avgSimilarityToGroup = (id: string, group: string[]) => {
    if (group.length === 0) return 0;
    const total = group.reduce((acc, memberId) => acc + scoreBetween(id, memberId), 0);
    return total / group.length;
  };

  remainingIds.forEach((id) => {
    let bestGroupIdx = -1;
    let bestSimilarity = -1;

    for (let idx = 0; idx < groups.length; idx += 1) {
      if (groups[idx].length >= maxGroupSize) continue;
      const similarity = avgSimilarityToGroup(id, groups[idx]);
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestGroupIdx = idx;
      }
    }

    if (bestGroupIdx >= 0) {
      groups[bestGroupIdx].push(id);
      return;
    }

    // Safety fallback: if all groups are full (should not happen), put into the smallest group.
    const smallestGroupIdx = groups
      .map((group, index) => ({ index, size: group.length }))
      .sort((a, b) => a.size - b.size)[0]?.index;
    if (smallestGroupIdx !== undefined) groups[smallestGroupIdx].push(id);
  });

  groups.forEach((group, idx) => {
    const groupLabel = String.fromCharCode(65 + idx);
    const groupId = `Group ${groupLabel}`;
    group.forEach((id) => result.set(id, groupId));
  });

  return result;
}

export default function ResultsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId = params.id as string;
  const uidFromQuery = searchParams.get('uid');
  const roomScopedKey = `hml-user-${roomId}`;
  const userId = typeof window !== 'undefined'
    ? (
      uidFromQuery ||
      sessionStorage.getItem(roomScopedKey)
    )
    : null;
  const hostMode = searchParams.get('view') === 'host';
  const projectorMode = searchParams.get('projector') === '1';

  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<User[]>([]);
  const [resultsByUser, setResultsByUser] = useState<Record<string, MatchResult[]>>({});
  const [memeComment, setMemeComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);
  const [muted] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('hml-muted') === '1';
  });
  const computedRef = useRef(false);

  const isHostView = useMemo(() => hostMode || !userId || !players.some((p) => p.id === userId), [hostMode, players, userId]);

  useEffect(() => {
    if (userId && typeof window !== 'undefined') {
      sessionStorage.setItem(roomScopedKey, userId);
    }
  }, [userId, roomScopedKey]);

  useEffect(() => {
    const load = async () => {
      try {
        computedRef.current = false;
        const [roomData, playersData] = await Promise.all([getRoom(roomId), getRoomPlayers(roomId)]);
        setRoom(roomData);
        setPlayers(playersData);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [roomId]);

  useEffect(() => {
    const computeAll = async () => {
      if (!room || players.length === 0 || computedRef.current) return;

      computedRef.current = true;

      setProcessing(true);
      try {
        const userById = new Map(players.map((p) => [p.id, p]));
        const analysisByPair = new Map<string, AnalysisResult>();

        for (let i = 0; i < players.length; i += 1) {
          for (let j = i + 1; j < players.length; j += 1) {
            const p1 = players[i];
            const p2 = players[j];
            analysisByPair.set(
              getPairKey(p1.id, p2.id),
              buildHeuristicAnalysis(p1, p2, room.questions),
            );
          }
        }

        const bestCounterpartByUser = new Map<string, string>();
        players.forEach((person) => {
          let bestId: string | null = null;
          let bestScore = -1;

          players.forEach((candidate) => {
            if (candidate.id === person.id) return;
            const score = analysisByPair.get(getPairKey(person.id, candidate.id))?.score ?? 0;
            if (score > bestScore) {
              bestScore = score;
              bestId = candidate.id;
            }
          });

          if (bestId) bestCounterpartByUser.set(person.id, bestId);
        });

        const enhancementKeys = [...new Set([...bestCounterpartByUser.entries()].map(([user, counterpart]) => getPairKey(user, counterpart)))];
        const CONCURRENCY_LIMIT = 4;

        for (let i = 0; i < enhancementKeys.length; i += CONCURRENCY_LIMIT) {
          const batch = enhancementKeys.slice(i, i + CONCURRENCY_LIMIT);
          const batchResults = await Promise.all(
            batch.map(async (key) => {
              const [idA, idB] = key.split('__');
              const a = userById.get(idA);
              const b = userById.get(idB);
              if (!a || !b) return null;

              try {
                const analysis = await withTimeout(
                  analyzeCompatibility(a.name, a.answers, b.name, b.answers, room.questions),
                  4500,
                );
                return { key, analysis };
              } catch (error) {
                console.error(`Failed to enrich pair ${a.id}-${b.id}:`, error);
                return null;
              }
            }),
          );

          batchResults.forEach((entry) => {
            if (!entry) return;
            analysisByPair.set(entry.key, entry.analysis);
          });
        }

        const groupMap = buildGroupMap(players, analysisByPair, MIN_GROUP_COUNT, MAX_GROUP_SIZE);
        const roomPairs: Pairing[] = [];
        let symbolIndex = 0;

        const byUser: Record<string, MatchResult[]> = {};

        players.forEach((person, index) => {
          const counterpartId = bestCounterpartByUser.get(person.id);
          const counterpart = counterpartId ? userById.get(counterpartId) || null : null;
          const symbol = pairSymbols[symbolIndex % pairSymbols.length];
          symbolIndex += 1;
          const groupId = groupMap.get(person.id) || 'Group A';

          if (!counterpart) {
            roomPairs.push({
              a: person,
              b: null,
              score: 0,
              reason: 'No counterpart available yet.',
              icebreaker: 'What trait do you value most in new friends?',
              label: 'Solo Spotlight',
              symbol,
              pairMessage: `${person.name} is highlighted for this round.`,
              groupId,
            });

            byUser[person.id] = [
              {
                userId: person.id,
                matchedUserId: person.id,
                compatibilityScore: 0,
                reason: 'No counterpart available yet.',
                icebreaker: 'What trait do you value most in new friends?',
                label: 'Solo Spotlight',
                pairMessage: `${person.name} is highlighted for this round.`,
                pairSymbol: symbol,
                groupId,
              },
            ];
            return;
          }

          const analysis = analysisByPair.get(getPairKey(person.id, counterpart.id)) || fallbackAnalysis();
          const pairMessage = buildPairMessage(person, counterpart, analysis.label, analysis.reason, analysis.icebreaker, index);

          roomPairs.push({
            a: person,
            b: counterpart,
            score: analysis.score,
            reason: analysis.reason,
            icebreaker: analysis.icebreaker,
            label: analysis.label,
            symbol,
            pairMessage,
            groupId,
          });

          byUser[person.id] = [
            {
              userId: person.id,
              matchedUserId: counterpart.id,
              compatibilityScore: analysis.score,
              reason: analysis.reason,
              icebreaker: analysis.icebreaker,
              label: analysis.label,
              pairMessage,
              pairSymbol: symbol,
              groupId,
            },
          ];
        });

        setResultsByUser(byUser);

        // Persist and generate meme in background so UI can render immediately.
        void saveMatchResults(room.id, byUser).catch((error) => {
          console.error('Failed to save match results:', error);
        });

        void (async () => {
          try {
            const meme = await withTimeout(
              generateMeme(players.length, roomPairs.length, []),
              3000,
            );
            setMemeComment(meme);
          } catch {
            setMemeComment('Pairing complete.');
          }
        })();
      } catch (error) {
        console.error('Failed to compute room pairings:', error);
      } finally {
        setProcessing(false);
      }
    };

    computeAll();
  }, [room, players]);

  useEffect(() => {
    if (!userId) return;
    const mine = resultsByUser[userId]?.[0];
    if (!mine) return;
    if (!muted) playRevealTone();
    animateScore(mine.compatibilityScore, setDisplayScore);
  }, [resultsByUser, userId, muted]);

  if (loading || processing) {
    return (
      <div className="app-shell relative flex min-h-screen flex-col items-center justify-center overflow-hidden text-slate-900">
        <div className="absolute h-72 w-72 rounded-full bg-blue-300/20 blur-3xl animate-float-slow" />
        <Loader className="mb-4 h-9 w-9 animate-spin" />
        <p className="text-lg font-semibold">{processing ? 'Analyzing session data and building pairings...' : 'Preparing results board...'}</p>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="app-shell flex min-h-screen flex-col items-center justify-center text-slate-900">
        <h1 className="mb-4 text-2xl font-black">Results unavailable</h1>
        <Link href="/" className="text-blue-700">Back home</Link>
      </div>
    );
  }

  const resultForUser = (id: string) => resultsByUser[id]?.[0] || null;
  const resolveCounterpart = (id: string) => {
    const result = resultForUser(id);
    if (!result) return null;

    let counterpartId = result.matchedUserId;
    if (counterpartId === id && players.length > 1) {
      counterpartId = players.find((p) => p.id !== id)?.id || id;
    }

    return players.find((p) => p.id === counterpartId) || null;
  };

  const groupBuckets: GroupBucket[] = Object.entries(
    players.reduce<Record<string, User[]>>((acc, player) => {
      const groupId = resultForUser(player.id)?.groupId;
      if (!groupId) return acc;
      if (!acc[groupId]) acc[groupId] = [];
      acc[groupId].push(player);
      return acc;
    }, {}),
  )
    .map(([id, members]) => ({ id, members }))
    .sort((a, b) => a.id.localeCompare(b.id));

  if (isHostView) {
    if (projectorMode) {
      return (
        <div className="app-shell px-2 py-3 text-slate-900 flex flex-col">
          {/* Header - minimal in projector mode */}
          <div className="mb-4 text-center">
            <h1 className="text-5xl md:text-7xl font-black">Live Event Pairings</h1>
            <p className="mt-2 text-xl md:text-2xl text-blue-700 italic">{memeComment || 'Discovering connections...'}</p>
          </div>

          {/* Fullscreen grid of pairings */}
          <div className="flex-1 grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 auto-rows-fr overflow-auto">
            {players.map((person, index) => {
              const result = resultForUser(person.id);
              const counterpart = resolveCounterpart(person.id);
              const groupId = result?.groupId || 'Group A';
              return (
                <div 
                  key={person.id} 
                  className="glass-card animate-rise-in rounded-2xl p-4 flex flex-col items-center justify-center text-center"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <div className="mb-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-blue-800">{groupId}</div>
                  <div className="mb-3 text-4xl">{result?.pairSymbol || '🌟'}</div>
                  <img src={person.avatar} alt={person.name} className="h-16 w-16 rounded-lg object-cover mb-2" />
                  <p className="font-bold text-lg leading-tight mb-1">{person.name}</p>
                  
                  {counterpart ? (
                    <>
                      <p className="text-xs text-blue-700 mb-2">matched with</p>
                      <img src={counterpart.avatar} alt={counterpart.name} className="h-12 w-12 rounded-lg object-cover mb-1" />
                      <p className="font-semibold text-slate-900 mb-2">{counterpart.name}</p>
                      <div className="text-2xl font-black text-blue-700">{result?.compatibilityScore || 0}%</div>
                      <p className="text-xs text-blue-700 mt-1">{result?.label || 'Good Vibes'}</p>
                    </>
                  ) : (
                    <p className="text-blue-700 text-sm">Solo Spotlight</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="app-shell px-4 py-10 text-slate-900">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-2 text-4xl font-black">Session Pairing Board</h1>
          <p className="mb-6 text-slate-700">Overview of each participant and their closest counterpart.</p>

          <div className="glass-card mb-6 rounded-2xl p-4 text-center italic text-blue-800">
            {memeComment || 'Pairing complete.'}
          </div>

          <div className="mb-6 grid gap-4 md:grid-cols-2">
            {groupBuckets.map((bucket) => (
              <div key={bucket.id} className="panel-soft rounded-2xl p-4">
                <p className="text-xs uppercase tracking-widest text-blue-700">{bucket.id}</p>
                <p className="mt-1 text-sm text-slate-700">{bucket.members.length} members with similar answer patterns.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {bucket.members.map((member) => (
                    <span key={member.id} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-blue-800">
                      {member.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4">
            {players.map((person, index) => {
              const result = resultForUser(person.id);
              const counterpart = resolveCounterpart(person.id);
              return (
                <div key={person.id} className="glass-card animate-rise-in rounded-2xl p-4 relative" style={{ animationDelay: `${index * 40}ms` }}>
                  <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
                    <div className="flex items-center gap-3">
                      <img src={person.avatar} alt={person.name} className="h-12 w-12 rounded-lg object-cover" />
                      <div>
                        <p className="font-bold">{person.name}</p>
                        <p className="text-sm text-blue-700">{result?.groupId || 'Participant'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{result?.pairSymbol || '•'}</span>
                      <svg className="h-0.5 w-20" viewBox="0 0 80 2" preserveAspectRatio="none">
                        <line x1="0" y1="1" x2="80" y2="1" stroke="url(#gradient)" strokeWidth="2" className="animate-dash" />
                        <defs>
                          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#fcd34d" stopOpacity="0.5" />
                            <stop offset="50%" stopColor="#fb923c" stopOpacity="1" />
                            <stop offset="100%" stopColor="#fcd34d" stopOpacity="0.5" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>

                    <div className="flex items-center gap-3">
                      {counterpart ? (
                        <>
                          <img src={counterpart.avatar} alt={counterpart.name} className="h-12 w-12 rounded-lg object-cover" />
                          <div>
                            <p className="font-bold">{counterpart.name}</p>
                            <p className="text-sm text-blue-700">Closest counterpart</p>
                          </div>
                        </>
                      ) : (
                        <div className="text-blue-700">No counterpart</div>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-extrabold">{result?.compatibilityScore || 0}%</p>
                    </div>
                  </div>

                  {result?.pairMessage ? <p className="mt-3 text-sm text-slate-700">{result.pairMessage}</p> : null}
                </div>
              );
            })}
          </div>

          {!projectorMode ? (
            <Link href="/" className="btn-secondary mt-8 inline-block rounded-xl px-6 py-3 font-bold">
              Back home
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  const myResult = userId ? resultsByUser[userId]?.[0] : null;
  let counterpartId = myResult?.matchedUserId || null;

  // Final guard: with at least 2 players, never allow self to appear as counterpart.
  if (counterpartId === userId && players.length > 1) {
    counterpartId = players.find((p) => p.id !== userId)?.id || null;
  }

  const matchedUser = counterpartId ? players.find((p) => p.id === counterpartId) : null;
  const me = userId ? players.find((p) => p.id === userId) : null;
  const traitHighlights = me && matchedUser ? deriveSharedTraits(me, matchedUser) : [];

  return (
    <div className="app-shell px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <p className="text-xs tracking-[0.24em] text-blue-700 uppercase">Your Personal Match Reveal</p>
          <h1 className="mt-3 text-5xl font-black tracking-tight">You most resemble...</h1>
        </div>

        {myResult && matchedUser ? (
          <div className="glass-card animate-match-reveal rounded-3xl p-8 text-center md:p-10">
            <div className="mb-2 text-4xl">{myResult.pairSymbol || '🌟'}</div>
            <img src={matchedUser.avatar} alt={matchedUser.name} className="mx-auto mb-3 h-24 w-24 rounded-2xl object-cover" />
            <h2 className="text-4xl font-black">{matchedUser.name}</h2>
            <p className="mt-2 text-lg font-semibold text-blue-700">{myResult.label}</p>

            <div className="mx-auto mt-4 inline-flex rounded-full bg-white px-5 py-2 text-xl font-extrabold text-blue-800 shadow-md">
              {displayScore}% match
            </div>

            <p className="mt-6 text-lg text-slate-700">{myResult.reason}</p>

            <div className="panel-soft mt-6 rounded-2xl p-5 text-left">
              <p className="text-xs tracking-widest text-blue-700 uppercase">A message for both of you</p>
              <p className="mt-2 text-slate-700">{myResult.pairMessage || `${matchedUser.name} and you are an unexpectedly strong pair.`}</p>
              <p className="mt-3 text-sm text-blue-700">Icebreaker: {myResult.icebreaker}</p>
            </div>

            <div className="panel-soft mt-5 rounded-2xl p-5 text-left">
              <p className="text-xs tracking-widest text-blue-700 uppercase">Most Similar Traits</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {traitHighlights.map((trait) => (
                  <span key={trait} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-blue-700">
                    {trait}
                  </span>
                ))}
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100">
                <div className="h-full bg-linear-to-r from-blue-500 via-fuchsia-500 to-cyan-500 transition-all duration-700" style={{ width: `${displayScore}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-2xl p-8 text-center">
            Data is still being processed. Please refresh in a moment.
          </div>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link href="/" className="btn-secondary rounded-xl px-6 py-3 text-center font-bold">
            Back home
          </Link>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary touch-manipulation rounded-xl px-6 py-3 text-center"
          >
            Refresh reveal
          </button>
        </div>
      </div>
    </div>
  );
}
