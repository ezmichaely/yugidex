import { NextResponse } from 'next/server';
import { cardFacets } from '@/lib/card-query';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(cardFacets());
}
