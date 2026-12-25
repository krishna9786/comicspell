// The crop of a cover image travels with its address, as a part that browsers don't
// send: "https://…/photo.jpg#focus=0.66,0.38,1.7778". It names the point that has to
// stay in view, from the left and the top, and the picture's width divided by its height.

export interface Focus {
  x: number;
  y: number;
  /** Width divided by height. */
  aspect: number;
}

const FOCUS = /#focus=([\d.]+),([\d.]+),([\d.]+)$/;

export function splitCover(imageUrl: string): { src: string; focus: Focus | null } {
  const match = imageUrl.match(FOCUS);
  if (!match) return { src: imageUrl, focus: null };

  const src = imageUrl.slice(0, match.index);
  const [x, y, aspect] = match.slice(1).map(Number);
  const isValid = x <= 1 && y <= 1 && aspect > 0 && Number.isFinite(aspect);
  return { src, focus: isValid ? { x, y, aspect } : null };
}

/** The address of the picture itself, for places that don't crop it. */
export const coverSrc = (imageUrl: string) => splitCover(imageUrl).src;

export function withFocus(src: string, focus: Focus | null): string {
  if (!src || !focus) return src;
  const { x, y, aspect } = focus;
  return `${src}#focus=${+x.toFixed(3)},${+y.toFixed(3)},${+aspect.toFixed(4)}`;
}

/**
 * Where a picture that covers its box has to sit so that the focus is in the middle, or
 * as near to it as the picture's edges allow. The box must be a size container; its
 * own size is only known to the browser, so the sum is left to CSS.
 */
export function focusPosition({ x, y, aspect }: Focus): string {
  const width = `max(100cqw, ${100 * aspect}cqh)`;
  const height = `max(100cqh, ${100 / aspect}cqw)`;
  return [
    `clamp(100cqw - ${width}, 50cqw - ${x} * ${width}, 0px)`,
    `clamp(100cqh - ${height}, 50cqh - ${y} * ${height}, 0px)`,
  ].join(' ');
}
