// src/app/admin/comicspell-secret-admin-9x7q/page.tsx
import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import ContinueIssueButton from '@/components/admin/ContinueIssueButton';
import RefreshWhile from '@/components/RefreshWhile';
import CoverNote from '@/components/admin/CoverNote';
import ReviewPanel from '@/components/admin/ReviewPanel';
import { getAdmin } from '@/lib/admin';
import { query } from '@/lib/db';
import { isReviewOn } from '@/lib/article-review';
import { IS_WRITER_DRAFT, NEEDS_CHANGES } from '@/lib/drafts';
import { LATEST_REVIEW, type Review } from '@/lib/review-status';
import type { Post } from '@/lib/types';
import { checkArticle, savePost, updateStatus } from './actions';

// The editor is large, so only the Write tab loads it.
const WriteForUsClient = dynamic(() => import('@/components/WriteForUsClient'));

const NewsletterComposer = dynamic(() => import('@/components/admin/NewsletterComposer'));

// Sending an issue to the whole list and checking an article take a while.
export const maxDuration = 300;

const PAGE_SIZE = 50;

const FILTERS: Record<string, string> = {
  pending: `WHERE LOWER(status) IS DISTINCT FROM 'published' AND NOT ${IS_WRITER_DRAFT}`,
  published: "WHERE LOWER(status) = 'published'",
  all: '',
};

