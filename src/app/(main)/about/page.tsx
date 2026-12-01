// src/app/about/page.tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type StageConfig = {
  count: number;
  label: string;
  msg: string;
  glowColor: string;
  themeClass: string;
  accentHex: string;
  barClass: string;
};

const STAGES: StageConfig[] = [
  {
    count: 0,
    label: 'STAGE 0 • BASELINE AURA',
    msg: "It's over 9,000?! Tap Power Up to shift the stage aura.",
    glowColor: 'rgba(181, 255, 66, 0.14)',
    themeClass: 'bg-zinc-950/90 border-zinc-800/90 shadow-[0_0_30px_rgba(255,255,255,0.04)]',
    accentHex: '#b5ff42',
    barClass: 'bg-[#b5ff42]',
  },
  {
    count: 1,
    label: 'STAGE 1 • SOLAR SPARK',
    msg: 'Stage 1: Warm amber aura engaged across the stage.',
    glowColor: 'rgba(245, 158, 11, 0.24)',
    themeClass: 'bg-amber-950/20 border-amber-500/35 shadow-[0_0_50px_rgba(245,158,11,0.22)]',
    accentHex: '#fbbf24',
    barClass: 'bg-amber-400',
  },
  {
    count: 2,
    label: 'STAGE 2 • COBALT PULSE',
    msg: 'Stage 2: Deep cobalt light wave activated.',
    glowColor: 'rgba(59, 130, 246, 0.25)',
    themeClass: 'bg-blue-950/20 border-blue-500/35 shadow-[0_0_50px_rgba(59,130,246,0.24)]',
    accentHex: '#60a5fa',
    barClass: 'bg-blue-400',
  },
  {
    count: 3,
    label: 'STAGE 3 • CRIMSON OVERDRIVE',
    msg: 'Stage 3: Crimson signal surge across the frame.',
    glowColor: 'rgba(239, 68, 68, 0.25)',
    themeClass: 'bg-red-950/20 border-red-500/35 shadow-[0_0_50px_rgba(239,68,68,0.24)]',
    accentHex: '#f87171',
    barClass: 'bg-red-400',
  },
  {
    count: 4,
    label: 'STAGE 4 • VELVET SPECTRUM',
    msg: 'Stage 4: Rose-violet resonance locked in.',
    glowColor: 'rgba(236, 72, 153, 0.25)',
    themeClass: 'bg-pink-950/20 border-pink-500/35 shadow-[0_0_50px_rgba(236,72,153,0.24)]',
    accentHex: '#f472b6',
    barClass: 'bg-pink-400',
  },
  {
    count: 5,
    label: 'STAGE 5 • MULTIVERSE PEAK UNLOCKED',
    msg: 'STAGE 5: Peak energy reached — reset anytime to test again.',
    glowColor: 'rgba(181, 255, 66, 0.32)',
    themeClass: 'bg-emerald-950/25 border-[#b5ff42]/45 shadow-[0_0_70px_rgba(181,255,66,0.28)]',
    accentHex: '#b5ff42',
    barClass: 'bg-gradient-to-r from-[#b5ff42] via-emerald-300 to-lime-300',
  },
];

type CardDirection = 'left' | 'bottom' | 'right';

type CoverageCard = {
  id: string;
  title: string;
  description: string;
  direction: CardDirection;
  delayMs: number;
};

const COVERAGE_CARDS: CoverageCard[] = [
  {
    id: 'anime-manga',
    title: 'Anime & Manga',
    description:
      'Chapter-by-chapter breakdowns, character arcs, power scaling discussions, and lore theories written for readers who enjoy the details.',
    direction: 'left',
    delayMs: 0,
  },
  {
    id: 'multiverse-lore',
    title: 'Multiverse Lore',
    description:
      'Comic book runs, film and television connections, timeline guides, and visual callbacks across big-screen and page universes.',
    direction: 'bottom',
    delayMs: 140,
  },
  {
    id: 'kdrama-vibes',
    title: 'K-Drama Vibes',
    description:
      'Episode spotlights, character dynamics, soundtrack notes, and thoughtful takes on trending series and emotional storytelling.',
    direction: 'right',
    delayMs: 260,
  },
];

function getCardOffsetClass(direction: CardDirection): string {
  switch (direction) {
    case 'left':
      return '-translate-x-8 translate-y-2';
    case 'right':
      return 'translate-x-8 translate-y-2';
    case 'bottom':
      return 'translate-y-8';
  }
}

