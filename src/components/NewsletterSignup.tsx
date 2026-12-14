'use client';

import React, { useState } from 'react';

const TOPICS = [
  'Marvel',
  'DC Comics',
  'Anime',
  'Movies/Series',
  'K-Drama',
] as const;

type Topic = (typeof TOPICS)[number];

export default function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<Topic[]>(['Marvel']);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [confirmedTopics, setConfirmedTopics] = useState<string[]>([]);

  function toggleTopic(topic: Topic) {
    if (status === 'error') setStatus('idle');
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          topics: selectedTopics,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatus('error');
        setFeedback(data.error || 'Something went wrong. Please try again.');
        return;
      }

      setConfirmedEmail(data.email);
      setConfirmedTopics(data.topics || selectedTopics);
      setFeedback(
        data.message || 'You’re on the list! Check your inbox for your welcome note.'
      );
      setStatus('success');
      setEmail('');
    } catch {
      setStatus('error');
      setFeedback('Network error while subscribing. Please try again.');
    }
  }

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/90 p-6 sm:p-8 text-white shadow-2xl"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl transition-transform duration-700"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
      />

      <div className="relative z-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs font-semibold tracking-wider uppercase text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
          Comicspell Dispatch
        </span>

        <h2
          id="newsletter-heading"
          className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white"
        >
          Get the best stories before the scroll ends.
        </h2>

        <p className="mt-2 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
          Curated recaps, deep dives, and standout picks across comics, animation,
          and screen culture—sent straight to your inbox without the noise.
        </p>

        {status === 'success' ? (
          <div
            role="status"
            className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-950/35 p-5 sm:p-6 transition-all duration-500 animate-[fadeIn_0.35s_ease-out]"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/40 animate-[scaleIn_0.3s_ease-out]">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>

              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white">
                  Subscription confirmed
                </h3>
                <p className="mt-1 text-sm text-emerald-100/90">
                  {feedback}{' '}
                  <span className="font-medium text-white">({confirmedEmail})</span>
                </p>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  {confirmedTopics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-0.5 text-xs font-medium text-emerald-200"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="mt-4 inline-flex items-center text-xs font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer"
                >
                  Update preferences or add another email
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Choose your topics
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TOPICS.map((topic) => {
                  const active = selectedTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      aria-pressed={active}
                      className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm ring-1 ring-white'
                          : 'bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {active ? `✓ ${topic}` : topic}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  if (status === 'error') setStatus('idle');
                  setEmail(e.target.value);
                }}
                placeholder="you@example.com"
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:bg-white/10 focus:outline-none transition-colors"
              />

              <button
                type="submit"
                disabled={status === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-all duration-200 active:scale-[0.98] cursor-pointer"
              >
                {status === 'loading' ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-slate-950/30 border-t-slate-950 animate-spin" />
                    Subscribing...
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>

            {status === 'error' && feedback && (
              <p
                role="alert"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs sm:text-sm text-rose-200"
              >
                {feedback}
              </p>
            )}

            <p className="text-xs text-slate-400">
              No spam. Only the updates you pick—unsubscribe or change topics anytime.
            </p>
          </form>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </section>
  );
}