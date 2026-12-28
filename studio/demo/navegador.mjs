// El gestor de prueba de /gestor/: hace de Sanity dentro del navegador. Cada persona toca su copia (localStorage); no hay cuenta, ni clave, ni llega nada al panel de verdad.
// scripts/gestor.mjs lo compila aparte y lo carga antes que el panel.
import carga from '../carga/cuadrado.ndjson?raw'; import negocio from '../../src/data/negocio.json'; import { procesa } from '../../scripts/convierte.mjs'; import { motos } from './datos.mjs'; import { nube } from './nube.mjs';
const DOCS = 'cuadrado-gestor', WEB = 'cuadrado-prueba', FOTO = 'cuadrado-foto:', fotos = new Map(), base = [...carga.split('\n').filter(Boolean).map((l) => JSON.parse(l)), ...motos()];
const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sin sitio o sin permiso: sigue en memoria */ } }, lee = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let antes = null; try { antes = JSON.parse(lee(DOCS)); } catch { /* guardado a medias: se empieza de cero */ }
const lista = (Array.isArray(antes) ? antes : base).map((d) => { if (d._type !== 'sanity.imageAsset') return d; const url = lee(FOTO + d.assetId) ?? ''; fotos.set(d.assetId, url); return { ...d, url }; });

/** Lo publicado, con la forma de src/data/, para que las páginas lo enseñen (src/scripts/prueba.ts). */
function paraWeb(docs) {
  const de = (id) => docs.get(id) ?? null, foto = (f) => docs.get(f.asset?._ref)?.assetId, m = [...docs.values()].filter((d) => d._type === 'ocasion' && !d._id.startsWith('drafts.')).sort((a, b) => b._createdAt.localeCompare(a._createdAt));
  const { datos } = procesa({ horario: de('horario'), aviso: de('aviso'), negocio: de('negocio'), redes: de('redes'), ocasion: m.map((x) => ({ ...x, fotos: [] })) }, { negocio, ocasion: [], galeria: [] }), n = datos.negocio, con = m.filter((x) => x.nombre?.trim());
  return JSON.stringify({
    negocio: { telefono: n.telefono, telefonoInternacional: n.telefonoInternacional, whatsapp: n.whatsapp, email: n.email, direccion: n.direccion, horario: n.horario, cierres: n.cierres, aviso: n.aviso, redes: n.redes },
    ocasion: datos.ocasion.map((o, i) => ({ ...o, id: con[i]._id, fotos: (con[i].fotos ?? []).map(foto).filter(Boolean) })).sort((a, b) => a.id.localeCompare(b.id)), galeria: (de('galeria')?.fotos ?? []).map(foto).filter(Boolean),
  });
}
const aMapa = (l) => new Map(l.map((d) => [d._id, { _createdAt: '', ...d }])), original = paraWeb(aMapa(base));
function alCambiar(docs) {
  guarda(DOCS, JSON.stringify([...docs.values()].map((d) => (d._type === 'sanity.imageAsset' ? { ...d, url: '' } : d))));
  const web = paraWeb(docs); guarda(WEB, web === original ? null : web);
}
/** Las fotos se guardan a 1000 px: caben unas treinta y no salen del aparato. */
async function mide(bytes, h) {
  const b = await createImageBitmap(new Blob([bytes])), k = Math.min(1, 1000 / Math.max(b.width, b.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(b.width * k), height: Math.round(b.height * k) });
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const url = c.toDataURL('image/jpeg', 0.72); fotos.set(h, url); guarda(FOTO + h, url); return { w: b.width, h: b.height, ext: 'jpg', url };
}
const { responde } = nube(lista, { mide, alCambiar });

const host = (u) => { try { return new URL(u, location.href).hostname; } catch { return ''; } }, mio = (u) => /(^|\.)gestor\.invalid$/.test(host(u)), deSanity = (u) => /(^|\.)(sanity\.(io|work|build)|sanity-cdn\.com)$/.test(host(u)), corta = (u) => mio(u) || deSanity(u);
const atiende = (metodo, url, crudo) => (mio(url) ? responde({ metodo, url, crudo }) : Promise.resolve({ estado: 404, tipo: 'application/json', cuerpo: '{}' }));

