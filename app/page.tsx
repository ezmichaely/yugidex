'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Button } from '@/components/ui/button';

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

// Yu-Gi-Oh card frame family, used for the colour band under each card.
function cardKind(type?: string): string {
  if (!type) return 'monster';
  if (type.includes('Spell')) return 'spell';
  if (type.includes('Trap')) return 'trap';
  if (type.includes('Fusion')) return 'fusion';
  if (type.includes('Synchro')) return 'synchro';
  if (type.includes('Xyz')) return 'xyz';
  if (type.includes('Link')) return 'link';
  if (type.includes('Ritual')) return 'ritual';
  return 'monster';
}

interface CardImage {
  image_url?: string;
  image_url_small?: string;
}

interface Card {
  id: number;
  name: string;
  type?: string;
  race?: string;
  attribute?: string;
  level?: number;
  atk?: number;
  def?: number;
  card_images?: CardImage[];
}

interface CardsResponse {
  data: Card[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export default function Page() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('All');
  const [cards, setCards] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [types, setTypes] = useState<string[]>(['All']);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const typesRef = useRef<Set<string>>(new Set());
  const requestRef = useRef(0);

  // Debounce the search box so typing does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // The type list only grows: options never disappear mid-session.
  const mergeTypes = useCallback((items: Card[]) => {
    const set = typesRef.current;
    let changed = false;
    for (const item of items) {
      if (item.type && !set.has(item.type)) {
        set.add(item.type);
        changed = true;
      }
    }
    if (changed) setTypes(['All', ...Array.from(set).sort()]);
  }, []);

  const fetchCards = useCallback(
    async (offset: number, signal?: AbortSignal): Promise<CardsResponse> => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set('limit', String(PAGE_SIZE));
        params.set('offset', String(offset));
        if (query) params.set('search', query);
        if (type !== 'All') params.set('type', type);
        const res = await fetch(`/api/cards?${params.toString()}`, { signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return (await res.json()) as CardsResponse;
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    },
    [query, type]
  );

  // Reload the first page whenever the debounced search, the type or a retry changes.
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    async function loadFirstPage() {
      setCards([]);
      setTotal(0);
      setHasMore(false);
      try {
        const json = await fetchCards(0, controller.signal);
        if (cancelled) return;
        setCards(json.data);
        setTotal(json.total);
        setHasMore(json.hasMore);
        mergeTypes(json.data);
        setLoadedOnce(true);
      } catch (err) {
        if (!cancelled && (err as Error)?.name !== 'AbortError') {
          setError('Could not load cards. Check the server and retry.');
        }
      }
    }
    loadFirstPage();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [fetchCards, mergeTypes, reloadToken]);

  const loadMore = async () => {
    if (loading) return;
    try {
      const json = await fetchCards(cards.length);
      setCards((prev) => [...prev, ...json.data]);
      setTotal(json.total);
      setHasMore(json.hasMore);
      mergeTypes(json.data);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') setError('Could not load more cards.');
    }
  };

  // Entrance animation for cards that are newly rendered.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const nodes = grid.querySelectorAll<HTMLElement>('.tile');
    const fresh = Array.from(nodes).filter((n) => !seenRef.current.has(n.dataset.id ?? ''));
    fresh.forEach((n) => seenRef.current.add(n.dataset.id ?? ''));
    if (fresh.length > 0) {
      gsap.from(fresh, {
        opacity: 0,
        y: 24,
        z: -40,
        rotationY: 10,
        transformOrigin: 'left center',
        duration: 0.4,
        stagger: 0.02,
        ease: 'power2.out',
      });
    }
  }, [cards]);

  // 3D tilt: each tile leans toward the pointer, its artwork lifted off the surface.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const setters = new Map<
      HTMLElement,
      { rx: gsap.QuickToFunc; ry: gsap.QuickToFunc; z: gsap.QuickToFunc; y: gsap.QuickToFunc; scale: gsap.QuickToFunc }
    >();
    const setterFor = (tile: HTMLElement) => {
      let setter = setters.get(tile);
      if (!setter) {
        const options = { duration: 0.45, ease: 'power3.out' };
        setter = {
          rx: gsap.quickTo(tile, 'rotationX', options),
          ry: gsap.quickTo(tile, 'rotationY', options),
          z: gsap.quickTo(tile, 'z', options),
          y: gsap.quickTo(tile, 'y', options),
          scale: gsap.quickTo(tile, 'scale', options),
        };
        setters.set(tile, setter);
      }
      return setter;
    };

    const tileFrom = (target: EventTarget | null) => {
      const tile = (target as Element | null)?.closest?.('.tile');
      return tile instanceof HTMLElement && grid.contains(tile) ? tile : null;
    };
    const flatten = (tile: HTMLElement | null) => {
      const setter = tile ? setters.get(tile) : undefined;
      if (setter) {
        setter.rx(0);
        setter.ry(0);
        setter.z(0);
        setter.y(0);
        setter.scale(1);
      }
    };
    let hovered: HTMLElement | null = null;
    const onMove = (event: PointerEvent) => {
      const tile = tileFrom(event.target);
      const media = tile?.querySelector<HTMLElement>('.tile__media') ?? null;
      if (hovered && hovered !== media) flatten(hovered);
      hovered = media;
      if (!tile || !media) return;
      const rect = tile.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const setter = setterFor(media);
      setter.rx(-py * 5);
      setter.ry(px * 8);
      setter.z(12);
      setter.y(-8);
      setter.scale(1.03);
    };
    const onLeave = () => {
      flatten(hovered);
      hovered = null;
    };
    grid.addEventListener('pointermove', onMove);
    grid.addEventListener('pointerleave', onLeave);
    return () => {
      grid.removeEventListener('pointermove', onMove);
      grid.removeEventListener('pointerleave', onLeave);
      setters.clear();
    };
  }, [cards]);

  // Hero card: pointer-driven 3D tilt, holographic sheen and an idle float.
  useEffect(() => {
    const stage = heroRef.current;
    if (!stage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = stage.querySelector<HTMLElement>('.hero-card3d');
    const img = stage.querySelector<HTMLElement>('.hero-cards__front');
    if (!card || !img) return;

    const options = { duration: 0.6, ease: 'power3.out' };
    const rx = gsap.quickTo(img, 'rotationX', options);
    const ry = gsap.quickTo(img, 'rotationY', options);
    const float = gsap.to(card, { y: -10, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });

    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      rx(-py * 14);
      ry(px * 18);
      card.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(py + 0.5) * 100}%`);
      card.style.setProperty('--hx', `${(px + 0.5) * 100}%`);
      card.style.setProperty('--hy', `${(py + 0.5) * 100}%`);
    };
    const onLeave = () => {
      rx(0);
      ry(0);
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      float.kill();
      gsap.set(card, { clearProps: 'transform' });
    };
  }, []);

  return (
    <>
      <header className="nav" suppressHydrationWarning>
        <div className="wrap nav__bar">
          <a className="nav__logo" href="#top" aria-label="Yu-Gi-Oh! Card Browser home">
            <img className="nav__logo-img" src="/logo-yugioh.png" alt="" />
            <span className="nav__logo-long">Card Browser</span>
          </a>
          <nav className="nav__links" aria-label="Primary">
            <div className="nav__item"><a className="nav__link" href="#deck">Cards</a></div>
            <div className="nav__item"><a className="nav__link" href="#download">Download</a></div>
          </nav>
          <div className="nav__actions">
            <a className="btn btn--primary btn--sm" href="#deck">Browse cards</a>
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero hero--split hero--ygo ground-inverse" data-enter aria-labelledby="hero-h" suppressHydrationWarning>
          <div className="wrap">
            <div className="hero-text grid hero-split">
              <div className="hero-copy span-6">
                <img className="hero-logo" src="/logo-yugioh.png" alt="Yu-Gi-Oh! Trading Card Game" />
                <p className="hero-notice">Card database</p>
                <h1 id="hero-h">Every card, one search away.</h1>
                <p className="t-lead">
                  Search, filter and page through the full Yu-Gi-Oh! card database. Type, race,
                  attribute, level and ATK/DEF for every card.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#deck">
                    Browse cards
                    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                      <path className="m-arrow__stem" d="M1 6h8" />
                      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                    </svg>
                  </a>
                  <a className="btn btn--secondary" href="/api/download" id="download" download>
                    Download dataset
                  </a>
                </div>
              </div>
              <div className="hero-visual span-6 start-7 hero-cards" ref={heroRef}>
                <div className="hero-card3d">
                  <img
                    className="hero-cards__front"
                    src="https://images.ygoprodeck.com/images/cards/89631139.jpg"
                    alt="Blue-Eyes White Dragon card"
                    fetchPriority="high"
                  />
                  <div className="hero-card3d__holo" aria-hidden="true" />
                  <div className="hero-card3d__shine" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="catalog">
          <div className="wrap deck-head" id="deck">
            <div>
              <p className="t-label">Card database</p>
              <h2 className="t-h2">Browse cards</h2>
              <p className="t-small deck-count">
                {loading && !cards.length ? 'Loading…' : total ? `${total.toLocaleString()} cards` : ''}
              </p>
            </div>
          </div>
          <div className="wrap controls">
            <input
              type="search"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search cards by name"
            />
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by card type">
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {error ? (
            <div className="wrap grid-state">
              <p>{error}</p>
              <Button variant="outline" onClick={() => setReloadToken((n) => n + 1)}>
                Retry
              </Button>
            </div>
          ) : null}

          {loadedOnce && !loading && !error && cards.length === 0 ? (
            <div className="wrap grid-state">
              <p>No cards match {query ? `“${query}”` : type !== 'All' ? type : 'the current filters'}. Try a different search or type.</p>
            </div>
          ) : null}

          <div className="wrap grid cards-grid" ref={gridRef}>
            {cards.map((c) => {
              const img = c.card_images?.[0]
                ? (c.card_images[0].image_url_small || c.card_images[0].image_url)
                : null;
              return (
                <article className="tile span-3 ygo-tile" data-id={c.id} key={c.id}>
                  <div className="tile__media">
                    {img ? <img src={img} alt="" loading="lazy" /> : null}
                  </div>
                  <div className="ygo-tile__meta">
                    <h3 className="ygo-tile__name">{c.name}</h3>
                    <p className="ygo-tile__sub">
                      <span className="ygo-tile__type">
                        <i className="ygo-dot" data-kind={cardKind(c.type)} aria-hidden="true" />
                        {c.type}
                      </span>
                      {c.atk != null || c.def != null ? (
                        <span className="ygo-tile__pow">ATK {c.atk ?? '?'} / DEF {c.def ?? '?'}</span>
                      ) : null}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="wrap load-more">
            {hasMore ? (
              <div className="load-more__inner">
                <p className="t-small muted">
                  Showing {cards.length.toLocaleString()} of {total.toLocaleString()}
                </p>
                <Button className="load-more__btn" onClick={loadMore} disabled={loading}>
                  Load more
                </Button>
              </div>
            ) : cards.length > 0 ? (
              <p className="t-small muted">All {total.toLocaleString()} cards loaded</p>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="footer footer--dark ground-inverse" id="footer">
        <div className="wrap">
          <div className="grid">
            <div className="span-6">
              <a className="nav__logo" href="#top">
                <span className="mark mark--initial" aria-hidden="true">Y</span>
                Yu-Gi-Oh! Card Browser
              </a>
              <p className="t-small muted footer__lede">
                A fan-made browser for the Yu-Gi-Oh! Trading Card Game. Not affiliated with Konami.
              </p>
            </div>
            <div className="span-3">
              <h4>Browse</h4>
              <ul>
                <li><a href="#deck">Cards</a></li>
                <li><a href="/api/download?file=script" download>Download</a></li>
              </ul>
            </div>
            <div className="span-3">
              <h4>Data</h4>
              <ul>
                <li><a href="https://ygoprodeck.com/" target="_blank" rel="noreferrer">YGOPRODeck</a></li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>© {new Date().getFullYear()} Yu-Gi-Oh! Card Browser. Card data and images belong to their owners.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
