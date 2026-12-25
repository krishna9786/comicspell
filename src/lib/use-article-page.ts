'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { countPages, readPage } from '@/lib/paging';
import type { Post } from '@/lib/types';

/**
 * One page of published articles, newest first. The first page comes with the site's
 * own HTML; later ones are fetched, and the old page stays until the new one is in.
 */
export function useArticlePage(firstPage: { posts: Post[]; total: number }, category?: string) {
  const page = readPage(useSearchParams().get('page'));
  const first = { page: 1, ...firstPage, failed: false };
  const [fetched, setFetched] = useState(first);
  const loaded = page === 1 ? first : fetched;

  useEffect(() => {
    if (page === 1) return;
    let active = true;

    async function fetchArticles() {
      const params = new URLSearchParams({ page: String(page) });
      if (category) params.set('category', category);
      try {
        const response = await fetch(`/api/posts?${params}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`GET /api/posts failed with status ${response.status}`);
        const { posts, total } = await response.json();
        if (active) setFetched({ page, posts, total, failed: false });
      } catch (error) {
        console.error('Failed to fetch articles:', error);
        if (active) setFetched({ page, posts: [], total: 0, failed: true });
      }
    }

    fetchArticles();
    return () => {
      active = false;
    };
  }, [category, page]);

  return {
    page,
    pages: countPages(loaded.total),
    articles: loaded.posts,
    failed: loaded.failed,
    isChanging: loaded.page !== page,
  };
}
