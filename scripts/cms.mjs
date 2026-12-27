// Trae del panel (Sanity) lo publicado y lo deja en src/data/; las fotos, en public/img/cms/. Uso: npm run cms (npm run build lo hace solo).
// Si el panel no está conectado o no responde, no toca nada: la web se compila con lo último que hay. Una parte vacía o mal rellenada tampoco pisa lo que había.
// Las fichas de clientes no pasan por aquí: esta consulta va sin clave y no las ve.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url'; import { isDeepStrictEqual } from 'node:util'; import { DATOS, leeDatos } from './carga.mjs'; import { REDES, enlaceRed } from './redes.mjs';
const FOTOS = 'public/img/cms', FOTO = '{ crop, alt{es, ca}, "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height }';
export const CONSULTA = `{
  ${['horario', 'aviso', 'opiniones', 'textos', 'negocio', 'redes', 'secciones'].map((d) => `"${d}": *[_id == "${d}"][0]`).join(', ')},
  "galeria": *[_id == "galeria"][0]{ fotos[]${FOTO} },
  "servicios": *[_type == "servicio" && !(_id in path("drafts.**"))], "modelos": *[_type == "modelo" && !(_id in path("drafts.**"))] | order(orden asc, _createdAt asc),
  "ocasion": *[_type == "ocasion" && !(_id in path("drafts.**"))] | order(_createdAt desc){ ..., fotos[]${FOTO} }
}`;
/** Quita lo interno de Sanity, los nulos y los textos vacíos o con espacios de más. */
export const limpia = (v) => Array.isArray(v) ? v.map(limpia).filter((x) => x !== undefined) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, limpia(x)]).filter(([, x]) => x !== undefined)) : typeof v === 'string' ? v.trim() || undefined : v ?? undefined;
const H = /^([01]\d|2[0-3]):[0-5]\d$/, dos = (v) => ({ es: v?.es ?? '', ca: v?.ca ?? '' }), nueve = (t) => { const c = String(t ?? '').replace(/\D/g, '').replace(/^34(?=\d{9}$)/, ''); return /^[6-9]\d{8}$/.test(c) ? c : null; };
export const enlace = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** Lo del panel con la forma de src/data/. Devuelve también las fotos por bajar y los avisos. */
export function procesa(panel, antes) {
  const o = structuredClone(antes), n = o.negocio, avisos = [], bajar = [], di = (t) => avisos.push(t);
  const foto = (f, id) => {
    if (!f?.url || !f.w) return undefined;
    const c = f.crop ?? { left: 0, right: 0, top: 0, bottom: 0 }, r = [c.left * f.w, c.top * f.h, f.w * (1 - c.left - c.right), f.h * (1 - c.top - c.bottom)].map(Math.round), w = Math.min(1400, r[2]), h = Math.round((w * r[3]) / r[2]);
    const nom = `${id}-${createHash('sha1').update(f.url + r).digest('hex').slice(0, 10)}`; bajar.push({ nom, url: `${f.url}?rect=${r}&w=1400&fit=max` }); const alt = limpia(f.alt);
    return { src: `/img/cms/${nom}.webp`, peq: `/img/cms/${nom}-m.webp`, w, h, ...(alt?.es && { alt }) };
  };
  const ho = limpia(panel.horario);
  if (ho) {
    for (const d of Object.keys(n.horario)) {
      const q = ho[d]; if (!q) continue; const bien = (a, b) => H.test(a) && H.test(b) && a < b;
      if (q.cerrado) n.horario[d] = []; else if (!bien(q.abre, q.cierra) || (q.partido && !(bien(q.abre2, q.cierra2) && q.cierra < q.abre2))) di(`el horario del ${d} está incompleto; se deja el de antes`); else n.horario[d] = [[q.abre, q.cierra], ...(q.partido ? [[q.abre2, q.cierra2]] : [])];
    }
    n.cierres = (ho.cierres ?? []).filter((c) => c.desde && c.motivo?.es).map(({ desde, hasta, motivo }) => ({ desde, ...(hasta && hasta > desde && { hasta }), motivo: { es: motivo.es, ca: motivo.ca ?? motivo.es } })).sort((a, b) => a.desde.localeCompare(b.desde));
  }
  const av = limpia(panel.aviso); if (av) n.aviso = { activo: !!av.activo, texto: dos(av.texto), desde: av.desde ?? '', hasta: av.hasta ?? '' };
  const op = limpia(panel.opiniones);
  if (op) { const r = Object.fromEntries([1, 2, 3, 4, 5].map((k) => [k, op[`e${k}`]])), num = Object.values(r).reduce((a, b) => a + b, 0); if (Object.values(r).every(Number.isInteger) && num > 0 && op.media >= 1 && op.media <= 5 && op.consultado) n.valoracion = { media: op.media, numero: num, reparto: r, consultado: op.consultado }; else di('las opiniones están incompletas; se dejan las de antes'); n.opinionesUrl = op.opinionesUrl ?? ''; }
  const k = limpia(panel.negocio);
  if (k) {
    const t = nueve(k.telefono); if (t) { n.telefono = k.telefono.replace(/^(\+|00)?34[\s.-]*(?=[6-9])/, ''); n.telefonoInternacional = `+34${t}`; } else di('el teléfono está mal escrito; se deja el de antes');
    const w = nueve(k.whatsapp); if (k.whatsapp && !w) di('el WhatsApp está mal escrito; no sale'); n.whatsapp = w ? `34${w}` : ''; n.email = k.email ?? '';
    if (k.calle) n.direccion.calle = k.calle; if (/^\d{5}$/.test(k.codigoPostal)) n.direccion.codigoPostal = k.codigoPostal; if (k.marcas?.length) n.marcas = k.marcas;
    for (const c of ['titular', 'cif', 'domicilio', 'registro']) if (k[c]) n.legal[c] = k[c];
  }
  const re = panel.redes; if (re) for (const { id, nombre } of REDES) { const u = enlaceRed(id, re[id]); if (u === null) di(`el ${nombre} no se entiende; no sale`); n.redes[id] = u ?? ''; }
  const se = panel.secciones; if (se) for (const c of Object.keys(n.secciones)) n.secciones[c] = se[c] !== false;
  const tx = limpia(panel.textos); if (tx) for (const c of Object.keys(o.textos)) if (tx[c]?.es) o.textos[c] = dos(tx[c]);
  for (const s of o.servicios) {
    const p = limpia(panel.servicios?.find((x) => x._id === `servicio-${s.id}`)); if (!p) continue; const ss = p.sintomas?.filter((x) => x.es) ?? [];
    if (p.que?.es) s.que = { es: p.que.es, ca: p.que.ca ?? p.que.es }; if (ss.length) s.sintomas = { es: ss.map((x) => x.es), ca: ss.map((x) => x.ca ?? x.es) };
    s.precioDesde = p.precioDesde >= 0 ? p.precioDesde : null; s.plazo = dos(p.plazo); s.oculto = !!p.oculto;
  }
  const ms = (panel.modelos ?? []).map((m) => ({ id: String(m._id).replace(/^modelo-/, ''), ...limpia(m) })).filter((m) => { const ok = m.nombre && m.cc > 0 && m.cv > 0 && m.kg > 0 && m.asiento > 0 && m.carnes?.length && /^https:\/\//.test(m.url ?? ''); if (!ok) di(`al modelo ${m.nombre ?? 'sin nombre'} le faltan datos; no sale`); return ok; });
  if (ms.some((m) => !m.oculto)) o.kymco.modelos = ms.map((m) => { const viejo = antes.kymco.modelos.find((x) => x.id === m.id); return { id: m.id, nombre: m.nombre, cc: m.cc, cv: m.cv, kg: m.kg, asiento: m.asiento, carnes: m.carnes, ...(viejo?.tipo && { tipo: viejo.tipo }), url: m.url, precio: m.precio ?? '', oculto: !!m.oculto }; }); else if (panel.modelos?.length) di('no se puede esconder toda la gama KYMCO; se deja la de antes');
  if (panel.ocasion) o.ocasion = panel.ocasion.filter((m) => m.nombre?.trim()).map((m) => { const q = limpia(m); return { slug: `${enlace(q.nombre)}-${m._id.replace(/[^a-z0-9]/gi, '').slice(0, 5).toLowerCase()}`, nombre: q.nombre, precio: q.precio ?? null, ano: q.ano ?? null, km: q.km ?? null, cc: q.cc ?? null, ...(q.color && { color: q.color }), carnes: q.carnes ?? [], estado: ['disponible', 'reservada', 'vendida'].includes(q.estado) ? q.estado : 'disponible', garantiaMeses: q.garantiaMeses ?? null, ...(q.texto?.es && { texto: q.texto }), fotos: (m.fotos ?? []).map((f) => foto(f, 'ocasion')).filter(Boolean) }; });
  if (panel.galeria) o.galeria = (panel.galeria.fotos ?? []).map((f) => foto(f, 'taller')).filter(Boolean);
  return { datos: o, bajar, avisos };
}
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
  avisos.forEach((a) => console.warn(`· Panel: ${a}.`)); console.log(`· Panel: ${datos.ocasion.length} motos de ocasión, ${datos.kymco.modelos.length} KYMCO y ${bajar.length} fotos.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => console.warn(`· Panel: no se ha podido leer (${e.message}). Se usan los datos de src/data/.`));
