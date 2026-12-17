import { NextResponse } from 'next/server';
import { queryCards } from '@/lib/card-query';

export const dynamic = 'force-dynamic';

function intParam(value: string | null, fallback: number): number {
  const n = parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const limit = Math.min(Math.max(intParam(params.get('limit'), 50), 1), 500);
  const offset = Math.max(intParam(params.get('offset'), 0), 0);

  const found = queryCards(params);
  const page = found.slice(offset, offset + limit);
  return NextResponse.json({
    data: page,
    total: found.length,
    limit,
    offset,
    hasMore: offset + page.length < found.length,
  });
}
