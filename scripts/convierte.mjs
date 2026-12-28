// Pasa lo del panel a la forma de src/data/. Sin nada de Node: lo usan scripts/cms.mjs al compilar y el gestor de prueba en el navegador.
import { REDES, enlaceRed } from './redes.mjs';
/** Quita lo interno de Sanity, los nulos y los textos vacíos o con espacios de más. */
export const limpia = (v) => Array.isArray(v) ? v.map(limpia).filter((x) => x !== undefined) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, limpia(x)]).filter(([, x]) => x !== undefined)) : typeof v === 'string' ? v.trim() || undefined : v ?? undefined;
const H = /^([01]\d|2[0-3]):[0-5]\d$/, dos = (v) => ({ es: v?.es ?? '', ca: v?.ca ?? '' }), nueve = (t) => { const c = String(t ?? '').replace(/\D/g, '').replace(/^34(?=\d{9}$)/, ''); return /^[6-9]\d{8}$/.test(c) ? c : null; };
export const enlace = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** Lo del panel con la forma de src/data/. Devuelve también las fotos por bajar y los avisos. `huella`: nombre corto y único para cada foto. */
export function procesa(panel, antes, huella = (t) => t) {
  const o = structuredClone(antes), n = o.negocio, avisos = [], bajar = [], di = (t) => avisos.push(t);
  const foto = (f, id) => {
    if (!f?.url || !f.w) return undefined;
    const c = f.crop ?? { left: 0, right: 0, top: 0, bottom: 0 }, r = [c.left * f.w, c.top * f.h, f.w * (1 - c.left - c.right), f.h * (1 - c.top - c.bottom)].map(Math.round), w = Math.min(1400, r[2]), h = Math.round((w * r[3]) / r[2]);
    const nom = `${id}-${huella(f.url + r)}`; bajar.push({ nom, url: `${f.url}?rect=${r}&w=1400&fit=max` }); const alt = limpia(f.alt);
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
  const av = limpia(panel.aviso); if (av) n.aviso = { activo: !!av.texto?.es, texto: dos(av.texto), desde: av.desde ?? '', hasta: av.hasta ?? '' };
  const k = limpia(panel.negocio);
  if (k) {
    const t = nueve(k.telefono); if (t) { n.telefono = k.telefono.replace(/^(\+|00)?34[\s.-]*(?=[6-9])/, ''); n.telefonoInternacional = `+34${t}`; } else di('el teléfono está mal escrito; se deja el de antes');
    const w = nueve(k.whatsapp); if (k.whatsapp && !w) di('el WhatsApp está mal escrito; no sale'); n.whatsapp = w ? `34${w}` : ''; n.email = k.email ?? '';
    if (k.calle) n.direccion.calle = k.calle; if (/^\d{5}$/.test(k.codigoPostal)) n.direccion.codigoPostal = k.codigoPostal;
  }
  const re = panel.redes; if (re) for (const { id, nombre } of REDES) { const u = enlaceRed(id, re[id]); if (u === null) di(`el ${nombre} no se entiende; no sale`); n.redes[id] = u ?? ''; }
  if (panel.ocasion) o.ocasion = panel.ocasion.filter((m) => m.nombre?.trim()).map((m) => { const q = limpia(m); return { slug: `${enlace(q.nombre)}-${m._id.replace(/[^a-z0-9]/gi, '').slice(0, 5).toLowerCase()}`, nombre: q.nombre, precio: q.precio ?? null, ano: q.ano ?? null, km: q.km ?? null, cc: q.cc ?? null, ...(q.color && { color: q.color }), carnes: q.carnes ?? [], estado: ['disponible', 'reservada', 'vendida'].includes(q.estado) ? q.estado : 'disponible', garantiaMeses: q.garantiaMeses ?? null, ...(q.texto?.es && { texto: q.texto }), fotos: (m.fotos ?? []).map((f) => foto(f, 'ocasion')).filter(Boolean) }; });
  if (panel.galeria) o.galeria = (panel.galeria.fotos ?? []).map((f) => foto(f, 'taller')).filter(Boolean);
  return { datos: o, bajar, avisos };
}
