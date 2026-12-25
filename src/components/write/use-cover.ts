import { useEffect, useRef, useState } from 'react';
import { splitCover, withFocus, type Focus } from '@/lib/cover';
import { checkRights, type CoverFinding } from '@/lib/image-credit';
import { inspectImage, type Inspection } from '@/lib/inspect-image';
import { uploadImage } from '@/lib/upload-image';
import type { Post } from '@/lib/types';

const CANT_READ: CoverFinding = {
  level: 'warn',
  message: 'This picture could not be checked or cropped automatically. Look at the previews.',
};

/** The featured image of an article in the editor: its upload, crop, credit and checks. */
export function useCover(
  initialPost: Post | null | undefined,
  onNotice: (message: string) => void
) {
  const [initial] = useState(() => splitCover(initialPost?.image_url || ''));
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(initial.src);
  const [uploadedUrl, setUploadedUrl] = useState(initial.src);
  const [isUploading, setIsUploading] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(initial.focus);
  const [credit, setCredit] = useState(initialPost?.image_credit || '');
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [couldNotRead, setCouldNotRead] = useState(false);
  // Counts the pictures picked, so that a slow answer about an earlier one is dropped.
  const pickRef = useRef(0);

  // A cover that was saved before is looked at again; its crop stays as it was.
  useEffect(() => {
    if (!initial.src) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(initial.src, { cache: 'no-store' });
        if (!res.ok) throw new Error(`The cover answered ${res.status}`);
        const found = await inspectImage(await res.blob());
        if (active && pickRef.current === 0) setInspection(found);
      } catch (error) {
        console.error('Failed to look at the saved cover:', error);
      }
    })();
    return () => {
      active = false;
    };
  }, [initial.src]);

  useEffect(() => {
    if (!preview.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const send = async (picked: File) => {
    const pick = pickRef.current;
    setIsUploading(true);
    onNotice('');
    const { url, error } = await uploadImage(picked);
    if (pick !== pickRef.current) return null;
    setIsUploading(false);
    if (!url) {
      onNotice(error ?? 'The image could not be uploaded.');
      return null;
    }
    setUploadedUrl(url);
    return url;
  };

  const look = async (picked: File) => {
    const pick = pickRef.current;
    let found: Inspection | null = null;
    try {
      found = await inspectImage(picked);
    } catch (error) {
      console.error('Failed to look at the picture:', error);
    }
    if (pick !== pickRef.current) return;
    setInspection(found);
    setCouldNotRead(!found);
    setFocus(found?.focus ?? null);
  };

  const choose = (picked: File) => {
    pickRef.current += 1;
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
    setUploadedUrl('');
    setInspection(null);
    setCouldNotRead(false);
    setFocus(null);
    return Promise.all([send(picked), look(picked)]);
  };

  const reset = () => {
    pickRef.current += 1;
    setFile(null);
    setPreview('');
    setUploadedUrl('');
    setIsUploading(false);
    setFocus(null);
    setCredit('');
    setInspection(null);
    setCouldNotRead(false);
  };

  const fileName = file?.name ?? preview.split('/').pop() ?? '';
  const findings: CoverFinding[] = preview
    ? [
        ...checkRights(credit, fileName, inspection?.notes ?? null),
        ...(inspection?.findings ?? []),
        ...(couldNotRead ? [CANT_READ] : []),
      ]
    : [];

  const isChecking = Boolean(file) && !inspection && !couldNotRead;

  return {
    preview,
    uploadedUrl,
    isUploading,
    canRetry: Boolean(file) && !uploadedUrl && !isUploading,
    retry: () => (file ? send(file) : Promise.resolve(null)),
    choose,
    reset,
    focus,
    setFocus,
    autoFocus: inspection?.focus ?? null,
    isChecking,
    /** The article can't be saved yet, because its picture or crop would be missing. */
    isBusy: isUploading || isChecking,
    credit,
    setCredit,
    findings,
    /** What the article is saved with. */
    address: (src = uploadedUrl) => withFocus(src, focus),
  };
}

export type Cover = ReturnType<typeof useCover>;
