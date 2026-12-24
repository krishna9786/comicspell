// src/app/user-profile/[[...user-profile]]/page.tsx
'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import { useParams, useRouter, usePathname, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Pagination from '@/components/Pagination';
import { PAGE_SIZE, countPages, readPage } from '@/lib/paging';
import type { Post } from '@/lib/types';
import { toSlug } from '@/lib/slug';
import { uploadImage } from '@/lib/upload-image';

type ProfileLink = { id?: string; slug: string; name: string; avatar: string };

function slugToTitle(slug: string) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatInstagramHref(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  return `https://instagram.com/${handle}`;
}

const COC_LEVELS = [
  {
    level: 1,
    name: 'Bronze League',
    badge: '🥉',
    minXP: 0,
    perk: 'Basic posting rights',
    accent: 'text-amber-600 border-amber-700/50 bg-amber-950/30',
  },
  {
    level: 2,
    name: 'Silver League',
    badge: '🥈',
    minXP: 150,
    perk: 'Custom profile bio styling',
    accent: 'text-slate-300 border-slate-500/50 bg-slate-800/40',
  },
  {
    level: 3,
    name: 'Gold League',
    badge: '🥇',
    minXP: 1000,
    perk: 'Priority article indexing',
    accent: 'text-yellow-400 border-yellow-500/50 bg-yellow-950/30',
  },
  {
    level: 4,
    name: 'Crystal League',
    badge: '💎',
    minXP: 5000,
    perk: 'Featured author badge',
    accent: 'text-pink-400 border-pink-500/50 bg-pink-950/30',
  },
  {
    level: 5,
    name: 'Master League',
    badge: '👑',
    minXP: 25000,
    perk: 'Monetization booster (+20% earnings)',
    accent: 'text-purple-300 border-purple-500/50 bg-purple-950/30',
  },
  {
    level: 6,
    name: 'Champion League',
    badge: '🏆',
    minXP: 100000,
    perk: 'Direct editor review status',
    accent: 'text-orange-400 border-orange-500/50 bg-orange-950/30',
  },
  {
    level: 7,
    name: 'Titan League',
    badge: '⚡',
    minXP: 350000,
    perk: 'Platform Legend status & VIP lounge',
    accent: 'text-sky-300 border-sky-500/50 bg-sky-950/30',
  },
  {
    level: 8,
    name: 'Legend League',
    badge: '🏅',
    minXP: 1000000,
    perk: '1M XP Mythic Creator status & global spotlight',
    accent: 'text-[#b5ff42] border-[#b5ff42]/50 bg-[#1a2e05]',
  },
];

const CELEBRATION_PARTICLES = [
  { left: '8%', delay: '0ms', color: '#b5ff42', icon: '⚡' },
  { left: '18%', delay: '120ms', color: '#facc15', icon: '🏆' },
  { left: '30%', delay: '220ms', color: '#38bdf8', icon: '💎' },
  { left: '44%', delay: '80ms', color: '#f472b6', icon: '👑' },
  { left: '58%', delay: '180ms', color: '#b5ff42', icon: '🏅' },
  { left: '72%', delay: '260ms', color: '#fb923c', icon: '🔥' },
  { left: '84%', delay: '140ms', color: '#a78bfa', icon: '🥇' },
  { left: '92%', delay: '40ms', color: '#b5ff42', icon: '🎉' },
];

/** The signed-in user's own page: null while loading, '' if that failed. */
function useOwnSlug(userId: string | undefined) {
  const [own, setOwn] = useState<{ userId: string; slug: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function fetchOwnSlug(id: string) {
      let slug = '';
      try {
        const res = await fetch('/api/my-profile', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        slug = (await res.json()).slug;
      } catch (error) {
        console.error('Failed to find your profile:', error);
      }
      if (active) setOwn({ userId: id, slug });
    }

    fetchOwnSlug(userId);
    return () => {
      active = false;
    };
  }, [userId]);

  return userId && own?.userId === userId ? own.slug : null;
}

export default function UserProfilePage() {
  const { user, isLoaded } = useUser();
  const params = useParams<{ 'user-profile'?: string[] }>();
  const segment = params?.['user-profile']?.[0];
  const routeSlug = segment ? decodeURIComponent(segment).toLowerCase().trim() : '';
  const ownSlug = useOwnSlug(user?.id);
  const router = useRouter();

  // Send people to their page's own address, which also works for everyone else.
  useEffect(() => {
    if (!routeSlug && ownSlug) {
      router.replace(`/user-profile/${encodeURIComponent(ownSlug)}${window.location.search}`);
    }
  }, [routeSlug, ownSlug, router]);

  // Remount for each profile, so nothing from the previous one is left on screen.
  if (routeSlug) {
    return <UserProfile key={routeSlug} targetSlug={routeSlug} isOwner={routeSlug === ownSlug} />;
  }

  return (
    <div className="min-h-[60vh] bg-black text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
      {isLoaded && !user ? (
        <>
          <h1 className="text-2xl font-extrabold">Sign in to see your profile</h1>
          <Link
            href="/sign-in?redirect_url=%2Fuser-profile"
            className="bg-[#b5ff42] text-black text-sm font-bold px-4 py-2 rounded-lg hover:bg-[#a2ef2d]"
          >
            Sign in
          </Link>
        </>
      ) : ownSlug === '' ? (
        <p className="text-sm text-red-400">
          Your profile could not be loaded. Please refresh the page.
        </p>
      ) : (
        <p className="text-sm text-zinc-500">Loading your profile...</p>
      )}
    </div>
  );
}

