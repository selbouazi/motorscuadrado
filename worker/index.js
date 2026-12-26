import proyecto from '../studio/proyecto.json' with { type: 'json' }

/**
 * Lo único de la web que no es un archivo. Tres direcciones, todas POST y solo desde la propia web:
 *   /api/cita         guarda la cita en el panel y devuelve un código
 *   /api/moto         código + 4 últimas cifras del teléfono → en qué paso está la moto
 *   /api/presupuesto  lo mismo + acepta: true/false → el cliente contesta al presupuesto
 *
 * Privacidad: el dataset gratuito de Sanity es público, menos los documentos con un punto en el _id.
 * Por eso las fichas son «entrada.…»: solo se leen con SANITY_TOKEN, que vive en Cloudflare.
 */
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), hace = RUTAS[pathname]
    if (!hace) return pathname.startsWith('/api/') ? json({ error: 'No existe' }, 404) : env.ASSETS.fetch(request)
    if (request.method !== 'POST') return json({ error: 'Solo POST' }, 405)
    if (request.headers.get('sec-fetch-site') !== 'same-origin') return json({ error: 'Solo desde la web' }, 403)
    if (!env.SANITY_TOKEN || !(env.SANITY_PROJECT_ID || proyecto.projectId)) return json({ error: 'Sin configurar' }, 503)
    if (env.LIMITE && !(await env.LIMITE.limit({ key: `${pathname} ${request.headers.get('cf-connecting-ip')}` })).success) return json({ error: 'Demasiados intentos' }, 429)
    let datos
    try {
      const crudo = await request.text()
      if (crudo.length > 8000) return json({ error: 'Demasiado largo' }, 413)
      datos = JSON.parse(crudo)
    } catch { return json({ error: 'No se entiende' }, 400) }
    if (!datos || typeof datos !== 'object') return json({ error: 'No se entiende' }, 400)
    try { return await hace(datos, env) } catch (e) { console.error(e.message); return json({ error: 'El panel no responde' }, 502) }
  },
}

const RUTAS = { '/api/cita': cita, '/api/moto': moto, '/api/presupuesto': presupuesto }

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sin 0/O ni 1/I/L, que se confunden al dictarlos
export const codigoNuevo = () => {
  let c = ''
  while (c.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && c.length < 6) c += LETRAS[b % 31]
  return c
}
const texto = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max) : '')
const lista = (v, n, max) => (Array.isArray(v) ? v.slice(0, n).map((x) => texto(x, max)).filter(Boolean) : [])

async function cita(d, env) {
  const nombre = texto(d.nombre, 80), telefono = texto(d.telefono, 30), laMoto = texto(d.moto, 80)
  const cifras = telefono.replace(/\D/g, '')
  if (!nombre || !laMoto || cifras.length < 9 || cifras.length > 15 || d.privacidad !== true) return json({ error: 'Faltan datos' }, 400)
  const codigo = codigoNuevo(), ahora = new Date().toISOString()
  await cambia(env, [{ create: {
    _id: `entrada.${crypto.randomUUID()}`, _type: 'entrada', codigo, estado: 'nueva', origen: 'web', creada: ahora, movida: ahora, consentimiento: ahora,
    nombre, telefono, moto: laMoto, averias: lista(d.averias, 14, 200), notas: texto(d.notas, 1000), franjas: lista(d.franjas, 14, 40), idioma: d.idioma === 'ca' ? 'ca' : 'es',
  } }])
  return json({ codigo })
}

const FICHA = '*[_type == "entrada" && _id in path("entrada.*") && codigo == $codigo][0]{ _id, _rev, telefono, estado, moto, mensaje, movida, _updatedAt, presupuesto }'
async function busca(d, env) {
  const codigo = texto(d.codigo, 12).toUpperCase(), tel4 = texto(d.tel4, 8)
  if (!/^[A-Z0-9]{6}$/.test(codigo) || !/^\d{4}$/.test(tel4)) return null
  const u = new URL(`${base(env)}/data/query/${proyecto.dataset}`)
  u.searchParams.set('query', FICHA); u.searchParams.set('$codigo', JSON.stringify(codigo)); u.searchParams.set('perspective', 'raw')
  const { result } = await pide(env, u)
  return result && String(result.telefono ?? '').replace(/\D/g, '').slice(-4) === tel4 ? result : null
}
/** Si el taller cambia el importe después de aceptado, hay que volver a aceptarlo. */
const estadoPre = (p) => (p?.estado === 'aceptado' && p.aceptadoPor !== p.importe ? 'pendiente' : p?.estado)
/** Solo lo que el cliente puede ver: nada de nombre, teléfono ni notas internas. */
export const publica = (f) => ({
  estado: f.estado, moto: f.moto, ...(f.mensaje?.trim() && { mensaje: f.mensaje.trim() }), actualizada: f._updatedAt,
  ...(f.presupuesto?.importe > 0 && ['pendiente', 'aceptado', 'hablar'].includes(f.presupuesto.estado) && { presupuesto: { importe: f.presupuesto.importe, detalle: f.presupuesto.detalle ?? '', estado: estadoPre(f.presupuesto) } }),
})
const NADA = () => json({ error: 'No hay ninguna moto con esos datos' }, 404)

async function moto(d, env) { const f = await busca(d, env); return f ? json(publica(f)) : NADA() }

async function presupuesto(d, env) {
  if (typeof d.acepta !== 'boolean') return json({ error: 'Falta la respuesta' }, 400)
  const f = await busca(d, env)
  if (!f) return NADA()
  if (estadoPre(f.presupuesto) === 'pendiente' && f.presupuesto.importe > 0) {
    const estado = d.acepta ? 'aceptado' : 'hablar', ahora = new Date().toISOString()
    // ifRevisionID: si el taller cambia el importe justo ahora, no se da por aceptado el nuevo.
    await cambia(env, [{ patch: { id: f._id, ifRevisionID: f._rev, set: { 'presupuesto.estado': estado, 'presupuesto.respondido': ahora, ...(d.acepta && { 'presupuesto.aceptadoPor': f.presupuesto.importe }) } } }])
    Object.assign(f.presupuesto, { estado, aceptadoPor: f.presupuesto.importe }); f._updatedAt = ahora
  }
  return json(publica(f))
}

const base = (env) => `https://${env.SANITY_PROJECT_ID || proyecto.projectId}.api.sanity.io/v2025-02-19`
async function pide(env, url, cuerpo) {
  const r = await fetch(url, { method: cuerpo ? 'POST' : 'GET', headers: { Authorization: `Bearer ${env.SANITY_TOKEN}`, ...(cuerpo && { 'Content-Type': 'application/json' }) }, body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(10000) })
  if (!r.ok) throw new Error(`Sanity respondió ${r.status}`)
  return r.json()
}
const cambia = (env, mutations) => pide(env, `${base(env)}/data/mutate/${proyecto.dataset}?visibility=sync`, { mutations })
const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