const pide = window.fetch.bind(window);
window.fetch = async (x, o) => {
  const url = typeof x === 'string' ? x : x.url ?? String(x); if (!corta(url)) return pide(x, o);
  const req = new Request(x, o), r = await atiende(req.method, url, ['GET', 'HEAD'].includes(req.method) ? null : new Uint8Array(await req.arrayBuffer()));
  if (!r.flujo) return new Response(r.cuerpo, { status: r.estado, headers: { 'Content-Type': r.tipo } });
  let cierra; const t = new TextEncoder();
  return new Response(new ReadableStream({ start(c) { cierra = r.flujo((tipo, d, id) => { try { c.enqueue(t.encode(`event: ${tipo}\n${id ? `id: ${id}\n` : ''}data: ${JSON.stringify(d)}\n\n`)); } catch { cierra?.(); } }); req.signal.addEventListener('abort', () => { cierra?.(); try { c.error(new DOMException('Aborted', 'AbortError')); } catch { /* ya cerrado */ } }); }, cancel() { cierra?.(); } }), { headers: { 'Content-Type': 'text/event-stream' } });
};

const XHR = window.XMLHttpRequest;
window.XMLHttpRequest = class extends XHR {
  open(m, url, ...z) { this.mc = corta(url) && { m, url: String(url) }; if (!this.mc) return super.open(m, url, ...z); }
  setRequestHeader(...z) { if (!this.mc) super.setRequestHeader(...z); }
  getAllResponseHeaders() { return this.mc ? 'content-type: application/json\r\n' : super.getAllResponseHeaders(); }
  getResponseHeader(n) { return this.mc ? (/^content-type$/i.test(n) ? 'application/json' : null) : super.getResponseHeader(n); }
  abort() { if (!this.mc) return super.abort(); this.mc.fuera = true; }
  async send(b) {
    if (!this.mc) return super.send(b);
    const { m, url } = this.mc, crudo = b == null ? null : new Uint8Array(await new Response(b).arrayBuffer()), r = await atiende(m, url, crudo); if (this.mc.fuera) return;
    const pon = (k, v) => Object.defineProperty(this, k, { configurable: true, value: v }), ev = (o, t) => o.dispatchEvent(new ProgressEvent(t, { lengthComputable: true, loaded: 1, total: 1 }));
    if (crudo) { ev(this.upload, 'progress'); ev(this.upload, 'load'); }
    pon('status', r.estado); pon('statusText', ''); pon('responseURL', url); pon('responseText', r.cuerpo ?? ''); pon('response', this.responseType === 'json' ? JSON.parse(r.cuerpo) : r.cuerpo ?? '');
    pon('readyState', 4); this.dispatchEvent(new Event('readystatechange')); ev(this, 'load'); ev(this, 'loadend');
  }
};

const ES = window.EventSource;
class Vivo extends EventTarget {
  static CONNECTING = 0; static OPEN = 1; static CLOSED = 2; CONNECTING = 0; OPEN = 1; CLOSED = 2; readyState = 0; onopen = null; onmessage = null; onerror = null;
  constructor(url) { super(); this.url = String(url); atiende('GET', this.url).then((r) => { if (this.readyState === 2 || !r.flujo) return; this.readyState = 1; const o = new Event('open'); this.onopen?.(o); this.dispatchEvent(o); this.cierra = r.flujo((tipo, d, id) => setTimeout(() => { if (this.readyState !== 2) this.dispatchEvent(new MessageEvent(tipo, { data: JSON.stringify(d), lastEventId: id ?? '' })); })); }); }
  close() { this.readyState = 2; this.cierra?.(); }
}
window.EventSource = new Proxy(ES, { construct: (_, [url, o]) => (corta(url) ? new Vivo(url) : new ES(url, o)) });

// Las miniaturas las pide a la dirección de Sanity: se cambian por la foto guardada aquí.
const local = (u) => { const h = /(?:cdn\.sanity\.io|gestor\.invalid)\/images\/[^/]+\/[^/]+\/([a-z0-9]+)-\d+x\d+/.exec(u)?.[1]; return (h && fotos.get(h)) || u; }, P = HTMLImageElement.prototype, src = Object.getOwnPropertyDescriptor(P, 'src'), atr = P.setAttribute;
Object.defineProperty(P, 'src', { ...src, set(v) { src.set.call(this, local(String(v))); } });
P.setAttribute = function (k, v) { return atr.call(this, k, k === 'src' ? local(String(v)) : v); };

window.gestorDePrueba = { deCero() { try { Object.keys(localStorage).filter((k) => k === DOCS || k === WEB || k.startsWith(FOTO)).forEach((k) => localStorage.removeItem(k)); } catch { /* nada guardado */ } location.href = '/gestor/'; } };
