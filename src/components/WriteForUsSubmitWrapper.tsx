'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import WriteForUsClient, { type SubmitResult } from '@/components/WriteForUsClient';
import type { WriterProfile } from '@/lib/types';

export default function WriteForUsSubmitWrapper({
  writer,
  canPublish,
}: {
  writer: WriterProfile;
  canPublish: boolean;
}) {
  const router = useRouter();

  // The profile opens in its own tab, so pick up changes when the writer comes back.
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => document.removeEventListener('visibilitychange', refreshWhenVisible);
  }, [router]);

  const handleSubmitAction = async (formData: FormData): Promise<SubmitResult> => {
    const status = String(formData.get('status') || 'draft');

    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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

    // Only the admin's articles go live straight away; the rest wait for review.
    if (data.post?.status === 'published') {
      router.push(`/posts/${data.post.slug}`);
      return {};
    }
    return { submitted: status === 'published' ? 'review' : 'draft' };
  };

  return (
    <WriteForUsClient
      writer={writer}
      canPublish={canPublish}
      onSubmitAction={handleSubmitAction}
    />
  );
}
