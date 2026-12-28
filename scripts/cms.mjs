// Trae del panel (Sanity) lo publicado y lo deja en src/data/; las fotos, en public/img/cms/. Uso: npm run cms (npm run build lo hace solo).
// Si el panel no está conectado o no responde, no toca nada: la web se compila con lo último que hay. Una parte vacía o mal rellenada tampoco pisa lo que había.
// Solo trae lo que cambia el taller. Lo demás (textos, trabajos, gama KYMCO, opiniones, marcas, legal, partes de la web) vive en src/data/.
// Las fichas de clientes no pasan por aquí: esta consulta va sin clave y no las ve.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url'; import { isDeepStrictEqual } from 'node:util'; import { DATOS, leeDatos } from './carga.mjs'; import { procesa as convierte } from './convierte.mjs';
const FOTOS = 'public/img/cms', FOTO = '{ crop, alt{es, ca}, "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height }';
export const CONSULTA = `{
  ${['horario', 'aviso', 'negocio', 'redes'].map((d) => `"${d}": *[_id == "${d}"][0]`).join(', ')},
  "galeria": *[_id == "galeria"][0]{ fotos[]${FOTO} },
  "ocasion": *[_type == "ocasion" && !(_id in path("drafts.**"))] | order(_createdAt desc){ ..., fotos[]${FOTO} }
}`;
const huella = (t) => createHash('sha1').update(t).digest('hex').slice(0, 10);
export const procesa = (panel, antes) => convierte(panel, antes, huella);
async function main() {
  const p = JSON.parse(fs.readFileSync('studio/proyecto.json', 'utf8')), id = process.env.SANITY_PROJECT_ID || p.projectId;
  if (!id) return console.log('· Panel sin conectar (studio/proyecto.json): se usan los datos de src/data/.');
  const host = process.env.SANITY_DEMO ? 'http://localhost:3334' : `https://${id}.api.sanity.io`;
  const r = await fetch(`${host}/v2025-02-19/data/query/${p.dataset}?perspective=published`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: CONSULTA }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Sanity respondió ${r.status}`); const { datos, bajar, avisos } = procesa((await r.json()).result, leeDatos());
  fs.mkdirSync(FOTOS, { recursive: true }); const van = new Set(bajar.flatMap(({ nom }) => [`${nom}.webp`, `${nom}-m.webp`])), sharp = bajar.length && (await import('sharp')).default;
  // Si falla una foto se corta aquí, antes de escribir: la web no se queda apuntando a una imagen que no existe
  await Promise.all(bajar.map(async ({ nom, url }) => { if (fs.existsSync(path.join(FOTOS, `${nom}-m.webp`))) return; const q = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!q.ok) throw new Error(`una foto respondió ${q.status}`); const b = Buffer.from(await q.arrayBuffer()); for (const [w, s, c] of [[1400, '', 76], [820, '-m', 72]]) await sharp(b).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: c }).toFile(path.join(FOTOS, `${nom}${s}.webp`)); }));
  const hoy = leeDatos(); for (const d of DATOS) if (!isDeepStrictEqual(hoy[d], datos[d])) fs.writeFileSync(`src/data/${d}.json`, JSON.stringify(datos[d], null, 2) + '\n');
  for (const f of fs.readdirSync(FOTOS)) if (!van.has(f)) fs.rmSync(path.join(FOTOS, f));
  avisos.forEach((a) => console.warn(`· Panel: ${a}.`)); console.log(`· Panel: ${datos.ocasion.length} motos de ocasión y ${bajar.length} fotos.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => console.warn(`· Panel: no se ha podido leer (${e.message}). Se usan los datos de src/data/.`));
