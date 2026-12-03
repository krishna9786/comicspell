// src/app/(main)/mission/page.tsx
'use client';

import React, { useState } from 'react';

export default function MissionPage() {
  // State for Luffy Card - cycles through 3 messages/emojis
  const [luffyState, setLuffyState] = useState(0);
  // State for Spider-Man Card - toggles webbed state
  const [spideyWebbed, setSpideyWebbed] = useState(false);
  // State for Batman Card - toggles between visible and "vanished"
  const [batmanTriggered, setBatmanTriggered] = useState(false);
  // State for K-Drama Card - toggles between crying and heart pose
  const [kdHeart, setKdHeart] = useState(false);

  const luffyMessages = [
    'Luffy is searching for meat on the Grand Line.',
    "He is picking his nose while ignoring Zoro's directions!",
    'Gomu Gomu no... Nose Picker activated! 🍖✨',
  ];

  const handleLuffyClick = () => {
    setLuffyState((prev) => (prev + 1) % luffyMessages.length);
  };

  // Shift ambient background color based on active button states
  const getAmbientGlowClass = () => {
    if (kdHeart) return 'bg-pink-500/20';
    if (spideyWebbed) return 'bg-rose-500/20';
    if (batmanTriggered) return 'bg-sky-500/20';
    if (luffyState === 2) return 'bg-amber-400/25';
    if (luffyState === 1) return 'bg-orange-500/15';
    return 'bg-[#b5ff42]/10';
  };

  return (
    <div className="relative min-h-screen py-16 px-6 overflow-hidden bg-zinc-950 text-zinc-300 transition-colors duration-700">
      {/* Continuously Rotating Spider Web Placed Below Top Nav */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-20 right-4 sm:top-24 sm:right-8 z-20 text-6xl sm:text-7xl md:text-8xl opacity-75 animate-[spin_18s_linear_infinite] drop-shadow-[0_0_18px_rgba(181,255,66,0.3)]"
      >
        🕸️
      </div>

      {/* Dynamic Ambient Background Glows */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 w-[620px] h-[320px] rounded-full blur-3xl transition-all duration-700 ${getAmbientGlowClass()}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-10 right-10 w-80 h-80 rounded-full blur-3xl transition-all duration-700 ${
          kdHeart
            ? 'bg-fuchsia-500/15'
            : spideyWebbed
              ? 'bg-red-500/15'
              : batmanTriggered
                ? 'bg-indigo-500/15'
                : luffyState > 0
                  ? 'bg-orange-400/15'
                  : 'bg-[#b5ff42]/5'
        }`}
      />

      <main className="relative z-10 max-w-5xl mx-auto space-y-16">
        {/* Hero / Header */}
        <header className="max-w-3xl space-y-5 pr-12 sm:pr-20">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#b5ff42]/10 border border-[#b5ff42]/25 text-[#b5ff42] text-xs font-bold uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-[#b5ff42] animate-pulse" />
            Our Mission
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.08]">
            Driving Fandom Culture Forward
          </h1>
          <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl">
            Empowering fans, theorists, and creators with deep insights, thoughtful analysis, and an
            engaging community built around the stories we love.
          </p>
        </header>

        {/* Interactive Fandom Zone */}
        <section
          className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 md:p-10 space-y-8 shadow-[0_0_40px_rgba(0,0,0,0.45)] transition-all duration-500 ${
            kdHeart
              ? 'bg-gradient-to-br from-pink-950/50 via-zinc-900/75 to-fuchsia-950/40 border-pink-500/40'
              : spideyWebbed
                ? 'bg-gradient-to-br from-rose-950/50 via-zinc-900/75 to-red-950/40 border-rose-500/40'
                : batmanTriggered
                  ? 'bg-gradient-to-br from-slate-900/80 via-zinc-900/80 to-indigo-950/50 border-sky-500/35'
                  : luffyState > 0
                    ? 'bg-gradient-to-br from-amber-950/45 via-zinc-900/75 to-orange-950/40 border-amber-400/40'
                    : 'bg-zinc-900/45 border-zinc-800/90'
          }`}
        >
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
            <div className="space-y-2">
              <span className="inline-block text-[11px] uppercase font-bold tracking-widest text-[#b5ff42] bg-[#b5ff42]/10 border border-[#b5ff42]/20 px-3 py-1 rounded-full">
                Interactive Zone
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                The Multiverse Hub
              </h2>
              <p className="text-sm text-zinc-400">
                Click buttons to shift the background atmosphere and trigger live character states.
              </p>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Luffy Card */}
            <div
              className={`p-5 rounded-2xl border flex flex-col justify-between hover:-translate-y-1 transition-all duration-300 group ${
                luffyState === 2
                  ? 'bg-gradient-to-b from-amber-500/20 to-orange-950/60 border-amber-400/60 shadow-[0_12px_30px_rgba(251,191,36,0.16)]'
                  : luffyState === 1
                    ? 'bg-gradient-to-b from-orange-500/15 to-zinc-950/85 border-orange-400/45'
                    : 'bg-zinc-950/80 border-zinc-800/90 hover:border-[#b5ff42]/50'
              }`}
            >
              <div className="space-y-3.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <span
                    className={`text-5xl inline-block transition-transform duration-300 ${
                      luffyState === 2
                        ? 'scale-125 animate-bounce'
                        : 'group-hover:scale-110'
                    }`}
                  >
                    {luffyState === 2 ? '🏴‍☠️🍖' : '🏴‍☠️'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                  Monkey D. Luffy
                </h3>
                <p
                  key={luffyState}
                  className="text-xs text-zinc-300 leading-relaxed min-h-[48px] flex items-center justify-center"
                >
                  {luffyMessages[luffyState]}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLuffyClick}
                className="w-full mt-5 bg-zinc-800/90 hover:bg-amber-400 hover:text-black text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer active:scale-95"
              >
                {luffyState === 0
                  ? 'Poke Luffy'
                  : luffyState === 1
                    ? 'Keep Poking'
                    : 'Reset Luffy'}
              </button>
            </div>

            {/* Spider-Man Card */}
            <div
              className={`p-5 rounded-2xl border flex flex-col justify-between hover:-translate-y-1 transition-all duration-300 group ${
                spideyWebbed
                  ? 'bg-gradient-to-b from-rose-500/20 to-red-950/60 border-rose-500/60 shadow-[0_12px_30px_rgba(244,63,94,0.16)]'
                  : 'bg-zinc-950/80 border-zinc-800/90 hover:border-rose-400/50'
              }`}
            >
              <div className="space-y-3.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <span
                    className={`text-5xl inline-block transition-transform duration-500 ${
                      spideyWebbed ? 'rotate-[360deg] scale-110' : 'group-hover:-rotate-12'
                    }`}
                  >
                    🕷️🕸️
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-rose-400 transition-colors">
                  Spider-Man
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed min-h-[48px] flex items-center justify-center">
                  {spideyWebbed
                    ? 'Thwip! Trapped in a sticky web of multiverse lore!'
                    : 'Swinging through New York skyscrapers.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSpideyWebbed((prev) => !prev)}
                className="w-full mt-5 bg-zinc-800/90 hover:bg-rose-500 hover:text-white text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer active:scale-95"
              >
                {spideyWebbed ? 'Break Web' : 'Shoot Web!'}
              </button>
            </div>

            {/* Batman Card */}
            <div
              className={`p-5 rounded-2xl border flex flex-col justify-between hover:-translate-y-1 transition-all duration-300 group ${
                batmanTriggered
                  ? 'bg-gradient-to-b from-sky-500/20 to-indigo-950/70 border-sky-400/60 shadow-[0_12px_30px_rgba(56,189,248,0.16)]'
                  : 'bg-zinc-950/80 border-zinc-800/90 hover:border-sky-400/50'
              }`}
            >
              <div className="space-y-3.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <span
                    className={`text-5xl inline-block transition-all duration-700 ease-out ${
                      batmanTriggered
                        ? 'opacity-20 scale-75 -translate-y-1'
                        : 'opacity-100 scale-100 group-hover:scale-110'
                    }`}
                  >
                    🦇⚡
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-sky-400 transition-colors">
                  Batman
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed min-h-[48px] flex items-center justify-center">
                  {batmanTriggered
                    ? "*Disappears into shadows* 'I am vengeance.'"
                    : 'Staring menacingly from a Gotham gargoyle.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatmanTriggered((prev) => !prev)}
                className="w-full mt-5 bg-zinc-800/90 hover:bg-sky-400 hover:text-black text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer active:scale-95"
              >
                {batmanTriggered ? 'Turn on Bat-Signal' : 'Turn off Lights'}
              </button>
            </div>

            {/* K-Drama Vibe Card */}
            <div
              className={`p-5 rounded-2xl border flex flex-col justify-between hover:-translate-y-1 transition-all duration-300 group ${
                kdHeart
                  ? 'bg-gradient-to-b from-pink-500/25 to-fuchsia-950/65 border-pink-400/65 shadow-[0_12px_30px_rgba(244,114,182,0.18)]'
                  : 'bg-zinc-950/80 border-zinc-800/90 hover:border-pink-400/50'
              }`}
            >
              <div className="space-y-3.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <span
                    className={`text-5xl inline-block transition-all duration-300 ${
                      kdHeart ? 'scale-115 animate-bounce' : 'group-hover:scale-110'
                    }`}
                  >
                    {kdHeart ? '💖✨☕' : '🌧️🚶‍♂️'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-pink-400 transition-colors">
                  K-Drama Vibe
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed min-h-[48px] flex items-center justify-center">
                  {kdHeart
                    ? 'Finger Heart! Romantic plot twist unlocked under the neon lights!'
                    : 'Waiting for the dramatic rain scene under a streetlamp.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKdHeart((prev) => !prev)}
                className="w-full mt-5 bg-zinc-800/90 hover:bg-pink-500 hover:text-white text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer active:scale-95"
              >
                {kdHeart ? 'Reset Scene' : 'Send Finger Heart 🫰'}
              </button>
            </div>
          </div>
        </section>

        {/* Why Comicspell Exists */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start border-t border-zinc-800/80 pt-12">
          <div className="md:col-span-4 space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">
              Purpose
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">Why Comicspell Exists</h2>
          </div>
          <div className="md:col-span-8 bg-zinc-900/35 border border-zinc-800/70 rounded-2xl p-6 sm:p-7">
            <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
              The internet is full of surface-level summaries, but true fans crave depth. Comicspell
              was built to provide a dedicated space where complex lore, detailed character
              breakdowns, and multiverse theories are met with the passion and care they deserve.
            </p>
          </div>
        </section>

        {/* Our Core Pillars */}
        <section className="space-y-6 border-t border-zinc-800/80 pt-12">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">
              Standards
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">Our Core Pillars</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-900/45 border border-zinc-800/80 hover:border-zinc-700 p-6 rounded-2xl space-y-2.5 transition-colors">
              <div className="text-xl">📚</div>
              <h3 className="text-white font-bold text-base">Uncompromising Quality</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Every breakdown, essay, and theory is thoughtfully researched and crafted for
                dedicated enthusiasts.
              </p>
            </div>
            <div className="bg-zinc-900/45 border border-zinc-800/80 hover:border-zinc-700 p-6 rounded-2xl space-y-2.5 transition-colors">
              <div className="text-xl">💬</div>
              <h3 className="text-white font-bold text-base">Community First</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Fandoms thrive on lively discussion. Interactive moments and shared theories help
                every reader add to the story.
              </p>
            </div>
            <div className="bg-zinc-900/45 border border-zinc-800/80 hover:border-zinc-700 p-6 rounded-2xl space-y-2.5 transition-colors">
              <div className="text-xl">⚡</div>
              <h3 className="text-white font-bold text-base">Creator Spotlight</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                A welcoming stage for writers and storytellers to publish sharp perspectives across
                comics, anime, cinema, and pop culture.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}