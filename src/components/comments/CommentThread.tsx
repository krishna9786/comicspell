'use client';

import { useState } from 'react';
import Composer from './Composer';
import ReactionBar from './ReactionBar';
import type { ApiComment } from './types';

/** Deeper replies stay in the thread but stop moving right. */
const MAX_INDENT = 4;

export type ThreadContext = {
  childrenOf: (id: number) => ApiComment[];
  handle: string;
  onHandleChange: (handle: string) => void;
  /** False, after sending the reader to sign in, when they can't take part yet. */
  canParticipate: () => boolean;
  onReact: (comment: ApiComment, vibeKey: string) => void;
  onReply: (target: ApiComment, body: string) => Promise<boolean>;
};

function timeAgo(iso: string) {
  const date = new Date(iso);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / (60 * 24))}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function countReplies(id: number, childrenOf: ThreadContext['childrenOf']): number {
  return childrenOf(id).reduce((sum, child) => sum + 1 + countReplies(child.id, childrenOf), 0);
}

export default function CommentThread({
  comment,
  depth = 0,
  context,
}: {
  comment: ApiComment;
  depth?: number;
  context: ThreadContext;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isReplying, setIsReplying] = useState(false);

  const replies = context.childrenOf(comment.id);
  const hiddenCount = isCollapsed ? countReplies(comment.id, context.childrenOf) : 0;
  const avatar =
    comment.avatar_url ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(comment.author_name)}`;

  const thread = replies.map((reply) => (
    <CommentThread key={reply.id} comment={reply} depth={depth + 1} context={context} />
  ));

  return (
    <>
      <article id={`comment-${comment.id}`} className="flex gap-2 pt-4 sm:gap-3">
        <div className="flex w-6 shrink-0 flex-col items-center sm:w-8">
          <img
            src={avatar}
            alt=""
            className="h-6 w-6 rounded-full border border-zinc-800 bg-zinc-900 object-cover sm:h-8 sm:w-8"
          />
          {!isCollapsed && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => setIsCollapsed(true)}
              className="group mt-2 flex w-full flex-1 cursor-pointer justify-center"
            >
              <span className="w-0.5 rounded-full bg-zinc-800 transition group-hover:bg-[#b5ff42]" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <header className="flex min-h-6 items-center gap-2 text-xs sm:min-h-8">
            <span className="truncate font-bold text-white">{comment.author_name}</span>
            <time dateTime={comment.created_at} className="shrink-0 text-zinc-500">
              {timeAgo(comment.created_at)}
            </time>
            <button
              type="button"
              aria-expanded={!isCollapsed}
              aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${comment.author_name}'s thread`}
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="flex min-h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-1.5 text-zinc-500 hover:text-white"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full border border-current leading-none">
                {isCollapsed ? '+' : '−'}
              </span>
              {hiddenCount > 0 && `${hiddenCount} ${hiddenCount === 1 ? 'reply' : 'replies'}`}
            </button>
          </header>

          {!isCollapsed && (
            <>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300 [overflow-wrap:anywhere]">
                {depth > MAX_INDENT && comment.reply_to_name && (
                  <span className="mr-1.5 font-medium text-[#b5ff42]">
                    @{comment.reply_to_name}
                  </span>
                )}
                {comment.body}
              </p>

              <div className="-ml-3 mt-1 flex flex-wrap items-center">
                <ReactionBar
                  vibes={comment.vibes}
                  selected={comment.user_vibe}
                  onReact={(vibeKey) => context.onReact(comment, vibeKey)}
                />
                <button
                  type="button"
                  onClick={() => context.canParticipate() && setIsReplying(!isReplying)}
                  className="min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold text-zinc-400 transition hover:bg-zinc-800/80 hover:text-white"
                >
                  Reply
                </button>
              </div>

              {isReplying && (
                <div className="mt-2">
                  <Composer
                    handle={context.handle}
                    onHandleChange={context.onHandleChange}
                    placeholder={`Reply to ${comment.author_name}`}
                    submitLabel="Reply"
                    onCancel={() => setIsReplying(false)}
                    onSubmit={async (body) => {
                      const saved = await context.onReply(comment, body);
                      if (saved) setIsReplying(false);
                      return saved;
                    }}
                  />
                </div>
              )}

              {depth < MAX_INDENT && <div className="-ml-3 sm:ml-0">{thread}</div>}
            </>
          )}
        </div>
      </article>
      {depth >= MAX_INDENT && !isCollapsed && thread}
    </>
  );
}
