'use client';

import { useRef, useState, useTransition } from 'react';
import {
  previewIssue,
  sendIssue,
  sendTestIssue,
  type IssueDraft,
} from '@/app/admin/comicspell-secret-admin-9x7q/newsletter-actions';
import { NEWSLETTER_TOPICS } from '@/lib/newsletter-topics';

export type ArticleOption = { id: number; title: string; category: string | null };

const EMPTY: IssueDraft = { subject: '', message: '', topics: [], articleIds: [] };
const PRIMARY =
  'px-4 py-2 text-xs font-bold rounded-xl bg-[#b5ff42] text-black hover:opacity-90 disabled:opacity-50 transition cursor-pointer';
const SECONDARY =
  'px-4 py-2 text-xs font-bold rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700 disabled:opacity-50 transition cursor-pointer';
const FIELD =
  'w-full bg-[#141414] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#b5ff42]';

const people = (n: number) => `${n} ${n === 1 ? 'subscriber' : 'subscribers'}`;

type Notice = { text: string; bad?: boolean };

export default function NewsletterComposer({ articles }: { articles: ArticleOption[] }) {
  const [draft, setDraft] = useState(EMPTY);
  const [preview, setPreview] = useState<{ html: string; readers: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Once sending starts the issue is fixed: some readers may already have it.
  const [stage, setStage] = useState<'writing' | 'unfinished' | 'sent'>('writing');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const sendKey = useRef<string | null>(null);

  function change(part: Partial<IssueDraft>) {
    setDraft((d) => ({ ...d, ...part }));
    setPreview(null);
    setConfirming(false);
    setNotice(null);
  }

  function toggle<T>(list: T[], item: T) {
    return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
  }

  function run(work: () => Promise<void>, failure: string) {
    setNotice(null);
    startTransition(async () => {
      try {
        await work();
      } catch (error) {
        console.error(error);
        setNotice({ text: failure, bad: true });
      }
    });
  }

  const showPreview = () =>
    run(async () => {
      const result = await previewIssue(draft);
      if (result.error !== undefined) setNotice({ text: result.error, bad: true });
      else setPreview(result);
    }, 'The preview did not load. Please try again.');

  const test = () =>
    run(async () => {
      const result = await sendTestIssue(draft);
      setNotice(
        result.error ? { text: result.error, bad: true } : { text: `Test sent to ${result.to}.` }
      );
    }, 'The test was not sent. Please try again.');

  const send = () => {
    sendKey.current ??= crypto.randomUUID();
    const key = sendKey.current;
    setConfirming(false);
    setStage('unfinished');
    run(async () => {
      const { sent, left, error } = await sendIssue(key, draft);
      if (left === 0 && !error) {
        setStage('sent');
        setNotice({ text: `Sent to ${people(sent)}.` });
      } else {
        setNotice({
          text: `${error ?? 'There was not enough time to send them all.'} Sent to ${people(sent)}, ${left} still waiting.`,
          bad: true,
        });
      }
    }, 'The connection was lost, so some emails may not be sent yet.');
  };

  function startOver() {
    sendKey.current = null;
    setDraft(EMPTY);
    setPreview(null);
    setNotice(null);
    setStage('writing');
  }

  const locked = stage !== 'writing';

  return (
    <div className="space-y-6">
      <fieldset disabled={locked || pending} className="space-y-5 disabled:opacity-60">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-zinc-300">Subject</span>
          <input
            className={FIELD}
            maxLength={150}
            value={draft.subject}
            onChange={(e) => change({ subject: e.target.value })}
            placeholder="What the email is called in the inbox"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-zinc-300">Message</span>
          <textarea
            className={`${FIELD} min-h-48`}
            maxLength={20000}
            value={draft.message}
            onChange={(e) => change({ message: e.target.value })}
            placeholder="Leave an empty line between paragraphs. Web addresses become links."
          />
        </label>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-zinc-300">Send to subscribers of</p>
          <div className="flex flex-wrap gap-2">
            {NEWSLETTER_TOPICS.map((topic) => {
              const active = draft.topics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={active}
                  onClick={() => change({ topics: toggle(draft.topics, topic) })}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#b5ff42] border-[#b5ff42] text-black'
                      : 'bg-[#141414] border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-zinc-300">Articles to include (optional)</p>
          <div className="max-h-56 overflow-y-auto bg-[#141414] border border-zinc-800 rounded-xl divide-y divide-zinc-800/70">
            {articles.length === 0 && (
              <p className="p-3 text-xs text-zinc-500">No published articles yet.</p>
            )}
            {articles.map((article) => (
              <label
                key={article.id}
                className="flex items-center gap-3 px-3.5 py-2.5 text-xs text-zinc-200 cursor-pointer hover:bg-zinc-900"
              >
                <input
                  type="checkbox"
                  className="accent-[#b5ff42]"
                  checked={draft.articleIds.includes(article.id)}
                  onChange={() => change({ articleIds: toggle(draft.articleIds, article.id) })}
                />
                <span className="flex-1">{article.title}</span>
                <span className="text-zinc-500">{article.category}</span>
              </label>
            ))}
          </div>
        </div>

        {!preview && (
          <button type="button" onClick={showPreview} className={PRIMARY}>
            {pending ? 'Loading…' : 'Preview'}
          </button>
        )}
      </fieldset>

      {preview && (
        <div className="space-y-4">
          <iframe
            title="Preview of the email"
            sandbox=""
            srcDoc={preview.html}
            className="w-full h-[560px] bg-black border border-zinc-800 rounded-xl"
          />
          {stage === 'writing' && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={pending} onClick={test} className={SECONDARY}>
                Send a test to me
              </button>
              {confirming ? (
                <>
                  <span className="text-xs text-zinc-300">
                    Send to {people(preview.readers)} now? This can&apos;t be undone.
                  </span>
                  <button type="button" disabled={pending} onClick={send} className={PRIMARY}>
                    Yes, send it
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirming(false)}
                    className={SECONDARY}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={pending || preview.readers === 0}
                  onClick={() => setConfirming(true)}
                  className={PRIMARY}
                >
                  {preview.readers === 0
                    ? 'No subscribers for these topics yet'
                    : `Send to ${people(preview.readers)}`}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {pending && locked && <p className="text-xs text-zinc-400">Sending… keep this page open.</p>}
      {notice && (
        <p
          role={notice.bad ? 'alert' : 'status'}
          className={`text-sm ${notice.bad ? 'text-red-400' : 'text-[#b5ff42]'}`}
        >
          {notice.text}
        </p>
      )}
      {!pending && stage === 'unfinished' && (
        <button type="button" onClick={send} className={PRIMARY}>
          Continue sending (nobody gets it twice)
        </button>
      )}
      {stage === 'sent' && (
        <button type="button" onClick={startOver} className={SECONDARY}>
          Write another issue
        </button>
      )}
    </div>
  );
}