type SearchParams = { tab?: string; editId?: string; page?: string };

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const admin = await getAdmin();
  if (!admin) redirect('/');

  const { tab, editId, page: pageParam } = await searchParams;
  const activeTab =
    tab === 'write' || tab === 'newsletter' || (tab && tab in FILTERS) ? tab : 'pending';
  const page = Math.max(1, parseInt(pageParam ?? '', 10) || 1);
  const isEditing = activeTab === 'write' && /^\d+$/.test(editId ?? '');

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-white overflow-hidden font-sans">
      {/* Left Sidebar Navigation */}
      <aside className="w-60 bg-[#0e0e0e] border-r border-zinc-900/80 p-4 flex flex-col justify-between space-y-4 shrink-0 overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-center space-x-3 pb-3 border-b border-zinc-800/80">
            <div className="w-8 h-8 rounded-full bg-[#b5ff42]/15 border border-[#b5ff42]/50 flex items-center justify-center text-[#b5ff42] font-bold text-xs">
              CS
            </div>
            <div>
              <p className="font-bold text-xs text-white">Owner Admin</p>
              <p className="text-[10px] text-[#b5ff42] font-mono">full access</p>
            </div>
          </div>

          <nav className="space-y-1 text-xs font-medium text-zinc-400">
            <Link
              href="?tab=pending"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition ${
                activeTab === 'pending'
                  ? 'bg-[#b5ff42]/10 text-[#b5ff42] border border-[#b5ff42]/20 font-semibold'
                  : 'hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span>⏳</span> Pending Articles
            </Link>
            <Link
              href="?tab=write"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition ${
                activeTab === 'write'
                  ? 'bg-[#b5ff42]/10 text-[#b5ff42] border border-[#b5ff42]/20 font-semibold'
                  : 'hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span>✨</span> {isEditing ? 'Edit Article' : 'Write / Create Article'}
            </Link>
            <Link
              href="?tab=all"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition ${
                activeTab === 'all'
                  ? 'bg-[#b5ff42]/10 text-[#b5ff42] border border-[#b5ff42]/20 font-semibold'
                  : 'hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span>📚</span> All Posts
            </Link>
            <Link
              href="?tab=newsletter"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition ${
                activeTab === 'newsletter'
                  ? 'bg-[#b5ff42]/10 text-[#b5ff42] border border-[#b5ff42]/20 font-semibold'
                  : 'hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span>✉️</span> Newsletter
            </Link>
          </nav>
        </div>

        <div className="pt-3 border-t border-zinc-800/80">
          <div className="bg-[#141414] border border-zinc-800/60 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[#b5ff42] font-bold text-[11px]">
              <span>💡</span> Security Active
            </div>
            <p className="text-[10px] text-zinc-400 leading-relaxed font-mono truncate">
              {admin.email}
            </p>
            <LogoutButton className="text-[11px] font-bold text-red-400 hover:text-red-300 transition cursor-pointer" />
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 p-6 overflow-y-auto flex flex-col justify-between">
        {activeTab === 'write' ? (
          <div className="max-w-5xl mx-auto w-full space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">
                {isEditing ? 'Edit Article & Publish' : 'Create & Publish New Article'}
              </h1>
              {isEditing && (
                <Link href="?tab=write" className="text-xs text-[#b5ff42] hover:underline">
                  + Create New Instead
                </Link>
              )}
            </div>

            <div className="[&_aside]:hidden [&_nav]:hidden bg-[#0d0d0d] border border-zinc-800 rounded-2xl p-6">
              <Suspense key={editId ?? 'new'} fallback={<Loading />}>
                <Editor postId={isEditing ? editId : undefined} />
              </Suspense>
            </div>
          </div>
        ) : activeTab === 'newsletter' ? (
          <div className="max-w-3xl mx-auto w-full space-y-6">
            <h1 className="text-2xl font-bold">Newsletter</h1>
            <Suspense fallback={<Loading />}>
              <Newsletter />
            </Suspense>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto w-full space-y-6">
            <h1 className="text-2xl font-bold capitalize">{activeTab} Articles</h1>
            <Suspense key={`${activeTab}-${page}`} fallback={<Loading />}>
              <PostList tab={activeTab} page={page} />
            </Suspense>
          </div>
        )}
      </main>

      {/* Right Metadata Panel */}
      <aside className="w-64 bg-[#0e0e0e] border-l border-zinc-900/80 p-4 space-y-4 shrink-0 overflow-y-auto hidden xl:block">
        <div className="bg-[#141414] border border-zinc-800/80 rounded-2xl p-3.5 space-y-2">
          <h4 className="text-[10px] font-black tracking-widest text-[#b5ff42] uppercase">Quick Statistics</h4>
          <p className="text-xs text-zinc-400">Total Database Records: {' '}
            <Suspense fallback="…">
              <TotalPosts />
            </Suspense>
          </p>
        </div>
      </aside>
    </div>
  );
}

function Loading() {
  return <p className="p-12 text-center text-sm text-zinc-500">Loading…</p>;
}

const isLive = (post: Post) => post.status?.toLowerCase() === 'published';

type ListedPost = Post & {
  is_writer_draft: boolean;
  needs_changes: boolean;
  review: Review | null;
};

function statusLabel(post: ListedPost) {
  if (isLive(post)) return 'PUBLISHED';
  if (post.is_writer_draft) return 'STILL BEING WRITTEN';
  return post.needs_changes ? 'WAITING FOR THE WRITER' : 'IN REVIEW';
}

async function PostList({ tab, page }: { tab: string; page: number }) {
  const where = FILTERS[tab];
  const [list, count] = await Promise.all([
    query(
      `SELECT id, title, slug, author, category, status, image_url, image_credit,
         ${IS_WRITER_DRAFT} AS is_writer_draft,
         safety_status = '${NEEDS_CHANGES}' AS needs_changes, ${LATEST_REVIEW} AS review
       FROM posts p ${where}
       ORDER BY id DESC LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, (page - 1) * PAGE_SIZE]
    ),
    query(`SELECT COUNT(*)::int AS total FROM posts ${where}`),
  ]);
  const posts: ListedPost[] = list.rows;
  const canCheck = isReviewOn();
  const total: number = count.rows[0].total;

  return (
    <>
      <p className="text-xs text-zinc-400 font-mono">{total} entries found</p>
      <RefreshWhile active={posts.some((post) => post.review?.state === 'running')} />
      {!canCheck && (
        <p className="rounded-xl border border-yellow-400/40 p-4 text-sm text-yellow-400">
          The automatic check is off, because ANTHROPIC_API_KEY is not set. Articles wait here for you.
        </p>
      )}

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="p-12 text-center bg-[#141414] border border-zinc-800 rounded-xl text-zinc-500">
            No articles found in this section.
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="p-5 bg-[#141414] border border-zinc-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg text-white">{post.title}</h3>
                  <p className="text-xs text-zinc-400 font-mono">
                    Slug: /{post.slug} | Author: {post.author} | Category: {post.category} | Status:{' '}
                    <span className={`uppercase font-bold ${isLive(post) ? 'text-[#b5ff42]' : 'text-yellow-400'}`}>
                      {statusLabel(post)}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Link
                    href={`?tab=write&editId=${post.id}`}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    ✏️ Edit Article
                  </Link>

                  {canCheck && !post.is_writer_draft && post.review?.state !== 'running' && (
                    <form action={checkArticle}>
                      <input type="hidden" name="postId" value={post.id} />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl transition cursor-pointer"
                      >
                        {post.review ? 'Check again' : 'Check article'}
                      </button>
                    </form>
                  )}

                  {/* An article still being written is not ready to publish with one click. */}
                  {!post.is_writer_draft && (
                    <form action={updateStatus}>
                      <input type="hidden" name="postId" value={post.id} />
                      <input
                        type="hidden"
                        name="isPublished"
                        value={isLive(post) ? 'false' : 'true'}
                      />
                      <button
                        type="submit"
                        className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                          isLive(post)
                            ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                            : 'bg-[#b5ff42] text-black hover:opacity-90'
                        }`}
                      >
                        {isLive(post) ? 'Move to Draft' : 'Publish Article'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
              {tab === 'pending' && <CoverNote post={post} />}
              {post.review && <ReviewPanel review={post.review} />}
            </div>
          ))
        )}
      </div>
      {total > PAGE_SIZE && (
        <div className="flex justify-between text-xs font-bold text-[#b5ff42]">
          {page > 1 ? <Link href={`?tab=${tab}&page=${page - 1}`}>← Newer</Link> : <span />}
          {page * PAGE_SIZE < total && <Link href={`?tab=${tab}&page=${page + 1}`}>Older →</Link>}
        </div>
      )}
    </>
  );
}

