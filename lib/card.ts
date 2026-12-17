export interface Card {
  id: number;
  name: string;
  type?: string;
  frameType?: string;
  race?: string;
  attribute?: string;
  level?: number;
  atk?: number;
  def?: number;
  desc?: string;
  archetype?: string;
  scale?: number;
  linkval?: number;
  linkmarkers?: string[];
  banlist_info?: Record<string, string>;
  card_images?: { id?: number; image_url?: string; image_url_small?: string; image_url_cropped?: string }[];
  card_sets?: { set_name: string; set_code: string; set_rarity: string; set_price?: string }[];
  card_prices?: Record<string, string>[];
}

export const ZIP_BATCH = 200;

// Card art is served by our own cache (see lib/card-images.ts), never hotlinked.
export function imageSrc(card: Card, size: 'full' | 'small' | 'cropped', index = 0): string | null {
  const id = card.card_images?.[index]?.id;
  return id ? `/api/image?id=${id}&size=${size}` : null;
}

// Badge glyph in the style of the printed attribute / spell / trap icons.
const ATTRIBUTE_GLYPH: Record<string, string> = {
  DARK: '闇', LIGHT: '光', EARTH: '地', WATER: '水', FIRE: '炎', WIND: '風', DIVINE: '神',
};
const FRAME_GLYPH: Record<string, string> = { spell: '魔', trap: '罠', skill: '技' };

// What the tile and the details modal both need to draw a card in its frame colour.
export function cardLook(c: Card) {
  const [frame, pendulum] = (c.frameType || 'effect').split('_');
  return {
    frame,
    pendulum: pendulum ? '' : undefined,
    glyph: FRAME_GLYPH[frame] ?? ATTRIBUTE_GLYPH[c.attribute ?? ''] ?? '★',
  };
}
