// src/app/posts/[slug]/page.tsx
'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth, useUser } from '@clerk/nextjs';
import React from 'react';
import { getEmbedVideoUrl } from '@/components/WriteForUsClient';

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

const vibeOptions = [
  { key: 'kdrama', label: 'Finger Heart', icon: '🫰', subtitle: 'K-Drama' },
  { key: 'anime', label: 'Straw Hat', icon: '👒', subtitle: 'Anime' },
  { key: 'marvel', label: 'Web Shooter', icon: '🕸️', subtitle: 'Marvel' },
  { key: 'dc', label: 'Bat-Signal', icon: '🦇', subtitle: 'DC Comics' },
  { key: 'handheart', label: 'Hand Heart', icon: '🫶', subtitle: 'Love' },
  { key: 'redheart', label: 'Red Heart', icon: '❤️', subtitle: 'Classic' },
  { key: 'angry', label: 'Angry', icon: '😤', subtitle: 'Angry' },
];

function createEmptyVibes(): Record<string, number> {
  return vibeOptions.reduce((acc, vibe) => {
    acc[vibe.key] = 0;
    return acc;
  }, {} as Record<string, number>);
}

type ReplyType = {
  id: number | string;
  author: string;
  avatar: string;
  text: string;
  time: string;
  vibes: Record<string, number>;
  userVotedType: string | null;
  parentId: number | string;
  replyingToAuthor: string;
};

type CommentType = {
  id: number | string;
  author: string;
  avatar: string;
  text: string;
  time: string;
  vibes: Record<string, number>;
  userVotedType: string | null;
  replies: ReplyType[];
};

