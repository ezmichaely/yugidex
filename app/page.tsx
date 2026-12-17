'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BackToTop } from '@/components/back-to-top';
import { CardModal } from '@/components/card-modal';
import { Hero } from '@/components/hero';
import { type Facets, type Filters, NO_FILTERS, Toolbar } from '@/components/toolbar';
import { type Card, cardLook, imageSrc } from '@/lib/card';

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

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
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [selected, setSelected] = useState<Card | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const requestRef = useRef(0);

  // One query string drives the grid and the downloads; debounced so typing does not fire a request per keystroke.
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    const timer = setTimeout(() => setQuery(params.toString()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, filters]);

  useEffect(() => {
    fetch('/api/filters')
      .then((res) => (res.ok ? res.json() : null))
      .then(setFacets)
      .catch(() => setFacets(null));
  }, [reloadToken]);

  const fetchCards = useCallback(
    async (offset: number, signal?: AbortSignal): Promise<CardsResponse> => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(query);
        params.set('limit', String(PAGE_SIZE));
        params.set('offset', String(offset));
        const res = await fetch(`/api/cards?${params.toString()}`, { signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return (await res.json()) as CardsResponse;
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    },
    [query]
  );

  // Reload the first page whenever the debounced query or a retry changes.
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
  }, [fetchCards, reloadToken]);

  const loadMore = async () => {
    if (loading) return;
    try {
      const json = await fetchCards(cards.length);
      setCards((prev) => [...prev, ...json.data]);
      setTotal(json.total);
      setHasMore(json.hasMore);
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
        transformPerspective: 900,
        clearProps: 'transform',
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
      { rx: gsap.QuickToFunc; ry: gsap.QuickToFunc; y: gsap.QuickToFunc }
    >();
    const setterFor = (tile: HTMLElement) => {
      let setter = setters.get(tile);
      if (!setter) {
        gsap.set(tile, { transformPerspective: 900 });
        const options = { duration: 0.45, ease: 'power3.out' };
        setter = {
          rx: gsap.quickTo(tile, 'rotationX', options),
          ry: gsap.quickTo(tile, 'rotationY', options),
          y: gsap.quickTo(tile, 'y', options),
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
        setter.y(0);
      }
    };
    let hovered: HTMLElement | null = null;
    const onMove = (event: PointerEvent) => {
      const tile = tileFrom(event.target);
      const media = tile?.querySelector<HTMLElement>('.ygo-card') ?? null;
      if (hovered && hovered !== media) flatten(hovered);
      hovered = media;
      if (!tile || !media) return;
      const rect = tile.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const setter = setterFor(media);
      setter.rx(-py * 18);
      setter.ry(px * 24);
      setter.y(-6);
    };
    const onLeave = () => {
      flatten(hovered);
      hovered = null;
    };
    grid.addEventListener('pointermove', onMove);
    grid.addEventListener('pointerleave', onLeave);
    grid.addEventListener('click', onLeave);
    return () => {
      grid.removeEventListener('pointermove', onMove);
      grid.removeEventListener('pointerleave', onLeave);
      grid.removeEventListener('click', onLeave);
      setters.clear();
    };
  }, [cards]);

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
        <Hero total={facets?.total ?? 0} archetypes={facets?.archetype.length ?? 0} />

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
          <Toolbar
            search={search}
            onSearch={setSearch}
            filters={filters}
            onFilters={setFilters}
            facets={facets}
            query={query}
            total={total}
          />

          {error ? (
            <div className="wrap grid-state">
              <p>{error}</p>
              <button type="button" className="btn btn--secondary" onClick={() => setReloadToken((n) => n + 1)}>
                Retry
              </button>
            </div>
          ) : null}

          {loadedOnce && !loading && !error && cards.length === 0 ? (
            <div className="wrap grid-state">
              <p>No cards match these filters. Try fewer filters or a different name.</p>
            </div>
          ) : null}

          <div className="wrap grid cards-grid" ref={gridRef}>
            {cards.map((c) => {
              const art = imageSrc(c, 'cropped');
              const { frame, pendulum, glyph } = cardLook(c);
              return (
                <article className="tile span-3 ygo-tile" data-id={c.id} key={c.id}>
                  <div className="ygo-card" data-frame={frame} data-pendulum={pendulum} onClick={() => setSelected(c)}>
                    <div className="ygo-card__art">
                      {art ? <img src={art} alt="" loading="lazy" /> : null}
                    </div>
                    <div className="ygo-card__band">
                      <span className="ygo-badge ygo-card__badge" title={c.attribute ?? c.type} aria-hidden="true">
                        {glyph}
                      </span>
                      <div className="ygo-card__text">
                        <h3 className="ygo-card__name" title={c.name}>{c.name}</h3>
                        <p className="ygo-card__type">{(c.atk != null ? [c.race, c.type] : [c.type]).filter(Boolean).join(' · ')}</p>
                      </div>
                      <div className="ygo-card__foot">
                        <span className="ygo-card__stat">
                          {c.atk != null || c.def != null
                            ? `${c.atk ?? '?'}${frame === 'link' ? ' ATK' : ` / ${c.def ?? '?'}`}`
                            : c.race}
                        </span>
                        <button
                          type="button"
                          className="ygo-card__more"
                          aria-haspopup="dialog"
                          aria-label={`Learn more about ${c.name}`}
                        >
                          Learn More
                        </button>
                      </div>
                    </div>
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
                <button type="button" className="btn btn--primary" onClick={loadMore} disabled={loading}>
                  Load more
                </button>
              </div>
            ) : cards.length > 0 ? (
              <p className="t-small muted">All {total.toLocaleString()} cards loaded</p>
            ) : null}
          </div>
        </div>
      </main>

      <BackToTop />
      <CardModal card={selected} onClose={() => setSelected(null)} />

      <footer className="footer footer--dark ground-inverse" id="footer">
        <div className="wrap">
          <div className="grid">
            <div className="span-6">
              <a className="nav__logo" href="#top">
                <img className="nav__logo-img" src="/logo-yugioh.png" alt="Yu-Gi-Oh!" />
                Card Browser
              </a>
              <p className="t-small muted footer__lede">
                A fan-made browser for the Yu-Gi-Oh! Trading Card Game. Not affiliated with Konami.
              </p>
            </div>
            <div className="span-3">
              <h4>Browse</h4>
              <ul>
                <li><a href="#deck">Cards</a></li>
                <li><a href="#download">Download images</a></li>
              </ul>
            </div>
            <div className="span-3">
              <h4>Data</h4>
              <ul>
                <li><a href="https://ygoprodeck.com/" target="_blank" rel="noreferrer">YGOPRODeck</a></li>
                <li><a href="/api/download" download>Dataset (JSON)</a></li>
                <li><a href="/api/download?file=script" download>Downloader script</a></li>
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