export default function AboutPage() {
  const [clickCount, setClickCount] = useState(0);
  const [powerLevel, setPowerLevel] = useState(9000);
  const [headerReady, setHeaderReady] = useState(false);

  const cardsSectionRef = useRef<HTMLElement | null>(null);
  const [cardsVisible, setCardsVisible] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setHeaderReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const target = cardsSectionRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCardsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const currentStage = STAGES[Math.min(clickCount, STAGES.length - 1)];
  const progressPercent = Math.min(100, (clickCount / 5) * 100);

  const handlePowerUp = () => {
    if (clickCount >= 5) return;
    setClickCount((prev) => prev + 1);
    setPowerLevel((prev) => prev + 50000);
  };

  const resetPower = () => {
    setClickCount(0);
    setPowerLevel(9000);
  };

  return (
    <div className="relative min-h-screen py-16 px-6 flex items-center justify-center overflow-x-clip">
      <style jsx global>{`
        @keyframes spiderNetSway {
          0%,
          100% {
            transform: translate3d(0px, 0px, 0px) rotate(0deg);
          }
          50% {
            transform: translate3d(-4px, 4px, 0px) rotate(-3.5deg);
          }
        }
        .spider-net-motion {
          transform-origin: 100% 0%;
          animation: spiderNetSway 4.2s ease-in-out infinite;
        }
      `}</style>

      {/* Ambient Background Stage Light */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 50% 35%, ${currentStage.glowColor}, transparent 68%)`,
        }}
      />

      {/* MAIN CONTENT BOX */}
      <main
        className={`max-w-4xl w-full mx-auto px-6 py-12 text-zinc-300 space-y-16 transition-all duration-700 rounded-3xl relative z-10 border backdrop-blur-sm overflow-hidden ${currentStage.themeClass}`}
      >
        {/* Continuous ~1-Inch Corner Spider Net (96px x 96px) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 96 96"
          className="spider-net-motion pointer-events-none absolute top-0 right-0 w-24 h-24 opacity-45 transition-colors duration-500 z-20"
          style={{ color: currentStage.accentHex }}
        >
          <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round">
            <line x1="96" y1="0" x2="4" y2="0" />
            <line x1="96" y1="0" x2="4" y2="38" />
            <line x1="96" y1="0" x2="18" y2="72" />
            <line x1="96" y1="0" x2="54" y2="92" />
            <line x1="96" y1="0" x2="96" y2="92" />

            <path d="M 72 0 Q 72 24 96 24" />
            <path d="M 48 0 Q 48 48 96 48" />
            <path d="M 24 0 Q 24 72 96 72" />
            <path d="M 6 0 Q 6 90 96 90" />
          </g>
        </svg>

        {/* Edge-Converging Header */}
        <header className="space-y-4 overflow-hidden pr-16 sm:pr-24">
          <div
            className={`transition-all duration-700 ease-out ${
              headerReady ? 'translate-x-0 opacity-100' : '-translate-x-8 opacity-0'
            }`}
          >
            <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">
              About Comicspell
            </span>
            <h1 className="mt-2 text-4xl md:text-5xl font-black text-white tracking-tight">
              Where Fandoms Collide
            </h1>
          </div>

          <p
            className={`text-lg text-zinc-400 transition-all duration-700 delay-150 ease-out ${
              headerReady ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
            }`}
          >
            Comicspell is a pop-culture publishing space built for readers who love anime
            breakdowns, manga theories, comic and multiverse lore, and K-Drama storytelling.
          </p>
        </header>

        {/* Interactive Power Meter Section */}
        <section className="relative overflow-hidden bg-zinc-900/80 backdrop-blur-md border border-zinc-800 p-8 rounded-3xl space-y-6">
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#b5ff42] bg-[#b5ff42]/10 px-3 py-1 rounded-full">
              Power Meter ({clickCount}/5 Stages)
            </span>
            <h2 className="text-2xl font-bold text-white">Test Your Fandom Energy</h2>
            <p className="text-xs text-zinc-400">
              Click up to 5 times to shift the stage lighting across five energy tiers.
            </p>
          </div>

          <div className="bg-zinc-950/90 border border-zinc-800 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                {currentStage.label}
              </span>
              <div
                className={`text-3xl font-black tracking-wider tabular-nums transition-colors duration-500 ${
                  clickCount === 5 ? 'text-[#b5ff42]' : 'text-white'
                }`}
              >
                {powerLevel.toLocaleString()}
              </div>
              <p className="text-xs text-zinc-300 font-medium transition-all duration-300">
                {currentStage.msg}
              </p>
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              {clickCount < 5 ? (
                <button
                  type="button"
                  onClick={handlePowerUp}
                  className="flex-1 sm:flex-none bg-[#b5ff42] text-black font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-[#c3ff66] transition cursor-pointer active:scale-95 shadow-lg"
                >
                  Power Up! ({clickCount}/5)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetPower}
                  className="flex-1 sm:flex-none bg-zinc-900 border border-zinc-700 text-zinc-200 font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-xl hover:border-[#b5ff42]/50 hover:text-white transition cursor-pointer"
                >
                  Reset Energy
                </button>
              )}
            </div>
          </div>

          {/* Clean Stage Progress Bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800 relative z-10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${currentStage.barClass}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </section>

        {/* Origin Story */}
        <section className="space-y-4 border-t border-zinc-900 pt-8">
          <h2 className="text-2xl font-bold text-white">Our Origin Story</h2>
          <p className="leading-relaxed">
            Comicspell started from late-night conversations about weekly manga chapters, shared
            cinematic timelines, and the small visual details that make serialized fiction
            memorable. Too often, online coverage repeats surface-level summaries without explaining
            why a scene matters or how a story arc connects to earlier moments.
          </p>
          <p className="leading-relaxed text-zinc-400">
            Our goal is to publish clear, engaging articles that respect the reader&apos;s time
            while celebrating the excitement of discovery. Whether you are catching up on a long-running
            series, comparing comic adaptations, or exploring a new K-Drama release, we aim to give
            you thoughtful perspective and an easy place to share your own takes.
          </p>
        </section>

        {/* What We Focus On — Directional Card Convergence */}
        <section
          ref={cardsSectionRef}
          className="space-y-4 border-t border-zinc-900 pt-8 overflow-hidden"
        >
          <h2 className="text-2xl font-bold text-white">What We Cover</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {COVERAGE_CARDS.map((card) => (
              <div
                key={card.id}
                style={{ transitionDelay: cardsVisible ? `${card.delayMs}ms` : '0ms' }}
                className={`bg-zinc-900/60 border border-zinc-800 p-6 rounded-2xl space-y-2 transition-all duration-700 ease-out hover:border-[#b5ff42]/40 ${
                  cardsVisible
                    ? 'translate-x-0 translate-y-0 opacity-100'
                    : `${getCardOffsetClass(card.direction)} opacity-0`
                }`}
              >
                <h3 className="text-white font-bold text-base">{card.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{card.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How We Connect & Grow Together */}
        <section className="space-y-4 border-t border-zinc-900 pt-8">
          <h2 className="text-2xl font-bold text-white">How We Connect &amp; Grow Together</h2>
          <p className="leading-relaxed">
            Comicspell is built around active two-way conversation rather than one-sided reading.
            Every article is a starting point for debate, prediction, and shared excitement—whether
            you want to compare power levels, unpack a cliffhanger ending, or highlight an underrated
            character moment.
          </p>
          <p className="leading-relaxed text-zinc-400">
            On the platform, you can visit{' '}
            <Link
              href="/user-profile"
              className="text-[#b5ff42] hover:underline font-medium"
            >
              reader and creator profiles
            </Link>{' '}
            to customize your bio and fandom badge, follow authors whose breakdowns you enjoy,
            bookmark articles to read later, and join discussions in the comments. Writers and fans
            with strong ideas can also submit articles for review and build their own reading
            audience and creator progress over time.
          </p>
          <p className="leading-relaxed text-zinc-400">
            We care about keeping discussions constructive, respectful, and focused on the stories
            and craft behind them. As Comicspell evolves, we continue improving profile features,
            content discovery, and community tools so every member can connect easily and find
            people who match their energy.
          </p>
        </section>

        {/* Contact & Location */}
        <section className="space-y-4 border-t border-zinc-900 pt-8">
          <h2 className="text-2xl font-bold text-white">Contact &amp; Location</h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Have a question, feedback, or an article pitch? Reach out directly using the details below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="bg-zinc-900/60 border border-zinc-800 p-5 rounded-2xl space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#b5ff42]">
                Email
              </span>
              <p className="text-sm font-medium text-white">
                <a
                  href="mailto:contact@comicspell.com"
                  className="hover:text-[#b5ff42] transition-colors"
                >
                  contact@comicspell.com
                </a>
              </p>
            </div>

            <div className="bg-zinc-900/60 border border-zinc-800 p-5 rounded-2xl space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#b5ff42]">
                Base
              </span>
              <p className="text-sm font-medium text-white">Mumbai, India</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}