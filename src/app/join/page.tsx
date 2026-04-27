'use client';

import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { addPlayer, getRoom } from '@/lib/firestore';
import { avatarOptions, generateRoomId } from '@/lib/utils';

export default function JoinPage() {
  return (
    <Suspense fallback={<JoinPageFallback />}>
      <JoinPageContent />
    </Suspense>
  );
}

function JoinPageFallback() {
  return (
    <div className="app-shell px-4 py-10">
      <div className="glass-card mx-auto max-w-xl rounded-3xl p-8 md:p-10">
        <p className="text-xs tracking-[0.24em] text-blue-700 uppercase">Player Entry</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-900">Join a live room</h1>
        <p className="mt-4 text-slate-600">Loading room details...</p>
      </div>
    </div>
  );
}

function JoinPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryRoomId = useMemo(() => {
    const fromRoom = searchParams.get('room');
    const fromCode = searchParams.get('code');
    return (fromRoom || fromCode || '').trim().toUpperCase();
  }, [searchParams]);

  const [step, setStep] = useState<'code' | 'profile'>(queryRoomId ? 'profile' : 'code');
  const [roomId, setRoomId] = useState(queryRoomId);
  const [playerName, setPlayerName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(avatarOptions[0]);
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const resolvedRoomId = queryRoomId || roomId;
  const activeStep = queryRoomId ? 'profile' : step;

  const handleValidateCode = async () => {
    const normalized = resolvedRoomId.trim().toUpperCase();
    if (!normalized) {
      setError('Please enter a room code.');
      return;
    }

    try {
      const room = await getRoom(normalized);
      if (!room) {
        setError('Room not found. Please check the code.');
        return;
      }
      setRoomId(normalized);
      setError('');
      setStep('profile');
    } catch {
      setError('Unable to verify room right now.');
    }
  };

  const handleJoin = async () => {
    if (!playerName.trim()) {
      setError('Please enter your name.');
      return;
    }

    const normalizedRoomId = resolvedRoomId.trim().toUpperCase();
    if (!normalizedRoomId) {
      setError('Missing room ID. Please scan again or enter the code manually.');
      setStep('code');
      return;
    }

    setIsJoining(true);
    try {
      const room = await getRoom(normalizedRoomId);
      if (!room || room.status === 'closed') {
        setError('This room is unavailable.');
        setStep('code');
        setIsJoining(false);
        return;
      }

      const roomScopedKey = `hml-user-${normalizedRoomId}`;
      // Always create a fresh identity for each explicit join action.
      const userId = `player-${generateRoomId()}`;

      await addPlayer(normalizedRoomId, userId, playerName.trim(), selectedAvatar);

      // Keep legacy key plus room-scoped keys.
      localStorage.setItem('userId', userId);
      localStorage.setItem(roomScopedKey, userId);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(roomScopedKey, userId);
      }

      router.push(`/room/${normalizedRoomId}?uid=${encodeURIComponent(userId)}`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to join room. Try again.');
      setIsJoining(false);
    }
  };

  return (
    <div className="app-shell px-4 py-10">
      <div className="glass-card mx-auto max-w-xl rounded-3xl p-8 md:p-10">
        <p className="text-xs tracking-[0.24em] text-blue-700 uppercase">Player Entry</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-900">Join a live room</h1>

        {error ? <div className="mt-4 rounded-xl border border-red-300/40 bg-red-50 p-3 text-red-700">{error}</div> : null}

        {activeStep === 'code' && (
          <div className="mt-7">
            <label className="mb-2 block text-sm text-blue-800">Room ID</label>
            <input
              value={resolvedRoomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="ABC123"
              className="w-full rounded-xl border border-blue-200 bg-white p-4 text-center text-xl font-bold tracking-widest text-slate-900 outline-none focus:border-blue-500"
            />

            <button
              onClick={handleValidateCode}
              className="btn-primary mt-4 w-full rounded-xl px-6 py-4 text-lg"
            >
              Continue
            </button>
          </div>
        )}

        {activeStep === 'profile' && (
          <div className="mt-7">
            <label className="mb-2 block text-sm text-blue-800">Your name</label>
            <input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Alex"
              className="w-full rounded-xl border border-blue-200 bg-white p-4 text-slate-900 outline-none focus:border-blue-500"
            />

            <p className="mb-2 mt-5 text-sm text-blue-800">Choose your avatar</p>
            <div className="grid grid-cols-4 gap-3">
              {avatarOptions.map((avatar) => (
                <button
                  key={avatar}
                  onClick={() => setSelectedAvatar(avatar)}
                  className={`rounded-xl border p-3 text-3xl transition ${
                    selectedAvatar === avatar
                      ? 'border-blue-500 bg-blue-50 text-blue-900'
                      : 'border-blue-200 bg-white hover:bg-blue-50'
                  }`}
                >
                  <img src={avatar} alt="Avatar" className="h-14 w-14 rounded-lg object-cover" />
                </button>
              ))}
            </div>

            <button
              onClick={handleJoin}
              disabled={isJoining}
              className="btn-primary mt-5 w-full rounded-xl px-6 py-4 text-lg disabled:opacity-50"
            >
              {isJoining ? 'Joining...' : 'Join Room'}
            </button>

            <button
              onClick={() => setStep('code')}
              className="btn-secondary mt-3 w-full rounded-xl px-6 py-3"
            >
              Back
            </button>
          </div>
        )}

        <Link href="/" className="mt-6 block text-center text-sm text-blue-700 hover:text-blue-900">
          Back to home
        </Link>
      </div>
    </div>
  );
}
