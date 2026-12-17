// Server only: reads the dataset from disk. Shared by the grid API and the image downloads,
// so "download these results" always matches what the grid shows.
import fs from 'node:fs';
import path from 'node:path';
import type { Card } from '@/lib/card';

let cache: { mtime: number; data: Card[] } | null = null;

export function loadCards(): Card[] {
  const file = path.join(process.cwd(), 'api-v7.min.json');
  const mtime = fs.statSync(file).mtimeMs;
  if (!cache || mtime !== cache.mtime) {
    cache = { mtime, data: (JSON.parse(fs.readFileSync(file, 'utf8')) as { data: Card[] }).data };
  }
  return cache.data;
}

const SORTS: Record<string, (a: Card, b: Card) => number> = {
  'name-desc': (a, b) => b.name.localeCompare(a.name),
  atk: (a, b) => (b.atk ?? -1) - (a.atk ?? -1),
  def: (a, b) => (b.def ?? -1) - (a.def ?? -1),
  level: (a, b) => (b.level ?? -1) - (a.level ?? -1),
};

export function queryCards(params: URLSearchParams): Card[] {
  const search = (params.get('search') || '').trim().toLowerCase();
  const exact = (['type', 'attribute', 'race', 'archetype'] as const)
    .map((key) => [key, params.get(key)] as const)
    .filter(([, value]) => value && value !== 'All');
  const number = (key: string) => (params.get(key) ? Number(params.get(key)) : null);
  const level = number('level');
  const atkMin = number('atkMin');
  const atkMax = number('atkMax');

  const found = loadCards().filter(
    (c) =>
      (!search || c.name.toLowerCase().includes(search)) &&
      exact.every(([key, value]) => c[key] === value) &&
      (level === null || c.level === level) &&
      (atkMin === null || (c.atk !== undefined && c.atk >= atkMin)) &&
      (atkMax === null || (c.atk !== undefined && c.atk >= 0 && c.atk <= atkMax))
  );
  const sort = SORTS[params.get('sort') || ''];
  return sort ? found.sort(sort) : found;
}

export function cardFacets() {
  const data = loadCards();
  const list = (pick: (c: Card) => string | undefined) =>
    Array.from(new Set(data.map(pick).filter((v): v is string => Boolean(v)))).sort();
  return {
    type: list((c) => c.type),
    attribute: list((c) => c.attribute),
    race: list((c) => c.race),
    archetype: list((c) => c.archetype),
    level: Array.from(new Set(data.flatMap((c) => (c.level === undefined ? [] : [c.level])))).sort((a, b) => a - b),
    total: data.length,
  };
}
