import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

interface Card {
  name?: string;
  type?: string;
  [key: string]: unknown;
}

// The dataset is a static file (api-v7.min.json) that `node main.js` can regenerate.
// Cache the parsed array and re-read only when the file's mtime changes.
let cache: { mtime: number; data: Card[] | null } = { mtime: 0, data: null };

function loadCards(): Card[] {
  const file = path.join(process.cwd(), 'api-v7.min.json');
  const mtime = fs.statSync(file).mtimeMs;
  if (!cache.data || mtime !== cache.mtime) {
    const raw = fs.readFileSync(file, 'utf8');
    cache = { mtime, data: (JSON.parse(raw) as { data: Card[] }).data };
  }
  return cache.data;
}

function intParam(value: string | null, fallback: number): number {
  const n = parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const search = (searchParams.get('search') || '').trim();
  const type = searchParams.get('type') || 'All';
  const limit = Math.min(Math.max(intParam(searchParams.get('limit'), 50), 1), 500);
  const offset = Math.max(intParam(searchParams.get('offset'), 0), 0);

  let data = loadCards();
  if (type && type !== 'All') {
    data = data.filter((c) => c.type === type);
  }
  if (search) {
    const q = search.toLowerCase();
    data = data.filter((c) => (c.name || '').toLowerCase().includes(q));
  }

  const total = data.length;
  const page = data.slice(offset, offset + limit);
  return NextResponse.json({
    data: page,
    total,
    limit,
    offset,
    hasMore: offset + page.length < total,
  });
}
