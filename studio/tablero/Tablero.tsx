import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useClient } from 'sanity'
import { IntentLink } from 'sanity/router'
import proyecto from '../proyecto.json'
import { ESTADOS, type Estado } from '../estados'
import { codigoNuevo } from '../../worker/index.js'
import { CSS } from './estilo'
import { euros, mensaje, paraWhatsapp, respuesta, type Ficha } from './mensajes'

const API = { apiVersion: '2025-02-19' }, DIA = 864e5
const CAMPOS = '_id, estado, moto, nombre, telefono, matricula, averias, notas, franjas, codigo, idioma, origen, creada, movida, interno, presupuesto'
// Entregadas y anuladas, solo las de la última semana; el resto está en «Fichas cerradas».
const TODO = `{ "fichas": *[_type == "entrada" && _id in path("entrada.*") && (!(estado in ["entregada", "cancelada"]) || movida > $semana)] | order(movida asc){ ${CAMPOS} },
  "mes": count(*[_type == "entrada" && _id in path("entrada.*") && estado == "entregada" && movida > $mes]), "viejas": count(*[_type == "entrada" && _id in path("entrada.*") && estado in ["entregada", "cancelada"] && movida < $ano]),
  "opinionesUrl": *[_id == "opiniones"][0].opinionesUrl }`
const COLS: { id: string; t: string; e: Estado[]; vacia: string }[] = [
  { id: 'nueva', t: 'Por llamar', e: ['nueva'], vacia: 'Nadie esperando llamada.' },
  { id: 'citada', t: 'Con cita', e: ['citada'], vacia: 'Ninguna cita cerrada.' },
  { id: 'taller', t: 'En el taller', e: ['taller', 'pieza'], vacia: 'El taller está vacío.' },
  { id: 'lista', t: 'Para recoger', e: ['lista'], vacia: 'Ninguna por recoger.' },
  { id: 'entregada', t: 'Entregadas', e: ['entregada'], vacia: 'Ninguna esta semana.' },
]
const SIGUE: Partial<Record<Estado, [Estado, string]>> = { nueva: ['citada', 'Ya tiene cita'], citada: ['taller', 'Ha llegado'], taller: ['lista', 'Está lista'], pieza: ['taller', 'Ha llegado la pieza'], lista: ['entregada', 'Entregada'] }
const hace = (iso?: string) => { const d = Math.floor((Date.now() - Date.parse(iso ?? '')) / DIA); return !(d >= 0) ? '' : d === 0 ? 'Hoy' : d === 1 ? 'Desde ayer' : `Hace ${d} días` }
const PRE: Record<string, [string, string]> = { borrador: ['', 'sin enviar'], pendiente: ['ama', 'espera respuesta'], aceptado: ['verde', 'aceptado'], hablar: ['rojo', 'quiere hablarlo'] }

