'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { preload } from 'react-dom';
import { useAuth } from '@clerk/nextjs';
import { COOKIES_ALLOWED } from '@/lib/cookie-consent';
import CoverImage from '@/components/CoverImage';
import { ShareMenu, ShareRow } from '@/components/article/ShareButtons';
import CommentSection from '@/components/comments/CommentSection';
import { articlePath } from '@/lib/article-seo';
import { coverSrc } from '@/lib/cover';
import { SITE_URL } from '@/lib/site';
import { categoryHref } from '@/lib/slug';

const DEFAULT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1635863138275-d9b33297680b?q=80&w=1600&auto=format&fit=crop';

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

export interface ArticleDetails {
  slug: string;
  title: string;
  category: string | null;
  imageUrl: string | null;
  imageCredit: string;
  author: string;
  authorHref: string;
  date: string;
  views: number;
  likes: number;
}

/** An article with its buttons and comments. The text itself is the children. */
export default function ArticleView({
  article,
  readNext,
  children,
}: {
  article: ArticleDetails;
  /** Shown between the article and its comments. */
  readNext: React.ReactNode;
  children: React.ReactNode;
}) {
  const { slug } = article;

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

  const [views, setViews] = useState(article.views);
  const [likes, setLikes] = useState(article.likes);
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

    async function loadEngagement() {
      try {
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
        console.error('Failed to load engagement:', err);
      }
    }

    loadEngagement();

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

  const lowerCat = (article.category || '').toLowerCase();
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

  let categoryName = article.category || 'Marvel';
  let categoryLink = categoryHref(article.category);
  let badgeColorStyle = 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/20';

  if (isDC) {
    categoryName = article.category || 'DC';
    categoryLink = '/category/dc-comics';
    badgeColorStyle = 'text-[#38bdf8] bg-[#38bdf8]/10 border-[#38bdf8]/20';
  } else if (isAnime) {
    categoryName = article.category || 'Anime';
    categoryLink = '/category/anime';
    badgeColorStyle = 'text-[#ec4899] bg-[#ec4899]/10 border-[#ec4899]/20';
  } else if (isKDrama) {
    categoryName = article.category || 'K-Drama';
    categoryLink = '/category/k-drama';
    badgeColorStyle = 'text-[#a855f7] bg-[#a855f7]/10 border-[#a855f7]/20';
  }

  // The public address, also when the page is open on a preview or with extra parameters.
  const shareUrl = SITE_URL + articlePath(slug);

  const heroImage = article.imageUrl || DEFAULT_HERO_IMAGE;
  // The browser would otherwise only find a background picture after the styles.
  preload(coverSrc(heroImage), { as: 'image', fetchPriority: 'high' });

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
                <span className="text-zinc-400">{article.date}</span>
              </div>

              <div className="relative flex flex-wrap items-center gap-2 sm:gap-3 text-zinc-400">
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

                <ShareMenu url={shareUrl} title={article.title} />
              </div>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-white capitalize">
              {article.title}
            </h1>

            <div className="flex items-center space-x-2 pt-2 text-sm text-zinc-400 border-t border-zinc-900">
              <span>Authored By:</span>
              <Link
                href={article.authorHref}
                className="text-white font-medium hover:text-[#b5ff42] transition"
              >
                {article.author}
              </Link>
            </div>
          </div>

          <div className="lg:w-[130%] lg:-ml-[15%] h-[336px] md:h-[472px] rounded-2xl overflow-hidden relative border border-zinc-800 shadow-2xl bg-zinc-900">
            <CoverImage imageUrl={heroImage} />
            {article.imageCredit && (
              <div className="absolute bottom-3 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-md text-xs text-zinc-300 border border-zinc-700/50">
                Image Credit: {article.imageCredit}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] lg:gap-36 pt-4">
          <div className="min-w-0 lg:w-[182%] lg:-ml-[25%] space-y-8">
            <div className="bg-black border border-zinc-900 rounded-3xl p-5 sm:p-8 md:p-12 shadow-2xl space-y-6">
              <div className="max-w-none text-zinc-300 space-y-4 text-base md:text-lg leading-relaxed">
                {children}
              </div>
              <ShareRow url={shareUrl} title={article.title} />
            </div>

            {readNext}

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

          <aside aria-hidden="true" className="hidden lg:block ml-8 -mr-36 opacity-0 pointer-events-none">
            <div className="sticky top-28 bg-zinc-950 border border-zinc-900 rounded-2xl p-4 min-h-[600px] flex flex-col items-center justify-center text-center text-zinc-600">
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}