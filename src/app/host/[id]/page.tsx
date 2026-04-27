'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { clearRoomSessionData, nextQuestion, startGame, subscribeToRoom, subscribeToRoomPlayers } from '@/lib/firestore';
import { Room, User } from '@/lib/types';
import { buildJoinUrl, isLocalBaseUrl, resolvePublicBaseUrl } from '@/lib/public-url';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy } from 'lucide-react';

export default function HostDashboardPage() {
  const params = useParams();
  const roomId = params.id as string;

  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const advancedQuestionRef = useRef<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [muted, setMuted] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('hml-muted') === '1';
  });
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const unsubscribeRoom = subscribeToRoom(roomId, (updatedRoom) => {
      setRoom(updatedRoom);
      setIsLoading(false);
    });

    const unsubscribePlayers = subscribeToRoomPlayers(roomId, (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    return () => {
      unsubscribeRoom();
      unsubscribePlayers();
    };
  }, [roomId]);

  const handleStart = async () => {
    if (!room) return;
    await startGame(room.id);
  };

  useEffect(() => {
    if (!room || room.status !== 'playing' || !room.questionStartedAt) return;

    const key = `${room.id}-${room.currentQuestionIndex}`;
    if (advancedQuestionRef.current !== key) {
      advancedQuestionRef.current = null;
    }

    const timer = setInterval(async () => {
      if (!room.questionStartedAt) return;
      const elapsed = Math.floor((Date.now() - room.questionStartedAt) / 1000);
      const remaining = Math.max(0, room.questionTimeLimitSec - elapsed);
      setTimeLeft(remaining);

      const currentQuestion = room.questions[room.currentQuestionIndex];
      if (!currentQuestion || players.length === 0) return;

      const answeredCount = players.filter((p) => {
        const ans = p.answers[currentQuestion.id];
        return ans !== undefined && ans !== null;
      }).length;

      const everyoneAnswered = answeredCount === players.length;
      const timeoutReached = remaining === 0;
      if ((!everyoneAnswered && !timeoutReached) || advancedQuestionRef.current === key) return;

      advancedQuestionRef.current = key;
      try {
        await nextQuestion(room.id);
      } catch (error) {
        console.error('Early advance failed:', error);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [room, players]);

  const handleClearSession = async () => {
    if (!room) return;
    setIsClearing(true);
    try {
      await clearRoomSessionData(room.id);
    } finally {
      setIsClearing(false);
    }
  };

  const toggleMuted = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('hml-muted', next ? '1' : '0');
  };

  const joinUrl = buildJoinUrl(roomId);
  const isLocalJoinUrl = isLocalBaseUrl(resolvePublicBaseUrl());

  const handleCopyJoinLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  };

  if (isLoading) {
    return <div className="app-shell flex min-h-screen items-center justify-center text-blue-800">Loading host console...</div>;
  }

  if (!room) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#120f0d] text-amber-50">
        <p className="mb-4 text-2xl font-bold">Room not found</p>
        <Link href="/" className="text-blue-700">Back home</Link>
      </div>
    );
  }

  return (
    <div className="app-shell px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <div className="glass-card mb-8 rounded-3xl p-6">
          <p className="text-xs tracking-[0.22em] text-blue-700 uppercase">Host Console</p>
          <h1 className="mt-2 text-4xl font-black">Live Room {room.id}</h1>
          <p className="mt-2 text-slate-700">
            Question flow is fully automatic. Each question moves forward when its timer expires.
          </p>
        </div>

        <div className="panel-soft mb-6 rounded-2xl p-5">
          <p className="text-sm text-blue-700">Settings</p>
          <div className="mt-3 flex items-center justify-between">
            <p className="font-semibold">Theme Audio</p>
            <button onClick={toggleMuted} className="btn-secondary rounded-lg px-3 py-1 text-sm font-bold">
              {muted ? 'Muted' : 'On'}
            </button>
          </div>
        </div>

        <div className="glass-card mb-6 rounded-2xl p-5">
          <p className="text-sm text-blue-700">Player Join Access</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr] lg:items-start">
            <div className="rounded-xl bg-white p-4">
              <QRCodeSVG value={joinUrl} size={180} level="H" includeMargin />
            </div>

            <div>
              <p className="mb-2 text-xs tracking-widest text-blue-700 uppercase">Join Link</p>
              <div className="panel-soft rounded-xl p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="break-all text-sm font-semibold text-slate-900">{joinUrl}</p>
                  <button onClick={handleCopyJoinLink} className="shrink-0 rounded-lg bg-white p-2 hover:bg-slate-100" title="Copy join link">
                    {copiedLink ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
              </div>

              {isLocalJoinUrl ? (
                <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  This QR currently points to localhost. For players on other networks, deploy the app or set NEXT_PUBLIC_APP_URL to a public URL.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <div className="glass-card rounded-2xl p-5">
            <p className="text-sm text-blue-700">Status</p>
            <p className="mt-2 text-2xl font-black capitalize">{room.status}</p>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <p className="text-sm text-blue-700">Players</p>
            <p className="mt-2 text-2xl font-black">{players.length}</p>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <p className="text-sm text-blue-700">Timer / Question</p>
            <p className="mt-2 text-2xl font-black">{room.status === 'playing' ? `${timeLeft}s` : `${room.questionTimeLimitSec}s`}</p>
          </div>
        </div>

        {room.status === 'waiting' && (
          <button
            onClick={handleStart}
            disabled={players.length === 0}
            className="btn-primary mb-6 w-full rounded-xl px-6 py-4 text-lg disabled:opacity-50"
          >
            Start Session
          </button>
        )}

        {room.status === 'results' && (
          <div className="mb-6 grid gap-3 md:grid-cols-2">
            <Link
            href={`/results/${room.id}?view=host`}
            className="btn-primary block w-full rounded-xl px-6 py-4 text-center text-lg"
            >
              Show Results Board
            </Link>
            <Link
              href={`/results/${room.id}?view=host&projector=1`}
              className="btn-secondary block w-full rounded-xl px-6 py-4 text-center text-lg font-extrabold"
            >
              Live Projector Mode
            </Link>
          </div>
        )}

        {room.status === 'results' && (
          <button
            onClick={handleClearSession}
            disabled={isClearing}
            className="btn-secondary mb-6 w-full rounded-xl px-6 py-3 text-center font-bold disabled:opacity-60"
          >
            {isClearing ? 'Clearing session data...' : 'Finish Session and Clear Data'}
          </button>
        )}

        <div className="glass-card rounded-3xl p-6">
          <h2 className="mb-4 text-2xl font-black">Players</h2>
          {players.length === 0 ? (
            <p className="text-slate-700">Waiting for players to join...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {players.map((player) => (
                <div key={player.id} className="panel-soft rounded-xl p-4">
                  <img src={player.avatar} alt={player.name} className="h-12 w-12 rounded-lg object-cover" />
                  <p className="mt-2 font-bold">{player.name}</p>
                  <p className="text-sm text-blue-800/80">
                    {Object.values(player.answers).filter((a) => a && a !== 'SKIPPED').length} answers submitted
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
