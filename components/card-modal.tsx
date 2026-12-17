'use client';

import { useEffect, useRef, useState } from 'react';
import { type Card, cardLook, imageSrc } from '@/lib/card';

const SETS_SHOWN = 8;
const VENDORS: Record<string, string> = {
  cardmarket_price: 'Cardmarket',
  tcgplayer_price: 'TCGplayer',
  ebay_price: 'eBay',
  amazon_price: 'Amazon',
  coolstuffinc_price: 'CoolStuffInc',
};
const BANLISTS: Record<string, string> = { ban_tcg: 'TCG', ban_ocg: 'OCG', ban_goat: 'GOAT' };

// Pendulum text arrives as one string with "[ Section ]" markers and a dashed divider.
function textSections(desc: string) {
  const parts = desc.replace(/-{5,}/g, '').split(/\[ (Pendulum Effect|Monster Effect|Flavor Text) \]/);
  const sections = [{ title: 'Card text', body: parts[0] }];
  for (let i = 1; i < parts.length; i += 2) sections.push({ title: parts[i], body: parts[i + 1] ?? '' });
  return sections.map((s) => ({ ...s, body: s.body.trim() })).filter((s) => s.body);
}

function Details({ card, onClose }: { card: Card; onClose: () => void }) {
  const [allSets, setAllSets] = useState(false);
  const [art, setArt] = useState(0);
  const { frame, pendulum, glyph } = cardLook(card);
  const images = card.card_images ?? [];
  const image = imageSrc(card, 'full', art);
  const sets = card.card_sets ?? [];
  const prices = Object.entries(card.card_prices?.[0] ?? {}).filter(
    ([key, price]) => VENDORS[key] && Number(price) > 0
  );
  const banned = Object.entries(card.banlist_info ?? {});
  const stats: [string, string | number | undefined][] = [
    ['Attribute', card.attribute],
    [frame === 'spell' || frame === 'trap' ? 'Property' : 'Type', card.race],
    [frame === 'xyz' ? 'Rank' : 'Level', card.level],
    ['Pendulum scale', card.scale],
    ['Link rating', card.linkval],
    ['Link arrows', card.linkmarkers?.join(', ')],
    ['ATK', card.atk],
    ['DEF', card.def],
    ['Archetype', card.archetype],
    ['Passcode', card.id],
  ];

  return (
    <div className="card-modal__panel">
      <button type="button" className="card-modal__close" onClick={onClose} aria-label="Close details">
        ×
      </button>
      <div className="card-modal__figure">
        {image ? <img src={image} alt={`${card.name} card`} /> : null}
        {images.length > 1 ? (
          <div className="card-modal__arts" role="group" aria-label="Alternate artworks">
            {images.map((alt, i) => (
              <button type="button" key={i} aria-label={`Artwork ${i + 1}`} aria-pressed={i === art} onClick={() => setArt(i)}>
                <img src={imageSrc(card, 'cropped', i) ?? undefined} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        ) : null}
        {image ? (
          <a className="btn btn--primary btn--sm" href={`${image}&download=1`} download>
            Download image
          </a>
        ) : null}
      </div>
      <div className="card-modal__body">
        <header className="card-modal__head" data-frame={frame} data-pendulum={pendulum}>
          <span className="ygo-badge" aria-hidden="true">{glyph}</span>
          <div>
            <h2 id="card-modal-name">{card.name}</h2>
            <p>{card.type}</p>
          </div>
        </header>

        <dl className="card-modal__stats">
          {stats.map(([label, value]) =>
            value === undefined || value === '' ? null : (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            )
          )}
        </dl>

        {textSections(card.desc ?? '').map((s) => (
          <section key={s.title}>
            <h3>{s.title}</h3>
            <p className="card-modal__text">{s.body}</p>
          </section>
        ))}

        {banned.length ? (
          <section>
            <h3>Banlist</h3>
            <ul className="card-modal__chips">
              {banned.map(([key, status]) => (
                <li key={key}>{BANLISTS[key] ?? key}: {status}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {prices.length ? (
          <section>
            <h3>Market prices</h3>
            <ul className="card-modal__chips">
              {prices.map(([key, price]) => (
                <li key={key}>{VENDORS[key]} <strong>{price}</strong></li>
              ))}
            </ul>
          </section>
        ) : null}

        {sets.length ? (
          <section>
            <h3>Printed in ({sets.length})</h3>
            <ul className="card-modal__sets">
              {(allSets ? sets : sets.slice(0, SETS_SHOWN)).map((set, i) => (
                <li key={`${set.set_code}-${i}`}>
                  <span>{set.set_name}</span>
                  <span>
                    {set.set_code} · {set.set_rarity}
                    {Number(set.set_price) > 0 ? ` · ${set.set_price}` : ''}
                  </span>
                </li>
              ))}
            </ul>
            {!allSets && sets.length > SETS_SHOWN ? (
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setAllSets(true)}>
                Show all {sets.length}
              </button>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}

export function CardModal({ card, onClose }: { card: Card | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (card && !ref.current?.open) ref.current?.showModal();
  }, [card]);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      className="card-modal"
      aria-labelledby="card-modal-name"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {card ? <Details key={card.id} card={card} onClose={close} /> : null}
    </dialog>
  );
}
