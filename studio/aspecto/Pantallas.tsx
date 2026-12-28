import { useId, useRef, useState, type ComponentType, type ReactNode } from 'react'
// @ts-ignore: módulo de la web, sin tipos
import { REDES, enlaceRed } from '../../scripts/redes.mjs'
import { DIAS, HORAS } from '../schemas/piezas'

type Cambio = { id: string; tipo?: string; pon?: Record<string, unknown>; quita?: string[]; borra?: boolean }
export type Guarda = (c: Cambio[]) => Promise<void>
type P = { d: any; id?: string; media: any; deja: (v: any) => void; guarda: Guarda; sube: (f: File) => Promise<any>; ir: (v?: string, i?: string) => void; web?: string }
export type Pantalla = ComponentType<P>

export const hoyISO = () => new Date().toLocaleDateString('sv-SE')
const corta = (t = '') => t.replace(/^0/, '')
export const dia = (f: string) => new Date(`${f}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(Math.abs(Date.parse(f) - Date.now()) > 15e9 && { year: 'numeric' }) })
export const frase = (x: any) => (!x || x.cerrado ? 'Cerrado' : `${corta(x.abre)} a ${corta(x.cierra)}${x.partido ? ` y de ${corta(x.abre2)} a ${corta(x.cierra2)}` : ''}`)
const nueve = (v = '') => /^(\+?34)?[6-9]\d{8}$/.test(v.replace(/[\s.-]/g, '')), clave = () => Math.random().toString(36).slice(2, 14)
const sinUrl = (l: any[]) => l.map(({ url: _, ...f }) => f), mini = (u: string) => (u?.includes('cdn.sanity.io') ? `${u}?w=400&h=400&fit=crop` : u)

/** Lo que se escribe en una pantalla y su único botón. `cambiado` manda: sin cambios no hay nada que guardar. */
function useForma<T>({ media, deja }: P, inicial: T) {
  const [v, setV] = useState<T>(media ?? inicial), [cambiado, setCambiado] = useState(media !== undefined), [hecho, setHecho] = useState('')
  const pon = (o: Partial<T>) => { const n = { ...v, ...o }; setV(n); setCambiado(true); setHecho(''); deja(n) }
  return { v, pon, cambiado, hecho, listo: (t = 'Guardado') => { setCambiado(false); setHecho(t); deja(undefined) } }
}
function useEnvio() {
  const [va, setVa] = useState(false), [mal, setMal] = useState('')
  const haz = async (f: () => Promise<unknown>, texto = 'No se ha podido guardar. Mira la conexión y vuelve a tocar el botón.') => { setVa(true); setMal(''); try { await f(); return true } catch (e) { console.error(e); setMal(texto); return false } finally { setVa(false) } }
  return { va, mal, haz }
}
function Pie({ onGuarda, puede, va, mal, hecho, web, texto = 'Guardar' }: { onGuarda: () => void; puede: boolean; va: boolean; mal?: string; hecho?: string; web?: string; texto?: string }) {
  return (
    <div className="pie">
      <div role="status">{mal ? <p className="mal">{mal}</p> : hecho && <p className="bien">{hecho}. {web && <a href={web} {...(!web.startsWith('/') && { target: '_blank', rel: 'noreferrer' })}>{web.startsWith('/') ? 'Ver cómo queda' : 'En un minuto está en la web'}</a>}</p>}</div>
      <button type="button" className="bt" disabled={!puede || va} onClick={onGuarda}>{va ? 'Guardando…' : texto}</button>
    </div>
  )
}
function Campo({ t, nota, mal, children }: { t: string; nota?: string; mal?: string; children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode }) {
  const id = useId(), hay = mal || nota
  return <div className="ca"><label htmlFor={id}>{t}</label>{children({ id, ...(hay && { 'aria-describedby': `${id}n` }), ...(mal && { 'aria-invalid': true }) })}{hay && <p id={`${id}n`} className={mal ? 'mal' : 'nota'}>{hay}</p>}</div>
}

/* ───── Horario */
const MODOS = { partido: 'Mañana y tarde', seguido: 'Sin parar', cerrado: 'Cerrado' } as const
type Modo = keyof typeof MODOS
const malas = (x: any) => { const l = x.cerrado ? [] : [x.abre, x.cierra, ...(x.partido ? [x.abre2, x.cierra2] : [])]; return l.some((h, i) => !h || (i > 0 && h <= l[i - 1])) }
export const Horario: Pantalla = (p) => {
  const f = useForma<Record<string, any>>(p, Object.fromEntries(DIAS.map(([k]) => [k, p.d.horario?.[k] ?? { _type: 'dia', cerrado: true }]))), e = useEnvio(), [abierto, setAbierto] = useState('')
  const guarda = async () => { const roto = DIAS.find(([k]) => malas(f.v[k])); if (roto) return setAbierto(roto[0]); if (await e.haz(() => p.guarda([{ id: 'horario', pon: f.v }]))) { setAbierto(''); f.listo() } }
  return (
    <>
      <p className="mw__dice">Toca un día para cambiarlo.</p>
      <ul className="dias">{DIAS.map(([k, n], i) => {
        const x = f.v[k], modo: Modo = x.cerrado ? 'cerrado' : x.partido ? 'partido' : 'seguido', pon = (o: any) => f.pon({ [k]: { _type: 'dia', ...x, ...o } })
        // Al abrir un día cerrado, o al partirlo, entran unas horas normales: se corrige en vez de empezar de cero.
        const cambia = (m: Modo) => m !== modo && pon(m === 'cerrado' ? { cerrado: true } : m === 'partido' ? { cerrado: false, partido: true, abre: x.abre ?? '09:30', cierra: x.cierra && x.cierra < (x.abre2 ?? '16:00') ? x.cierra : '13:30', abre2: x.abre2 ?? '16:00', cierra2: x.cierra2 ?? '20:00' } : { cerrado: false, partido: false, abre: x.abre ?? '09:30', cierra: x.cierra ?? '13:30' })
        const hora = (c: string, que: string) => <select aria-label={`${n}, ${que}`} value={x[c] ?? ''} onChange={(ev) => pon({ [c]: ev.target.value })}>{HORAS.map((h) => <option key={h} value={h}>{corta(h)}</option>)}</select>
        const si = abierto === k
        return (
          <li key={k}>
            <button type="button" className="dias__b" aria-expanded={si} onClick={() => setAbierto(si ? '' : k)}><b>{n}</b><span>{x.cerrado ? 'Cerrado' : <>{corta(x.abre)} a {corta(x.cierra)}{x.partido && <><br />{corta(x.abre2)} a {corta(x.cierra2)}</>}</>}</span></button>
            {si && <div className="dias__ed">
              <div className="tres" role="group" aria-label={`${n}: cuándo abrís`}>{(Object.keys(MODOS) as Modo[]).map((m) => <button key={m} type="button" aria-pressed={m === modo} onClick={() => cambia(m)}>{MODOS[m]}</button>)}</div>
              {modo !== 'cerrado' && <p className="horas">{modo === 'partido' && <span>Mañana</span>}{hora('abre', 'abre')} a {hora('cierra', 'cierra')}</p>}
              {modo === 'partido' && <p className="horas"><span>Tarde</span>{hora('abre2', 'vuelve a abrir')} a {hora('cierra2', 'cierra por la tarde')}</p>}
              {malas(x) && <p className="mal" role="alert">Cada hora tiene que ser más tarde que la anterior.</p>}
              {i < 5 && <button type="button" className="liso" onClick={() => f.pon(Object.fromEntries(DIAS.slice(0, 5).map(([q]) => [q, { ...x }])))}>Poner igual de lunes a viernes</button>}
            </div>}
          </li>
        )
      })}</ul>
      <Pie {...e} onGuarda={guarda} puede={f.cambiado} hecho={f.hecho} web={p.web} />
    </>
  )
}

/* ───── Días que cerráis */
export const Cierres: Pantalla = (p) => {
  const vacio = { desde: '', hasta: '', motivo: '' }, f = useForma(p, vacio), e = useEnvio(), hoy = hoyISO(), todos: any[] = p.d.horario?.cierres ?? []
  const salen = todos.filter((c) => (c.hasta || c.desde) >= hoy).sort((a, b) => a.desde.localeCompare(b.desde)), { desde, hasta, motivo } = f.v, alReves = !!hasta && hasta < desde
  const pon = async (l: any[], t: string) => { if (await e.haz(() => p.guarda([{ id: 'horario', pon: { cierres: l } }]))) { f.listo(t); return true } }
  const anade = async () => { if (await pon([...todos, { _key: clave(), _type: 'cierre', desde, ...(hasta && hasta !== desde && { hasta }), motivo: { _type: 'corto', es: motivo.trim() } }], 'Añadido')) { f.pon(vacio); f.listo('Añadido') } }
  return (
    <>
      {salen.length ? <ul className="tar">{salen.map((c) => <li key={c._key}><span><b>{c.motivo?.es}</b><small>{dia(c.desde)}{c.hasta && c.hasta !== c.desde ? ` al ${dia(c.hasta)}` : ''}</small></span><button type="button" className="liso" disabled={e.va} aria-label={`Quitar ${c.motivo?.es}`} onClick={() => pon(todos.filter((x) => x._key !== c._key), 'Quitado')}>Quitar</button></li>)}</ul> : <p className="mw__dice">Ahora no hay ninguno.</p>}
      <h2>Añadir otro</h2>
      <Campo t="¿Qué día?">{(a) => <input {...a} type="date" min={hoy} value={desde} onChange={(ev) => f.pon({ desde: ev.target.value })} />}</Campo>
      <Campo t="¿Hasta qué día?" nota="Solo si son varios." mal={alReves ? 'Tiene que ser después del primer día.' : ''}>{(a) => <input {...a} type="date" min={desde || hoy} value={hasta} onChange={(ev) => f.pon({ hasta: ev.target.value })} />}</Campo>
      <Campo t="¿Por qué?">{(a) => <input {...a} type="text" maxLength={40} placeholder="Vacaciones" value={motivo} onChange={(ev) => f.pon({ motivo: ev.target.value })} />}</Campo>
      <Pie {...e} onGuarda={anade} puede={!!desde && !!motivo.trim() && !alReves} hecho={f.hecho} web={p.web} texto="Añadir" />
    </>
  )
}

/* ───── Aviso */
export const Aviso: Pantalla = (p) => {
  const a0 = p.d.aviso, caduco = a0?.hasta && a0.hasta < hoyISO(), f = useForma(p, { texto: caduco ? '' : a0?.texto?.es ?? '', hasta: caduco ? '' : a0?.hasta ?? '' }), e = useEnvio(), { texto, hasta } = f.v, puesto = !!a0?.texto?.es?.trim() && !caduco
  // Al cambiar la frase, la catalana de antes ya no vale: sin ella, la web pone la misma en los dos idiomas.
  const guarda = async (t: string, h: string, dicho: string) => { if (await e.haz(() => p.guarda([{ id: 'aviso', pon: { texto: { _type: 'corto', es: t, ca: t === a0?.texto?.es ? a0?.texto?.ca ?? '' : '' }, ...(h && { hasta: h }) }, quita: ['desde', ...(h ? [] : ['hasta'])] }]))) { f.pon({ texto: t, hasta: h }); f.listo(dicho) } }
  return (
    <>
      <p className="mw__dice">Una frase arriba de toda la web.</p>
      <Campo t="¿Qué quieres decir?">{(a) => <textarea {...a} rows={3} maxLength={110} placeholder="El sábado abrimos de 10 a 14" value={texto} onChange={(ev) => f.pon({ texto: ev.target.value.replace(/\n/g, ' ') })} />}</Campo>
      <Campo t="¿Hasta qué día?" nota="Ese día se quita solo. Si no pones nada, se queda hasta que lo quites.">{(a) => <input {...a} type="date" min={hoyISO()} value={hasta} onChange={(ev) => f.pon({ hasta: ev.target.value })} />}</Campo>
      {puesto && <button type="button" className="liso" disabled={e.va} onClick={() => guarda('', '', 'Aviso quitado')}>Quitar el aviso</button>}
      <Pie {...e} onGuarda={() => guarda(texto.trim(), hasta, 'Guardado')} puede={f.cambiado && !!texto.trim()} hecho={f.hecho} web={p.web} />
    </>
  )
}

/* ───── Fotos, sueltas o de una moto */
function Rejilla({ fotos, max = 12, cambia, sube, primera }: { fotos: any[]; max?: number; cambia: (l: any[]) => unknown; sube: P['sube']; primera?: boolean }) {
  const e = useEnvio(), caja = useRef<HTMLInputElement>(null)
  const mete = (l: FileList | null) => { const ff = [...(l ?? [])].slice(0, max - fotos.length); if (ff.length) e.haz(async () => { const n = []; for (const x of ff) n.push(await sube(x)); await cambia([...fotos, ...n]) }, 'Esa foto no se ha podido subir. Prueba con otra.'); if (caja.current) caja.current.value = '' }
  return (
    <>
      <ul className="fo">
        {fotos.map((x, i) => <li key={x._key}><img src={mini(x.url)} alt={`Foto ${i + 1}`} /><button type="button" className="fo__x" disabled={e.va} aria-label={`Quitar la foto ${i + 1}`} onClick={() => cambia(fotos.filter((y) => y !== x))}>×</button>{primera && fotos.length > 1 && (i ? <button type="button" className="fo__p" disabled={e.va} aria-label={`Poner primera la foto ${i + 1}`} onClick={() => cambia([x, ...fotos.filter((y) => y !== x)])}>Poner primera</button> : <span className="fo__p">La primera</span>)}</li>)}
        {fotos.length < max && <li><button type="button" className="fo__mas" disabled={e.va} onClick={() => caja.current?.click()}><b aria-hidden="true">+</b>{e.va ? 'Subiendo…' : 'Añadir foto'}</button></li>}
      </ul>
      <input ref={caja} type="file" accept="image/*" multiple hidden onChange={(ev) => mete(ev.target.files)} />
      {e.mal && <p className="mal" role="alert">{e.mal}</p>}
    </>
  )
}
export const Fotos: Pantalla = (p) => {
  const fotos = p.d.galeria?.fotos ?? [], [hecho, setHecho] = useState('')
  return (
    <>
      <p className="mw__dice">La fachada, el taller o vosotros. Salen en la web nada más ponerlas.</p>
      <Rejilla fotos={fotos} sube={p.sube} cambia={async (l) => { await p.guarda([{ id: 'galeria', pon: { fotos: sinUrl(l) } }]); setHecho('Guardado') }} />
      <div role="status">{hecho && <p className="bien">{hecho}. {p.web === '/' && <a href="/contacto/">Ver cómo queda</a>}</p>}</div>
    </>
  )
}

/* ───── Motos en venta */
const EST: Record<string, string> = { disponible: 'En venta', reservada: 'Reservada', vendida: 'Vendida' }, euros = (n: number) => `${n.toLocaleString('es-ES', { useGrouping: 'always' } as any)} €`
export const Motos: Pantalla = ({ d, ir }) => (
  <>
    <button type="button" className="bt" onClick={() => ir('motos', 'nueva')}>Poner una moto</button>
    <ul className="mo">{d.ocasion.map((m: any) => <li key={m._id}><button type="button" onClick={() => ir('motos', m._id)}>{m.fotos?.[0]?.url ? <img src={mini(m.fotos[0].url)} alt="" /> : <i>Sin foto</i>}<span><b>{m.nombre}</b><small>{m.precio != null ? euros(m.precio) : 'Sin precio'}</small><small>{EST[m.estado] ?? EST.disponible}</small></span></button></li>)}</ul>
  </>
)
export const Moto: Pantalla = (p) => {
  const nueva = p.id === 'nueva', m = p.d.ocasion.find((x: any) => x._id === p.id), t = (n: any) => (n == null ? '' : String(n))
  const f = useForma(p, { fotos: m?.fotos ?? [], nombre: m?.nombre ?? '', precio: t(m?.precio), ano: t(m?.ano), km: t(m?.km), texto: m?.texto?.es ?? '', estado: m?.estado ?? 'disponible' }), e = useEnvio(), v = f.v
  if (!nueva && !m) return <p className="mw__dice">Esta moto ya no está.</p>
  const num = (k: 'precio' | 'ano' | 'km', titulo: string, max: number) => <Campo t={titulo}>{(a) => <input {...a} type="text" inputMode="numeric" value={v[k]} onChange={(ev) => f.pon({ [k]: ev.target.value.replace(/\D/g, '').slice(0, max) } as any)} />}</Campo>
  const anoMal = !!v.ano && (+v.ano < 1950 || +v.ano > new Date().getFullYear() + 1)
  const guarda = async () => {
    const pon: any = { nombre: v.nombre.trim(), estado: v.estado, fotos: sinUrl(v.fotos) }, quita: string[] = []
    for (const k of ['precio', 'ano', 'km'] as const) v[k] ? (pon[k] = +v[k]) : quita.push(k)
    if (v.texto.trim()) pon.texto = { _type: 'largo', es: v.texto.trim(), ...(m?.texto?.ca && v.texto.trim() === m.texto.es && { ca: m.texto.ca }) }; else quita.push('texto')
    if (await e.haz(() => p.guarda([{ id: nueva ? `moto-${clave()}` : m._id, tipo: 'ocasion', pon, quita }]))) { f.listo(); if (nueva) p.ir('motos') }
  }
  return (
    <>
      {!nueva && <div className="tres" role="group" aria-label="Estado">{Object.entries(EST).map(([k, n]) => <button key={k} type="button" aria-pressed={v.estado === k} onClick={() => f.pon({ estado: k })}>{n}</button>)}</div>}
      <Rejilla primera fotos={v.fotos} sube={p.sube} cambia={(l) => f.pon({ fotos: l })} />
      <Campo t="Marca y modelo">{(a) => <input {...a} type="text" maxLength={60} placeholder="Honda PCX 125" value={v.nombre} onChange={(ev) => f.pon({ nombre: ev.target.value })} />}</Campo>
      {num('precio', 'Precio en euros', 6)}
      <div className="dos">{num('ano', 'Año', 4)}{num('km', 'Kilómetros', 6)}</div>
      {anoMal && <p className="mal" role="alert">Revisa el año.</p>}
      <Campo t="Algo más (opcional)">{(a) => <textarea {...a} rows={3} placeholder="Color, garantía, revisiones…" value={v.texto} onChange={(ev) => f.pon({ texto: ev.target.value })} />}</Campo>
      {!nueva && <button type="button" className="liso" disabled={e.va} onClick={async () => { if (confirm(`¿Quitar «${m.nombre}» de la web? No se puede deshacer.`) && await e.haz(() => p.guarda([{ id: m._id, borra: true }]))) { p.deja(undefined); p.ir('motos') } }}>Quitar esta moto</button>}
      <Pie {...e} onGuarda={guarda} puede={f.cambiado && !!v.nombre.trim() && !anoMal} hecho={f.hecho} web={p.web === '/' ? '/venta/' : p.web} texto={nueva ? 'Ponerla en la web' : 'Guardar'} />
    </>
  )
}

/* ───── Teléfono y redes */
const DATOS = [['telefono', 'Teléfono', 'tel'], ['whatsapp', 'WhatsApp', 'tel'], ['email', 'Correo', 'email'], ['calle', 'Calle y número', 'text'], ['codigoPostal', 'Código postal', 'text']] as const
export const Contacto: Pantalla = (p) => {
  const f = useForma<Record<string, string>>(p, { ...Object.fromEntries(DATOS.map(([k]) => [k, p.d.negocio?.[k] ?? ''])), ...Object.fromEntries(REDES.map((r: any) => [r.id, p.d.redes?.[r.id] ?? ''])) }), e = useEnvio(), [ve, setVe] = useState(false), v = f.v
  const mal: Record<string, string> = {}
  if (!nueve(v.telefono)) mal.telefono = 'Tiene que tener 9 cifras.'; if (v.whatsapp && !nueve(v.whatsapp)) mal.whatsapp = 'Tiene que tener 9 cifras.'; if (v.email && !/^\S+@\S+\.\S+$/.test(v.email.trim())) mal.email = 'No parece un correo.'
  if (!v.calle.trim()) mal.calle = 'Falta la calle.'; if (!/^\d{5}$/.test(v.codigoPostal.trim())) mal.codigoPostal = 'Son 5 cifras.'; for (const r of REDES) if (enlaceRed(r.id, v[r.id]) === null) mal[r.id] = `Eso no parece de ${r.nombre}.`
  const guarda = async () => {
    setVe(true); if (Object.keys(mal).length) return
    const parte = (id: string, ks: string[]) => ({ id, pon: Object.fromEntries(ks.filter((k) => v[k].trim()).map((k) => [k, v[k].trim()])), quita: ks.filter((k) => !v[k].trim()) })
    if (await e.haz(() => p.guarda([parte('negocio', DATOS.map(([k]) => k)), parte('redes', REDES.map((r: any) => r.id))]))) { setVe(false); f.listo() }
  }
  const c = (k: string, t: string, type: string, placeholder?: string) => <Campo key={k} t={t} mal={ve ? mal[k] : ''}>{(a) => <input {...a} type={type} autoComplete="off" autoCapitalize={type === 'text' && !placeholder ? undefined : 'none'} placeholder={placeholder} value={v[k]} onChange={(ev) => f.pon({ [k]: ev.target.value })} />}</Campo>
  return (
    <>
      {DATOS.map(([k, t, type]) => c(k, t, type))}
      <h2>Redes</h2><p className="mw__dice">La que dejes vacía no sale.</p>
      {REDES.map((r: any) => c(r.id, r.nombre, 'text', r.id === 'facebook' ? 'Pega el enlace' : '@vuestro_usuario'))}
      <Pie {...e} mal={e.mal || (ve && Object.keys(mal).length ? 'Hay algo que revisar, está en rojo.' : '')} onGuarda={guarda} puede={f.cambiado} hecho={f.hecho} web={p.web} />
    </>
  )
}