async function Editor({ postId }: { postId?: string }) {
  let post: Post | null = null;
  if (postId) {
    const res = await query(
      `SELECT id, title, short_description, content, category, image_url, image_credit
       FROM posts WHERE id = $1`,
      [postId]
    );
    post = res.rows[0] ?? null;
    if (!post) return <p className="text-sm text-zinc-400">This article no longer exists.</p>;
  }
  return <WriteForUsClient initialPost={post} onSubmitAction={savePost} />;
}

async function Newsletter() {
  const [subscribers, articles, issues] = await Promise.all([
    query('SELECT COUNT(*)::int AS total FROM newsletter_subscribers'),
    query(
      `SELECT id, title, category FROM posts WHERE LOWER(status) = 'published'
       ORDER BY published_on DESC NULLS LAST, id DESC LIMIT 30`
    ),
    query(
      `SELECT i.id, i.subject, i.topics, i.created_at, i.sent_count,
              (SELECT COUNT(*)::int FROM newsletter_deliveries d
               WHERE d.issue_id = i.id AND d.sent_at IS NULL) AS left
       FROM newsletter_issues i ORDER BY i.id DESC LIMIT 20`
    ),
  ]);

  return (
    <>
      <p className="text-xs text-zinc-400 font-mono">
        {subscribers.rows[0].total} subscribers on the list
      </p>
      <NewsletterComposer articles={articles.rows} />

      {issues.rows.length > 0 && (
        <section className="space-y-3 pt-6 border-t border-zinc-800">
          <h2 className="text-lg font-bold">Sent issues</h2>
          {issues.rows.map((issue) => (
            <div
              key={issue.id}
              className="p-4 bg-[#141414] border border-zinc-800 rounded-xl flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h3 className="font-semibold text-white">{issue.subject}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {issue.created_at.toISOString().slice(0, 10)} | {issue.topics.join(', ')} | Sent to{' '}
                  {issue.sent_count}
                </p>
              </div>
              {issue.left > 0 && <ContinueIssueButton issueId={issue.id} left={issue.left} />}
            </div>
          ))}
        </section>
      )}
    </>
  );
}

async function TotalPosts() {
  const res = await query('SELECT COUNT(*)::int AS total FROM posts');
  return <span className="text-white font-mono">{res.rows[0].total}</span>;
}
