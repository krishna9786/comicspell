'use client';

import { useEffect, useRef, useState } from 'react';
import { SHARE_TARGETS } from '@/lib/share-targets';

interface ShareProps {
  url: string;
  title: string;
}

const ROUND_BUTTON =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b5ff42]';

function CopyLinkButton({ url }: { url: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = setTimeout(() => setStatus('idle'), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch (error) {
      console.error('Failed to copy the link:', error);
      setStatus('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy link"
        title="Copy link"
        className={`${ROUND_BUTTON} ${
          status === 'copied'
            ? 'border-[#b5ff42] bg-[#b5ff42] text-black'
            : 'border-zinc-800 bg-zinc-900 text-white hover:border-[#b5ff42] hover:bg-[#b5ff42] hover:text-black'
        }`}
      >
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {status === 'copied' ? (
            <path d="M5 13l4 4L19 7" />
          ) : (
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          )}
        </svg>
      </button>
      <span role="status" className={status === 'idle' ? 'sr-only' : 'min-w-0 text-xs text-zinc-300'}>
        {status === 'copied' && 'Link copied'}
        {status === 'failed' && (
          <>
            Copy this link: <span className="select-all break-all text-white">{url}</span>
          </>
        )}
      </span>
    </>
  );
}

function ShareLinks({ url, title }: ShareProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {SHARE_TARGETS.map(({ name, href, icon }) => (
        <a
          key={name}
          href={href(url, title)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${name}`}
          title={`Share on ${name}`}
          className={`${ROUND_BUTTON} border-zinc-800 bg-zinc-900 text-white hover:border-[#b5ff42] hover:bg-[#b5ff42] hover:text-black`}
        >
          <svg aria-hidden="true" className="h-4 w-4 fill-current" viewBox="0 0 24 24">
            <path d={icon} />
          </svg>
        </a>
      ))}
      <CopyLinkButton url={url} />
    </div>
  );
}

/**
 * The Share button beside Save. Phones and tablets open their own share sheet, which
 * has every app the reader uses; other devices open a small menu. The menu hangs from
 * the nearest positioned parent, so that it stays on screen wherever the button wraps to.
 */
export function ShareMenu({ url, title }: ShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const share = async () => {
    const hasShareSheet =
      typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (!hasShareSheet) {
      setIsOpen((open) => !open);
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch (error) {
      // Closing the sheet without sharing is not a problem.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.error('Failed to open the share sheet:', error);
      setIsOpen(true);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={share}
        aria-expanded={isOpen}
        className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border transition cursor-pointer ${
          isOpen
            ? 'bg-[#b5ff42]/10 border-[#b5ff42]/50 text-[#b5ff42]'
            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200'
        }`}
      >
        <span aria-hidden="true">🔗</span>
        <span className="font-semibold text-xs">Share</span>
      </button>
      {isOpen && (
        <div
          ref={menuRef}
          role="group"
          aria-label="Share this article"
          className="absolute left-0 top-full z-30 mt-2 w-max max-w-full rounded-2xl border border-zinc-700 bg-zinc-950 p-3 shadow-2xl shadow-black sm:left-auto sm:right-0"
        >
          <ShareLinks url={url} title={title} />
        </div>
      )}
    </>
  );
}

/** The share links at the end of an article. */
export function ShareRow({ url, title }: ShareProps) {
  return (
    <section aria-label="Share this article" className="space-y-3 border-t border-zinc-800 pt-6">
      <h2 className="text-sm font-bold text-white">Enjoyed this? Share it with a fellow fan.</h2>
      <ShareLinks url={url} title={title} />
    </section>
  );
}
