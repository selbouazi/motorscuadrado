// Prueba worker/index.js sin cuenta: hace de Sanity una lista en memoria. Uso: npm run pruebas
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const { parse, evaluate } = await import(pathToFileURL(createRequire(new URL('../studio/package.json', import.meta.url)).resolve('groq-js')).href);
const { default: w, codigoNuevo } = await import('../worker/index.js');
let db = [], pedidos = 0, cae = false;
globalThis.fetch = async (url, o = {}) => {
  pedidos++; if (cae) return new Response('', { status: 500 }); assert.equal(o.headers.Authorization, 'Bearer secreta'); const u = new URL(url);
  if (u.pathname.includes('/query/')) return Response.json({ result: await (await evaluate(parse(u.searchParams.get('query')), { dataset: db, params: { codigo: JSON.parse(u.searchParams.get('$codigo')) } })).get() });
  for (const m of JSON.parse(o.body).mutations) {
    if (m.create) db.push({ ...m.create, _rev: '1', _updatedAt: 'x' });
    if (m.patch) { const d = db.find((x) => x._id === m.patch.id); if (d._rev !== m.patch.ifRevisionID) return new Response('', { status: 409 }); for (const [k, v] of Object.entries(m.patch.set)) { const [a, b] = k.split('.'); d[a][b] = v; } }
  } return Response.json({});
};
const env = { SANITY_TOKEN: 'secreta', SANITY_PROJECT_ID: 'p', ASSETS: { fetch: () => new Response('web') } };
const llama = async (r, cuerpo, { metodo = 'POST', sitio = 'same-origin', e = env } = {}) => { const x = await w.fetch(new Request('https://x.es' + r, { method: metodo, headers: { 'sec-fetch-site': sitio }, body: metodo === 'POST' ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) : undefined }), e); return { s: x.status, d: await x.json().catch(() => null) }; };
const buena = { nombre: 'Ana', telefono: '+34 600 123 456', moto: 'Agility', averias: ['Frenos: chirrían'], notas: 'x'.repeat(3000), franjas: ['martes por la tarde'], idioma: 'ca', privacidad: true, estado: 'lista', _id: 'publico' };
let mal = 0; const prueba = async (n, f) => { try { await f(); console.log('bien ', n); } catch (e) { mal++; console.log('FALLA', n, e.message.slice(0, 400)); } };
let codigo;
await prueba('guarda la cita con identificador privado e ignora campos de más', async () => { const r = await llama('/api/cita', buena); assert.equal(r.s, 200); codigo = r.d.codigo; assert.match(codigo, /^[A-HJ-KM-NP-Z2-9]{6}$/); assert.match(db[0]._id, /^entrada\./); assert.equal(db[0].estado, 'nueva'); assert.equal(db[0].notas.length, 1000); assert.equal(db[0].idioma, 'ca'); });
await prueba('rechaza sin teléfono, sin privacidad y basura', async () => { for (const c of [{ ...buena, telefono: '123' }, { ...buena, privacidad: false }, { ...buena, nombre: { a: 1 } }, 'no json', 'null', '[]']) assert.equal((await llama('/api/cita', c)).s, 400); assert.equal((await llama('/api/cita', 'x'.repeat(9000))).s, 413); assert.equal(db.length, 1); });
await prueba('solo POST y solo desde la web', async () => { assert.equal((await llama('/api/moto', null, { metodo: 'GET' })).s, 405); assert.equal((await llama('/api/moto', {}, { sitio: 'cross-site' })).s, 403); assert.equal((await llama('/api/otra', {})).s, 404); });
await prueba('sin clave avisa y con freno corta', async () => { assert.equal((await llama('/api/moto', {}, { e: { ...env, SANITY_TOKEN: '' } })).s, 503); assert.equal((await llama('/api/moto', {}, { e: { ...env, LIMITE: { limit: async () => ({ success: false }) } } })).s, 429); });
await prueba('enseña la moto con código y teléfono, y nada personal', async () => { const r = await llama('/api/moto', { codigo: codigo.toLowerCase(), tel4: '3456' }); assert.equal(r.s, 200); assert.deepEqual(Object.keys(r.d).sort(), ['actualizada', 'estado', 'moto']); });
await prueba('teléfono o código mal: no dice cuál falla', async () => { const a = await llama('/api/moto', { codigo, tel4: '0000' }), b = await llama('/api/moto', { codigo: 'ZZZZZZ', tel4: '3456' }); assert.equal(a.s, 404); assert.deepEqual(a, b); });
await prueba('un documento público con el mismo código no cuela', async () => { db.unshift({ _id: 'x', _type: 'entrada', codigo, telefono: '600009999', estado: 'lista' }); assert.equal((await llama('/api/moto', { codigo, tel4: '9999' })).s, 404); db.shift(); });
await prueba('acepta el presupuesto una sola vez y deja constancia', async () => { assert.equal((await llama('/api/presupuesto', { codigo, tel4: '3456', acepta: true })).d.presupuesto, undefined); db[0].presupuesto = { importe: 148.5, estado: 'borrador' }; assert.equal((await llama('/api/moto', { codigo, tel4: '3456' })).d.presupuesto, undefined); db[0].presupuesto.estado = 'pendiente'; assert.equal((await llama('/api/presupuesto', { codigo, tel4: '3456', acepta: true })).d.presupuesto.estado, 'aceptado'); assert.equal(db[0].presupuesto.aceptadoPor, 148.5); assert.equal((await llama('/api/presupuesto', { codigo, tel4: '3456', acepta: false })).d.presupuesto.estado, 'aceptado'); assert.equal((await llama('/api/presupuesto', { codigo, tel4: '3456' })).s, 400); });
await prueba('si cambia el importe ya aceptado, hay que volver a aceptarlo', async () => { db[0].presupuesto.importe = 200; assert.equal((await llama('/api/moto', { codigo, tel4: '3456' })).d.presupuesto.estado, 'pendiente'); assert.equal((await llama('/api/presupuesto', { codigo, tel4: '3456', acepta: true })).d.presupuesto.estado, 'aceptado'); assert.equal(db[0].presupuesto.aceptadoPor, 200); });
await prueba('si Sanity cae, error claro', async () => { cae = true; assert.equal((await llama('/api/cita', buena)).s, 502); cae = false; });
await prueba('códigos sin repetir', async () => assert.equal(new Set(Array.from({ length: 5000 }, codigoNuevo)).size >= 4998, true));
console.log(mal ? `${mal} fallan` : 'Servidor: todo bien'); process.exit(mal ? 1 : 0);
