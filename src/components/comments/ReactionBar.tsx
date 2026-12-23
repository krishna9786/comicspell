'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { vibeOptions } from '@/lib/vibes';

const DEFAULT_VIBE = 'redheart';
const HOVER_OPEN_MS = 250;
const HOVER_CLOSE_MS = 300;
const LONG_PRESS_MS = 350;
const STICKY_HEADER_PX = 140;

type Props = {
  vibes: Record<string, number>;
  selected: string | null;
  /** Called with the reaction picked; picking the current one again removes it. */
  onReact: (vibeKey: string) => void;
};

/**
 * One reaction button: tap for a heart, hover or press and hold for all reactions.
 */
export default function ReactionBar({ vibes, selected, onReact }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wasLongPressRef = useRef(false);

  const current = vibeOptions.find((vibe) => vibe.key === selected);
  const used = vibeOptions
    .filter((vibe) => vibes[vibe.key] > 0)
    .sort((a, b) => vibes[b.key] - vibes[a.key]);
  const total = used.reduce((sum, vibe) => sum + vibes[vibe.key], 0);

  const schedule = (open: boolean, delay: number) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setIsOpen(open), delay);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  // Keep the picker on screen, whatever the comment's indent or scroll position.
  useLayoutEffect(() => {
    const picker = pickerRef.current;
    const button = buttonRef.current;
    if (!isOpen || !picker || !button) return;
    const rect = button.getBoundingClientRect();
    const room = document.documentElement.clientWidth - 8 - rect.left - picker.offsetWidth;
    picker.style.left = `${Math.min(0, room)}px`;
    if (rect.top - picker.offsetHeight - 8 < STICKY_HEADER_PX) {
      picker.style.bottom = 'auto';
      picker.style.top = 'calc(100% + 8px)';
    }
  }, [isOpen]);

  const choose = (vibeKey: string) => {
    clearTimeout(timerRef.current);
    setIsOpen(false);
    onReact(vibeKey);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      setIsOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowUp' && !isOpen) {
      e.preventDefault();
      setIsOpen(true);
      requestAnimationFrame(() => pickerRef.current?.querySelector('button')?.focus());
    } else if (isOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const buttons = [...(pickerRef.current?.querySelectorAll('button') ?? [])];
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (index < 0) return;
      e.preventDefault();
      const step = e.key === 'ArrowRight' ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length].focus();
    }
  };

  return (
    <div className="flex items-center gap-1">
      <div
        ref={rootRef}
        className="relative"
        onKeyDown={handleKeyDown}
        onPointerEnter={(e) => e.pointerType === 'mouse' && schedule(true, HOVER_OPEN_MS)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && schedule(false, HOVER_CLOSE_MS)}
      >
        {isOpen && (
          <div
            ref={pickerRef}
            role="group"
            aria-label="Choose a reaction"
            className="absolute bottom-full left-0 z-20 mb-2 flex origin-bottom-left items-center rounded-full border border-zinc-700 bg-zinc-900 px-1.5 py-1 shadow-2xl shadow-black transition duration-150 starting:translate-y-2 starting:scale-75 starting:opacity-0 motion-reduce:transition-none"
          >
            {vibeOptions.map((vibe) => (
              <button
                key={vibe.key}
                type="button"
                aria-label={vibe.label}
                aria-pressed={vibe.key === selected}
                onClick={() => choose(vibe.key)}
                className={`group relative flex h-10 w-10 cursor-pointer select-none items-center justify-center rounded-full text-2xl outline-none ${
                  vibe.key === selected ? 'bg-[#b5ff42]/20' : ''
                }`}
              >
                <span className="transition-transform duration-150 group-hover:-translate-y-1.5 group-hover:scale-135 group-focus-visible:-translate-y-1.5 group-focus-visible:scale-135 motion-reduce:transition-none">
                  {vibe.icon}
                </span>
                <span className="pointer-events-none absolute -top-9 whitespace-nowrap rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {vibe.label}
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          ref={buttonRef}
          type="button"
          aria-label={current ? `Remove your ${current.label} reaction` : 'React with a heart'}
          aria-expanded={isOpen}
          aria-keyshortcuts="ArrowUp"
          onPointerDown={(e) => {
            wasLongPressRef.current = false;
            if (e.pointerType === 'mouse') return;
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
              wasLongPressRef.current = true;
              setIsOpen(true);
            }, LONG_PRESS_MS);
          }}
          onPointerUp={(e) => e.pointerType !== 'mouse' && clearTimeout(timerRef.current)}
          onPointerCancel={() => clearTimeout(timerRef.current)}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => {
            // Letting go after a long press is not a tap.
            if (wasLongPressRef.current) {
              wasLongPressRef.current = false;
              return;
            }
            choose(selected ?? DEFAULT_VIBE);
          }}
          className={`flex min-h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition [-webkit-touch-callout:none] hover:bg-zinc-800/80 ${
            current ? 'text-[#b5ff42]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span className="text-base leading-none">{current?.icon ?? '🤍'}</span>
          {current?.label ?? 'React'}
        </button>
      </div>

      {total > 0 && (
        <div
          title={used.map((vibe) => `${vibe.icon} ${vibe.label}: ${vibes[vibe.key]}`).join('\n')}
          aria-label={`${total} ${total === 1 ? 'reaction' : 'reactions'}`}
          role="img"
          className="mr-2 flex shrink-0 items-center gap-1.5 text-xs font-semibold text-zinc-400"
        >
          <span className="flex -space-x-1.5">
            {used.slice(0, 3).map((vibe) => (
              <span
                key={vibe.key}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-xs ring-2 ring-[#0a0a0a]"
              >
                {vibe.icon}
              </span>
            ))}
          </span>
          {total}
        </div>
      )}
    </div>
  );
}
