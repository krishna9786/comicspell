import { focusPosition, splitCover } from '@/lib/cover';

/**
 * Fills its parent, which must be positioned and have a size of its own, with an
 * article's cover, cropped around the part that matters.
 */
export default function CoverImage({
  imageUrl,
  className = '',
}: {
  imageUrl: string;
  className?: string;
}) {
  const { src, focus } = splitCover(imageUrl);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ containerType: 'size' }}>
      <div
        className={`h-full w-full bg-cover bg-center ${className}`}
        style={{
          backgroundImage: `url(${JSON.stringify(src)})`,
          backgroundPosition: focus ? focusPosition(focus) : undefined,
        }}
      />
    </div>
  );
}
