'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Orbit, Sparkles, Users, Zap } from 'lucide-react';
import { getPlatformSnapshot } from '@/lib/firestore';

export default function Home() {
  const [snapshot, setSnapshot] = useState({
    liveParticipants: 0,
    liveRooms: 0,
    completedSessions: 0,
  });

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const data = await getPlatformSnapshot();
      if (mounted) setSnapshot(data);
    };

    load();
    const interval = setInterval(load, 6000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="app-shell relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-10 top-20 h-52 w-52 rounded-full bg-blue-300/30 blur-3xl animate-float-slow" />
        <div className="absolute right-4 top-24 h-60 w-60 rounded-full bg-pink-300/25 blur-3xl animate-float-fast" />
        <div className="absolute bottom-12 left-1/3 h-52 w-52 rounded-full bg-teal-300/25 blur-3xl animate-float-slow" />
      </div>

      <main className="app-wrap relative flex min-h-screen flex-col py-10 md:py-14">
        <div className="glass-card mb-10 flex items-center justify-between rounded-2xl px-4 py-3 md:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-blue-800 uppercase">
            <Orbit className="h-4 w-4" />
            Human Match Live
          </div>
          <div className="chip rounded-full px-3 py-1 text-xs font-bold tracking-[0.16em] uppercase">Live Room Experience</div>
        </div>

        <section className="mb-12 grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="animate-rise-in">
            <p className="mb-4 text-sm font-semibold tracking-[0.24em] text-blue-700 uppercase">Social Mixer Engine</p>
            <h1 className="mb-6 text-5xl font-black leading-[0.9] tracking-tight text-slate-900 md:text-7xl">
              Turn a
              <span className="mx-2 inline-block bg-linear-to-r from-blue-600 via-fuchsia-500 to-cyan-500 bg-clip-text text-transparent">
                crowded room
              </span>
              into real connections.
            </h1>
            <p className="max-w-2xl text-lg text-slate-700 md:text-xl">
              Launch a live room, collect playful answers, and reveal surprising human matches in minutes.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/create-room"
                className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-7 py-4 text-lg"
              >
                <Sparkles className="h-5 w-5" />
                Start as Host
              </Link>
              <Link
                href="/join"
                className="btn-secondary inline-flex items-center justify-center rounded-xl px-7 py-4 text-lg"
              >
                Join a Room
              </Link>
            </div>
          </div>

          <div className="glass-card animate-rise-in-delayed rounded-3xl p-6">
            <p className="mb-4 text-xs font-semibold tracking-[0.25em] text-blue-700 uppercase">Session Snapshot</p>
            <div className="space-y-3">
              <div className="panel-soft rounded-xl p-4">
                <p className="text-sm text-blue-800">Participants</p>
                <p className="text-3xl font-black text-slate-900">{snapshot.liveParticipants} Live</p>
              </div>
              <div className="panel-soft rounded-xl p-4">
                <p className="text-sm text-blue-800">Active Rooms</p>
                <p className="text-3xl font-black text-slate-900">{snapshot.liveRooms}</p>
              </div>
              <div className="panel-soft rounded-xl p-4">
                <p className="text-sm text-blue-800">Completed Sessions</p>
                <p className="text-xl font-bold text-slate-900">{snapshot.completedSessions}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-10 grid gap-4 md:grid-cols-3">
          <article className="glass-card animate-rise-in rounded-2xl p-6">
            <Zap className="mb-4 h-8 w-8 text-blue-600" />
            <h3 className="mb-2 text-xl font-bold">Instant Sync</h3>
            <p className="text-slate-700">Host actions and player responses update in real time without refreshes.</p>
          </article>
          <article className="glass-card animate-rise-in-delayed rounded-2xl p-6">
            <Users className="mb-4 h-8 w-8 text-pink-500" />
            <h3 className="mb-2 text-xl font-bold">Smart Pairing</h3>
            <p className="text-slate-700">Advanced analysis combines answer patterns and vibe to build compatible conversation pairs.</p>
          </article>
          <article className="glass-card animate-rise-in-slower rounded-2xl p-6">
            <Heart className="mb-4 h-8 w-8 text-teal-500" />
            <h3 className="mb-2 text-xl font-bold">Human First</h3>
            <p className="text-slate-700">Designed for events, communities, and teams who want faster real connection.</p>
          </article>
        </section>

        <section className="glass-card mt-auto rounded-2xl p-5 text-sm text-blue-800">
          <p>From first scan to first conversation in under 10 minutes.</p>
        </section>
      </main>
    </div>
  );
}
