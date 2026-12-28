// Panel de demostración: el panel de verdad, con motos inventadas, sin cuenta ni internet. Uso: npm run demo y abrir http://localhost:3335
// Hace de Sanity un servidor pequeño en el puerto 3334 (nube.mjs). Todo vive en memoria: al cerrarlo se olvida.
import http from 'node:http'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { nube } from './nube.mjs'; import { fichas, motos } from './datos.mjs';
const aqui = (f) => fileURLToPath(new URL(f, import.meta.url)), ver = process.env.DEMO_VER, archivos = new Map();
const mide = async (crudo, h) => { const { default: sharp } = await import('sharp').catch(() => ({})); const m = sharp ? await sharp(crudo).metadata() : { width: 1600, height: 1200, format: 'jpg' }, ext = m.format === 'jpeg' ? 'jpg' : m.format; archivos.set(`/archivo/${h}.${ext}`, crudo); return { w: m.width, h: m.height, ext, url: `http://localhost:3334/archivo/${h}.${ext}` }; };
const base = fs.readFileSync(aqui('../carga/cuadrado.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)), { responde } = nube([...base, ...fichas(), ...motos()], { mide, queja: (...x) => ver && console.log(...x) });
http.createServer(async (req, res) => {
  const o = req.headers.origin, camino = req.url.split('?')[0];
  res.setHeader('Access-Control-Allow-Origin', o ?? '*'); res.setHeader('Access-Control-Allow-Credentials', 'true'); res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? '*'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS'); res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (archivos.has(camino)) { res.writeHead(200, { 'Content-Type': 'image/' + camino.split('.').pop() }); return res.end(archivos.get(camino)); }
  const crudo = await new Promise((k) => { const t = []; req.on('data', (c) => t.push(c)); req.on('end', () => k(Buffer.concat(t))); }), x = await responde({ metodo: req.method, url: req.url, crudo });
  if (!x.flujo) return res.writeHead(x.estado, { 'Content-Type': x.tipo }).end(x.cuerpo);
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
  const cierra = x.flujo((tipo, d, id) => res.write(`event: ${tipo}\n${id ? `id: ${id}\n` : ''}data: ${JSON.stringify(d)}\n\n`)), late = setInterval(() => res.write(': \n\n'), 15000); req.on('close', () => { clearInterval(late); cierra(); });
}).listen(3334, '127.0.0.1', () => {
  if (process.env.DEMO_SOLO) return; console.log('\n  Panel de demostración: abre http://localhost:3335\n  Son datos inventados. Ctrl+C para cerrarlo.\n');
  const h = spawn(process.execPath, [aqui('../node_modules/sanity/bin/sanity'), 'dev', '--port', '3335'], { stdio: 'inherit', cwd: aqui('..'), env: { ...process.env, SANITY_STUDIO_DEMO: '1' } }); h.on('exit', (c) => process.exit(c ?? 0)); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => h.kill());
});