export function Tablero() {
  const cliente = useClient(API)
  const [d, setD] = useState<{ fichas: Ficha[]; mes: number; viejas: number; opinionesUrl?: string } | null>(null)
  const [error, setError] = useState(''), [ventana, setVentana] = useState<'nueva' | Ficha | null>(null), [sobre, setSobre] = useState('')
  const vez = useRef(0)

  const trae = useCallback(async () => {
    const v = ++vez.current, a = Date.now(), iso = (n: number) => new Date(a - n * DIA).toISOString()
    try { const r = await cliente.fetch(TODO, { semana: iso(7), mes: iso(30), ano: iso(365) }, { perspective: 'raw' }); if (v === vez.current) { setD(r as any); setError('') } }
    catch { setError('No hay conexión con el panel. Lo que ves puede estar atrasado.') }
  }, [cliente])

  useEffect(() => {
    trae(); let t: any
    const luego = () => { clearTimeout(t); t = setTimeout(trae, 250) }
    const s = cliente.listen('*[_type == "entrada"]', {}, { includeResult: false, visibility: 'query', events: ['welcome', 'mutation', 'reconnect'] } as any).subscribe({ next: luego, error: () => setError('Se ha cortado la conexión. Recarga la página.') })
    addEventListener('focus', luego)
    return () => { clearTimeout(t); s.unsubscribe(); removeEventListener('focus', luego) }
  }, [cliente, trae])

  const hazlo = useCallback(async (f: () => Promise<unknown>) => { try { await f(); await trae(); return true } catch { setError('No se ha guardado. Prueba otra vez.'); return false } }, [trae])
  const mueve = (f: Ficha, estado: Estado) => {
    if (f.estado === estado) return
    setD((x) => x && { ...x, fichas: x.fichas.map((y) => (y._id === f._id ? { ...y, estado, movida: new Date().toISOString() } : y)) })
    return hazlo(() => cliente.patch(f._id).set({ estado, movida: new Date().toISOString() }).commit())
  }
  const limpia = () => {
    if (!d?.viejas || !window.confirm(`Se van a borrar para siempre ${d.viejas} fichas cerradas hace más de un año, con los datos de esos clientes. No se puede deshacer. ¿Seguimos?`)) return
    hazlo(() => cliente.delete({ query: '*[_type == "entrada" && _id in path("entrada.*") && estado in ["entregada", "cancelada"] && movida < $ano]', params: { ano: new Date(Date.now() - 365 * DIA).toISOString() } }))
  }
  const F = d?.fichas ?? [], cuenta = (e: Estado[]) => F.filter((f) => e.includes(f.estado)).length
  const esperan = useMemo(() => F.filter((f) => respuesta(f.presupuesto) === 'pendiente' && !['entregada', 'cancelada', 'lista'].includes(f.estado)).length, [F])

  return (
    <div className="mt" lang="es">
      <style>{CSS}</style>
      <header className="mt__cab">
        <h1>El taller, hoy</h1>
        <dl className="mt__nums">
          {([['por llamar', cuenta(['nueva'])], ['en el taller', cuenta(['taller', 'pieza'])], ['para recoger', cuenta(['lista'])], ['esperan presupuesto', esperan], ['entregadas en 30 días', d?.mes ?? 0]] as const).map(([t, n]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}
        </dl>
        <button className="mt__b" type="button" onClick={() => setVentana('nueva')}>Entra una moto</button>
      </header>
      {error && <div className="mt__aviso" role="alert">{error}<button className="mt__b" type="button" onClick={trae}>Reintentar</button></div>}
      <div className="mt__cols">
        {COLS.map((c) => {
          const suyas = F.filter((f) => c.e.includes(f.estado))
          return (
            <section key={c.id} className={`mt__col${sobre === c.id ? ' sobre' : ''}`} aria-label={c.t}
              onDragOver={(e) => { e.preventDefault(); setSobre(c.id) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre('') }}
              onDrop={(e) => { e.preventDefault(); setSobre(''); const f = F.find((x) => x._id === e.dataTransfer.getData('text/plain')); if (f && !c.e.includes(f.estado)) mueve(f, c.e[0]) }}>
              <h2>{c.t}<span>{suyas.length}</span></h2>
              {d && !suyas.length && <p className="mt__vacia">{c.vacia}</p>}
              {!d && !error && <p className="mt__vacia">Cargando…</p>}
              {suyas.map((f) => <Tarjeta key={f._id} f={f} opinionesUrl={d?.opinionesUrl} mueve={mueve} presupuesta={() => setVentana(f)} />)}
            </section>
          )
        })}
      </div>
      <footer className="mt__pie">
        <span>Arrastra las fichas o usa sus botones. Se guarda solo.</span>
        {!!d?.viejas && <button className="mt__b" type="button" onClick={limpia}>Borrar {d.viejas} fichas de hace más de un año</button>}
      </footer>
      {ventana && <Ventana cierra={() => setVentana(null)}>
        {ventana === 'nueva' ? <Nueva cierra={() => setVentana(null)} guarda={(x) => hazlo(() => cliente.create(x))} /> : <Presupuesto f={ventana} opinionesUrl={d?.opinionesUrl} cierra={() => setVentana(null)} guarda={(x) => hazlo(() => cliente.patch(ventana._id).set({ presupuesto: x }).commit())} />}
      </Ventana>}
    </div>
  )
}

function Tarjeta({ f, mueve, presupuesta, opinionesUrl }: { f: Ficha; mueve: (f: Ficha, e: Estado) => unknown; presupuesta: () => void; opinionesUrl?: string }) {
  const s = SIGUE[f.estado], wa = paraWhatsapp(f.telefono), p = respuesta(f.presupuesto), que = [...(f.averias ?? []), f.notas].filter(Boolean).join('. ')
  return (
    <article className="mt__f" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', f._id); e.dataTransfer.effectAllowed = 'move' }}>
      <h3><IntentLink intent="edit" params={{ id: f._id, type: 'entrada' }} draggable={false}>{f.moto || 'Moto'}</IntentLink></h3>
      <p className="mt__quien">{[f.nombre, f.matricula].filter(Boolean).join(' · ')}</p>
      {que && <p className="mt__que" title={que}>{que}</p>}
      {f.estado === 'nueva' && !!f.franjas?.length && <p className="mt__quien">Le va bien: {f.franjas.join(', ')}</p>}
      <div className="mt__tags">
        <span>{hace(f.movida)}</span>
        {f.estado === 'pieza' && <span className="ama">Esperando pieza</span>}
        {f.presupuesto?.importe ? <span className={PRE[p ?? 'borrador']?.[0]}>{euros(f.presupuesto.importe)}, {PRE[p ?? 'borrador']?.[1]}</span> : null}
        {f.origen === 'web' && f.estado === 'nueva' && <span>Por la web</span>}
      </div>
      <div className="mt__acc">
        {s && <button className="mt__b mt__b--si" type="button" onClick={() => mueve(f, s[0])}>{s[1]}</button>}
        {f.telefono && <a className="mt__b" href={`tel:${f.telefono.replace(/[^\d+]/g, '')}`}>Llamar</a>}
        {wa && <a className="mt__b" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(mensaje(f, proyecto.webUrl, opinionesUrl))}`}>WhatsApp</a>}
        {['citada', 'taller', 'pieza'].includes(f.estado) && <button className="mt__b ancho" type="button" onClick={presupuesta}>{f.presupuesto?.importe ? 'Cambiar presupuesto' : 'Hacer presupuesto'}</button>}
        <details><summary>Mover a otro paso</summary>
          <select aria-label={`Paso de ${f.moto}`} value={f.estado} onChange={(e) => mueve(f, e.target.value as Estado)}>{ESTADOS.map((x) => <option key={x.value} value={x.value}>{x.title}</option>)}</select>
        </details>
      </div>
    </article>
  )
}

function Ventana({ cierra, children }: { cierra: () => void; children: any }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} onClose={cierra} onKeyDown={(e) => e.stopPropagation()}>{children}</dialog>
}

function Nueva({ cierra, guarda }: { cierra: () => void; guarda: (x: any) => Promise<boolean> }) {
  const [mal, setMal] = useState(''), [va, setVa] = useState(false)
  const envia = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim(), ahora = new Date().toISOString()
    if (v('telefono').replace(/\D/g, '').length < 9) return setMal('Al teléfono le faltan cifras.')
    setVa(true)
    // El punto del _id es lo que hace privada la ficha: no quitarlo.
    const ok = await guarda({ _id: `entrada.${crypto.randomUUID()}`, _type: 'entrada', codigo: codigoNuevo(), estado: v('estado'), origen: 'mostrador', creada: ahora, movida: ahora, nombre: v('nombre'), telefono: v('telefono'), moto: v('moto'), idioma: v('idioma'), ...(v('matricula') && { matricula: v('matricula').toUpperCase() }), ...(v('notas') && { notas: v('notas') }) })
    setVa(false); if (ok) cierra(); else setMal('No se ha guardado. Prueba otra vez.')
  }
  return (
    <form onSubmit={envia}>
      <h2>Entra una moto</h2>
      <div className="mt__dos"><label>Moto<input name="moto" required autoFocus placeholder="Marca y modelo" maxLength={80} /></label><label>Matrícula<input name="matricula" maxLength={12} /></label></div>
      <div className="mt__dos"><label>Cliente<input name="nombre" required maxLength={80} /></label><label>Teléfono<input name="telefono" type="tel" required maxLength={30} /></label></div>
      <label>Qué le pasa<textarea name="notas" rows={3} maxLength={1000} /></label>
      <div className="mt__dos">
        <label>Paso<select name="estado" defaultValue="taller"><option value="taller">En el taller</option><option value="citada">Con cita</option></select></label>
        <label>Idioma<select name="idioma" defaultValue="es"><option value="es">Castellano</option><option value="ca">Catalán</option></select></label>
      </div>
      {mal && <p role="alert">{mal}</p>}
      <div className="mt__fin"><button className="mt__b mt__b--si" disabled={va}>{va ? 'Guardando…' : 'Guardar'}</button><button className="mt__b" type="button" onClick={cierra}>Cancelar</button></div>
    </form>
  )
}

function Presupuesto({ f, cierra, guarda, opinionesUrl }: { f: Ficha; cierra: () => void; guarda: (x: any) => Promise<boolean>; opinionesUrl?: string }) {
  const [mal, setMal] = useState(''), [va, setVa] = useState(false), wa = paraWhatsapp(f.telefono)
  const envia = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const d = new FormData(e.currentTarget), enviar = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value === 'si'
    const importe = Number(String(d.get('importe')).trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
    if (!(importe > 0)) return setMal('Pon un importe, por ejemplo 148,50.')
    const p = { importe: Math.round(importe * 100) / 100, detalle: String(d.get('detalle') ?? '').trim(), estado: enviar ? 'pendiente' : 'borrador' }
    // La pestaña se abre ya, dentro del clic: si se abre después de guardar, el navegador la bloquea.
    const pest = enviar && wa ? window.open('', '_blank') : null
    setVa(true); const ok = await guarda(p); setVa(false)
    if (!ok) { pest?.close(); return setMal('No se ha guardado. Prueba otra vez.') }
    if (pest) { pest.opener = null; pest.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(mensaje({ ...f, presupuesto: p }, proyecto.webUrl, opinionesUrl))}` }
    cierra()
  }
  return (
    <form onSubmit={envia}>
      <h2>Presupuesto de la {f.moto}</h2>
      <label>Importe con IVA<input name="importe" inputMode="decimal" autoFocus required defaultValue={f.presupuesto?.importe?.toString().replace('.', ',')} placeholder="148,50" /></label>
      <label>Qué incluye<textarea name="detalle" rows={3} maxLength={500} defaultValue={f.presupuesto?.detalle} /></label>
      <p>Al enviarlo, {f.nombre || 'el cliente'} lo ve en «¿Cómo va mi moto?» y puede aceptarlo desde el móvil.</p>
      {mal && <p role="alert">{mal}</p>}
      <div className="mt__fin"><button className="mt__b mt__b--si" value="si" disabled={va}>{wa ? 'Enviar por WhatsApp' : 'Enviar'}</button><button className="mt__b" value="no" disabled={va}>Guardar sin enviar</button><button className="mt__b" type="button" onClick={cierra}>Cancelar</button></div>
    </form>
  )
}
