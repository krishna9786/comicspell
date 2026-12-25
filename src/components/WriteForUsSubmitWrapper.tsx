'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import WriteForUsClient, { type SubmitResult } from '@/components/WriteForUsClient';
import type { Post, WriterProfile } from '@/lib/types';

export default function WriteForUsSubmitWrapper({
  writer,
  canPublish,
  draft,
}: {
  writer: WriterProfile;
  canPublish: boolean;
  draft: Post | null;
}) {
  const router = useRouter();
  // Kept as first opened: a refresh must not put the saved text over newer typing.
  const [initialPost] = useState(draft);
  // The draft that the next save changes. Saving a new article once makes it a draft.
  const draftIdRef = useRef<number | null>(draft?.id ?? null);
  const isSentRef = useRef(false);

  // The profile opens in its own tab, so pick up changes when the writer comes back.
  useEffect(() => {
    const refreshWhenVisible = () => {
      // Once it's sent, there is no draft at this address to load again.
      if (document.visibilityState === 'visible' && !isSentRef.current) router.refresh();
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => document.removeEventListener('visibilitychange', refreshWhenVisible);
  }, [router]);

  const handleSubmitAction = async (formData: FormData): Promise<SubmitResult> => {
    const status = String(formData.get('status') || 'draft');

    const res = await fetch('/api/posts', {
      method: draftIdRef.current ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: draftIdRef.current ?? undefined,
        title: formData.get('title'),
        content: formData.get('content'),
        short_description: formData.get('short_description'),
        category: formData.get('category'),
        image_url: formData.get('image_url'),
        image_credit: formData.get('image_credit'),
        status,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data.error || 'Failed to save article.' };
    }

    if (status !== 'published') {
      draftIdRef.current = data.post.id;
      return { submitted: 'draft' };
    }

    // Only the admin's articles go live straight away; the rest wait for review.
    if (data.post?.status === 'published') {
      router.push(`/posts/${data.post.slug}`);
      return {};
    }
    draftIdRef.current = null;
    isSentRef.current = true;
    return { submitted: 'review', checking: data.checking };
  };

  const handleStartNew = () => {
    isSentRef.current = false;
    if (initialPost) router.push('/write-for-us');
  };

  return (
    <WriteForUsClient
      initialPost={initialPost}
      writer={writer}
      canPublish={canPublish}
      onStartNew={handleStartNew}
      onSubmitAction={handleSubmitAction}
    />
  );
}
