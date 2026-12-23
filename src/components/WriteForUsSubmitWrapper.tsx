// src/components/WriteForUsSubmitWrapper.tsx
'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import WriteForUsClient, { type SubmitResult } from '@/components/WriteForUsClient';

export default function WriteForUsSubmitWrapper({ authorName }: { authorName: string }) {
  const router = useRouter();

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
        author: authorName,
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
    return { submitted: true };
  };

  return <WriteForUsClient onSubmitAction={handleSubmitAction} />;
}
