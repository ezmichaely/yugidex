import { type Card, ZIP_BATCH } from '@/lib/card';
import { cardImage } from '@/lib/card-images';
import { queryCards } from '@/lib/card-query';
import { zipWriter } from '@/lib/zip';

export const dynamic = 'force-dynamic';

const PARALLEL = 6;

const safe = (text: string) => text.replace(/[/\\?%*:|"<>]/g, '').trim();

// Same folder layout as main.js; the passcode keeps names unique.
function entryName(card: Card): string {
  const type = card.type ?? '';
  const folder = type.includes('onster')
    ? `Monster/${type.replace(/ /g, '_')}`
    : type.replace(/ /g, '_') || 'Other';
  return `Cards/${folder}/${safe(card.name)}_${card.id}.jpg`;
}

// One batch of the filtered results: ?batch=0 is the first ZIP_BATCH cards, 1 the next, and so on.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const batch = Math.max(Math.floor(Number(params.get('batch')) || 0), 0);
  const cards = queryCards(params).slice(batch * ZIP_BATCH, (batch + 1) * ZIP_BATCH);
  if (!cards.length) return new Response('No cards match', { status: 404 });

  const zip = zipWriter();
  const missing: string[] = [];
  let next = 0;
  const stream = new ReadableStream<Uint8Array>({
    // pull() only runs when the client wants more, so a cancelled download stops fetching.
    async pull(controller) {
      const group = cards.slice(next, next + PARALLEL);
      next += group.length;
      const images = await Promise.all(
        group.map((card) => {
          const id = card.card_images?.[0]?.id ?? card.id;
          return cardImage(id, 'full').catch(() => null);
        })
      );
      images.forEach((bytes, i) => {
        if (bytes) controller.enqueue(new Uint8Array(zip.entry(entryName(group[i]), bytes)));
        else missing.push(group[i].name);
      });
      if (next >= cards.length) {
        if (missing.length) {
          controller.enqueue(new Uint8Array(zip.entry('MISSING.txt', Buffer.from(missing.join('\n')))));
        }
        controller.enqueue(new Uint8Array(zip.end()));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="yugioh-cards-${batch + 1}.zip"`,
    },
  });
}
