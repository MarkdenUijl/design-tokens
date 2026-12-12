// Local preview: builds, serves dist/site/ on localhost and rebuilds on changes.
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type ServerResponse } from 'node:http';
import { extname } from 'node:path';
import { buildAll } from '../build/run.ts';

const PORT = Number(process.env.PORT ?? 4321);
const ROOT = new URL('../', import.meta.url);
const SITE = new URL('dist/site/', ROOT);
const WATCHED = ['tokens/', 'preview/', 'config/'];
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8' };

const RELOAD_SCRIPT = `<script>
  new EventSource('/__reload').addEventListener('reload', () => location.reload());
</script>`;

const clients = new Set<ServerResponse>();

async function rebuild(reason: string): Promise<void> {
  const started = performance.now();
  try {
    const { tokenCount } = await buildAll({ bodyEnd: RELOAD_SCRIPT });
    console.log(`${reason}: built ${tokenCount} tokens in ${Math.round(performance.now() - started)} ms`);
    for (const client of clients) client.write('event: reload\ndata: \n\n');
  } catch (error) {
    // Keep the server running; show the error and wait for the next change.
    console.error(`${reason}: build failed\n${error instanceof Error ? error.message : String(error)}`);
  }
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (file.includes('..') || !(extname(file) in TYPES)) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(new URL(file, SITE));
    res.writeHead(200, { 'content-type': TYPES[extname(file)]!, 'cache-control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

await rebuild('Start');

let timer: ReturnType<typeof setTimeout> | undefined;
for (const dir of WATCHED) {
  watch(new URL(dir, ROOT), { recursive: true }, (_event, filename) => {
    clearTimeout(timer);
    timer = setTimeout(() => void rebuild(`Changed ${dir}${filename ?? ''}`), 100);
  });
}

server.listen(PORT, () => {
  console.log(`Preview running at http://localhost:${PORT} (Ctrl+C to stop)`);
});
