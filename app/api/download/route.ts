import fs from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const FILES = {
  data: { file: 'api-v7.min.json', name: 'api-v7.min.json', type: 'application/json' },
  script: { file: 'main.js', name: 'main.js', type: 'text/javascript' },
} as const;

type FileKey = keyof typeof FILES;

// Serves the dataset and the downloader script from the repo root, which Next
// does not serve statically (only public/ is). The hero's "Download dataset"
// button and the footer's "Download" link both land here.
export async function GET(request: Request) {
  const key = (new URL(request.url).searchParams.get('file') ?? 'data') as FileKey;
  const entry = FILES[key] ?? FILES.data;
  const content = await fs.readFile(path.join(process.cwd(), entry.file));
  return new Response(new Uint8Array(content), {
    headers: {
      'content-type': entry.type,
      'content-disposition': `attachment; filename="${entry.name}"`,
    },
  });
}
