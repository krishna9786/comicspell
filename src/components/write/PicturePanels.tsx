'use client';

import { useState } from 'react';
import {
  MAX_COLLAGE_PHOTOS,
  MAX_FAN_POSTS,
  collageHtml,
  fanPostProblem,
  fansHtml,
  readPostUrl,
  type CollagePhoto,
  type FanPost,
  type Picture,
} from '@/lib/article-parts';
import { checkRights } from '@/lib/image-credit';
import { uploadImage } from '@/lib/upload-image';

/** The first thing to fix about a picture's credit, or null. */
export const photoProblem = (photo: CollagePhoto) =>
  checkRights(photo.credit, photo.src.split('/').pop() ?? '', null).find((f) => f.level === 'fix')
    ?.message ?? null;

async function measure(file: File): Promise<{ width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close();
    return { width, height };
  } catch {
    // The layout then assumes a usual shape.
    return { width: 0, height: 0 };
  }
}

/** Uploads pictures one after the other and hands over each one that worked. */
export function usePictureUpload(onNotice: (message: string) => void) {
  const [isUploading, setIsUploading] = useState(false);

  const upload = async (files: File[], free: number, onAdd: (picture: Picture) => void) => {
    onNotice(files.length > free ? `There is only room for ${free} more, so the rest was left out.` : '');
    setIsUploading(true);
    try {
      for (const file of files.slice(0, free)) {
        const [result, size] = await Promise.all([uploadImage(file), measure(file)]);
        if (result.url) onAdd({ src: result.url, ...size });
        else onNotice(result.error ?? 'The image could not be uploaded.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  return { isUploading, upload };
}

function AddPictures({
  label,
  disabled,
  onPick,
}: {
  label: string;
  disabled: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label
      className={`relative inline-block rounded-lg border border-dashed border-zinc-600 px-4 py-2 text-sm font-bold text-(--accent) transition focus-within:border-(--accent) ${
        disabled ? 'opacity-60' : 'cursor-pointer hover:border-(--accent)'
      }`}
    >
      {label}
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          // So that the same file can be picked again.
          e.target.value = '';
          if (files.length > 0) onPick(files);
        }}
        className="sr-only"
      />
    </label>
  );
}

/** What readers will get. Its links are off, so a click can't leave the article. */
function PartPreview({ html }: { html: string }) {
  return (
    <div
      inert
      className="text-zinc-300 [&_a]:text-orange-400 [&_a]:underline [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-white"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function PictureRow({
  src,
  name,
  problem,
  onRemove,
  children,
}: {
  src: string;
  name: string;
  problem: string | null;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <img
        src={src}
        alt=""
        className="h-16 w-16 shrink-0 rounded-lg border border-zinc-700 bg-black object-cover"
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        {children}
        {problem && <p className="text-xs text-orange-300">{problem}</p>}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${name}`}
        className="h-8 w-8 shrink-0 cursor-pointer rounded-full bg-zinc-800 text-xs text-white hover:text-red-400"
      >
        ✕
      </button>
    </li>
  );
}

interface PanelProps<T> {
  items: T[];
  onChange: (update: (items: T[]) => T[]) => void;
  isUploading: boolean;
  onPick: (files: File[]) => void;
  fieldClassName: string;
}

const without = <T,>(index: number) => (items: T[]) => items.filter((_, i) => i !== index);
const changed = <T,>(index: number, change: Partial<T>) => (items: T[]) =>
  items.map((item, i) => (i === index ? { ...item, ...change } : item));

/** Pictures inside the article, each with its credit. */
export function CollagePanel({
  items,
  onChange,
  isUploading,
  onPick,
  fieldClassName,
}: PanelProps<CollagePhoto>) {
  return (
    <div className="space-y-3 border-t border-zinc-800 px-4 py-4">
      <p className="text-sm font-bold text-white">
        Collage ({items.length} of {MAX_COLLAGE_PHOTOS})
      </p>
      <PartPreview html={collageHtml(items)} />
      <ul className="space-y-3">
        {items.map((photo, i) => (
          <PictureRow
            key={photo.src}
            src={photo.src}
            name={`collage picture ${i + 1}`}
            problem={photoProblem(photo)}
            onRemove={() => onChange(without(i))}
          >
            <input
              type="text"
              aria-label={`Credit for collage picture ${i + 1}`}
              placeholder="Credit: Marvel Studios, or Jane Doe / Unsplash"
              value={photo.credit}
              onChange={(e) => onChange(changed<CollagePhoto>(i, { credit: e.target.value }))}
              className={fieldClassName}
            />
          </PictureRow>
        ))}
      </ul>
      {items.length < MAX_COLLAGE_PHOTOS && (
        <AddPictures
          label={isUploading ? 'Uploading…' : '+ Add pictures'}
          disabled={isUploading}
          onPick={onPick}
        />
      )}
    </div>
  );
}

/** "What fans are saying": screenshots of posts, with their links and writers. */
export function FansPanel({
  items,
  onChange,
  isUploading,
  onPick,
  fieldClassName,
  onClose,
}: PanelProps<FanPost> & { onClose: () => void }) {
  const setUrl = (i: number, post: FanPost, url: string) => {
    // A link to a post on X names its writer. A name typed by hand stays.
    const before = readPostUrl(post.url)?.author ?? '';
    const author = readPostUrl(url)?.author ?? '';
    const name = post.name === before && (author || before) ? author : post.name;
    onChange(changed<FanPost>(i, { url, name }));
  };

  return (
    <div className="space-y-3 border-t border-zinc-800 px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-white">
          What fans are saying ({items.length} of {MAX_FAN_POSTS})
        </p>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer text-sm text-zinc-300 hover:text-white"
        >
          Remove section
        </button>
      </div>
      <p className="text-xs text-zinc-400">
        Add screenshots of public posts on X or Reddit, with the link and username of each. The
        section goes at the end of your article.
      </p>
      {items.length > 0 && <PartPreview html={fansHtml(items)} />}
      <ul className="space-y-4">
        {items.map((post, i) => (
          <PictureRow
            key={post.src}
            src={post.src}
            name={`fan post ${i + 1}`}
            problem={fanPostProblem(post)}
            onRemove={() => onChange(without(i))}
          >
            <input
              type="url"
              aria-label={`Link to fan post ${i + 1}`}
              placeholder="Link to the post on X or Reddit"
              value={post.url}
              onChange={(e) => setUrl(i, post, e.target.value)}
              className={fieldClassName}
            />
            <input
              type="text"
              aria-label={`Username for fan post ${i + 1}`}
              placeholder="Username, such as @name or u/name"
              value={post.name}
              onChange={(e) => onChange(changed<FanPost>(i, { name: e.target.value }))}
              className={fieldClassName}
            />
          </PictureRow>
        ))}
      </ul>
      {items.length < MAX_FAN_POSTS && (
        <AddPictures
          label={isUploading ? 'Uploading…' : '+ Add screenshots'}
          disabled={isUploading}
          onPick={onPick}
        />
      )}
    </div>
  );
}
