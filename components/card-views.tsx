'use client';

import { type Card, cardLook, imageSrc } from '@/lib/card';

export const VIEWS = ['cards', 'gallery', 'list'] as const;
export type View = (typeof VIEWS)[number];

const LABELS: Record<View, { text: string; icon: string }> = {
  cards: { text: 'Cards', icon: 'M2 2h5v12H2zM9 2h5v12H9z' },
  gallery: { text: 'Gallery', icon: 'M2 2h3v5H2zM6.500 2h3v5h-3zM11 2h3v5h-3zM2 9h3v5H2zM6.500 9h3v5h-3zM11 9h3v5h-3z' },
  list: { text: 'List', icon: 'M2 3h12v2H2zM2 7h12v2H2zM2 11h12v2H2z' },
};

export function ViewToggle({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div className="view-toggle" role="group" aria-label="Card layout">
      {VIEWS.map((v) => (
        <button key={v} type="button" aria-pressed={v === view} onClick={() => onChange(v)}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d={LABELS[v].icon} fill="currentColor" />
          </svg>
          {LABELS[v].text}
        </button>
      ))}
    </div>
  );
}

const stat = (c: Card, frame: string) =>
  c.atk != null || c.def != null
    ? `${c.atk ?? '?'}${frame === 'link' ? ' ATK' : ` / ${c.def ?? '?'}`}`
    : c.race;

const typeLine = (c: Card) => (c.atk != null ? [c.race, c.type] : [c.type]).filter(Boolean).join(' · ');

// One result in the chosen layout. Elements with "tilt" lean toward the pointer (see page.tsx).
export function CardItem({ card: c, view, onOpen }: { card: Card; view: View; onOpen: () => void }) {
  const { frame, pendulum, glyph } = cardLook(c);
  const art = imageSrc(c, view === 'gallery' ? 'small' : 'cropped');

  if (view === 'gallery') {
    return (
      <article className="tile ygo-tile" data-id={c.id}>
        <button type="button" className="gallery-card tilt" aria-haspopup="dialog" aria-label={c.name} onClick={onOpen}>
          {art ? <img src={art} alt="" loading="lazy" /> : null}
        </button>
      </article>
    );
  }

  if (view === 'list') {
    return (
      <article className="tile" data-id={c.id}>
        <button type="button" className="card-row" data-frame={frame} data-pendulum={pendulum} aria-haspopup="dialog" onClick={onOpen}>
          {art ? <img src={art} alt="" loading="lazy" /> : <span />}
          <span className="ygo-badge" aria-hidden="true">{glyph}</span>
          <span className="card-row__name">
            <strong>{c.name}</strong>
            <span>{typeLine(c)}</span>
          </span>
          <span className="card-row__level">{c.level != null ? `${frame === 'xyz' ? 'Rank' : 'Level'} ${c.level}` : ''}</span>
          <span className="card-row__stat">{stat(c, frame)}</span>
        </button>
      </article>
    );
  }

  return (
    <article className="tile span-3 ygo-tile" data-id={c.id}>
      <div className="ygo-card tilt" data-frame={frame} data-pendulum={pendulum} onClick={onOpen}>
        <div className="ygo-card__art">
          {art ? <img src={art} alt="" loading="lazy" /> : null}
        </div>
        <div className="ygo-card__band">
          <span className="ygo-badge ygo-card__badge" title={c.attribute ?? c.type} aria-hidden="true">
            {glyph}
          </span>
          <div className="ygo-card__text">
            <h3 className="ygo-card__name" title={c.name}>{c.name}</h3>
            <p className="ygo-card__type">{typeLine(c)}</p>
          </div>
          <div className="ygo-card__foot">
            <span className="ygo-card__stat">{stat(c, frame)}</span>
            {/* for keyboard users; its click bubbles to the card */}
            <button type="button" className="ygo-card__more" aria-haspopup="dialog" aria-label={`Learn more about ${c.name}`}>
              Learn More
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
