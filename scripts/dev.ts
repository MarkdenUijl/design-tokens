// Local preview: builds, serves dist/site/ and rebuilds on changes.
//
// By default the server only listens on localhost, so nothing on the network
// can reach it. With --lan it listens on all network interfaces, so the page
// can be opened on a phone or tablet on the same network. That is a deliberate
// opt-in: avoid it on networks you do not trust, such as public wifi.
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';
import { buildAll } from '../build/run.ts';

const PORT = Number(process.env.PORT ?? 4321);
const LAN = process.argv.includes('--lan');
const HOST = LAN ? '0.0.0.0' : '127.0.0.1';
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
  const target = new URL(file, SITE);
  // Only serve .html and .css files inside dist/site/; anything else is a 404.
  if (!target.href.startsWith(SITE.href) || !(extname(target.pathname) in TYPES)) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(target);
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

/** IPv4 addresses of this machine on the local network, for the --lan hint. */
function lanAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((info) => info !== undefined && info.family === 'IPv4' && !info.internal)
    .map((info) => info!.address);
}

server.listen(PORT, HOST, () => {
  console.log(`Preview running at http://localhost:${PORT} (Ctrl+C to stop)`);
  if (LAN) {
    const addresses = lanAddresses();
    if (addresses.length === 0) console.log('Listening on all interfaces, but no network address was found.');
    for (const address of addresses) console.log(`On your network:  http://${address}:${PORT}`);
  } else {
    console.log('Only reachable from this machine. Use "npm run dev:lan" to open it on another device.');
  }
});
