'use client';

import { type PointerEvent, useEffect, useState } from 'react';

const DECK = [
  { id: 89631139, name: 'Blue-Eyes White Dragon' },
  { id: 46986414, name: 'Dark Magician' },
  { id: 44508094, name: 'Stardust Dragon' },
  { id: 10000020, name: 'Slifer the Sky Dragon' },
  { id: 74677422, name: 'Red-Eyes Black Dragon' },
];
const TURN_MS = 3200;

// Carousel fanned like a hand of cards: the front card changes on a timer or by clicking another.
export function HeroDeck() {
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setFront((i) => (i + 1) % DECK.length), TURN_MS);
    return () => clearInterval(timer);
  }, [paused, front]);

  // Pointer tilt and sheen, read by the front card only (see globals.css).
  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    const stage = event.currentTarget;
    const rect = stage.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty('--rx', `${-py * 18}deg`);
    stage.style.setProperty('--ry', `${px * 24}deg`);
    stage.style.setProperty('--hx', `${(px + 0.5) * 100}%`);
    stage.style.setProperty('--hy', `${(py + 0.5) * 100}%`);
  };
  const leave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty('--rx');
    event.currentTarget.style.removeProperty('--ry');
    setPaused(false);
  };

  return (
    <div
      className="hero-deck"
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured cards"
      onPointerEnter={() => setPaused(true)}
      onPointerMove={tilt}
      onPointerLeave={leave}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {DECK.map((card, i) => {
        // Position relative to the front card: -2, -1, 0, 1, 2.
        const half = Math.floor(DECK.length / 2);
        const pos = ((i - front + DECK.length + half) % DECK.length) - half;
        return (
          <button
            key={card.id}
            type="button"
            className="hero-deck__slot"
            data-pos={pos}
            aria-label={`Show ${card.name}`}
            aria-current={pos === 0}
            onClick={() => setFront(i)}
          >
            <span className="hero-deck__card">
              <img src={`/hero/${card.id}.jpg`} alt="" />
              <span className="hero-deck__holo" aria-hidden="true" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
