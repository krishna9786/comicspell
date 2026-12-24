import { useEffect, useRef, useState } from 'react';
import { EDITOR_CATEGORIES, findEditorCategory } from '@/lib/editor-categories';
import styles from './write.module.css';

const focusWithoutScroll = (input: HTMLInputElement | null) =>
  input?.focus({ preventScroll: true });

/** The category drop-down. Its list opens straight under the button. */
export default function CategoryPicker({
  value,
  onChange,
  hint,
}: {
  value: string;
  onChange: (category: string) => void;
  hint?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const selected = findEditorCategory(value);
  const wanted = search.trim().toLowerCase();
  const matches = EDITOR_CATEGORIES.filter((c) =>
    `${c.name} ${c.desc}`.toLowerCase().includes(wanted)
  );

  const open = () => {
    setSearch('');
    setHighlighted(Math.max(0, EDITOR_CATEGORIES.findIndex((c) => c.name === value)));
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const pick = (name: string) => {
    onChange(name);
    close();
  };

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const closeOutside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      setIsOpen(false);
    } else if (e.key === 'Enter') {
      // Never submits the article from here.
      e.preventDefault();
      if (matches[highlighted]) pick(matches[highlighted].name);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches.length > 0) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setHighlighted((highlighted + step + matches.length) % matches.length);
    }
  };

  return (
    <div className="space-y-2">
      <p id="category-label" className="text-sm font-bold text-white">
        Content category
      </p>

      <div ref={rootRef} className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-labelledby="category-label category-value"
          onClick={() => (isOpen ? close() : open())}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 border-(--accent) bg-black py-2.5 pl-3 pr-20 text-left transition hover:bg-zinc-900"
        >
          <span aria-hidden="true" className="text-lg">
            {selected?.icon ?? '＋'}
          </span>
          <span id="category-value" className="truncate text-sm font-bold text-white">
            {value || 'Choose a category'}
          </span>
          <span
            aria-hidden="true"
            className={`absolute right-4 text-(--accent) transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          >
            ▾
          </span>
        </button>

        {value && (
          <button
            type="button"
            aria-label="Clear category"
            title="Clear category"
            onClick={() => onChange('')}
            className="absolute right-10 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            ✕
          </button>
        )}

        {isOpen && (
          <div
            ref={menuRef}
            // The margin clears the bar with the save buttons.
            className={`${styles.menu} scroll-mb-24 absolute inset-x-0 top-full z-40 mt-2 rounded-xl border border-zinc-700 bg-[#161616] p-2 shadow-2xl`}
          >
            <input
              type="text"
              ref={focusWithoutScroll}
              role="combobox"
              aria-expanded="true"
              aria-controls="category-options"
              aria-activedescendant={matches[highlighted] && `category-option-${highlighted}`}
              aria-label="Search categories"
              placeholder="Search categories"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setHighlighted(0);
              }}
              onKeyDown={handleKeyDown}
              className="mb-2 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-(--accent) focus:outline-none"
            />
            <ul id="category-options" role="listbox" aria-labelledby="category-label">
              {matches.map((category, i) => (
                <li
                  key={category.name}
                  id={`category-option-${i}`}
                  role="option"
                  aria-selected={category.name === value}
                  onClick={() => pick(category.name)}
                  onMouseMove={() => setHighlighted(i)}
                  className={`${styles.option} flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${
                    i === highlighted ? 'bg-zinc-800' : ''
                  }`}
                  style={{ '--i': i } as React.CSSProperties}
                >
                  <span aria-hidden="true" className="text-lg">
                    {category.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold" style={{ color: category.color }}>
                      {category.name}
                    </span>
                    <span className="block text-xs text-zinc-400">{category.desc}</span>
                  </span>
                  {category.name === value && <span className="text-sm text-white">✓</span>}
                </li>
              ))}
            </ul>
            {matches.length === 0 && (
              <p className="px-3 py-2 text-sm text-zinc-400">No category matches that search.</p>
            )}
          </div>
        )}
      </div>

      {hint && <p className="text-xs text-zinc-400">{hint}</p>}
    </div>
  );
}
