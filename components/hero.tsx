import { HeroDeck } from '@/components/hero-deck';
import { ZIP_BATCH } from '@/lib/card';

// Card artwork in public/hero/ was downloaded once from YGOPRODeck (see README).
const BACKDROP = [
  10000020, 89631139, 5405694, 46986414, 44508094, 10000000,
  84013237, 74677422, 38033121, 10000010, 70095154, 33396948,
];
export function Hero({ total, archetypes }: { total: number; archetypes: number }) {
  return (
    <section className="hero--ygo ground-inverse" aria-labelledby="hero-h">
      <div className="hero-art" aria-hidden="true">
        {BACKDROP.map((id) => (
          <img key={id} src={`/hero/art-${id}.jpg`} alt="" />
        ))}
      </div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <img className="hero-logo" src="/logo-yugioh.png" alt="Yu-Gi-Oh! Trading Card Game" />
          <h1 id="hero-h">Find your card. Keep the art.</h1>
          <p className="t-lead">
            Filter the whole database by type, attribute, level and ATK, then download the card
            images you want.
          </p>
          <div className="btn-row">
            <a className="btn btn--primary" href="#deck">Browse cards</a>
            <a className="btn btn--secondary" href="#download">Download card images</a>
          </div>
          <dl className="hero-stats">
            <div><dt>Cards</dt><dd>{total ? total.toLocaleString() : '—'}</dd></div>
            <div><dt>Archetypes</dt><dd>{archetypes ? archetypes.toLocaleString() : '—'}</dd></div>
            <div><dt>Per ZIP</dt><dd>{ZIP_BATCH}</dd></div>
          </dl>
        </div>
        <HeroDeck />
      </div>
    </section>
  );
}