export default function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = React.use(params);
  const slug = resolvedParams.slug;

  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();

  const hasRecordedViewRef = useRef(false);

  useEffect(() => {
    hasRecordedViewRef.current = false;
  }, [slug]);

  const requireLogin = () => {
    if (!isLoaded) return true;
    if (!isSignedIn) {
      const returnUrl = encodeURIComponent(pathname || `/posts/${slug}`);
      router.push(`/sign-in?redirect_url=${returnUrl}`);
      return true;
    }
    return false;
  };

  const [post, setPost] = useState<any>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(true);

  const [views, setViews] = useState<number>(0);
  const [likes, setLikes] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isUpdatingEngagement, setIsUpdatingEngagement] = useState<boolean>(false);

  const [comments, setComments] = useState<CommentType[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState<boolean>(true);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [replyAuthor, setReplyAuthor] = useState('');
  const [activeReplyTarget, setActiveReplyTarget] = useState<{
    commentId: number | string;
    targetAuthor: string;
  } | null>(null);
  const [replyText, setReplyText] = useState('');

  const commentsCount = comments.reduce((acc, c) => acc + 1 + c.replies.length, 0);

  useEffect(() => {
    let active = true;

    async function loadPostAndEngagement() {
      setIsLoadingPost(true);
      setIsLoadingComments(true);
      try {
        const res = await fetch('/api/posts', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.posts || [];
          const found = list.find(
            (item: any) =>
              String(item.slug) === String(slug) || String(item.id) === String(slug)
          );
          if (active) {
            setPost(found || null);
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
          if (typeof nextSaved === 'boolean') setIsSaved(nextSaved);
        }

        // 2. Record view once per mount (prevents +2 in StrictMode)
        if (!hasRecordedViewRef.current) {
          hasRecordedViewRef.current = true;
          const viewRes = await fetch(
            `/api/posts/${encodeURIComponent(slug)}/engagement`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'view' }),
            }
          );
          if (viewRes.ok && active) {
            const viewData = await viewRes.json();
            const updatedViews = viewData.viewsCount ?? viewData.views_count;
            if (typeof updatedViews === 'number') setViews(updatedViews);
          }
        }

        // Load comments from database
        const commentsRes = await fetch(`/api/posts/${encodeURIComponent(slug)}/comments`, {
          cache: 'no-store',
        });
        if (commentsRes.ok && active) {
          const commentsData = await commentsRes.json();
          const list = Array.isArray(commentsData)
            ? commentsData
            : commentsData.comments || [];
          setComments(
            list.map((c: any) => ({
              id: c.id,
              author: c.author_name || c.author || 'Reader',
              avatar:
                c.avatar ||
                `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                  c.author_name || c.author || 'Reader'
                )}`,
              text: c.body || c.text || '',
              time: c.created_at
                ? new Date(c.created_at).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                  })
                : 'Just now',
              vibes: c.vibes || createEmptyVibes(),
              userVotedType: c.userVotedType ?? null,
              replies: Array.isArray(c.replies) ? c.replies : [],
            }))
          );
        }
      } catch (err) {
        console.error('Failed to load post or engagement:', err);
      } finally {
        if (active) {
          setIsLoadingPost(false);
          setIsLoadingComments(false);
        }
      }
    }

    if (slug) {
      loadPostAndEngagement();
    }

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (user) {
      const defaultHandle = user.username || user.firstName || user.fullName || '';
      if (defaultHandle && !authorName) setAuthorName(defaultHandle);
      if (defaultHandle && !replyAuthor) setReplyAuthor(defaultHandle);
    }
  }, [user, authorName, replyAuthor]);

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
    if (requireLogin() || isUpdatingEngagement) return;
    setIsUpdatingEngagement(true);

    const prevSaved = isSaved;
    const nextSaved = !isSaved;
    setIsSaved(nextSaved);

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engagement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save' }),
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
      setIsUpdatingEngagement(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireLogin()) return;
    if (!newComment.trim() || !authorName.trim()) return;

    const trimmedAuthor = authorName.trim();
    const trimmedBody = newComment.trim();
    const fallbackAvatar =
      user?.imageUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${trimmedAuthor}`;

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: trimmedAuthor,
          body: trimmedBody,
        }),
      });

      if (res.ok) {
        const created = await res.json();
        const savedComment = created.comment || created;
        const commentObj: CommentType = {
          id: savedComment.id ?? Date.now(),
          author: savedComment.author_name || trimmedAuthor,
          avatar: fallbackAvatar,
          text: savedComment.body || trimmedBody,
          time: 'Just now',
          vibes: createEmptyVibes(),
          userVotedType: null,
          replies: [],
        };
        setComments((prev) => [commentObj, ...prev]);
        setNewComment('');
      }
    } catch (err) {
      console.error('Failed to post comment:', err);
    }
  };

  const handleAddReply = (
    commentId: number | string,
    targetAuthor: string,
    e: React.FormEvent
  ) => {
    e.preventDefault();
    if (requireLogin()) return;
    if (!replyText.trim() || !replyAuthor.trim()) return;

    const initialVibes = createEmptyVibes();
    initialVibes['marvel'] = 1;

    const newReply: ReplyType = {
      id: Date.now(),
      author: replyAuthor.trim(),
      avatar:
        user?.imageUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${replyAuthor.trim()}`,
      text: replyText.trim(),
      time: 'Just now',
      vibes: initialVibes,
      userVotedType: 'marvel',
      parentId: commentId,
      replyingToAuthor: targetAuthor,
    };

    setComments(
      comments.map((c) => {
        if (c.id === commentId) {
          return { ...c, replies: [...c.replies, newReply] };
        }
        return c;
      })
    );

    setReplyText('');
    setActiveReplyTarget(null);
  };

  const handleVibeVote = (
    commentId: number | string,
    vibeKey: string,
    replyId?: number | string
  ) => {
    if (requireLogin()) return;

    setComments(
      comments.map((c) => {
        if (!replyId && c.id === commentId) {
          const prevVoted = c.userVotedType;
          const newVibes: Record<string, number> = { ...c.vibes };

          if (prevVoted === vibeKey) {
            newVibes[vibeKey] = Math.max(0, (newVibes[vibeKey] || 0) - 1);
            return { ...c, userVotedType: null, vibes: newVibes };
          } else {
            if (prevVoted) {
              newVibes[prevVoted] = Math.max(0, (newVibes[prevVoted] || 0) - 1);
            }
            newVibes[vibeKey] = (newVibes[vibeKey] || 0) + 1;
            return { ...c, userVotedType: vibeKey, vibes: newVibes };
          }
        }

        if (replyId && c.id === commentId) {
          const updatedReplies = c.replies.map((r) => {
            if (r.id === replyId) {
              const prevVoted = r.userVotedType;
              const newVibes: Record<string, number> = { ...r.vibes };

              if (prevVoted === vibeKey) {
                newVibes[vibeKey] = Math.max(0, (newVibes[vibeKey] || 0) - 1);
                return { ...r, userVotedType: null, vibes: newVibes };
              } else {
                if (prevVoted) {
                  newVibes[prevVoted] = Math.max(0, (newVibes[prevVoted] || 0) - 1);
                }
                newVibes[vibeKey] = (newVibes[vibeKey] || 0) + 1;
                return { ...r, userVotedType: vibeKey, vibes: newVibes };
              }
            }
            return r;
          });
          return { ...c, replies: updatedReplies };
        }

        return c;
      })
    );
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
  let categoryHref = post?.category
    ? `/category/${encodeURIComponent(post.category.toLowerCase().replace(/\s+/g, '-'))}`
    : '/category/marvel';
  let badgeColorStyle = 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/20';

  if (isDC) {
    categoryName = post?.category || 'DC';
    categoryHref = '/category/dc-comics';
    badgeColorStyle = 'text-[#38bdf8] bg-[#38bdf8]/10 border-[#38bdf8]/20';
  } else if (isAnime) {
    categoryName = post?.category || 'Anime';
    categoryHref = '/category/anime';
    badgeColorStyle = 'text-[#ec4899] bg-[#ec4899]/10 border-[#ec4899]/20';
  } else if (isKDrama) {
    categoryName = post?.category || 'K-Drama';
    categoryHref = '/category/k-drama';
    badgeColorStyle = 'text-[#a855f7] bg-[#a855f7]/10 border-[#a855f7]/20';
  }

  const heroImage = post?.image_url || post?.image || post?.imageUrl || DEFAULT_HERO_IMAGE;
  const authorDisplay = post?.author || 'Jane Smith';
  const authorHref = `/user-profile/${encodeURIComponent(nameToSlug(authorDisplay) || 'admin')}`;
  const dateDisplay = post?.published_on
    ? new Date(post.published_on).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '4 August 2026';
  const imageCreditDisplay = (post?.image_credit || 'Studios / Editorial').replace(
    /^image credit:\s*/i,
    ''
  );
  const embedSrc = getEmbedVideoUrl(post?.video_url || post?.videoUrl || '');

  return (
    <div className="min-h-screen bg-[#121212] text-white flex flex-col">
      <main className="flex-1 max-w-5xl mx-auto px-6 py-12 w-full space-y-12">
        <div className="space-y-8">
          <div className="w-[130%] -ml-[15%] space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-3">
                <Link
                  href={categoryHref}
                  className={`font-bold uppercase tracking-wider px-3 py-1 rounded-full border hover:underline ${badgeColorStyle}`}
                >
                  {categoryName}
                </Link>
                <span className="text-zinc-400">{dateDisplay}</span>
              </div>

              <div className="flex items-center space-x-3 text-zinc-400">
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

          <div className="w-[130%] -ml-[15%] h-[336px] md:h-[472px] rounded-2xl overflow-hidden relative border border-zinc-800 shadow-2xl bg-zinc-900">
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
          <div className="w-[182%] -ml-[25%] space-y-8">
            <div className="bg-black border border-zinc-900 rounded-3xl p-8 md:p-12 shadow-2xl space-y-6">
              <div className="max-w-none text-zinc-300 space-y-4 text-base md:text-lg leading-relaxed">
                <p className="font-medium text-white text-lg md:text-xl">
                  {post?.short_description ||
                    `${formattedTitle} is making waves across fandoms everywhere, representing a massive shift in how modern storytelling handles legacy characters and high-stakes cinematic universes.`}
                </p>

                {post?.content ? (
                  <div className="space-y-2">{renderArticleBody(post.content)}</div>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold text-white pt-4">
                      Origins and Narrative Impact
                    </h2>
                    <p>
                      When analyzing the core premise, creators have consistently pushed boundaries to
                      redefine what fans expect. By introducing subtle narrative cues, storytellers
                      lay down foundational elements that impact the entire franchise landscape.
                    </p>

                    <div className="bg-[#121212] border-l-4 border-[#b5ff42] p-6 rounded-r-xl my-6 text-zinc-300 italic text-base">
                      &ldquo;Every choice echoes across multiple timelines, creating ripples that
                      change the direction of the entire universe.&rdquo;
                    </div>

                    <h2 className="text-2xl font-bold text-white pt-4">What Comes Next</h2>
                    <p>
                      As new details emerge, keeping track of background lore and hidden clues will
                      be essential for fans looking to stay ahead of upcoming releases and narrative
                      shifts.
                    </p>

                    <p className="pt-2">{ENDING_TAG}</p>
                  </>
                )}

                {embedSrc && (
                  <div className="pt-6 space-y-2.5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#b5ff42]">
                      Trailer / Video
                    </h3>
                    <div className="aspect-video w-full rounded-2xl overflow-hidden border border-zinc-800 bg-black">
                      <iframe
                        src={embedSrc}
                        title="Article video trailer"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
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

            <div className="bg-black border border-zinc-900 rounded-3xl p-8 md:p-12 shadow-2xl space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold tracking-wide flex items-center gap-2 text-white">
                  <span>🌌 Multiverse Fandom Hub</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-900 text-zinc-400 border border-zinc-800">
                    {commentsCount}
                  </span>
                </h3>
              </div>

              {isLoaded && !isSignedIn ? (
                <div className="bg-[#0a0a0a] p-6 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      Sign in to join the discussion
                    </p>
                    <p className="text-xs text-zinc-400">
                      Log in to post theories, reply to comments, and vote on vibes.
                    </p>
                  </div>
                  <Link
                    href={`/sign-in?redirect_url=${encodeURIComponent(
                      pathname || `/posts/${slug}`
                    )}`}
                    className="bg-[#b5ff42] hover:bg-[#a3ef2e] text-black font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider transition text-center shrink-0"
                  >
                    Login to Comment
                  </Link>
                </div>
              ) : (
                <form
                  onSubmit={handleAddComment}
                  className="space-y-4 bg-[#0a0a0a] p-5 rounded-2xl border border-zinc-900"
                >
                  <input
                    type="text"
                    placeholder="Your Fandom Handle / Name..."
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full md:w-1/2 bg-black border border-zinc-800 focus:border-[#22c55e] rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition"
                    required
                  />
                  <textarea
                    placeholder="Drop your theory or thoughts here..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                    className="w-full bg-black border border-zinc-800 focus:border-[#22c55e] rounded-xl p-4 text-sm text-white placeholder-zinc-600 outline-none transition resize-none"
                    required
                  ></textarea>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="bg-white hover:bg-zinc-200 text-black font-semibold px-6 py-2 rounded-xl text-sm transition shadow-lg cursor-pointer"
                    >
                      Publish Theory
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-6">
                {isLoadingComments ? (
                  <p className="text-xs text-zinc-500">Loading discussion...</p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No theories yet. Be the first to start the discussion!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="bg-[#0a0a0a] border border-zinc-900 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <img
                            src={comment.avatar}
                            alt={comment.author}
                            className="w-10 h-10 rounded-full border border-zinc-800 bg-zinc-900 object-cover"
                          />
                          <div>
                            <span className="font-bold text-sm text-white">{comment.author}</span>
                            <span className="text-xs text-zinc-500 block">{comment.time}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-zinc-300 text-sm leading-relaxed pl-13">
                        {comment.text}
                      </p>

                      <div className="space-y-2 pl-13 pt-1">
                        <div className="flex flex-wrap items-center gap-2 py-1">
                          {vibeOptions.map((vibe) => {
                            const count = comment.vibes[vibe.key] || 0;
                            const isSelected = comment.userVotedType === vibe.key;

                            return (
                              <button
                                key={vibe.key}
                                onClick={() => handleVibeVote(comment.id, vibe.key)}
                                title={`React with ${vibe.label} (${vibe.subtitle})`}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#b5ff42]/10 border-[#b5ff42]/50 text-[#b5ff42]'
                                    : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                                }`}
                              >
                                <span>{vibe.icon}</span>
                                <span className="font-semibold">{count}</span>
                                <span className="text-[10px] text-zinc-500 hidden sm:inline">
                                  ({vibe.subtitle})
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            onClick={() => {
                              if (requireLogin()) return;
                              setActiveReplyTarget(
                                activeReplyTarget?.commentId === comment.id &&
                                  activeReplyTarget?.targetAuthor === comment.author
                                  ? null
                                  : { commentId: comment.id, targetAuthor: comment.author }
                              );
                            }}
                            className="text-zinc-400 hover:text-white transition font-medium text-xs cursor-pointer"
                          >
                            Reply
                          </button>
                        </div>
                      </div>

                      {activeReplyTarget?.commentId === comment.id &&
                        activeReplyTarget?.targetAuthor === comment.author && (
                          <form
                            onSubmit={(e) => handleAddReply(comment.id, comment.author, e)}
                            className="ml-8 mt-4 space-y-3 bg-black p-4 rounded-xl border border-zinc-800"
                          >
                            <div className="text-xs text-zinc-400">
                              Replying to{' '}
                              <span className="text-[#b5ff42] font-semibold">
                                @{comment.author}
                              </span>
                            </div>
                            <input
                              type="text"
                              placeholder="Your Fandom Handle..."
                              value={replyAuthor}
                              onChange={(e) => setReplyAuthor(e.target.value)}
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none"
                              required
                            />
                            <textarea
                              placeholder="Write your reply..."
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              rows={2}
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-white placeholder-zinc-600 outline-none resize-none"
                              required
                            ></textarea>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveReplyTarget(null)}
                                className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="bg-white hover:bg-zinc-200 text-black font-semibold px-4 py-1.5 rounded-lg text-xs cursor-pointer"
                              >
                                Send Reply
                              </button>
                            </div>
                          </form>
                        )}

                      {comment.replies.length > 0 && (
                        <div className="ml-8 border-l-2 border-zinc-800/80 pl-4 space-y-4 pt-2">
                          {comment.replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="space-y-3 bg-black/40 p-4 rounded-xl border border-zinc-900/50"
                            >
                              <div className="flex items-center space-x-3">
                                <img
                                  src={reply.avatar}
                                  alt={reply.author}
                                  className="w-8 h-8 rounded-full border border-zinc-800 bg-zinc-900 object-cover"
                                />
                                <div>
                                  <span className="font-bold text-xs text-white">
                                    {reply.author}
                                  </span>
                                  <span className="text-[10px] text-zinc-500 block">
                                    {reply.time}
                                  </span>
                                </div>
                              </div>

                              <div className="text-zinc-300 text-xs leading-relaxed pl-11 space-y-1">
                                <span className="inline-block text-[#b5ff42] font-medium mr-1.5">
                                  @{reply.replyingToAuthor}
                                </span>
                                <span>{reply.text}</span>
                              </div>

                              <div className="flex items-center justify-between pl-11 pt-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {vibeOptions.map((vibe) => {
                                    const count = reply.vibes[vibe.key] || 0;
                                    const isSelected = reply.userVotedType === vibe.key;

                                    return (
                                      <button
                                        key={vibe.key}
                                        onClick={() =>
                                          handleVibeVote(comment.id, vibe.key, reply.id)
                                        }
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] transition cursor-pointer ${
                                          isSelected
                                            ? 'bg-[#b5ff42]/10 border-[#b5ff42]/50 text-[#b5ff42]'
                                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                                        }`}
                                      >
                                        <span>{vibe.icon}</span>
                                        <span className="font-semibold">{count}</span>
                                      </button>
                                    );
                                  })}
                                </div>

                                <button
                                  onClick={() => {
                                    if (requireLogin()) return;
                                    setActiveReplyTarget(
                                      activeReplyTarget?.commentId === comment.id &&
                                        activeReplyTarget?.targetAuthor === reply.author
                                        ? null
                                        : { commentId: comment.id, targetAuthor: reply.author }
                                    );
                                  }}
                                  className="text-zinc-400 hover:text-white transition font-medium text-xs cursor-pointer"
                                >
                                  Reply
                                </button>
                              </div>

                              {activeReplyTarget?.commentId === comment.id &&
                                activeReplyTarget?.targetAuthor === reply.author && (
                                  <form
                                    onSubmit={(e) =>
                                      handleAddReply(comment.id, reply.author, e)
                                    }
                                    className="ml-4 mt-3 space-y-3 bg-black p-3 rounded-xl border border-zinc-800"
                                  >
                                    <div className="text-xs text-zinc-400">
                                      Replying to{' '}
                                      <span className="text-[#b5ff42] font-semibold">
                                        @{reply.author}
                                      </span>
                                    </div>
                                    <input
                                      type="text"
                                      placeholder="Your Fandom Handle..."
                                      value={replyAuthor}
                                      onChange={(e) => setReplyAuthor(e.target.value)}
                                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none"
                                      required
                                    />
                                    <textarea
                                      placeholder="Write your reply..."
                                      value={replyText}
                                      onChange={(e) => setReplyText(e.target.value)}
                                      rows={2}
                                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-white placeholder-zinc-600 outline-none resize-none"
                                      required
                                    ></textarea>
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setActiveReplyTarget(null)}
                                        className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="submit"
                                        className="bg-white hover:bg-zinc-200 text-black font-semibold px-4 py-1.5 rounded-lg text-xs cursor-pointer"
                                      >
                                        Send Reply
                                      </button>
                                    </div>
                                  </form>
                                )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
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