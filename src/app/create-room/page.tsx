'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { createRoom } from '@/lib/firestore';
import { generateDynamicQuestions } from '@/lib/ai-matching';
import { generateRoomId } from '@/lib/utils';
import { buildJoinUrl, isLocalBaseUrl, resolvePublicBaseUrl } from '@/lib/public-url';
import Link from 'next/link';
import { Check, Copy, Sparkles } from 'lucide-react';

export default function CreateRoomPage() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [roomData, setRoomData] = useState<{
    roomId: string;
    roomCode: string;
    qrUrl: string;
    isLocalhostLink: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCreateRoom = async () => {
    setIsCreating(true);
    try {
      const hostId = `host-${generateRoomId()}`;
      const dynamicQuestions = await generateDynamicQuestions();
      const { roomId, roomCode } = await createRoom(hostId, dynamicQuestions);
      const qrUrl = buildJoinUrl(roomId);
      const isLocalhostLink = isLocalBaseUrl(resolvePublicBaseUrl());

      setRoomData({ roomId, roomCode, qrUrl, isLocalhostLink });
    } catch (error) {
      console.error('Error creating room:', error);
      alert('Failed to create room. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyRoomId = () => {
    if (!roomData) return;
    navigator.clipboard.writeText(roomData.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleCopyJoinLink = () => {
    if (!roomData) return;
    navigator.clipboard.writeText(roomData.qrUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  };

  if (!roomData) {
    return (
      <div className="app-shell px-4 py-10">
        <div className="glass-card mx-auto max-w-2xl rounded-3xl p-8 md:p-10">
          <p className="mb-2 text-xs font-semibold tracking-[0.24em] text-blue-700 uppercase">Host Studio</p>
          <h1 className="mb-4 text-4xl font-black tracking-tight text-slate-900 md:text-5xl">Create a dynamic room</h1>
          <p className="mb-8 text-slate-700">
            Every room gets a fresh set of dynamic questions. No static templates, no repeats.
          </p>

          <button
            onClick={handleCreateRoom}
            disabled={isCreating}
            className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-7 py-4 text-lg disabled:opacity-60"
          >
            <Sparkles className="h-5 w-5" />
            {isCreating ? 'Preparing your room...' : 'Create New Room'}
          </button>

          <Link href="/" className="mt-6 block text-center text-sm text-blue-700 hover:text-blue-900">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell px-4 py-10">
      <div className="glass-card mx-auto max-w-2xl rounded-3xl p-8 md:p-10">
        <h1 className="mb-2 text-4xl font-black tracking-tight text-slate-900">Room is live</h1>
        <p className="mb-6 text-slate-700">Share this QR or room code with players.</p>

        <div className="mb-6 flex justify-center rounded-2xl bg-white p-6">
          <QRCodeSVG value={roomData.qrUrl} size={230} level="H" includeMargin />
        </div>

        {roomData.isLocalhostLink ? (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            This QR uses a localhost URL, which is only available on this computer.
            Set NEXT_PUBLIC_APP_URL in .env.local to your public URL (or LAN URL) so other people can join by scanning.
          </div>
        ) : null}

        <div className="panel-soft mb-4 rounded-xl p-4">
          <p className="mb-2 text-xs tracking-widest text-blue-700 uppercase">Join Link</p>
          <div className="flex items-start justify-between gap-3">
            <p className="break-all text-sm font-semibold text-slate-900">{roomData.qrUrl}</p>
            <button onClick={handleCopyJoinLink} className="shrink-0 rounded-lg bg-white p-2 hover:bg-slate-100" title="Copy join link">
              {copiedLink ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </div>

        <div className="panel-soft mb-4 rounded-xl p-4">
          <p className="mb-2 text-xs tracking-widest text-blue-700 uppercase">Room ID</p>
          <div className="flex items-center justify-between gap-3">
            <code className="text-xl font-bold tracking-widest text-slate-900">{roomData.roomId}</code>
            <button onClick={handleCopyRoomId} className="rounded-lg bg-white p-2 hover:bg-slate-100">
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </div>

        <button
          onClick={() => router.push(`/host/${roomData.roomId}`)}
          className="btn-primary w-full rounded-xl px-6 py-4 text-lg"
        >
          Open Host Dashboard
        </button>
      </div>
    </div>
  );
}
