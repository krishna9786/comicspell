import React from 'react';
import { ARTICLE_HTML_STYLES } from '@/lib/article-styles';
import { cleanArticleHtml } from '@/lib/clean-article-html';

const ENDING_TAG = '#behappy ✌️';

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

export default function ArticleBody({ content: rawContent }: { content: string }) {
  // The editor saves HTML; older articles are plain text.
  if (/<[a-z][\s\S]*>/i.test(rawContent)) {
    return (
      <div
        className={`space-y-4 ${ARTICLE_HTML_STYLES}`}
        dangerouslySetInnerHTML={{ __html: cleanArticleHtml(rawContent) }}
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
