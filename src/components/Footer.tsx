// src/components/Footer.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import CookieSettingsButton from '@/components/CookieSettingsButton';
import { SOCIAL_LINKS } from '@/lib/site';

const NEWSLETTER_TOPICS = [
  'Marvel',
  'DC Comics',
  'Anime',
  'Movies/Series',
  'K-Drama',
];

export default function Footer() {
  const [emailInput, setEmailInput] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [subscribedTopics, setSubscribedTopics] = useState<string[]>([]);
  const [subscribedEmail, setSubscribedEmail] = useState('');
  const [welcomeSent, setWelcomeSent] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    // On click, not mousedown: closing the list moves the Join button up, and the
    // press would then miss it.
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const toggleTopic = (topic: string) => {
    setErrorMsg(null);
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = emailInput.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (selectedTopics.length === 0) {
      setErrorMsg('Select at least one category.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          topics: selectedTopics,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Could not subscribe right now.');
        return;
      }

      setSubscribedEmail(data.email || trimmedEmail);
      setSubscribedTopics(data.topics || selectedTopics);
      setWelcomeSent(Boolean(data.welcomeSent));
      setIsSubscribed(true);
      setIsDropdownOpen(false);
      setEmailInput('');
      setSelectedTopics([]);
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dropdownLabel =
    selectedTopics.length === 0
      ? 'Select categories (e.g. Marvel, Anime)'
      : selectedTopics.join(', ');

  return (
    <footer className="bg-black text-zinc-400 border-t border-zinc-900 pt-16 pb-8 px-6 mt-auto">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Column 1: Logo, Socials, & Email (Span 3) */}
          <div className="space-y-6 md:col-span-3">
            <Link
              href="/"
              className="inline-flex flex-col items-center gap-1.5 rounded-xl shadow-[0_0_24px_rgba(181,255,66,0.16)] hover:scale-[1.02] transition cursor-pointer"
            >
              <img
                src="/logo.svg"
                alt="Comicspell"
                className="h-14 w-auto object-contain rounded-lg"
              />
              <span className="text-[#b5ff42] font-extrabold text-[11px] tracking-widest uppercase">
                Comicspell
              </span>
            </Link>

            <div className="flex items-center space-x-3 text-white">
              <a
                href={SOCIAL_LINKS.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X / Twitter"
                className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-full hover:bg-[#b5ff42] hover:text-black hover:border-[#b5ff42] transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-full hover:bg-[#b5ff42] hover:text-black hover:border-[#b5ff42] transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-full hover:bg-[#b5ff42] hover:text-black hover:border-[#b5ff42] transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-full hover:bg-[#b5ff42] hover:text-black hover:border-[#b5ff42] transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>

            <a
              href="mailto:contact@comicspell.com"
              className="inline-block text-sm text-zinc-400 hover:text-[#b5ff42] transition"
            >
              contact@comicspell.com
            </a>
          </div>

          {/* Column 2: Stay Updated with Animated Multi-Select & Confirmation (Span 4) */}
          <div className="relative overflow-clip md:col-span-4 bg-zinc-900/45 border border-zinc-800/90 hover:border-zinc-700/90 transition-colors p-6 rounded-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none -top-16 -right-16 absolute h-36 w-36 rounded-full bg-[#b5ff42]/10 blur-2xl"
            />

            <div className="relative z-10 space-y-4">
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#b5ff42] bg-[#b5ff42]/10 border border-[#b5ff42]/20 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b5ff42] animate-pulse" />
                  Newsletter
                </span>
                <h4 className="text-white font-bold text-lg pt-1">Stay Updated</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Pick what you love to read and get automatic updates, recaps, and picks straight to your inbox.
                </p>
              </div>

              {isSubscribed ? (
                <div
                  role="status"
                  className="bg-[#b5ff42]/10 border border-[#b5ff42]/40 text-zinc-100 text-xs p-4 rounded-xl space-y-3 animate-[footerPopIn_0.3s_ease-out]"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#b5ff42] text-black font-bold text-[11px]">
                      ✓
                    </span>
                    <div className="space-y-1">
                      <p className="font-bold text-[#b5ff42] text-sm">
                        You&apos;re on the Comicspell list!
                      </p>
                      <p className="text-zinc-300 text-[11px] leading-relaxed">
                        Confirmed for <span className="text-white font-medium">{subscribedEmail}</span>.
                        {welcomeSent && ' Watch your inbox for your welcome note.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {subscribedTopics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full bg-zinc-950/90 border border-[#b5ff42]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#b5ff42]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsSubscribed(false)}
                    className="text-[11px] font-medium underline underline-offset-4 text-[#b5ff42] hover:text-white transition cursor-pointer"
                  >
                    Update categories or add another email
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} noValidate className="space-y-2.5">
                  {/* Single-Line Category Multi-Select Dropdown */}
                  <div ref={dropdownRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen((prev) => !prev)}
                      aria-expanded={isDropdownOpen}
                      className={`w-full flex items-center justify-between gap-2 bg-zinc-950 border rounded-xl px-3.5 py-2.5 text-xs transition cursor-pointer ${
                        isDropdownOpen
                          ? 'border-[#b5ff42] text-white ring-1 ring-[#b5ff42]/30'
                          : 'border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <span
                        className={`truncate ${
                          selectedTopics.length > 0 ? 'text-white font-medium' : 'text-zinc-500'
                        }`}
                      >
                        {dropdownLabel}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {selectedTopics.length > 0 && (
                          <span className="bg-[#b5ff42] text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-transform duration-150">
                            {selectedTopics.length}
                          </span>
                        )}
                        <svg
                          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
                            isDropdownOpen ? 'rotate-180 text-[#b5ff42]' : ''
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </button>

                    {isDropdownOpen && (
                      <div className="mt-1.5 bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 space-y-0.5 animate-[footerPopIn_0.18s_ease-out]">
                        {NEWSLETTER_TOPICS.map((topic) => {
                          const active = selectedTopics.includes(topic);
                          return (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => toggleTopic(topic)}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition cursor-pointer ${
                                active
                                  ? 'bg-[#b5ff42]/15 text-[#b5ff42] font-semibold'
                                  : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                              }`}
                            >
                              <span>{topic}</span>
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] transition-colors ${
                                  active
                                    ? 'bg-[#b5ff42] border-[#b5ff42] text-black font-bold'
                                    : 'border-zinc-700'
                                }`}
                              >
                                {active ? '✓' : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      required
                      aria-label="Email address for newsletter"
                      placeholder="Enter your email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#b5ff42] focus:ring-1 focus:ring-[#b5ff42]/30 transition"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-[#b5ff42] text-black font-bold text-xs px-4 py-2.5 rounded-xl hover:brightness-105 disabled:opacity-60 transition cursor-pointer active:scale-[0.98]"
                    >
                      {isSubmitting && (
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                      )}
                      {isSubmitting ? 'Saving...' : 'Join'}
                    </button>
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-[11px] text-rose-400 bg-rose-950/30 border border-rose-500/25 rounded-lg px-2.5 py-1.5 animate-[footerPopIn_0.2s_ease-out]"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <p className="text-[10px] text-zinc-500">
                    No spam. Only your selected topics—update anytime. See our{' '}
                    <a href="/privacy-policy" className="underline hover:text-[#b5ff42]">
                      Privacy Policy
                    </a>
                    .
                  </p>
                </form>
              )}
            </div>

            <style jsx>{`
              @keyframes footerPopIn {
                from {
                  opacity: 0;
                  transform: translateY(6px) scale(0.99);
                }
                to {
                  opacity: 1;
                  transform: translateY(0) scale(1);
                }
              }
            `}</style>
          </div>

          {/* Column 3-5: Company, Careers, Legal Links (Span 5) */}
          <div className="md:col-span-5 grid grid-cols-3 gap-6 md:pl-4">
            {/* Company */}
            <div className="space-y-4">
              <h4 className="text-white font-bold text-lg">Company</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a href="/about" className="hover:text-[#b5ff42] transition">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="/contact" className="hover:text-[#b5ff42] transition">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="/mission" className="hover:text-[#b5ff42] transition">
                    Our Mission &amp; Vision
                  </a>
                </li>
              </ul>
            </div>

            {/* Careers */}
            <div className="space-y-4">
              <h4 className="text-white font-bold text-lg">Careers</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a
                    href="/write-for-us"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#b5ff42] transition"
                  >
                    Write For Us
                  </a>
                </li>
                <li>
                  <Link href="/careers" className="hover:text-[#b5ff42] transition">
                    View All Roles
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-4">
              <h4 className="text-white font-bold text-lg">Legal</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a href="/privacy-policy" className="hover:text-[#b5ff42] transition">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/terms" className="hover:text-[#b5ff42] transition">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="/disclaimer" className="hover:text-[#b5ff42] transition">
                    Disclaimer
                  </a>
                </li>
                <li>
                  <a href="/dmca" className="hover:text-[#b5ff42] transition">
                    DMCA Policy
                  </a>
                </li>
                <li>
                  <a href="/cookies" className="hover:text-[#b5ff42] transition">
                    Cookie Policy
                  </a>
                </li>
                <li>
                  <CookieSettingsButton className="cursor-pointer text-left hover:text-[#b5ff42] transition" />
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar with Back to Top Button */}
        <div className="pt-8 border-t border-zinc-900 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-500 gap-4">
          <p>&copy; {new Date().getFullYear()} Comicspell. All rights reserved.</p>
          <div className="flex items-center space-x-6">
            <a href="/privacy-policy" className="hover:text-zinc-400 transition">
              Privacy
            </a>
            <a href="/terms" className="hover:text-zinc-400 transition">
              Terms
            </a>
            <a href="/sitemap.xml" className="hover:text-zinc-400 transition">
              Sitemap
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              className="ml-4 bg-zinc-900 hover:bg-[#b5ff42] hover:text-black text-zinc-300 px-3 py-1.5 rounded-full border border-zinc-800 transition cursor-pointer font-bold uppercase text-[10px]"
            >
              Top &uarr;
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}