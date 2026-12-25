import type { Focus } from '@/lib/cover';
import {
  checkSize,
  readFileNotes,
  type CoverFinding,
  type FileNotes,
} from '@/lib/image-credit';

export interface Inspection {
  focus: Focus;
  notes: FileNotes;
  findings: CoverFinding[];
}

const middle = (start: number, length: number, whole: number) => (start + length / 2) / whole;

/**
 * Finds the part of a picture that has to stay in view. A narrow crop says where the
 * subject is from left to right, and a wide one where it is from top to bottom.
 */
async function findFocus(picture: ImageBitmap): Promise<Focus> {
  const { default: smartcrop } = await import('smartcrop');
  const { width, height } = picture;
  const aspect = width / height;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1024 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);

  const crop = async (shape: number) =>
    (await smartcrop.crop(canvas, { width: shape * 100, height: 100, ruleOfThirds: false }))
      .topCrop;
  const narrow = await crop(Math.min(0.6, aspect * 0.6));
  const wide = await crop(Math.max(2.33, aspect * 1.3));
  return {
    x: middle(narrow.x, narrow.width, canvas.width),
    y: middle(wide.y, wide.height, canvas.height),
    aspect,
  };
}

/** Whether the picture is blurred or nearly one flat colour. */
function checkLook(picture: ImageBitmap): CoverFinding[] {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 800 / picture.width);
  const width = (canvas.width = Math.max(3, Math.round(picture.width * scale)));
  const height = (canvas.height = Math.max(3, Math.round(picture.height * scale)));
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(picture, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);

  const light = new Float32Array(width * height);
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < light.length; i++) {
    const value = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    light[i] = value;
    sum += value;
    squares += value * value;
  }
  const average = sum / light.length;
  if (squares / light.length - average * average < 36) {
    return [{ level: 'warn', message: 'The picture is almost one flat colour. Is it the right one?' }];
  }

  // Sharp edges anywhere are enough: a soft background is often on purpose.
  const edges: number[] = [];
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const i = y * width + x;
      edges.push(
        Math.abs(4 * light[i] - light[i - 1] - light[i + 1] - light[i - width] - light[i + width])
      );
    }
  }
  edges.sort((a, b) => a - b);
  return edges[Math.floor(edges.length * 0.99)] < BLURRED
    ? [{ level: 'warn', message: 'The picture looks blurry. Use a sharper version if you have one.' }]
    : [];
}

const BLURRED = 12;

/** Everything the browser can tell about a picture before it is sent. */
export async function inspectImage(file: Blob): Promise<Inspection> {
  const picture = await createImageBitmap(file);
  try {
    return {
      focus: await findFocus(picture),
      notes: readFileNotes(new Uint8Array(await file.arrayBuffer())),
      findings: [...checkSize(picture.width, picture.height), ...checkLook(picture)],
    };
  } finally {
    picture.close();
  }
}
