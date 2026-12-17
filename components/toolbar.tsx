'use client';

import { useState } from 'react';
import { ZIP_BATCH } from '@/lib/card';

export const NO_FILTERS = {
  type: '', attribute: '', race: '', level: '', archetype: '', atkMin: '', atkMax: '', sort: '',
};
export type Filters = typeof NO_FILTERS;

export interface Facets {
  type: string[];
  attribute: string[];
  race: string[];
  archetype: string[];
  level: number[];
  total: number;
}

const SELECTS = [
  { key: 'type', label: 'Card type', all: 'All types' },
  { key: 'attribute', label: 'Attribute', all: 'All attributes' },
  { key: 'race', label: 'Race or property', all: 'All races' },
  { key: 'level', label: 'Level or rank', all: 'Any level' },
  { key: 'archetype', label: 'Archetype', all: 'All archetypes' },
] as const;

const SORTS = [
  ['', 'Sort: name A–Z'],
  ['name-desc', 'Sort: name Z–A'],
  ['atk', 'Sort: highest ATK'],
  ['def', 'Sort: highest DEF'],
  ['level', 'Sort: highest level'],
];

export function Toolbar(props: {
  search: string;
  onSearch: (value: string) => void;
  filters: Filters;
  onFilters: (value: Filters) => void;
  facets: Facets | null;
  query: string;
  total: number;
}) {
  const { search, onSearch, filters, onFilters, facets, query, total } = props;
  const [open, setOpen] = useState(false);
  // The chosen batch belongs to one set of results: a new query starts again at the first.
  const [batch, setBatch] = useState({ query, index: 0 });
  const index = batch.query === query ? batch.index : 0;
  const set = (key: keyof Filters, value: string) => onFilters({ ...filters, [key]: value });
  const active = Object.values(filters).filter(Boolean).length;
  const batches = Math.ceil(total / ZIP_BATCH);
  const range = (i: number) =>
    `${(i * ZIP_BATCH + 1).toLocaleString()}–${Math.min((i + 1) * ZIP_BATCH, total).toLocaleString()}`;
  const count = Math.min(ZIP_BATCH, total - index * ZIP_BATCH);

  return (
    <div className="wrap toolbar">
      <div className="controls">
        <input
          type="search"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Search cards by name"
        />
        <button
          type="button"
          className="btn btn--secondary controls__toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Filters{active ? ` (${active})` : ''}
        </button>
      </div>

      <div className="filters" data-open={open ? '' : undefined}>
        {SELECTS.map(({ key, label, all }) => (
          <select key={key} value={filters[key]} onChange={(e) => set(key, e.target.value)} aria-label={label}>
            <option value="">{all}</option>
            {(facets?.[key] ?? []).map((option) => (
              <option key={option} value={option}>
                {key === 'level' ? `Level / Rank ${option}` : option}
              </option>
            ))}
          </select>
        ))}
        {(['atkMin', 'atkMax'] as const).map((key) => (
          <input
            key={key}
            type="number"
            min="0"
            step="100"
            placeholder={key === 'atkMin' ? 'Min ATK' : 'Max ATK'}
            aria-label={key === 'atkMin' ? 'Minimum ATK' : 'Maximum ATK'}
            value={filters[key]}
            onChange={(e) => set(key, e.target.value)}
          />
        ))}
        <select value={filters.sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort cards">
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={!active && !search}
          onClick={() => {
            onFilters(NO_FILTERS);
            onSearch('');
          }}
        >
          Clear filters
        </button>
      </div>

      <div className="download-bar" id="download">
        <p>
          <strong>Card images</strong>
          <span>
            {total ? `${total.toLocaleString()} matching. Each ZIP holds up to ${ZIP_BATCH}.` : 'No cards to download.'}
          </span>
        </p>
        {batches > 1 ? (
          <select
            value={index}
            onChange={(e) => setBatch({ query, index: Number(e.target.value) })}
            aria-label="Which cards to download"
          >
            {Array.from({ length: batches }, (_, i) => (
              <option key={i} value={i}>Cards {range(i)}</option>
            ))}
          </select>
        ) : null}
        {total ? (
          <a className="btn btn--primary" href={`/api/download/images?${query}${query ? '&' : ''}batch=${index}`} download>
            Download {count} {count === 1 ? 'image' : 'images'} (ZIP)
          </a>
        ) : null}
      </div>
    </div>
  );
}
