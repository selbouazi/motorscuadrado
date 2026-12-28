// Hace de Sanity para el panel de demostración, sin servidor de verdad: lo usan arranca.mjs (en el ordenador) y navegador.mjs (en /gestor/).
import { parse, evaluate } from 'groq-js'; import { Mutation } from '@sanity/mutator';
export const ahora = () => new Date().toISOString(), rev = () => Math.random().toString(36).slice(2, 14);
const YO = { id: 'demo', name: 'Motos Cuadrado', email: 'demo@example.com', profileImage: '', role: 'administrator', roles: [{ name: 'administrator', title: 'Administrator' }], provider: 'sanity' };
const JSON_ = 'application/json';
/**
 * @param lista documentos con los que empieza. `mide(bytes)` da ancho, alto, formato y dirección de una foto subida; `alCambiar(docs)` avisa tras cada cambio.
 * `responde` devuelve { estado, tipo, cuerpo }, o { flujo } si es el canal en vivo: flujo(envia) lo abre y devuelve cómo cerrarlo.
 */
export function nube(lista, { mide, alCambiar = () => {}, queja = () => {} }) {
  const docs = new Map(), oyen = new Set();
  const pon = (d) => docs.set(d._id, { _createdAt: d.creada ?? ahora(), _updatedAt: ahora(), _rev: rev(), ...d });
  lista.forEach(pon);
  // Buscar por texto es cosa de los servidores de Sanity: aquí basta con mirar si el documento contiene lo escrito.
  const sinBuscador = (q) => q.replaceAll('([@, _id] match text::query($__query) || _id in string::split($__rawQuery, "/") || references($__rawQuery))', '($__rawQuery == "" || coalesce(nombre.es, nombre, _type) match ($__rawQuery + "*") || coalesce(moto, "") match ($__rawQuery + "*") || coalesce(telefono, "") match ($__rawQuery + "*"))').replaceAll('match text::query($__query)', 'match ($__rawQuery + "*")');
  const consulta = async (q0, params = {}, p) => { const q = sinBuscador(q0); let d = [...docs.values()]; if (p && p !== 'raw' && p !== 'published') { const b = new Set(d.filter((x) => x._id.startsWith('drafts.')).map((x) => x._id.slice(7))); d = d.filter((x) => !b.has(x._id)).map((x) => (x._id.startsWith('drafts.') ? { ...x, _id: x._id.slice(7), _originalId: x._id } : { ...x, _originalId: x._id })); } else if (p === 'published') d = d.filter((x) => !x._id.startsWith('drafts.')); return (await evaluate(parse(q, { params }), { dataset: d, params })).get(); };
  // Un envío puede traer varios cambios del mismo documento: como Sanity, se aplican todos o ninguno y se avisa una sola vez por documento. Van en cola, para que los avisos salgan en orden.
  let cola = Promise.resolve();
  const muta = (lista, tx = rev()) => { const v = cola.then(() => aplica(lista, tx)); cola = v.catch(() => {}); return v; };
  async function aplica(lista, tx) {
    const copia = new Map(docs), tocados = new Map(), t = ahora();
    try {
      for (const m of lista.flatMap((x) => (typeof x === 'function' ? [x] : [() => [x]]))) for (const n of m()) {
        const [op, x] = Object.entries(n)[0]; let ids = [x.id ?? x._id];
        if (x.query) ids = (await consulta(x.query, x.params)).map((d) => d._id ?? d);
        for (const id of ids) {
          if ((op === 'createIfNotExists' && docs.has(id)) || (op === 'delete' && !docs.has(id))) continue; if (op === 'create' && docs.has(id)) throw Object.assign(new Error('ya existe'), { status: 409 }); if (op === 'patch' && !docs.has(id)) throw Object.assign(new Error('no existe'), { status: 404 });
          const antes = docs.get(id) ?? null, { query, params, ...y } = x, mm = [{ [op]: op === 'patch' || op === 'delete' ? { ...y, id } : { ...y, _id: id } }];
          const d = new Mutation({ mutations: mm, timestamp: t, transactionId: tx }).apply(antes);
          if (d) docs.set(id, { ...d, _createdAt: antes?._createdAt ?? t, _updatedAt: t, _rev: tx }); else docs.delete(id);
          const y0 = tocados.get(id) ?? { antes, mm: [] }; y0.mm.push(...mm); tocados.set(id, y0);
        }
      }
    } catch (e) { docs.clear(); for (const [k, d] of copia) docs.set(k, d); throw e; }
    const fuera = []; let n = 0;
    for (const [id, { antes, mm }] of tocados) {
      const d = docs.get(id) ?? null; fuera.push({ id, operation: !antes ? 'create' : d ? 'update' : 'delete' });
      const ev = { eventId: `${tx}#${id}`, documentId: id, transactionId: tx, transition: !antes ? 'appear' : d ? 'update' : 'disappear', identity: 'demo', mutations: mm, previousRev: antes?._rev, resultRev: d ? tx : undefined, result: d ?? undefined, previous: antes, effects: { apply: [0, d], revert: [0, antes] }, timestamp: t, visibility: 'query', transactionTotalEvents: tocados.size, transactionCurrentEvent: ++n };
      for (const o of oyen) { let toca = true; try { const v = await (await evaluate(o.arbol, { dataset: [d ?? antes], params: o.params })).get(); toca = Array.isArray(v) ? v.length > 0 : !!v; } catch { /* filtro que groq-js no entiende: se avisa igual */ } if (toca) o.envia('mutation', { type: 'mutation', ...ev }, ev.eventId); }
    }
    alCambiar(docs);
    return { transactionId: tx, results: fuera };
  }
  const ACC = { // las acciones del botón Publicar
    'sanity.action.document.publish': (a) => { const { _id, _rev, ...d } = docs.get(a.draftId); return [{ createOrReplace: { ...d, _id: a.publishedId } }, { delete: { id: a.draftId } }]; },
    'sanity.action.document.discard': (a) => [{ delete: { id: a.draftId ?? a.versionId } }], 'sanity.action.document.version.discard': (a) => [{ delete: { id: a.versionId } }],
    'sanity.action.document.unpublish': (a) => { const { _rev, ...d } = docs.get(a.publishedId); return [{ createOrReplace: { ...d, _id: a.draftId } }, { delete: { id: a.publishedId } }]; },
    'sanity.action.document.delete': (a) => [a.publishedId, ...(a.includeDrafts ?? [])].map((id) => ({ delete: { id } })), 'sanity.action.document.create': (a) => [{ createIfNotExists: a.attributes }], 'sanity.action.document.version.create': (a) => [{ createIfNotExists: { ...a.document, ...(a.versionId && { _id: a.versionId }) } }],
    'sanity.action.document.edit': (a) => { const b = docs.get(a.draftId) ?? docs.get(a.publishedId); return [...(docs.has(a.draftId) || !b ? [] : [{ create: { ...b, _id: a.draftId, _rev: undefined } }]), { patch: { id: a.draftId, ...a.patch } }]; },
  };
  async function responde({ metodo, url, crudo }) {
    const u = new URL(url, 'http://x'), r = u.pathname.replace(/^\/v[\w-]+/, ''), q = u.searchParams, da = (x, estado = 200) => ({ estado, tipo: JSON_, cuerpo: JSON.stringify(x) }), cuerpo = () => (crudo?.length ? JSON.parse(new TextDecoder().decode(crudo)) : {});
    const pq = (g) => Object.fromEntries([...g].filter(([k]) => k.startsWith('$')).map(([k, v]) => [k.slice(1), JSON.parse(v)])), id = decodeURIComponent(r.split('/').at(-1));
    try {
      if (r === '/users/me') return da(YO); if (r.startsWith('/users/')) return da(id.includes(',') ? id.split(',').map(() => YO) : YO); if (r.startsWith('/auth/')) return da({ providers: [], thirdPartyLogin: false, sso: null });
      if (r.startsWith('/data/query/')) { const b = metodo === 'POST' ? cuerpo() : { query: q.get('query'), params: pq(q) }; const t = Date.now(), result = await consulta(b.query, b.params, q.get('perspective')); return da({ query: b.query, result, ms: Date.now() - t, syncTags: [] }); }
      if (r.startsWith('/data/doc/')) return da({ documents: id.split(',').map((x) => docs.get(x)).filter(Boolean), omitted: id.split(',').filter((x) => !docs.has(x)).map((x) => ({ id: x, reason: 'existence' })) });
      if (r.startsWith('/data/mutate/')) { const b = cuerpo(); return da(await muta(b.mutations, b.transactionId)); }
      if (r.startsWith('/data/actions/')) { const b = cuerpo(), l = (Array.isArray(b.actions) ? b.actions : [b.actions]).flatMap((a) => { if (!ACC[a.actionType]) { queja('acción sin hacer', a.actionType); return []; } return () => ACC[a.actionType](a); }); return da(await muta(l, b.transactionId)); }
      if (r.startsWith('/data/listen/')) {
        const params = pq(q); let arbol; try { arbol = parse(q.get('query'), { params }); } catch { arbol = parse('*'); }
        return { flujo: (envia) => { const y = { envia, params, arbol }; envia('welcome', { type: 'welcome', listenerName: rev() }); oyen.add(y); return () => oyen.delete(y); } };
      }
      if (r.startsWith('/assets/images/')) { const h = Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''), m = await mide(crudo, h), _id = `image-${h}-${m.w}x${m.h}-${m.ext}`; pon({ _id, _type: 'sanity.imageAsset', assetId: h, extension: m.ext, mimeType: `image/${m.ext === 'jpg' ? 'jpeg' : m.ext}`, size: crudo.length, originalFilename: q.get('filename'), url: m.url, path: `images/demo/production/${h}.${m.ext}`, metadata: { dimensions: { width: m.w, height: m.h, aspectRatio: m.w / m.h } } }); alCambiar(docs); return da({ document: docs.get(_id) }); }
      if (r.startsWith('/projects/') && r.endsWith('/datasets')) return da([{ name: 'production', aclMode: 'public' }]); if (/^\/projects\/[^/]+$/.test(r)) return da({ id: 'demo', displayName: 'Motos Cuadrado', organizationId: null, members: [{ id: 'demo', role: 'administrator', roles: YO.roles, isCurrentUser: true }], features: [], metadata: {}, isBlocked: false, isDisabled: false });
      if (/\/(acl|grants)/.test(r)) return da([{ filter: '_id in path("**")', permissions: ['read', 'create', 'update', 'history', 'editHistory', 'manage'] }]); if (r.startsWith('/features') || r.includes('/features')) return da([]);
      if (r.startsWith('/data/history/')) return r.includes('/transactions/') ? { estado: 200, tipo: 'text/plain', cuerpo: '' } : da({ documents: [] }); if (r.startsWith('/user-applications') || r.includes('/announcements') || r.includes('/canvases') || r.includes('/user-applications')) return da([]);
      queja('sin responder:', metodo, url.slice(0, 160)); return da({}, r.startsWith('/intake') ? 200 : 404);
    } catch (e) { queja('ERROR', metodo, url.slice(0, 260), e.message); return da({ error: { description: e.message }, message: e.message }, e.status ?? 400); }
  }
  return { docs, responde };
}
