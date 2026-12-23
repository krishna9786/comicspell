// src/app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { IMAGE_EXTENSIONS, MAX_IMAGE_SIZE, UPLOAD_FOLDER } from '@/lib/upload-image';

// Gives a signed-in user a short-lived token to upload one image to Vercel Blob.
// The file itself never passes through here; Blob enforces the type and size below.
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Please sign in to upload images' }, { status: 401 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error('Image upload failed: BLOB_READ_WRITE_TOKEN is not set');
    return NextResponse.json({ error: 'Image uploads are not set up' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(UPLOAD_FOLDER)) throw new Error('Invalid upload path');
        return {
          allowedContentTypes: Object.keys(IMAGE_EXTENSIONS),
          maximumSizeInBytes: MAX_IMAGE_SIZE,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Image upload failed:', error);
    return NextResponse.json({ error: 'Failed to upload image' }, { status: 400 });
  }
}
