import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useClient, useWorkspace } from 'sanity'
import { useRouter } from 'sanity/router'
// @ts-ignore: módulo de la web, sin tipos
import { REDES } from '../../scripts/redes.mjs'
import proyecto from '../proyecto.json'
import { DIAS, fecha } from '../schemas/piezas'

const PRUEBA = !!process.env.SANITY_STUDIO_PRUEBA
const API = { apiVersion: '2025-02-19' }
// «drafts»: se ve lo último escrito, aunque falte publicarlo; «borradores» dice cuáles son.
const TODO = `{ "ocasion": *[_type == "ocasion"] | order(_createdAt desc){ _id, estado, "foto": fotos[0].asset->url }, "galeria": *[_id == "galeria"][0].fotos[]{ "foto": asset->url },
  "horario": *[_id == "horario"][0], "redes": *[_id == "redes"][0], "aviso": *[_id == "aviso"][0], "negocio": *[_id == "negocio"][0]{ telefono, whatsapp, calle } }`
const mini = (u: string) => (u.includes('cdn.sanity.io') ? `${u}?w=320&h=320&fit=crop` : u)
const hoyISO = () => new Date().toLocaleDateString('sv-SE')
const h = (t?: string) => { const [a, b] = (t ?? '0:0').split(':').map(Number); return a + b / 60 }
const corta = (t = '') => t.replace(/^0/, '')

