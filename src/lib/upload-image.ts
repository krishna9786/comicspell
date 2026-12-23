import { upload } from '@vercel/blob/client';

// Shared by the browser and by /api/upload, which enforces the same rules.
// No SVG: it can carry scripts.
export const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export const UPLOAD_FOLDER = 'uploads/';

export type UploadResult = { url: string; error?: undefined } | { url?: undefined; error: string };

// Sends the file from the browser straight to Vercel Blob. Going through our own
// server would fail above 4.5MB, Vercel's limit for a request body.
export async function uploadImage(file: File): Promise<UploadResult> {
  const extension = IMAGE_EXTENSIONS[file.type];
  if (!extension) return { error: 'Please upload a JPG, PNG, WebP, GIF or AVIF image' };
  if (file.size > MAX_IMAGE_SIZE) return { error: 'File size exceeds 5MB limit' };

  const baseName =
    file.name
      .replace(/\.[^.]*$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 80) || 'image';

  try {
    const blob = await upload(`${UPLOAD_FOLDER}${baseName}.${extension}`, file, {
      access: 'public',
      handleUploadUrl: '/api/upload',
      contentType: file.type,
    });
    return { url: blob.url };
  } catch (error) {
    console.error('Image upload failed:', error);
    return { error: 'Image upload failed. Check that you are signed in, then try again.' };
  }
}
