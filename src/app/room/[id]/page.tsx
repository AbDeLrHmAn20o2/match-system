'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { nextQuestion, subscribeToPlayer, subscribeToRoom, submitAnswer } from '@/lib/firestore';
import { Room, User } from '@/lib/types';
import Link from 'next/link';
import { Loader, Volume2, VolumeX } from 'lucide-react';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomId = params.id as string;
  const uidFromQuery = searchParams.get('uid');

  const [room, setRoom] = useState<Room | null>(null);
  const [player, setPlayer] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [muted, setMuted] = useState(false);
  const previousQuestionRef = useRef<number>(-1);
  const advancedQuestionRef = useRef<string | null>(null);

  useEffect(() => {
    const roomScopedKey = `hml-user-${roomId}`;
    const userId =
      uidFromQuery ||
      (typeof window !== 'undefined' ? sessionStorage.getItem(roomScopedKey) : null);

    if (!userId) {
      router.push('/join');
      return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.setItem(roomScopedKey, userId);
    }

    const saved = localStorage.getItem('hml-muted');
    setMuted(saved === '1');

    const unsubscribeRoom = subscribeToRoom(roomId, (updatedRoom) => {
      setRoom(updatedRoom);
      setIsLoading(false);
    });

    const unsubscribePlayer = subscribeToPlayer(userId, (updatedPlayer) => {
      setPlayer(updatedPlayer);
    });

    return () => {
      unsubscribeRoom();
      unsubscribePlayer();
    };
  }, [roomId, router, uidFromQuery]);

  useEffect(() => {
    if (!room || room.status !== 'playing' || room.questionStartedAt === null) return;

    const interval = setInterval(async () => {
      if (!room.questionStartedAt) return;
      const elapsedSec = Math.floor((Date.now() - room.questionStartedAt) / 1000);
      const remaining = Math.max(0, room.questionTimeLimitSec - elapsedSec);
      setTimeLeft(remaining);

      // On player devices we only render countdown; advancement is controlled centrally.
    }, 500);

    return () => clearInterval(interval);
  }, [room]);

  useEffect(() => {
    if (!room || room.status !== 'playing') return;
    if (room.currentQuestionIndex === previousQuestionRef.current) return;

    previousQuestionRef.current = room.currentQuestionIndex;
    setSelectedAnswer('');

    if (typeof window !== 'undefined' && !muted) {
      if (navigator.vibrate) navigator.vibrate(20);
      try {
        const context = new AudioContext();
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'sine';
        osc.frequency.value = 640;
        gain.gain.value = 0.03;
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start();
        osc.stop(context.currentTime + 0.08);
      } catch {
        // Ignore if audio context is blocked.
      }
    }
  }, [room, muted]);

  useEffect(() => {
    if (!room || room.status !== 'playing') return;
    if (room.players.length === 0) return;

    const key = `${room.id}-${room.currentQuestionIndex}`;
    if (advancedQuestionRef.current !== key) {
      advancedQuestionRef.current = null;
    }

    const answeredCount = room.currentQuestionAnsweredBy?.length || 0;
    const everyoneAnswered = answeredCount >= room.players.length;
    if (!everyoneAnswered || advancedQuestionRef.current === key) return;

    advancedQuestionRef.current = key;
    void nextQuestion(room.id, room.currentQuestionIndex).catch((error) => {
      console.error('Client-side fast advance failed:', error);
    });
  }, [room]);

  const handleSubmit = async () => {
    if (!room || !player || !selectedAnswer.trim()) return;
    const currentQuestion = room.questions[room.currentQuestionIndex];
    if (!currentQuestion) return;

    setIsSubmitting(true);
    try {
      await submitAnswer(player.id, currentQuestion.id, selectedAnswer.trim());
      setSelectedAnswer('');
      
      // Play success sound if not muted
      if (!muted && typeof window !== 'undefined') {
        try {
          const context = new AudioContext();
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = 'sine';
          osc.frequency.value = 880;
          gain.gain.value = 0.04;
          osc.connect(gain);
          gain.connect(context.destination);
          osc.start();
          osc.stop(context.currentTime + 0.1);
        } catch {
          // Ignore if audio context is blocked.
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMuted = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('hml-muted', next ? '1' : '0');
  };

  if (isLoading) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center text-blue-800">
        <Loader className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!room || !player) {
    return (
      <div className="app-shell flex min-h-screen flex-col items-center justify-center px-4 text-slate-900">
        <h1 className="mb-4 text-2xl font-bold">Room unavailable</h1>
        <Link href="/join" className="text-blue-700 hover:text-blue-900">Back to join</Link>
      </div>
    );
  }

  const currentQuestion = room.questions[room.currentQuestionIndex];
  const hasAnsweredCurrent = !!(currentQuestion && player.answers[currentQuestion.id] !== undefined && player.answers[currentQuestion.id] !== null);

  return (
    <div className="app-shell px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <div className="glass-card mb-6 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={player.avatar} alt={player.name} className="h-12 w-12 rounded-lg object-cover" />
              <div>
                <p className="text-xs uppercase tracking-widest text-blue-700">Player</p>
                <p className="font-bold">{player.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-blue-700">Room</p>
                <p className="font-bold tracking-widest">{room.id}</p>
              </div>
              <button 
                onClick={toggleMuted}
                title={muted ? 'Audio muted' : 'Audio on'}
                className="btn-secondary rounded-lg p-2 transition"
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            </div>
          </div>
        </div>

        {room.status === 'waiting' && (
          <div className="glass-card rounded-2xl p-8 text-center">
            <p className="text-lg">Waiting for host to launch the session...</p>
          </div>
        )}

        {room.status === 'playing' && currentQuestion && (
          <div key={currentQuestion.id} className="glass-card animate-question-swap rounded-3xl p-7 md:p-10">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold tracking-widest text-blue-700 uppercase">
                Question {room.currentQuestionIndex + 1} / {room.questions.length}
              </p>
              <p className="text-lg font-extrabold text-blue-700">{timeLeft}s</p>
            </div>

            <div className="mb-6 h-2 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full bg-linear-to-r from-blue-500 via-fuchsia-500 to-cyan-500 transition-all duration-500"
                style={{ width: `${(timeLeft / room.questionTimeLimitSec) * 100}%` }}
              />
            </div>

            <h2 className="mb-8 text-3xl font-black leading-tight">{currentQuestion.question}</h2>

            {currentQuestion.type === 'multiple-choice' && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option}
                    onClick={() => setSelectedAnswer(option)}
                    disabled={hasAnsweredCurrent}
                    className={`w-full touch-manipulation rounded-xl border p-4 text-left font-semibold transition active:scale-[0.99] ${
                      selectedAnswer === option
                        ? 'border-blue-400 bg-blue-50 text-blue-900'
                        : 'border-blue-200 bg-white hover:bg-blue-50'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}

            {currentQuestion.type === 'text' && (
              <textarea
                value={selectedAnswer}
                onChange={(e) => setSelectedAnswer(e.target.value)}
                disabled={hasAnsweredCurrent}
                rows={3}
                className="w-full rounded-xl border border-blue-200 bg-white p-4 outline-none focus:border-blue-500"
                placeholder="Type your answer"
              />
            )}

            <button
              onClick={handleSubmit}
              disabled={isSubmitting || hasAnsweredCurrent || !selectedAnswer.trim()}
              className="btn-primary mt-6 w-full touch-manipulation rounded-xl px-6 py-4 text-lg active:scale-[0.99] disabled:opacity-50"
            >
              {hasAnsweredCurrent ? 'Answer saved' : isSubmitting ? 'Submitting...' : 'Submit answer'}
            </button>

            {hasAnsweredCurrent ? (
              <p className="mt-3 text-center text-sm text-blue-800">Great, your answer is saved. Moving to the next question soon...</p>
            ) : null}
          </div>
        )}

        {room.status === 'results' && (
          <div className="glass-card rounded-2xl p-8 text-center">
            <h2 className="mb-3 text-3xl font-black">Results ready</h2>
            <p className="mb-6 text-slate-700">Your closest counterpart has been identified.</p>
            <Link
              href={`/results/${room.id}?uid=${encodeURIComponent(player.id)}`}
              className="btn-primary inline-flex rounded-xl px-6 py-3"
            >
              View my match
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
