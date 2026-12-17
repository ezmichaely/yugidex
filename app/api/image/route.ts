import { cardImage, isImageId, type ImageSize } from '@/lib/card-images';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = Number(params.get('id'));
  const size = (params.get('size') ?? 'full') as ImageSize;
  if (!['full', 'small', 'cropped'].includes(size) || !isImageId(id)) {
    return new Response('Unknown image', { status: 404 });
  }
  try {
    const bytes = await cardImage(id, size);
    const headers: Record<string, string> = {
      'content-type': 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
    };
    if (params.has('download')) headers['content-disposition'] = `attachment; filename="${id}.jpg"`;
    return new Response(new Uint8Array(bytes), { headers });
  } catch {
    return new Response('Image source unavailable', { status: 502 });
  }
}
