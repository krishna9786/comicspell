'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, useUser } from '@clerk/nextjs';
import CommentThread, { type ThreadContext } from './CommentThread';
import Composer from './Composer';
import type { ApiComment } from './types';

const SORTS = [
  { key: 'top', label: 'Top' },
  { key: 'new', label: 'New' },
  { key: 'old', label: 'Old' },
] as const;
type Sort = (typeof SORTS)[number]['key'];

function scoreOf(comment: ApiComment) {
  return Object.values(comment.vibes).reduce((sum, count) => sum + count, 0);
}

function scoresOf(comments: ApiComment[]) {
  return new Map(comments.map((comment) => [comment.id, scoreOf(comment)]));
}

export default function CommentSection({
  slug,
  onCountChange,
}: {
  slug: string;
  onCountChange: (count: number) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const signInHref = `/sign-in?redirect_url=${encodeURIComponent(pathname || `/posts/${slug}`)}`;
  const apiUrl = `/api/posts/${encodeURIComponent(slug)}/comments`;

  const [comments, setComments] = useState<ApiComment[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [sort, setSort] = useState<Sort>('top');
  // Taken when the list loads or is sorted, so reacting doesn't move comments around.
  const [scores, setScores] = useState(new Map<number, number>());
  const [typedHandle, setHandle] = useState<string | null>(null);
  const handle = typedHandle ?? (user?.username || user?.firstName || user?.fullName || '');
  const pendingReactionsRef = useRef(new Set<number>());

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(apiUrl, { cache: 'no-store', signal });
        if (!res.ok) throw new Error(`Loading comments failed with status ${res.status}`);
        const list: ApiComment[] = await res.json();
        setComments(list);
        setScores(scoresOf(list));
        setStatus('ready');
      } catch (err) {
        if (signal?.aborted) return;
        console.error('Failed to load comments:', err);
        setStatus('failed');
      }
    },
    [apiUrl],
  );

  useEffect(() => {
    const controller = new AbortController();
    void (async () => load(controller.signal))();
    return () => controller.abort();
  }, [load]);

  useEffect(() => onCountChange(comments.length), [comments.length, onCountChange]);

  const childrenByParent = useMemo(() => {
    const byDate = (a: ApiComment, b: ApiComment) =>
      Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id;
    const compare = {
      new: byDate,
      old: (a: ApiComment, b: ApiComment) => byDate(b, a),
      // Comments posted since have no score yet, and go first so their author sees them.
      top: (a: ApiComment, b: ApiComment) => {
        const scoreA = scores.get(a.id) ?? Infinity;
        const scoreB = scores.get(b.id) ?? Infinity;
        return scoreA === scoreB ? byDate(a, b) : scoreB - scoreA;
      },
    }[sort];
    const groups = new Map<number | null, ApiComment[]>();
    for (const comment of [...comments].sort(compare)) {
      const group = groups.get(comment.parent_id);
      if (group) group.push(comment);
      else groups.set(comment.parent_id, [comment]);
    }
    return groups;
  }, [comments, scores, sort]);

  const canParticipate = () => {
    if (!isLoaded) return false;
    if (!isSignedIn) router.push(signInHref);
    return Boolean(isSignedIn);
  };

  const post = async (body: string, target?: ApiComment) => {
    if (!canParticipate()) return false;
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: handle.trim(),
          body,
          reply_to_id: target?.id ?? null,
        }),
      });
      if (!res.ok) throw new Error(`Posting failed with status ${res.status}`);
      const saved = await res.json();
      const comment: ApiComment = {
        ...saved,
        parent_id: target?.id ?? null,
        reply_to_name: target?.author_name ?? null,
        vibes: {},
        user_vibe: null,
      };
      setComments((prev) => [comment, ...prev]);
      return true;
    } catch (err) {
      console.error('Failed to post comment:', err);
      return false;
    }
  };

  const react = async (target: ApiComment, vibeKey: string) => {
    if (!canParticipate() || pendingReactionsRef.current.has(target.id)) return;
    pendingReactionsRef.current.add(target.id);

    const setReaction = (vibes: Record<string, number>, user_vibe: string | null) =>
      setComments((prev) => prev.map((c) => (c.id === target.id ? { ...c, vibes, user_vibe } : c)));

    const previous = target.user_vibe;
    const next = previous === vibeKey ? null : vibeKey;
    const vibes = { ...target.vibes };
    if (previous) vibes[previous] = Math.max(0, (vibes[previous] || 0) - 1);
    if (next) vibes[next] = (vibes[next] || 0) + 1;
    setReaction(vibes, next);

    try {
      const res = await fetch(`${apiUrl}/${target.id}/reaction`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction: next }),
      });
      if (!res.ok) throw new Error(`Reaction failed with status ${res.status}`);
      const saved = await res.json();
      setReaction(saved.vibes, saved.user_vibe);
    } catch (err) {
      console.error('Failed to save reaction:', err);
      setReaction(target.vibes, previous);
    } finally {
      pendingReactionsRef.current.delete(target.id);
    }
  };

  const context: ThreadContext = {
    childrenOf: (id) => childrenByParent.get(id) ?? [],
    handle,
    onHandleChange: setHandle,
    canParticipate,
    onReact: react,
    onReply: (target, body) => post(body, target),
  };
  const threads = childrenByParent.get(null) ?? [];

  return (
    <section
      aria-label="Comments"
      className="space-y-5 rounded-3xl border border-zinc-900 bg-black p-4 shadow-2xl sm:p-8 md:p-12"
    >
      <h3 className="flex items-center gap-2 text-xl font-bold tracking-wide text-white">
        🌌 Multiverse Fandom Hub
        <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-zinc-400">
          {comments.length}
        </span>
      </h3>

      {isLoaded && !isSignedIn ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#0a0a0a] p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">Sign in to join the discussion</p>
            <p className="text-xs text-zinc-400">
              Log in to post theories, reply to comments, and react.
            </p>
          </div>
          <Link
            href={signInHref}
            className="shrink-0 rounded-full bg-[#b5ff42] px-5 py-2.5 text-center text-xs font-bold text-black transition hover:bg-[#a3ef2e]"
          >
            Log in to comment
          </Link>
        </div>
      ) : (
        <Composer
          handle={handle}
          onHandleChange={setHandle}
          placeholder="Drop your theory or thoughts here..."
          submitLabel="Comment"
          onSubmit={(body) => post(body)}
        />
      )}

      {comments.length > 1 && (
        <div role="group" aria-label="Sort comments" className="flex items-center gap-1 text-xs">
          <span className="mr-1 text-zinc-500">Sort by</span>
          {SORTS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={sort === key}
              onClick={() => {
                setScores(scoresOf(comments));
                setSort(key);
              }}
              className={`min-h-8 cursor-pointer rounded-full px-3 font-semibold transition ${
                sort === key ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {status === 'loading' && <p className="text-xs text-zinc-500">Loading discussion...</p>}
      {status === 'failed' && (
        <p className="text-xs text-zinc-400">
          Comments didn&apos;t load.{' '}
          <button
            type="button"
            onClick={() => {
              setStatus('loading');
              void load();
            }}
            className="cursor-pointer font-semibold text-[#b5ff42] hover:underline"
          >
            Try again
          </button>
        </p>
      )}
      {status === 'ready' && threads.length === 0 && (
        <p className="text-xs text-zinc-500">
          No theories yet. Be the first to start the discussion!
        </p>
      )}

      <div className="space-y-2">
        {threads.map((comment) => (
          <CommentThread key={comment.id} comment={comment} context={context} />
        ))}
      </div>
    </section>
  );
}