function UserProfile({ targetSlug, isOwner }: { targetSlug: string; isOwner: boolean }) {
  const { user, isLoaded } = useUser();
  const loggedInName = user?.fullName || user?.username || user?.firstName || '';
  const router = useRouter();
  const pathname = usePathname();

  const initialName = useMemo(() => {
    return isOwner ? loggedInName || 'Reader' : slugToTitle(targetSlug);
  }, [isOwner, loggedInName, targetSlug]);

  const [displayName, setDisplayName] = useState(initialName);
  const [isEditing, setIsEditing] = useState(false);
  const canEdit = isOwner && isEditing;
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(initialName);

  const [bio, setBio] = useState('');
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);
  // What the owner has typed but not saved yet.
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [bioStatus, setBioStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const [profileCoverUrl, setProfileCoverUrl] = useState<string | null>(null);
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const searchParams = useSearchParams();
  // A saved list is private, so only its owner gets the tab.
  const activeTab = isOwner && searchParams.get('tab') === 'saved' ? 'saved' : 'articles';
  const setActiveTab = (tab: 'articles' | 'saved') =>
    router.replace(`${pathname}?tab=${tab}`, { scroll: false });

  // Views, likes and XP need every article, so the lists are cut into pages here.
  const pageOf = (list: Post[]) => {
    const pages = countPages(list.length);
    const page = Math.min(readPage(searchParams.get('page')), pages);
    return { page, pages, posts: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
  };

  // Message Contact Box (Email + Instagram)
  const [contactEmail, setContactEmail] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [showMessagePopover, setShowMessagePopover] = useState(false);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [tempEmail, setTempEmail] = useState('');
  const [tempInstagram, setTempInstagram] = useState('');
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // "Which Fan Are You?" State
  const [fandom, setFandom] = useState<{ name: string; emoji: string } | null>(null);
  const [isChoosingFandom, setIsChoosingFandom] = useState(false);

  const fandomOptions = [
    { name: 'Marvel', emoji: '🦸‍♂️' },
    { name: 'DC', emoji: '🦇' },
    { name: 'KDrama', emoji: '🎬' },
    { name: 'Anime', emoji: '🍥' },
  ];

  // Live Followers / Following State from Neon
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isTogglingFollow, setIsTogglingFollow] = useState(false);
  const [followersList, setFollowersList] = useState<ProfileLink[]>([]);
  const [followingList, setFollowingList] = useState<ProfileLink[]>([]);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);

  // Live database states
  const [writtenArticles, setWrittenArticles] = useState<Post[]>([]);
  const [savedArticles, setSavedArticles] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedStatus, setSavedStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [removeFailed, setRemoveFailed] = useState(false);

  // Celebration banner state when level increases
  const [celebrationLevel, setCelebrationLevel] = useState<(typeof COC_LEVELS)[number] | null>(
    null
  );
  const hasInitializedLevelRef = useRef(false);
  const prevLevelRef = useRef(1);

  async function saveProfile(payload: {
    displayName?: string | null;
    bio?: string | null;
    fandom?: string | null;
    avatarUrl?: string | null;
    coverUrl?: string | null;
    contactEmail?: string | null;
    instagramUrl?: string | null;
  }): Promise<boolean> {
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(targetSlug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return true;
    } catch (err) {
      console.error('Failed to persist profile:', err);
      return false;
    }
  }

  async function persistProfile(payload: Parameters<typeof saveProfile>[0]) {
    if (!(await saveProfile(payload))) {
      alert('Your change could not be saved. Please refresh the page and try again.');
    }
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    const { url, error } = await uploadImage(file);
    if (url) return url;
    alert(error);
    return null;
  }

  // Load public profile + live followers/following + contact info
  useEffect(() => {
    let active = true;
    const fallbackName = isOwner ? loggedInName || 'Reader' : slugToTitle(targetSlug);

    async function fetchPublicProfile() {
      try {
        const res = await fetch(`/api/profiles/${encodeURIComponent(targetSlug)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data) return;

        if (data.slug !== targetSlug) {
          router.replace(`/user-profile/${encodeURIComponent(data.slug)}${window.location.search}`);
          return;
        }

        if (data.displayName) {
          setDisplayName(data.displayName);
          setTempName(data.displayName);
        } else {
          setDisplayName(fallbackName);
          setTempName(fallbackName);
        }

        setBio(data.bio ?? '');
        setIsProfileLoaded(true);

        if (data.fandom) {
          const matched = fandomOptions.find(
            (opt) => opt.name.toLowerCase() === String(data.fandom).toLowerCase()
          );
          setFandom(matched || { name: data.fandom, emoji: '🍥' });
        }

        if (data.avatarUrl) setProfileAvatarUrl(data.avatarUrl);
        if (data.coverUrl) setProfileCoverUrl(data.coverUrl);

        const loadedEmail = data.contactEmail || '';
        const loadedInsta = data.instagramUrl || '';
        setContactEmail(loadedEmail);
        setInstagramUrl(loadedInsta);
        setTempEmail(loadedEmail);
        setTempInstagram(loadedInsta);

        setFollowersCount(Number(data.followersCount ?? 0));
        setFollowingCount(Number(data.followingCount ?? 0));
        setIsFollowing(Boolean(data.isFollowing));
        setFollowersList(Array.isArray(data.followers) ? data.followers : []);
        setFollowingList(Array.isArray(data.following) ? data.following : []);
      } catch (err) {
        console.error('Failed to load profile:', err);
      }
    }

    fetchPublicProfile();
    return () => {
      active = false;
    };
  }, [targetSlug, isOwner, loggedInName, router]);

  // Fetch live articles from backend API
  useEffect(() => {
    async function fetchUserData() {
      try {
        const postsRes = await fetch(`/api/posts?author=${encodeURIComponent(targetSlug)}`, {
          cache: 'no-store',
        });
        if (postsRes.ok) {
          setWrittenArticles(await postsRes.json());
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserData();
  }, [targetSlug]);

  // Fetch the owner's saved articles, and again when they return to this tab,
  // since they may have saved or unsaved something in another one.
  useEffect(() => {
    if (!isOwner) return;
    let active = true;

    async function fetchSavedArticles() {
      try {
        const res = await fetch('/api/saved-posts', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        if (!active) return;
        setSavedArticles(data.posts);
        setSavedStatus('ready');
      } catch (error) {
        console.error('Failed to fetch saved articles:', error);
        // Keep a list that already loaded.
        if (active) setSavedStatus((prev) => (prev === 'ready' ? prev : 'error'));
      }
    }

    const refetchWhenVisible = () => {
      if (document.visibilityState === 'visible') fetchSavedArticles();
    };

    fetchSavedArticles();
    document.addEventListener('visibilitychange', refetchWhenVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', refetchWhenVisible);
    };
  }, [isOwner, user?.id, activeTab]);

  const handleRemoveSavedArticle = async (postId: number | string) => {
    setRemoveFailed(false);
    try {
      const res = await fetch(`/api/saved-posts?postId=${encodeURIComponent(String(postId))}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setSavedArticles((prev) => prev.filter((a) => a.id !== postId));
    } catch (err) {
      console.error('Failed to remove saved article:', err);
      setRemoveFailed(true);
    }
  };

  // Synced totals across articles: views and likes
  const totalViews = useMemo(() => {
    return writtenArticles.reduce(
      (sum, art) => sum + Number(art.views_count ?? 0),
      0
    );
  }, [writtenArticles]);

  const totalLikes = useMemo(() => {
    return writtenArticles.reduce(
      (sum, art) => sum + Number(art.likes_count ?? 0),
      0
    );
  }, [writtenArticles]);

  const writtenPage = pageOf(writtenArticles);
  const savedPage = pageOf(savedArticles);

  // XP formula: 1 follow = 5 XP, 1 view = 1 XP, 1 like = 2 XP, 1 article = 25 XP
  const followXP = followersCount * 5;
  const viewXP = totalViews * 1;
  const likeXP = totalLikes * 2;
  const articleXP = writtenArticles.length * 25;
  const points = followXP + viewXP + likeXP + articleXP;

  const currentLevelObj =
    COC_LEVELS.slice()
      .reverse()
      .find((l) => points >= l.minXP) || COC_LEVELS[0];
  const nextLevelObj = COC_LEVELS.find((l) => l.level === currentLevelObj.level + 1);

  const progressPercent = nextLevelObj
    ? Math.min(
        100,
        Math.max(
          0,
          Math.floor(
            ((points - currentLevelObj.minXP) / (nextLevelObj.minXP - currentLevelObj.minXP)) *
              100
          )
        )
      )
    : 100;

  // Trigger celebration animation automatically when level increases after load
  useEffect(() => {
    if (isLoading) return;

    if (!hasInitializedLevelRef.current) {
      hasInitializedLevelRef.current = true;
      prevLevelRef.current = currentLevelObj.level;
      return;
    }

    if (currentLevelObj.level > prevLevelRef.current) {
      setCelebrationLevel(currentLevelObj);
      const timer = setTimeout(() => {
        setCelebrationLevel(null);
      }, 5000);
      prevLevelRef.current = currentLevelObj.level;
      return () => clearTimeout(timer);
    }

    prevLevelRef.current = currentLevelObj.level;
  }, [currentLevelObj, isLoading]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isOwner) return;
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      // The page keeps its own copy, so it can go on without the account's picture.
      await user?.setProfileImage({ file }).catch((err) => {
        console.error('Failed to update the account picture:', err);
      });
      const uploadedUrl = await uploadImageFile(file);
      if (uploadedUrl) {
        setProfileAvatarUrl(uploadedUrl);
        await persistProfile({ avatarUrl: uploadedUrl });
      }
    } catch (err) {
      console.error('Avatar upload failed:', err);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isOwner) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const localUrl = URL.createObjectURL(file);
    setCoverPhoto(localUrl);
    setIsUploadingCover(true);

    try {
      const uploadedUrl = await uploadImageFile(file);
      if (uploadedUrl) {
        setProfileCoverUrl(uploadedUrl);
        await persistProfile({ coverUrl: uploadedUrl });
      } else {
        setCoverPhoto(null);
      }
    } catch (err) {
      console.error('Cover upload failed:', err);
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSaveName = async () => {
    const cleaned = tempName.trim();
    if (isOwner && cleaned && cleaned !== displayName) {
      if (!(await saveProfile({ displayName: cleaned }))) {
        alert('Your name could not be saved. Please try again.');
        return false;
      }
      setDisplayName(cleaned);
    }
    setIsEditingName(false);
    return true;
  };

  const handleSaveBio = async () => {
    if (!isOwner || bioDraft === null || bioStatus === 'saving') return true;
    const cleaned = bioDraft.trim();
    setBioStatus('saving');
    if (await saveProfile({ bio: cleaned })) {
      setBio(cleaned);
      setBioDraft(null);
      setBioStatus('saved');
      return true;
    }
    setBioStatus('failed');
    return false;
  };

  const handleStartEditing = () => {
    setTempName(displayName);
    setBioStatus('idle');
    setIsEditing(true);
  };

  // Leaves edit mode only once everything typed has been saved.
  const handleFinishEditing = async () => {
    if (isEditingName && !(await handleSaveName())) return;
    if (!(await handleSaveBio())) return;
    setIsChoosingFandom(false);
    setIsEditing(false);
  };

  const handleSaveContactInfo = async () => {
    if (!isOwner || isSavingContact) return;
    setIsSavingContact(true);
    const cleanedEmail = tempEmail.trim();
    const cleanedInsta = tempInstagram.trim();

    try {
      setContactEmail(cleanedEmail);
      setInstagramUrl(cleanedInsta);
      await persistProfile({
        contactEmail: cleanedEmail,
        instagramUrl: cleanedInsta,
      });
      setIsEditingContact(false);
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!isLoaded) return;
    if (!user) {
      const returnUrl = encodeURIComponent(pathname || `/user-profile/${targetSlug}`);
      router.push(`/sign-in?redirect_url=${returnUrl}`);
      return;
    }
    if (isOwner || isTogglingFollow) return;

    setIsTogglingFollow(true);
    const prevFollowing = isFollowing;
    const prevCount = followersCount;

    setIsFollowing(!prevFollowing);
    setFollowersCount((c) => Math.max(0, c + (prevFollowing ? -1 : 1)));

    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(targetSlug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'follow' }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsFollowing(Boolean(data.isFollowing));
        if (typeof data.followersCount === 'number') {
          setFollowersCount(data.followersCount);
        }
        if (Array.isArray(data.followers)) {
          setFollowersList(data.followers);
        }
      } else {
        setIsFollowing(prevFollowing);
        setFollowersCount(prevCount);
      }
    } catch (err) {
      console.error('Follow toggle error:', err);
      setIsFollowing(prevFollowing);
      setFollowersCount(prevCount);
    } finally {
      setIsTogglingFollow(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!contactEmail) return;
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const resolvedCoverSrc = profileCoverUrl || coverPhoto;
  const resolvedAvatarSrc = profileAvatarUrl || (isOwner ? user?.imageUrl : null);
  const resolvedInstaHref = formatInstagramHref(instagramUrl);

  return (
    <div className="min-h-screen bg-black text-white pb-16 relative overflow-x-clip">
      <style jsx global>{`
        @keyframes cocBurstUp {
          0% {
            transform: translateY(24px) scale(0.5) rotate(0deg);
            opacity: 0;
          }
          25% {
            opacity: 1;
          }
          100% {
            transform: translateY(-190px) scale(1.25) rotate(24deg);
            opacity: 0;
          }
        }
        @keyframes cocBadgePop {
          0% {
            transform: scale(0.75);
          }
          50% {
            transform: scale(1.12);
          }
          100% {
            transform: scale(1);
          }
        }
        .coc-particle {
          animation: cocBurstUp 1.8s ease-out infinite;
        }
        .coc-badge-pop {
          animation: cocBadgePop 0.65s cubic-bezier(0.22, 1, 0.36, 1);
        }
      `}</style>

      {/* Level-Up Celebration Banner */}
      {celebrationLevel && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg pointer-events-auto">
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#b5ff42] bg-zinc-950/95 p-5 shadow-[0_0_50px_rgba(181,255,66,0.35)]">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {CELEBRATION_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  style={{
                    left: p.left,
                    animationDelay: p.delay,
                    color: p.color,
                  }}
                  className="coc-particle absolute bottom-0 text-base select-none"
                >
                  {p.icon}
                </span>
              ))}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="coc-badge-pop w-14 h-14 rounded-2xl bg-[#1a2e05] border border-[#b5ff42] flex items-center justify-center text-3xl shadow-inner">
                  {celebrationLevel.badge}
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#b5ff42]">
                    🎉 Level Up! Tier {celebrationLevel.level} Unlocked
                  </p>
                  <h4 className="text-lg font-black text-white">{celebrationLevel.name}</h4>
                  <p className="text-xs text-zinc-300">Perk: {celebrationLevel.perk}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCelebrationLevel(null)}
                className="text-zinc-400 hover:text-white text-xs font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cover Photo */}
      <div className="relative h-48 md:h-64 w-full bg-zinc-900 border-b border-zinc-800 overflow-hidden">
        {resolvedCoverSrc ? (
          <Image src={resolvedCoverSrc} alt="Cover" fill unoptimized className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-900 via-zinc-800 to-black opacity-60"></div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black via-black/70 to-transparent pointer-events-none"></div>

        {canEdit && (
          <label className="absolute bottom-4 right-4 bg-black/80 hover:bg-black text-[#b5ff42] border border-[#b5ff42]/30 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition z-10">
            {isUploadingCover ? 'Uploading...' : 'Change Cover'}
            <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
          </label>
        )}
      </div>

      {/* Profile Header */}
      <div className="max-w-5xl mx-auto px-6 relative -mt-16 flex flex-col md:flex-row items-center md:items-end justify-between gap-4 z-20">
        <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left w-full">
          <div className="relative group">
            <div className="w-28 h-28 rounded-full border-4 border-[#b5ff42] overflow-hidden bg-black shadow-xl relative flex items-center justify-center">
              {resolvedAvatarSrc ? (
                <Image src={resolvedAvatarSrc} alt="Avatar" fill unoptimized className="object-cover" />
              ) : (
                <span className="text-3xl font-black text-[#b5ff42]">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            {canEdit && (
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 text-[#b5ff42] hover:bg-black/75 transition rounded-full text-xs font-bold cursor-pointer">
                {isUploadingAvatar ? 'Saving...' : 'Change Picture'}
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            )}
          </div>

          <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  {isEditingName && canEdit ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        className="bg-black border border-[#b5ff42] rounded px-2 py-1 text-lg font-black text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={handleSaveName}
                        className="bg-[#b5ff42] text-black text-xs font-bold px-3 py-1.5 rounded cursor-pointer hover:bg-[#a2ef2d]"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setTempName(displayName);
                          setIsEditingName(false);
                        }}
                        className="text-zinc-400 text-xs hover:text-white px-2 py-1 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <h1 className="text-2xl font-black">{displayName}</h1>
                      {canEdit && (
                        <button
                          onClick={() => {
                            setTempName(displayName);
                            setIsEditingName(true);
                          }}
                          className="text-xs text-[#b5ff42] border border-[#b5ff42]/30 px-2 py-0.5 rounded hover:bg-[#b5ff42]/10 transition cursor-pointer"
                        >
                          Edit Name
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Follower & Following Stats + Follow & Message Boxes */}
              <div className="flex items-center gap-4 justify-center md:justify-end">
                <button
                  onClick={() => setShowFollowersModal(true)}
                  className="text-center cursor-pointer hover:opacity-80 transition group"
                >
                  <span className="block text-sm font-black text-white group-hover:text-[#b5ff42]">
                    {followersCount}
                  </span>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                    Followers
                  </span>
                </button>

                <button
                  onClick={() => setShowFollowingModal(true)}
                  className="text-center cursor-pointer hover:opacity-80 transition group"
                >
                  <span className="block text-sm font-black text-white group-hover:text-[#b5ff42]">
                    {followingCount}
                  </span>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                    Following
                  </span>
                </button>

                <div className="flex items-center gap-2 pl-2">
                  {isOwner && (
                    <button
                      type="button"
                      onClick={isEditing ? handleFinishEditing : handleStartEditing}
                      disabled={!isProfileLoaded}
                      className="px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer bg-[#b5ff42] text-black hover:bg-[#a2ef2d] disabled:opacity-40 disabled:cursor-default"
                    >
                      {isEditing ? 'Done' : 'Edit profile'}
                    </button>
                  )}
                  {!isOwner && (
                    <button
                      onClick={handleFollowToggle}
                      disabled={isTogglingFollow}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        isFollowing
                          ? 'bg-zinc-800 text-white hover:bg-zinc-700 border border-zinc-700'
                          : 'bg-[#b5ff42] text-black hover:bg-[#a2ef2d]'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}

                  {/* Message Button & Contact Popover (2 Boxes: Email + Instagram) */}
                  <div className="relative flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMessagePopover((prev) => !prev);
                        setIsEditingContact(false);
                      }}
                      className={`inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 hover:border-[#b5ff42]/50 text-white px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                        canEdit ? 'rounded-l-lg' : 'rounded-lg'
                      }`}
                    >
                      <span className="text-[#b5ff42]">✉️</span>
                      <span>Message</span>
                    </button>

                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setTempEmail(contactEmail);
                          setTempInstagram(instagramUrl);
                          setIsEditingContact(true);
                          setShowMessagePopover(true);
                        }}
                        title="Edit Contact Info"
                        className="bg-zinc-900 border-t border-b border-r border-zinc-800 hover:border-[#b5ff42]/50 text-zinc-400 hover:text-[#b5ff42] px-2.5 py-2 rounded-r-lg text-xs transition cursor-pointer flex items-center justify-center h-full"
                      >
                        ✏️
                      </button>
                    )}

                    {showMessagePopover && (
                      <div className="absolute right-0 top-12 z-50 bg-zinc-950 border border-zinc-800 p-4 rounded-2xl shadow-2xl w-80 text-left space-y-3">
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                          <p className="text-xs font-extrabold text-[#b5ff42] uppercase tracking-wider">
                            {isEditingContact ? 'Edit Contact Details' : `Connect with ${displayName}`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMessagePopover(false);
                              setIsEditingContact(false);
                            }}
                            className="text-zinc-400 hover:text-white text-xs font-bold cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>

                        {isEditingContact && isOwner ? (
                          <div className="space-y-3">
                            <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-1.5">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Email Address
                              </label>
                              <input
                                type="email"
                                value={tempEmail}
                                onChange={(e) => setTempEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#b5ff42]"
                              />
                            </div>

                            <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-1.5">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Instagram Handle or URL
                              </label>
                              <input
                                type="text"
                                value={tempInstagram}
                                onChange={(e) => setTempInstagram(e.target.value)}
                                placeholder="@krishna_writer or https://instagram.com/..."
                                className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#b5ff42]"
                              />
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setIsEditingContact(false)}
                                className="text-zinc-400 text-xs hover:text-white px-2.5 py-1.5 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleSaveContactInfo}
                                disabled={isSavingContact}
                                className="bg-[#b5ff42] text-black text-xs font-bold px-3.5 py-1.5 rounded-lg cursor-pointer hover:bg-[#a2ef2d]"
                              >
                                {isSavingContact ? 'Saving...' : 'Save Contact'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="bg-zinc-900 border border-zinc-800 hover:border-[#b5ff42]/40 rounded-xl p-3 transition">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b5ff42]">
                                  Email
                                </span>
                                {contactEmail && (
                                  <button
                                    type="button"
                                    onClick={handleCopyEmail}
                                    className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
                                  >
                                    {copiedEmail ? 'Copied!' : 'Copy'}
                                  </button>
                                )}
                              </div>
                              {contactEmail ? (
                                <a
                                  href={`mailto:${contactEmail}`}
                                  className="text-xs font-semibold text-white hover:text-[#b5ff42] break-all block"
                                >
                                  {contactEmail}
                                </a>
                              ) : (
                                <p className="text-xs text-zinc-500">No email added yet.</p>
                              )}
                            </div>

                            <div className="bg-zinc-900 border border-zinc-800 hover:border-[#b5ff42]/40 rounded-xl p-3 transition">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#b5ff42] block mb-1">
                                Instagram
                              </span>
                              {resolvedInstaHref ? (
                                <a
                                  href={resolvedInstaHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#b5ff42] break-all"
                                >
                                  <span>📸</span>
                                  <span>{instagramUrl}</span>
                                </a>
                              ) : (
                                <p className="text-xs text-zinc-500">No Instagram added yet.</p>
                              )}
                            </div>

                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTempEmail(contactEmail);
                                  setTempInstagram(instagramUrl);
                                  setIsEditingContact(true);
                                }}
                                className="w-full text-center bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[#b5ff42] text-xs font-bold py-2 rounded-lg transition cursor-pointer"
                              >
                                Edit Contact Links
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Badges & Fandom Row */}
            <div className="flex flex-wrap items-center gap-2 mt-3 relative">
              <div
                className={`coc-badge-pop inline-flex items-center gap-2 px-3 py-1 border rounded-full text-xs font-bold ${currentLevelObj.accent}`}
              >
                <span>{currentLevelObj.badge}</span>
                <span>
                  Lv.{currentLevelObj.level} • {currentLevelObj.name}
                </span>
              </div>

              <div className="relative">
                {(canEdit || fandom) && (
                  <button
                    onClick={() => canEdit && setIsChoosingFandom(!isChoosingFandom)}
                    className={`inline-flex items-center gap-2 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-200 text-xs font-bold transition duration-300 shadow-md group ${
                      canEdit
                        ? 'hover:border-[#b5ff42] hover:text-white transform hover:scale-105 active:scale-95 cursor-pointer'
                        : 'cursor-default'
                    }`}
                  >
                    <span className="animate-bounce">{fandom ? fandom.emoji : '🎯'}</span>
                    <span>{fandom ? `Fan of: ${fandom.name}` : 'Which Fan Are You?'}</span>
                    {canEdit && (
                      <span className="text-[10px] text-[#b5ff42] group-hover:rotate-180 transition-transform duration-300">
                        ▼
                      </span>
                    )}
                  </button>
                )}

                {isChoosingFandom && canEdit && (
                  <div className="absolute left-0 md:left-auto md:right-0 top-10 z-50 bg-zinc-900 border border-zinc-800 p-3 rounded-xl shadow-2xl w-56 text-left space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase text-[#b5ff42] tracking-wider px-2 pb-1">
                      Select Your Fandom
                    </p>
                    {fandomOptions.map((opt) => (
                      <button
                        key={opt.name}
                        onClick={async () => {
                          setFandom(opt);
                          setIsChoosingFandom(false);
                          await persistProfile({ fandom: opt.name });
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition duration-200 cursor-pointer ${
                          fandom?.name === opt.name
                            ? 'bg-[#1a2e05] text-[#b5ff42] border border-[#b5ff42]/40'
                            : 'bg-black/40 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        <span className="text-base">{opt.emoji}</span>
                        <span>{opt.name}</span>
                        {fandom?.name === opt.name && (
                          <span className="ml-auto text-[#b5ff42] text-[10px]">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-5xl mx-auto px-6 mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="space-y-6">
          <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 shadow-lg">
            <h2 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider mb-3">
              Bio
            </h2>
            {canEdit ? (
              <>
                <textarea
                  aria-label="Bio"
                  value={bioDraft ?? bio}
                  disabled={!isProfileLoaded || bioStatus === 'saving'}
                  placeholder="Write a short bio about yourself"
                  onChange={(e) => {
                    setBioDraft(e.target.value);
                    setBioStatus('idle');
                  }}
                  className="w-full bg-black border border-zinc-800 rounded-lg p-3 text-sm text-zinc-200 focus:outline-none focus:border-[#b5ff42] resize-none h-24"
                ></textarea>
                <div className="flex items-center justify-between gap-3 mt-2">
                  <p
                    role="status"
                    className={`text-xs ${bioStatus === 'failed' ? 'text-red-400' : 'text-zinc-400'}`}
                  >
                    {bioStatus === 'failed'
                      ? 'Your bio could not be saved. Please try again.'
                      : bioStatus === 'saved'
                        ? 'Bio saved.'
                        : ''}
                  </p>
                  <button
                    type="button"
                    onClick={handleSaveBio}
                    disabled={bioDraft === null || bioStatus === 'saving'}
                    className="shrink-0 bg-[#b5ff42] text-black text-xs font-bold px-3 py-1.5 rounded cursor-pointer hover:bg-[#a2ef2d] disabled:opacity-40 disabled:cursor-default"
                  >
                    {bioStatus === 'saving' ? 'Saving...' : 'Save bio'}
                  </button>
                </div>
              </>
            ) : (
              <p
                className={`text-sm leading-relaxed whitespace-pre-line ${bio ? 'text-zinc-300' : 'text-zinc-500'}`}
              >
                {bio || (isProfileLoaded ? 'No bio yet.' : '')}
              </p>
            )}
          </div>

          {/* Automatic Clash of Clans XP & League Card */}
          <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider">
                League &amp; XP
              </h2>
              <span className="text-xs font-bold text-zinc-400">
                {currentLevelObj.badge} {currentLevelObj.name}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-300">Total XP</span>
              <span className="text-lg font-black text-[#b5ff42]">
                {points.toLocaleString()} XP
              </span>
            </div>

            {/* Synced Stats & XP Breakdown */}
            <div className="bg-black/60 border border-zinc-900 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Followers ({followersCount.toLocaleString()} × 5 XP)</span>
                <span className="text-white font-semibold">+{followXP.toLocaleString()} XP</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Views ({totalViews.toLocaleString()} × 1 XP)</span>
                <span className="text-white font-semibold">+{viewXP.toLocaleString()} XP</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Likes ({totalLikes.toLocaleString()} × 2 XP)</span>
                <span className="text-white font-semibold">+{likeXP.toLocaleString()} XP</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Articles ({writtenArticles.length.toLocaleString()} × 25 XP)</span>
                <span className="text-white font-semibold">+{articleXP.toLocaleString()} XP</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>
                  {currentLevelObj.badge} {currentLevelObj.name}
                </span>
                <span>
                  {nextLevelObj ? `${nextLevelObj.badge} ${nextLevelObj.name}` : 'Max League'}
                </span>
              </div>
              <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#b5ff42] h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-zinc-500 text-right mt-1">
                {nextLevelObj
                  ? `${Math.max(0, nextLevelObj.minXP - points).toLocaleString()} XP to ${nextLevelObj.name}`
                  : '1,000,000 XP Legend Reached!'}
              </p>
            </div>

            {/* 8 League Badges Strip */}
            <div className="pt-1">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider block mb-2">
                8 League Badges (1M XP = Legend)
              </span>
              <div className="grid grid-cols-8 gap-1 text-center">
                {COC_LEVELS.map((lvl) => {
                  const unlocked = points >= lvl.minXP;
                  return (
                    <div
                      key={lvl.level}
                      title={`${lvl.name} (${lvl.minXP.toLocaleString()} XP)`}
                      className={`py-1.5 rounded-lg border text-xs transition ${
                        unlocked
                          ? 'bg-zinc-900 border-[#b5ff42]/40 opacity-100'
                          : 'bg-black/40 border-zinc-900 opacity-35 grayscale'
                      }`}
                    >
                      {lvl.badge}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-3">
              <span className="text-[10px] text-[#b5ff42] uppercase font-bold tracking-wider block mb-1">
                Active Perk
              </span>
              <p className="text-xs text-zinc-300 font-medium">{currentLevelObj.perk}</p>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="md:col-span-2 space-y-6">
          <div className="flex bg-zinc-950 p-1.5 border border-zinc-900 rounded-xl gap-2">
            <button
              onClick={() => setActiveTab('articles')}
              className={`flex-1 py-2.5 text-xs font-bold uppercase rounded-lg transition cursor-pointer ${
                activeTab === 'articles'
                  ? 'bg-[#b5ff42] text-black shadow-lg'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              Articles ({writtenArticles.length})
            </button>
            {isOwner && (
              <button
                onClick={() => setActiveTab('saved')}
                className={`flex-1 py-2.5 text-xs font-bold uppercase rounded-lg transition cursor-pointer ${
                  activeTab === 'saved'
                    ? 'bg-[#b5ff42] text-black shadow-lg'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                Saved Articles{savedStatus === 'ready' && ` (${savedArticles.length})`}
              </button>
            )}
          </div>

          <div
            id="articles"
            className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 shadow-lg min-h-[320px] scroll-mt-28"
          >
            {activeTab === 'articles' && (
              <div>
                <h2 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider mb-4">
                  Articles Written
                </h2>
                {isLoading ? (
                  <p className="text-sm text-zinc-500">Loading articles...</p>
                ) : writtenArticles.length === 0 ? (
                  <p className="text-sm text-zinc-500">No published articles yet.</p>
                ) : (
                  <div className="space-y-3">
                    {writtenPage.posts.map((art) => (
                      <Link
                        key={art.id}
                        href={art.slug ? `/posts/${art.slug}` : `/posts/${art.id}`}
                        className="flex justify-between items-center bg-zinc-900 p-3 rounded-lg border border-zinc-800 hover:border-zinc-700 transition block"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-[#1a2e05] text-[#b5ff42] px-2 py-0.5 rounded font-bold uppercase">
                              {art.category}
                            </span>
                            <span className="text-[11px] text-zinc-400">
                              {art.created_at ? new Date(art.created_at).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-zinc-200 mt-1">{art.title}</h3>
                        </div>
                        <div className="text-right space-y-0.5">
                          <span className="block text-xs text-[#b5ff42] font-semibold">
                            {art.views_count ?? '0'} Views
                          </span>
                          <span className="block text-[11px] text-zinc-400">
                            ❤️ {art.likes_count ?? '0'}
                          </span>
                        </div>
                      </Link>
                    ))}
                    <Pagination page={writtenPage.page} pages={writtenPage.pages} target="articles" />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'saved' && (
              <div>
                <h2 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider mb-4">
                  Saved Articles
                </h2>
                {removeFailed && (
                  <p role="alert" className="text-sm text-red-400 mb-3">
                    That article could not be removed. Please try again.
                  </p>
                )}
                {savedStatus === 'loading' ? (
                  <p className="text-sm text-zinc-500">Loading saved articles...</p>
                ) : savedStatus === 'error' ? (
                  <p className="text-sm text-red-400">
                    Your saved articles could not be loaded. Please refresh the page.
                  </p>
                ) : savedArticles.length === 0 ? (
                  <p className="text-sm text-zinc-500">No saved articles yet.</p>
                ) : (
                  <div className="space-y-3">
                    {savedPage.posts.map((art) => (
                      <div
                        key={art.id}
                        className="flex justify-between items-center bg-zinc-900 p-3 rounded-lg border border-zinc-800"
                      >
                        <Link
                          href={art.slug ? `/posts/${art.slug}` : `/posts/${art.id}`}
                          className="flex-1 pr-3 hover:opacity-90 transition"
                        >
                          <span className="text-[10px] bg-[#1a2e05] text-[#b5ff42] px-2 py-0.5 rounded font-bold uppercase">
                            {art.category}
                          </span>
                          <h3 className="text-sm font-bold text-zinc-200 mt-1 hover:text-[#b5ff42] transition">
                            {art.title}
                          </h3>
                        </Link>
                        <button
                          onClick={() => handleRemoveSavedArticle(art.id)}
                          className="text-xs text-red-400 hover:text-red-300 px-2 py-1 cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <Pagination page={savedPage.page} pages={savedPage.pages} target="articles" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Followers Modal Popup */}
      {showFollowersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-md p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider">
                Followers ({followersList.length})
              </h3>
              <button
                onClick={() => setShowFollowersModal(false)}
                className="text-zinc-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {followersList.length === 0 ? (
                <p className="text-xs text-zinc-500">No followers yet.</p>
              ) : (
                followersList.map((follower, idx) => {
                  const fSlug = follower.slug || toSlug(follower.name || '');
                  return (
                    <div
                      key={follower.id || idx}
                      className="flex items-center justify-between bg-zinc-900 p-2.5 rounded-lg border border-zinc-800"
                    >
                      <div className="flex items-center gap-3">
                        {follower.avatar ? (
                          <img
                            src={follower.avatar}
                            alt={follower.name}
                            className="w-9 h-9 rounded-full object-cover border border-[#b5ff42]/40"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-black border border-[#b5ff42]/40 flex items-center justify-center text-xs font-bold text-[#b5ff42]">
                            {(follower.name || 'R').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-white">{follower.name}</p>
                          {fSlug && <p className="text-[10px] text-zinc-400">@{fSlug}</p>}
                        </div>
                      </div>
                      {fSlug ? (
                        <Link
                          href={`/user-profile/${encodeURIComponent(fSlug)}`}
                          onClick={() => setShowFollowersModal(false)}
                          className="text-[10px] bg-black text-[#b5ff42] border border-[#b5ff42]/30 px-2.5 py-1 rounded-md font-semibold hover:bg-[#b5ff42]/10"
                        >
                          View Profile
                        </Link>
                      ) : (
                        <span className="text-[10px] bg-black text-[#b5ff42] border border-[#b5ff42]/30 px-2.5 py-1 rounded-md font-semibold">
                          Follower
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Following Modal Popup */}
      {showFollowingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-md p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-extrabold uppercase text-[#b5ff42] tracking-wider">
                Following ({followingList.length})
              </h3>
              <button
                onClick={() => setShowFollowingModal(false)}
                className="text-zinc-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {followingList.length === 0 ? (
                <p className="text-xs text-zinc-500">Not following anyone yet.</p>
              ) : (
                followingList.map((followedUser, idx) => {
                  const fSlug = followedUser.slug || toSlug(followedUser.name || '');
                  return (
                    <div
                      key={followedUser.slug || idx}
                      className="flex items-center justify-between bg-zinc-900 p-2.5 rounded-lg border border-zinc-800"
                    >
                      <div className="flex items-center gap-3">
                        {followedUser.avatar ? (
                          <img
                            src={followedUser.avatar}
                            alt={followedUser.name}
                            className="w-9 h-9 rounded-full object-cover border border-[#b5ff42]/40"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-black border border-[#b5ff42]/40 flex items-center justify-center text-xs font-bold text-[#b5ff42]">
                            {(followedUser.name || 'W').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-white">{followedUser.name}</p>
                          {fSlug && <p className="text-[10px] text-zinc-400">@{fSlug}</p>}
                        </div>
                      </div>
                      {fSlug && (
                        <Link
                          href={`/user-profile/${encodeURIComponent(fSlug)}`}
                          onClick={() => setShowFollowingModal(false)}
                          className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 px-2.5 py-1 rounded-md font-semibold"
                        >
                          View Profile
                        </Link>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}