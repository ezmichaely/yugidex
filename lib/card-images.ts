// Server only. YGOPRODeck asks for images to be pulled once and stored locally (no hotlinking),
// and limits clients to 20 requests a second, so every image goes through this disk cache.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadCards } from '@/lib/card-query';

export type ImageSize = 'full' | 'small' | 'cropped';

const FOLDERS: Record<ImageSize, string> = { full: 'cards', small: 'cards_small', cropped: 'cards_cropped' };
// Serverless hosts only allow writing to the temp directory.
const CACHE = process.env.VERCEL
  ? path.join(os.tmpdir(), 'image-cache')
  : path.join(process.cwd(), '.image-cache');
const GAP_MS = 70; // about 14 requests a second

let ids: { data: unknown; set: Set<number> } | null = null;
const pending = new Map<string, Promise<Buffer>>();
let nextSlot = 0;

// Only ids present in the dataset are fetched; callers never supply a URL.
export function isImageId(id: number): boolean {
  const data = loadCards();
  if (ids?.data !== data) {
    ids = { data, set: new Set(data.flatMap((c) => (c.card_images ?? []).map((i) => Number(i.id)))) };
  }
  return ids.set.has(id);
}

async function download(id: number, size: ImageSize, file: string): Promise<Buffer> {
  const wait = Math.max(0, nextSlot - Date.now());
  nextSlot = Date.now() + wait + GAP_MS;
  await new Promise((resolve) => setTimeout(resolve, wait));
  const res = await fetch(`https://images.ygoprodeck.com/images/${FOLDERS[size]}/${id}.jpg`, {
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Image ${id} failed: ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  // Best effort: a host with a read-only disk still gets the image, just without the cache.
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(`${file}.part`, bytes);
    await fs.rename(`${file}.part`, file);
  } catch (error) {
    console.warn('Image cache write failed', error);
  }
  return bytes;
}

export async function cardImage(id: number, size: ImageSize): Promise<Buffer> {
  const file = path.join(CACHE, size, `${id}.jpg`);
  try {
    return await fs.readFile(file);
  } catch {
    let job = pending.get(file);
    if (!job) {
      job = download(id, size, file).finally(() => pending.delete(file));
      pending.set(file, job);
    }
    return job;
  }
}
