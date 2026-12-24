/** The address to embed a YouTube or Vimeo link from, or null for any other link. */
export function getEmbedVideoUrl(url: string): string | null {
  const trimmed = url.trim();

  const youTube = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (youTube) return `https://www.youtube.com/embed/${youTube[1]}`;

  const vimeo = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;

  return null;
}
