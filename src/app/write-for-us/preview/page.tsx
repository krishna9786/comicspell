'use client';

import React, { useMemo, useSyncExternalStore } from 'react';
import CoverImage from '@/components/CoverImage';
import { ARTICLE_HTML_STYLES } from '@/lib/article-styles';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { getEmbedVideoUrl } from '@/lib/video';

interface PreviewData {
  title: string;
  content: string;
  category: string;
  imageUrl: string;
  imageCredit: string;
  videoUrl: string;
  collageImages: string[];
  createdAt: string;
}

const ENDING_TAG = '#behappy ✌️';

// The article to preview, as JSON: from the link if it has one, else from storage.
function readPreviewJson(): string {
  try {
    if (window.location.hash.startsWith('#data=')) {
      const encoded = decodeURIComponent(window.location.hash.slice(6));
      return decodeURIComponent(escape(atob(encoded)));
    }
  } catch {
    // fall back to storage
  }

  try {
    return (
      localStorage.getItem('comicspell_preview_post') ||
      sessionStorage.getItem('comicspell_preview_post') ||
      ''
    );
  } catch {
    return '';
  }
}

function parsePreview(json: string): PreviewData | null {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function prepareHtmlForPreview(rawContent: string): string {
  // If old markdown/plain text was passed, convert cleanly; otherwise keep HTML
  let html = /<[a-z][\s\S]*>/i.test(rawContent)
    ? rawContent
    : rawContent
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`)
        .join('');

  // Strip duplicate trailing #behappy tags, then append once at the very end
  const plainCheck = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();

  if (!/#behappy\s*✌️\s*$/i.test(plainCheck)) {
    html = `${html}<p class="pt-3 font-semibold text-[#b5ff42]">${ENDING_TAG}</p>`;
  }

  return html;
}

export default function ArticlePreviewPage() {
  const json = useSyncExternalStore(subscribeToHash, readPreviewJson, () => '');
  const post = useMemo(() => parsePreview(json), [json]);

  if (!post) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-300 flex items-center justify-center p-6">
        <p className="text-sm">No preview article found. Click Preview in the editor first.</p>
      </div>
    );
  }

  const embedSrc = getEmbedVideoUrl(post.videoUrl || '');
  const formattedHtml = prepareHtmlForPreview(post.content || '');

  return (
    <article className="min-h-screen bg-[#0a0a0a] text-zinc-200 py-10 px-5">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-3 border-b border-zinc-800 pb-6">
          <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#1a2e05] text-[#b5ff42] border border-[#b5ff42]/30">
            {post.category || 'Article'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
            {post.title}
          </h1>
          <p className="text-xs text-zinc-400">
            Preview · {new Date(post.createdAt).toLocaleDateString()}
          </p>
        </div>

        {post.imageUrl && (
          <div className="space-y-1.5">
            {/* The same shape as on the article page. */}
            <div className="relative h-[336px] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 md:h-auto md:aspect-[2.69]">
              <CoverImage imageUrl={post.imageUrl} />
            </div>
            {post.imageCredit && (
              <p className="text-[11px] text-zinc-500">{post.imageCredit}</p>
            )}
          </div>
        )}

        <div
          className={`space-y-4 text-base leading-relaxed ${ARTICLE_HTML_STYLES}`}
          dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(formattedHtml) }}
        />

        {post.collageImages && post.collageImages.length > 0 && (
          <div className="my-5 p-4 rounded-2xl bg-[#141414] border border-zinc-800 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
              Collage ({post.collageImages.length}/7)
            </p>
            <div
              className={`grid ${
                post.collageImages.length === 1
                  ? 'grid-cols-1'
                  : post.collageImages.length === 2 || post.collageImages.length === 4
                  ? 'grid-cols-2'
                  : 'grid-cols-2 sm:grid-cols-3'
              } gap-3`}
            >
              {post.collageImages.slice(0, 7).map((src, idx) => (
                <div
                  key={idx}
                  className="rounded-xl overflow-hidden border border-zinc-800 bg-black aspect-video"
                >
                  <img
                    src={src}
                    alt={`Collage ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {embedSrc && (
          <div className="pt-4 space-y-2">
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
    </article>
  );
}