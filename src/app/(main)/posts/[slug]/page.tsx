// src/app/posts/[slug]/page.tsx
'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import React from 'react';
import { COOKIES_ALLOWED } from '@/lib/cookie-consent';
import CommentSection from '@/components/comments/CommentSection';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { categoryHref } from '@/lib/slug';
import type { Post } from '@/lib/types';

const DEFAULT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1635863138275-d9b33297680b?q=80&w=1600&auto=format&fit=crop';

const ENDING_TAG = '#behappy ✌️';

function nameToSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function renderInlineFormatting(text: string) {
  const tokens = text
    .split(/(\[[^\]]+\]\([^\s)]+\)|https?:\/\/[^\s)]+|\*\*[^*]+\*\*|\*[^*]+\*|~[^~]+~)/g)
    .filter(Boolean);

  return tokens.map((part, idx) => {
    const mdLinkMatch = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (mdLinkMatch) {
      return (
        <a
          key={idx}
          href={mdLinkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-orange-400 hover:text-orange-300 underline font-medium"
        >
          {mdLinkMatch[1]}
        </a>
      );
    }

    if (/^https?:\/\/[^\s)]+$/.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-orange-400 hover:text-orange-300 underline font-medium break-all"
        >
          {part}
        </a>
      );
    }

    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (/^\*[^*]+\*$/.test(part)) {
      return (
        <em key={idx} className="italic text-zinc-200">
          {part.slice(1, -1)}
        </em>
      );
    }

    if (/^~[^~]+~$/.test(part)) {
      return (
        <span key={idx} className="underline decoration-[#b5ff42]">
          {part.slice(1, -1)}
        </span>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderArticleBody(rawContent: string) {
  // The editor saves HTML; older articles are plain text.
  if (/<[a-z][\s\S]*>/i.test(rawContent)) {
    return (
      <div
        className="space-y-4 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-white [&_h2]:pt-4 [&_strong]:text-white [&_b]:text-white [&_a]:text-orange-400 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[#b5ff42] [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:rounded-xl [&_img]:max-w-full [&_[data-collage]]:grid [&_[data-collage]]:grid-cols-2 [&_[data-collage]]:gap-3"
        dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(rawContent) }}
      />
    );
  }

  const normalized = /\n*#behappy\s*✌️\s*$/i.test(rawContent.trimEnd())
    ? rawContent.trimEnd()
    : `${rawContent.trimEnd()}\n\n${ENDING_TAG}`;

  return normalized.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-3" />;

    const collageMatch = trimmed.match(/^\[COLLAGE:\s*(.+)\]$/);
    if (collageMatch) {
      const urls = collageMatch[1]
        .split('|')
        .map((u) => u.trim())
        .filter(Boolean)
        .slice(0, 7);

      const gridCols =
        urls.length === 1
          ? 'grid-cols-1'
          : urls.length === 2 || urls.length === 4
          ? 'grid-cols-2'
          : 'grid-cols-2 sm:grid-cols-3';

      return (
        <div
          key={i}
          className="my-5 p-4 rounded-2xl bg-[#141414] border border-zinc-800 space-y-2.5"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
            Collage ({urls.length}/7)
          </p>
          <div className={`grid ${gridCols} gap-3`}>
            {urls.map((src, idx) => (
              <div
                key={idx}
                className="rounded-xl overflow-hidden border border-zinc-800 bg-black aspect-video"
              >
                <img
                  src={src}
                  alt={`Collage item ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (/^#{1,6}\s+/.test(trimmed)) {
      return (
        <h2 key={i} className="text-2xl font-extrabold text-white pt-4 pb-1">
          {renderInlineFormatting(trimmed.replace(/^#{1,6}\s+/, ''))}
        </h2>
      );
    }

    return (
      <p key={i} className="text-zinc-300 leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
  });
}

// Resolves once the tab is on screen; a tab opened in the background waits.
function whenVisible(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (document.visibilityState === 'visible') return resolve();
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', check);
      resolve();
    };
    document.addEventListener('visibilitychange', check, { signal });
  });
}

export default function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = React.use(params);
  const slug = resolvedParams.slug;

  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useAuth();

  const requireLogin = () => {
    if (!isLoaded) return true;
    if (!isSignedIn) {
      const returnUrl = encodeURIComponent(pathname || `/posts/${slug}`);
      router.push(`/sign-in?redirect_url=${returnUrl}`);
      return true;
    }
    return false;
  };

  const [post, setPost] = useState<Post | null>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(true);

  const [views, setViews] = useState<number>(0);
  const [likes, setLikes] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isUpdatingEngagement, setIsUpdatingEngagement] = useState<boolean>(false);
  const [isUpdatingSave, setIsUpdatingSave] = useState<boolean>(false);
  // Set once the reader clicks Save, so a slow page load can't undo what they see.
  const saveClickedRef = useRef(false);

  const [commentsCount, setCommentsCount] = useState(0);

  useEffect(() => {
    let active = true;
    const leaving = new AbortController();

    async function reportView() {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engagement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'view' }),
      });
      if (!res.ok || !active) return;
      const data = await res.json();
      if (typeof data.viewsCount === 'number') setViews(data.viewsCount);
    }

    // A guest who accepts cookies while reading is counted for this article too.
    const onCookiesAllowed = () => {
      reportView().catch((err) => console.error('Failed to report the view:', err));
    };
    window.addEventListener(COOKIES_ALLOWED, onCookiesAllowed);

    async function loadPostAndEngagement() {
      setIsLoadingPost(true);
      try {
        const res = await fetch(`/api/posts?slug=${encodeURIComponent(slug)}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const [found]: Post[] = await res.json();
          if (active) {
            setPost(found || null);
            setIsLoadingPost(false);
            if (found) {
              setViews(Number(found.views_count ?? 0));
              setLikes(Number(found.likes_count ?? 0));
            }
          }
        }

        // 1. Fetch current persisted engagement state (views, likes, saved, liked)
        const getEngRes = await fetch(
          `/api/posts/${encodeURIComponent(slug)}/engagement`,
          { cache: 'no-store' }
        );
        if (getEngRes.ok && active) {
          const engData = await getEngRes.json();
          const nextViews = engData.viewsCount ?? engData.views_count;
          const nextLikes = engData.likesCount ?? engData.likes_count;
          const nextLiked = engData.isLiked ?? engData.liked;
          const nextSaved = engData.isSaved ?? engData.saved;

          if (typeof nextViews === 'number') setViews(nextViews);
          if (typeof nextLikes === 'number') setLikes(nextLikes);
          if (typeof nextLiked === 'boolean') setIsLiked(nextLiked);
          if (typeof nextSaved === 'boolean' && !saveClickedRef.current) setIsSaved(nextSaved);
        }

        // 2. Report the view once the article is on screen. The request above
        // set the visitor cookie if the reader allows it, and the server decides
        // whether the view counts.
        if (!getEngRes.ok) return;
        await whenVisible(leaving.signal);
        if (!active) return;
        await reportView();
      } catch (err) {
        console.error('Failed to load post or engagement:', err);
      } finally {
        if (active) {
          setIsLoadingPost(false);
        }
      }
    }

    if (slug) {
      loadPostAndEngagement();
    }

    return () => {
      active = false;
      leaving.abort();
      window.removeEventListener(COOKIES_ALLOWED, onCookiesAllowed);
    };
  }, [slug]);

  const handleLike = async () => {
    if (requireLogin() || isUpdatingEngagement) return;
    setIsUpdatingEngagement(true);

    const prevLiked = isLiked;
    const prevLikes = likes;
    const nextLiked = !isLiked;
    setIsLiked(nextLiked);
    setLikes((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engagement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like' }),
      });
      if (res.ok) {
        const data = await res.json();
        const serverLikes = data.likesCount ?? data.likes_count;
        const serverLiked = data.isLiked ?? data.liked;
        if (typeof serverLikes === 'number') setLikes(serverLikes);
        if (typeof serverLiked === 'boolean') setIsLiked(serverLiked);
      } else {
        setIsLiked(prevLiked);
        setLikes(prevLikes);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
      setIsLiked(prevLiked);
      setLikes(prevLikes);
    } finally {
      setIsUpdatingEngagement(false);
    }
  };

  const handleSave = async () => {
    if (requireLogin() || isUpdatingSave) return;
    setIsUpdatingSave(true);
    saveClickedRef.current = true;

    const prevSaved = isSaved;
    const nextSaved = !isSaved;
    setIsSaved(nextSaved);

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engagement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', saved: nextSaved }),
      });
      if (res.ok) {
        const data = await res.json();
        const serverSaved = data.isSaved ?? data.saved;
        if (typeof serverSaved === 'boolean') setIsSaved(serverSaved);
      } else {
        setIsSaved(prevSaved);
      }
    } catch (err) {
      console.error('Failed to toggle save:', err);
      setIsSaved(prevSaved);
    } finally {
      setIsUpdatingSave(false);
    }
  };

  const formattedTitle =
    post?.title ||
    slug
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

  const lowerCat = (post?.category || '').toLowerCase();
  const lowerSlug = slug.toLowerCase();
  const isDC =
    lowerCat.includes('dc') ||
    lowerSlug.includes('batman') ||
    lowerSlug.includes('dc') ||
    lowerSlug.includes('superman');
  const isAnime =
    lowerCat.includes('anime') ||
    lowerSlug.includes('anime') ||
    lowerSlug.includes('one-piece') ||
    lowerSlug.includes('naruto') ||
    lowerSlug.includes('jujutsu');
  const isKDrama =
    lowerCat.includes('k-drama') ||
    lowerCat.includes('kdrama') ||
    lowerSlug.includes('kdrama') ||
    lowerSlug.includes('k-drama') ||
    lowerSlug.includes('oppa');

  let categoryName = post?.category || 'Marvel';
  let categoryLink = categoryHref(post?.category);
  let badgeColorStyle = 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/20';

  if (isDC) {
    categoryName = post?.category || 'DC';
    categoryLink = '/category/dc-comics';
    badgeColorStyle = 'text-[#38bdf8] bg-[#38bdf8]/10 border-[#38bdf8]/20';
  } else if (isAnime) {
    categoryName = post?.category || 'Anime';
    categoryLink = '/category/anime';
    badgeColorStyle = 'text-[#ec4899] bg-[#ec4899]/10 border-[#ec4899]/20';
  } else if (isKDrama) {
    categoryName = post?.category || 'K-Drama';
    categoryLink = '/category/k-drama';
    badgeColorStyle = 'text-[#a855f7] bg-[#a855f7]/10 border-[#a855f7]/20';
  }

  const heroImage = post?.image_url || DEFAULT_HERO_IMAGE;
  const authorDisplay = post?.author || 'Comicspell';
  const authorHref = `/user-profile/${encodeURIComponent(post?.author_slug || nameToSlug(authorDisplay) || 'admin')}`;
  const dateDisplay = post?.published_on
    ? new Date(post.published_on).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  const imageCreditDisplay = (post?.image_credit || 'Studios / Editorial').replace(
    /^image credit:\s*/i,
    ''
  );

  if (!isLoadingPost && !post) {
    return (
      <div className="min-h-[60vh] bg-[#121212] text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-extrabold">Article not found</h1>
        <p className="text-sm text-zinc-400">
          It may have been moved, or it isn&apos;t published yet.
        </p>
        <Link href="/" className="text-[#b5ff42] font-bold hover:underline">
          Back to the homepage
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] text-white flex flex-col">
      <main className="flex-1 max-w-5xl mx-auto px-6 py-12 w-full space-y-12">
        <div className="space-y-8">
          <div className="lg:w-[130%] lg:-ml-[15%] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3">
                <Link
                  href={categoryLink}
                  className={`font-bold uppercase tracking-wider px-3 py-1 rounded-full border hover:underline ${badgeColorStyle}`}
                >
                  {categoryName}
                </Link>
                <span className="text-zinc-400">{dateDisplay}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-zinc-400">
                <div className="flex items-center space-x-1.5 bg-zinc-900/80 px-3 py-1 rounded-full border border-zinc-800">
                  <span>👁️</span>
                  <span className="font-semibold text-zinc-300">{views}</span>
                  <span className="text-[10px] hidden sm:inline">Views</span>
                </div>

                <button
                  onClick={handleLike}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border transition cursor-pointer ${
                    isLiked
                      ? 'bg-red-500/10 border-red-500/40 text-red-400'
                      : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{isLiked ? '❤️' : '🤍'}</span>
                  <span className="font-semibold">{likes}</span>
                  <span className="text-[10px] hidden sm:inline">Likes</span>
                </button>

                <a
                  href="#comments-hub"
                  className="flex items-center space-x-1.5 bg-zinc-900/80 hover:border-zinc-700 px-3 py-1 rounded-full border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition"
                >
                  <span>💬</span>
                  <span className="font-semibold text-zinc-300">{commentsCount}</span>
                  <span className="text-[10px] hidden sm:inline">Comments</span>
                </a>

                <button
                  onClick={handleSave}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border transition cursor-pointer ${
                    isSaved
                      ? 'bg-[#b5ff42]/10 border-[#b5ff42]/50 text-[#b5ff42]'
                      : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                  title={isSaved ? 'Saved to bookmarks' : 'Save article'}
                >
                  <span>{isSaved ? '🔖' : '📌'}</span>
                  <span className="font-semibold text-xs">{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-white capitalize">
              {formattedTitle ||
                "Spider-Man: Brand New Day May Have Already Revealed Peter Parker's Future"}
            </h1>

            <div className="flex items-center space-x-2 pt-2 text-sm text-zinc-400 border-t border-zinc-900">
              <span>Authored By:</span>
              <Link
                href={authorHref}
                className="text-white font-medium hover:text-[#b5ff42] transition"
              >
                {authorDisplay}
              </Link>
            </div>
          </div>

          <div className="lg:w-[130%] lg:-ml-[15%] h-[336px] md:h-[472px] rounded-2xl overflow-hidden relative border border-zinc-800 shadow-2xl bg-zinc-900">
            {isLoadingPost ? (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-sm">
                Loading image...
              </div>
            ) : (
              <div
                className="w-full h-full bg-cover bg-center"
                style={{ backgroundImage: `url('${heroImage}')` }}
              ></div>
            )}
            <div className="absolute bottom-3 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-md text-xs text-zinc-300 border border-zinc-700/50">
              Image Credit: {imageCreditDisplay}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] lg:gap-36 pt-4">
          <div className="min-w-0 lg:w-[182%] lg:-ml-[25%] space-y-8">
            <div className="bg-black border border-zinc-900 rounded-3xl p-5 sm:p-8 md:p-12 shadow-2xl space-y-6">
              <div className="max-w-none text-zinc-300 space-y-4 text-base md:text-lg leading-relaxed">
                <p className="font-medium text-white text-lg md:text-xl">
                  {post?.short_description}
                </p>

                {post?.content ? (
                  <div className="space-y-2">{renderArticleBody(post.content)}</div>
                ) : (
                  isLoadingPost && <p className="text-zinc-500">Loading article...</p>
                )}
              </div>
            </div>

            <div id="comments-hub" className="relative py-4">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-gradient-to-r from-transparent via-[#b5ff42]/40 to-transparent border-zinc-800"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#121212] px-6 text-xs uppercase tracking-widest font-extrabold text-[#b5ff42] border border-zinc-800 rounded-full py-1.5 shadow-lg">
                  💬 Discussion &amp; Theories Hub
                </span>
              </div>
            </div>

            <CommentSection slug={slug} onCountChange={setCommentsCount} />
          </div>

          <aside className="hidden lg:block ml-8 -mr-36 opacity-0 pointer-events-none">
            <div className="sticky top-28 bg-zinc-950 border border-zinc-900 rounded-2xl p-4 min-h-[600px] flex flex-col items-center justify-center text-center text-zinc-600">
              <span className="text-xs uppercase tracking-widest font-bold">Advertisement</span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}