export function MiWeb() {
  const cliente = useClient(API), router = useRouter(), raiz = useWorkspace().basePath.replace(/\/$/, ''), vez = useRef(0)
  const [d, setD] = useState<any>(null), [bor, setBor] = useState<string[]>([]), [error, setError] = useState('')
  const trae = useCallback(async () => {
    const v = ++vez.current
    try { const [r, b] = await Promise.all([cliente.fetch(TODO, {}, { perspective: 'drafts' }), cliente.fetch('*[_id in path("drafts.**")]{ _id, _type }', {}, { perspective: 'raw' })]); if (v === vez.current) { setD(r); setBor((b as any[]).flatMap((x) => [x._id.replace('drafts.', ''), x._type])); setError('') } }
    catch { setError('No hay conexión con el panel. Lo que ves puede estar atrasado.') }
  }, [cliente])
  useEffect(() => {
    trae(); let t: any; const luego = () => { clearTimeout(t); t = setTimeout(trae, 400) }
    const s = cliente.listen('*[_type != "entrada"]', {}, { includeResult: false, visibility: 'query' }).subscribe({ next: luego, error: () => {} })
    addEventListener('focus', luego); return () => { clearTimeout(t); s.unsubscribe(); removeEventListener('focus', luego) }
  }, [cliente, trae])

  const a = (ruta: string) => { const path = `${raiz}/web/${ruta}`; return { href: path, onClick: (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); router.navigateUrl({ path }) } } }
  const Cuadro = ({ ruta, tipo, tono, titulo, texto, ir, children }: { ruta: string; tipo: string; tono: string; titulo: string; texto?: ReactNode; ir: string; children?: ReactNode }) => (
    <a className={`cd cd--${tono}`} {...a(ruta)}><div style={{ display: 'grid', gap: 10 }}><h2>{titulo}</h2>{texto && <p>{texto}</p>}</div>{children}
      <span className="cd__pie"><span className="cd__ir">{ir}</span>{bor.includes(tipo) && <span className="cd__bor">Sin publicar</span>}</span></a>
  )
  const H = d?.horario ?? {}, hoy = hoyISO(), cierre = (H.cierres ?? []).find((c: any) => c.desde <= hoy && (c.hasta || c.desde) >= hoy), prox = (H.cierres ?? []).filter((c: any) => c.desde > hoy).sort((x: any, y: any) => x.desde.localeCompare(y.desde))[0]
  const iHoy = (new Date().getDay() + 6) % 7, dia = H[DIAS[iHoy][0]], venta = (d?.ocasion ?? []).filter((m: any) => m.estado !== 'vendida')
  const abre = !d ? '' : cierre ? `Hoy cerrado: ${cierre.motivo?.es ?? ''}` : !dia || dia.cerrado ? 'Hoy cerrado' : `Hoy, de ${corta(dia.abre)} a ${corta(dia.cierra)}${dia.partido ? ` y de ${corta(dia.abre2)} a ${corta(dia.cierra2)}` : ''}`
  const av = d?.aviso, avisoSale = av?.texto?.es?.trim() && (!av.desde || av.desde <= hoy) && (!av.hasta || av.hasta >= hoy)
  const puestas = REDES.filter((r: any) => d?.redes?.[r.id]?.trim())

  return (
    <div className="mw">
      {error && <p className="mw__error" role="alert">{error}</p>}
      <header className="mw__rot">
        <h1>¿Qué quieres cambiar?</h1>
        {PRUEBA ? <p>Es una prueba: toca un cuadro, cámbialo y pulsa Publicar. Solo lo ves tú, en este aparato. <a href="/">Ver cómo queda</a> <a href="/guia/">Guía</a> <button type="button" onClick={() => (window as any).gestorDePrueba?.deCero()}>Empezar de cero</button></p>
        : <p>Toca un cuadro, cámbialo y pulsa Publicar. En un minuto está en la web.{proyecto.webUrl && <> <a href={proyecto.webUrl} target="_blank" rel="noreferrer">Ver la web</a></>}</p>}
      </header>
      <div className="mw__cuad">
        <Cuadro ruta="horario" tipo="horario" tono="papel" titulo="Horario y vacaciones" texto={d && <>{abre}.{prox && <><br />Próximo cierre: {prox.motivo?.es}, {fecha(prox.desde)}.</>}</>} ir="Cambiar horario">
          <span className="rj" aria-hidden="true">{DIAS.map(([k, n], i) => { const x = H[k] ?? { cerrado: true }, tr = x.cerrado ? [] : [[x.abre, x.cierra], ...(x.partido ? [[x.abre2, x.cierra2]] : [])]; return [<span key={k}>{n === 'Miércoles' ? 'X' : n[0]}</span>, <div key={`${k}d`} className={i === iHoy ? 'hoy' : ''}>{tr.map(([p, q], j) => <i key={j} style={{ left: `${((h(p) - 7) / 15) * 100}%`, width: `${((h(q) - h(p)) / 15) * 100}%` }} />)}</div>] })}</span></Cuadro>
        <Cuadro ruta="aviso" tipo="aviso" tono="rojo" titulo={avisoSale ? 'Hay un aviso puesto' : 'Aviso arriba de la web'} texto={avisoSale ? `«${av.texto.es}»${av.hasta ? `, hasta el ${fecha(av.hasta)}` : ''}` : 'Ahora no sale ninguno. Sirve para avisar de vacaciones o de un cambio de horario.'} ir={avisoSale ? 'Cambiarlo o quitarlo' : 'Poner un aviso'} />
        <Cuadro ruta="ocasion" tipo="ocasion" tono="ama" titulo="Motos de ocasión" texto={!d ? '' : venta.length ? `${venta.length} a la venta.` : 'Ninguna a la venta. Con una foto del móvil y el precio ya sale en la web.'} ir={venta.length ? 'Ver y subir motos' : 'Subir una moto'}>
          <span className="ft">{[0, 1, 2].map((i) => (venta[i]?.foto ? <img key={i} src={mini(venta[i].foto)} alt="" /> : <i key={i} aria-hidden={!venta[i]} className={venta[i] ? 'sin' : ''}>{venta[i] ? 'Sin foto' : '+'}</i>))}</span></Cuadro>
        <Cuadro ruta="redes" tipo="redes" tono="graf" titulo="Redes" texto={d && (puestas.length ? 'Salen al pie de todas las páginas.' : 'Todavía no hay ninguna. Basta con escribir vuestro @usuario.')} ir={puestas.length ? 'Cambiar redes' : 'Poner redes'}>
          <span className="rd">{REDES.map((r: any) => <span key={r.id} className={puestas.includes(r) ? '' : 'no'}>{r.nombre}</span>)}</span></Cuadro>
        <Cuadro ruta="galeria" tipo="galeria" tono="acero" titulo="Fotos del taller" texto={d && (d.galeria?.length ? `${d.galeria.length} en la web.` : 'Todavía no hay ninguna. La fachada, el taller o vosotros.')} ir={d?.galeria?.length ? 'Cambiar fotos' : 'Subir fotos'}>
          <span className="ft">{[0, 1, 2].map((i) => (d?.galeria?.[i]?.foto ? <img key={i} src={mini(d.galeria[i].foto)} alt="" /> : <i key={i} aria-hidden="true">+</i>))}</span></Cuadro>
        <Cuadro ruta="negocio" tipo="negocio" tono="rojo" titulo="Teléfono y dirección" texto={d && <>{d.negocio?.calle}.<br />WhatsApp: {d.negocio?.whatsapp || 'sin poner'}.</>} ir="Cambiar datos"><span className="mw__n">{d?.negocio?.telefono ?? ''}</span></Cuadro>
      </div>
    </div>
  )
}
