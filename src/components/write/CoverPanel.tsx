'use client';

import CoverImage from '@/components/CoverImage';
import type { Cover } from '@/components/write/use-cover';
import { withFocus, type Focus } from '@/lib/cover';

// The shapes of the boxes on the site.
const BOXES = [
  { label: 'Home page card', shape: 'aspect-[1.8]' },
  { label: 'Card on a phone', shape: 'aspect-[1.34]' },
  { label: 'Spotlight', shape: 'aspect-[2.33]' },
  { label: 'Article page', shape: 'aspect-[2.69]' },
];

const LINK_BUTTON =
  'cursor-pointer text-sm font-semibold text-(--accent) underline underline-offset-2 hover:text-white';

const within = (value: number) => Math.min(1, Math.max(0, value));

const sameFocus = (a: Focus, b: Focus) =>
  Math.abs(a.x - b.x) < 0.002 && Math.abs(a.y - b.y) < 0.002;

const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-0.02, 0],
  ArrowRight: [0.02, 0],
  ArrowUp: [0, -0.02],
  ArrowDown: [0, 0.02],
};

/** The whole picture, with a marker on the part that stays in view. */
function FocusPicker({
  preview,
  focus,
  onChange,
}: {
  preview: string;
  focus: Focus;
  onChange: (focus: Focus) => void;
}) {
  const moveTo = (e: React.PointerEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onChange({
      ...focus,
      x: within((e.clientX - box.left) / box.width),
      y: within((e.clientY - box.top) / box.height),
    });
  };

  return (
    <button
      type="button"
      aria-label="Crop centre. Use the arrow keys to move it."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        moveTo(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(e);
      }}
      onKeyDown={(e) => {
        const step = STEPS[e.key];
        if (!step) return;
        e.preventDefault();
        onChange({ ...focus, x: within(focus.x + step[0]), y: within(focus.y + step[1]) });
      }}
      className="relative mx-auto block max-w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
    >
      <img src={preview} alt="" draggable={false} className="block max-h-72 max-w-full" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-(--accent)/40 shadow-[0_0_0_2px_#000]"
        style={{ left: `${focus.x * 100}%`, top: `${focus.y * 100}%` }}
      />
    </button>
  );
}

function FilePicker({ onPick, children }: { onPick: (file: File) => void; children: React.ReactNode }) {
  return (
    <>
      {children}
      <input
        type="file"
        accept="image/*"
        aria-label="Featured image"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          // So that the same file can be picked again.
          e.target.value = '';
        }}
        className="sr-only"
      />
    </>
  );
}

/** The featured image: upload, automatic crop, credit, and what the checks found. */
export default function CoverPanel({
  cover,
  className,
  fieldClassName,
}: {
  cover: Cover;
  className: string;
  fieldClassName: string;
}) {
  const { preview, focus, autoFocus, findings } = cover;
  const isAuto = Boolean(focus && autoFocus && sameFocus(focus, autoFocus));

  return (
    <div className={`${className} space-y-3`}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold text-white">Featured image</span>
        {cover.isUploading ? (
          <span className="text-zinc-300">Uploading…</span>
        ) : cover.uploadedUrl ? (
          <span className="font-semibold text-[#b5ff42]">✓ Uploaded</span>
        ) : null}
      </div>

      {preview ? (
        <>
          {focus ? (
            <FocusPicker preview={preview} focus={focus} onChange={cover.setFocus} />
          ) : (
            <img
              src={preview}
              alt="Featured image"
              className="mx-auto block max-h-72 max-w-full rounded-xl border border-zinc-700"
            />
          )}

          <p className="text-xs text-zinc-400" role="status">
            {cover.isChecking
              ? 'Finding the best crop…'
              : isAuto
                ? 'Cropped automatically around the circle. Drag it to change the crop.'
                : focus
                  ? 'Cropped around the circle. Drag it to change the crop.'
                  : 'This picture is cropped around its middle.'}
          </p>

          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <label className={`${LINK_BUTTON} relative focus-within:text-white`}>
              <FilePicker onPick={cover.choose}>Change image</FilePicker>
            </label>
            {autoFocus && !isAuto && (
              <button
                type="button"
                onClick={() => cover.setFocus(autoFocus)}
                className={LINK_BUTTON}
              >
                Crop automatically
              </button>
            )}
          </div>

          <div className="grid max-w-md grid-cols-2 items-end gap-3">
            {BOXES.map(({ label, shape }) => (
              <figure key={label} className="space-y-1">
                <div
                  className={`relative ${shape} overflow-hidden rounded-lg border border-zinc-700 bg-black`}
                >
                  <CoverImage imageUrl={withFocus(preview, focus)} />
                </div>
                <figcaption className="text-xs text-zinc-400">{label}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ) : (
        <label className="relative flex aspect-video max-w-md cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-zinc-700 bg-black text-center transition hover:border-(--accent) focus-within:border-(--accent)">
          <FilePicker onPick={cover.choose}>
            <span className="px-4 text-sm text-zinc-300">
              <span className="block font-bold text-(--accent)">Choose an image</span>
              JPG, PNG, WebP, GIF or AVIF, up to 5 MB. It is cropped for you.
            </span>
          </FilePicker>
        </label>
      )}

      {cover.canRetry && (
        <button
          type="button"
          onClick={cover.retry}
          className="w-full cursor-pointer rounded-lg bg-[#b5ff42] px-4 py-2 text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
        >
          Try the upload again
        </button>
      )}

      <label className="block space-y-2">
        <span className="text-sm font-bold text-white">Image credit</span>
        <input
          type="text"
          value={cover.credit}
          onChange={(e) => cover.setCredit(e.target.value)}
          placeholder="Marvel Studios, or Jane Doe / Unsplash"
          aria-describedby="image-checks"
          className={fieldClassName}
        />
      </label>

      <div id="image-checks">
        {preview && findings.length === 0 && !cover.isChecking && (
          <p className="text-sm text-[#b5ff42]">✓ No problems found with the image or its credit</p>
        )}
        {findings.length > 0 && (
          <ul className="space-y-2 text-sm">
            {findings.map(({ level, message }) => (
              <li
                key={message}
                className={`rounded-lg border-l-4 bg-black px-3 py-2 ${
                  level === 'fix'
                    ? 'border-orange-400 text-orange-300'
                    : 'border-zinc-500 text-zinc-300'
                }`}
              >
                <span className="font-bold">{level === 'fix' ? 'Please fix: ' : 'Note: '}</span>
                {message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
