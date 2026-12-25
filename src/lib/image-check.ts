import 'server-only';
import { imageSize } from 'image-size';
import { coverSrc } from '@/lib/cover';
import {
  checkRights,
  checkSize,
  readFileNotes,
  type CoverFinding,
  type FileNotes,
} from '@/lib/image-credit';
import { MAX_IMAGE_SIZE } from '@/lib/upload-image';

export interface CoverReview {
  /**
   * 'fix': the writer has to change something. 'hold': a person should look before it
   * goes live. 'ok': nothing was found, which is not proof that it may be used.
   */
  verdict: 'ok' | 'hold' | 'fix';
  findings: CoverFinding[];
}

const isUpload = (src: string) =>
  /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\//i.test(src);

const CANT_OPEN: CoverFinding = {
  level: 'warn',
  message: 'The picture could not be opened for a check. Please look at it.',
};

async function readUpload(src: string): Promise<{ notes: FileNotes | null; findings: CoverFinding[] }> {
  try {
    const res = await fetch(src, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok || Number(res.headers.get('content-length')) > MAX_IMAGE_SIZE) {
      return { notes: null, findings: [CANT_OPEN] };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const { width, height, orientation = 1 } = imageSize(bytes);
    return {
      notes: readFileNotes(bytes),
      // From 5 on, the picture is stored lying on its side.
      findings: orientation >= 5 ? checkSize(height, width) : checkSize(width, height),
    };
  } catch (error) {
    console.error('Failed to check a cover image:', error);
    return { notes: null, findings: [CANT_OPEN] };
  }
}

/** Looks at an article's cover and its credit. An article without a cover has no problem. */
export async function reviewCover(
  imageUrl: string | null | undefined,
  imageCredit: string | null | undefined
): Promise<CoverReview> {
  if (!imageUrl) return { verdict: 'ok', findings: [] };

  const src = coverSrc(imageUrl);
  // Only our own uploads are opened: any other address could point anywhere.
  const file = isUpload(src)
    ? await readUpload(src)
    : {
        notes: null,
        findings: src.startsWith('/')
          ? []
          : [
              {
                level: 'warn' as const,
                message: 'The picture is on another website. Please upload it here instead.',
              },
            ],
      };

  const fileName = src.split('/').pop() ?? '';
  const findings = [...checkRights(imageCredit, fileName, file.notes), ...file.findings];
  const verdict = findings.some(({ level }) => level === 'fix')
    ? 'fix'
    : findings.length > 0
      ? 'hold'
      : 'ok';
  return { verdict, findings };
}
