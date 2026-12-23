'use client';

import { useState } from 'react';

type Props = {
  handle: string;
  onHandleChange: (handle: string) => void;
  /** Resolves to false when saving failed, so the text is kept. */
  onSubmit: (body: string) => Promise<boolean>;
  /** Given for replies, which open ready to type and can be dismissed. */
  onCancel?: () => void;
  placeholder: string;
  submitLabel: string;
};

export default function Composer({
  handle,
  onHandleChange,
  onSubmit,
  onCancel,
  placeholder,
  submitLabel,
}: Props) {
  const [body, setBody] = useState('');
  const [isExpanded, setIsExpanded] = useState(Boolean(onCancel));
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending || !body.trim() || !handle.trim()) return;
    setIsSending(true);
    setHasFailed(false);
    const saved = await onSubmit(body.trim());
    setIsSending(false);
    if (saved) {
      setBody('');
      setIsExpanded(false);
    } else {
      setHasFailed(true);
    }
  };

  const cancel = () => {
    setBody('');
    setHasFailed(false);
    setIsExpanded(false);
    onCancel?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-800 bg-[#0a0a0a] transition focus-within:border-zinc-600"
    >
      <textarea
        aria-label={placeholder}
        placeholder={placeholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onFocus={() => setIsExpanded(true)}
        autoFocus={Boolean(onCancel)}
        rows={isExpanded ? 3 : 1}
        maxLength={5000}
        required
        className="block w-full resize-none bg-transparent px-4 py-3 text-base text-white placeholder-zinc-500 outline-none sm:text-sm"
      />
      {isExpanded && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
          <label className="flex min-w-0 items-center gap-2 text-xs text-zinc-500">
            as
            <input
              type="text"
              placeholder="Your handle"
              value={handle}
              onChange={(e) => onHandleChange(e.target.value)}
              maxLength={80}
              required
              className="w-36 rounded-full border border-zinc-800 bg-black px-3 py-1.5 text-base text-white placeholder-zinc-600 outline-none focus:border-[#b5ff42]/60 sm:text-xs"
            />
          </label>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={cancel}
              className="min-h-9 cursor-pointer rounded-full px-4 text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="min-h-9 cursor-pointer rounded-full bg-[#b5ff42] px-4 text-xs font-bold text-black transition hover:bg-[#a3ef2e] disabled:opacity-50"
            >
              {submitLabel}
            </button>
          </div>
        </div>
      )}
      {hasFailed && (
        <p role="alert" className="px-4 pb-3 text-xs text-red-400">
          That didn&apos;t post. Please try again.
        </p>
      )}
    </form>
  );
}
