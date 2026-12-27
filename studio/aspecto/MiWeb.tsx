import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useClient } from 'sanity'
import { useRouter } from 'sanity/router'
// @ts-ignore: módulo de la web, sin tipos
import { REDES } from '../../scripts/redes.mjs'
import proyecto from '../proyecto.json'
import { DIAS, fecha } from '../schemas/piezas'
import { euros } from '../tablero/mensajes'
import { Dibujo, PIEZAS, Suelta, piezasDe } from './Pieza'

const API = { apiVersion: '2025-02-19' }
// «drafts»: se ve lo último escrito, aunque falte publicarlo; «borradores» dice cuáles son.
const TODO = `{ "trabajos": *[_type == "servicio"] | order(orden asc){ _id, "nombre": nombre.es, precioDesde, oculto }, "modelos": *[_type == "modelo"] | order(cc asc){ _id, cc, oculto },
  "ocasion": *[_type == "ocasion"] | order(_createdAt desc){ _id, estado, "foto": fotos[0].asset->url }, "galeria": *[_id == "galeria"][0].fotos[]{ "foto": asset->url },
  "horario": *[_id == "horario"][0], "redes": *[_id == "redes"][0], "secciones": *[_id == "secciones"][0], "aviso": *[_id == "aviso"][0], "op": *[_id == "opiniones"][0], "negocio": *[_id == "negocio"][0]{ telefono, whatsapp, calle }, "frase": *[_id == "textos"][0].portadaFrase.es }`
const PARTES = [['trabajos', 'trabajos'], ['piezas', 'pieza vieja y nueva'], ['carnes', 'KYMCO por carné'], ['opiniones', 'opiniones'], ['ocasion', 'ocasión'], ['itv', 'ITV'], ['garantia', 'garantía'], ['cascos', 'cascos']]
const mini = (u: string) => (u.includes('cdn.sanity.io') ? `${u}?w=320&h=320&fit=crop` : u)
const hoyISO = () => new Date().toLocaleDateString('sv-SE')
const h = (t?: string) => { const [a, b] = (t ?? '0:0').split(':').map(Number); return a + b / 60 }
const corta = (t = '') => t.replace(/^0/, '')

export function MiWeb() {
  const cliente = useClient(API), router = useRouter(), vez = useRef(0)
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

  const a = (ruta: string) => { const path = `/web/${ruta}`; return { href: path, onClick: (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); router.navigateUrl({ path }) } } }
  const Cuadro = ({ ruta, tipo, tono, titulo, texto, ir, children }: { ruta: string; tipo: string; tono: string; titulo: string; texto?: ReactNode; ir: string; children?: ReactNode }) => (
    <a className={`cd cd--${tono}`} {...a(ruta)}><div style={{ display: 'grid', gap: 10 }}><h2>{titulo}</h2>{texto && <p>{texto}</p>}</div>{children}
      <span className="cd__pie"><span className="cd__ir">{ir}</span>{bor.includes(tipo) && <span className="cd__bor">Sin publicar</span>}</span></a>
  )
  const T: any[] = d?.trabajos ?? [], H = d?.horario ?? {}, hoy = hoyISO(), cierre = (H.cierres ?? []).find((c: any) => c.desde <= hoy && (c.hasta || c.desde) >= hoy), prox = (H.cierres ?? []).filter((c: any) => c.desde > hoy).sort((x: any, y: any) => x.desde.localeCompare(y.desde))[0]
  const iHoy = (new Date().getDay() + 6) % 7, dia = H[DIAS[iHoy][0]], op = d?.op ?? {}, total = [1, 2, 3, 4, 5].reduce((s, k) => s + (op[`e${k}`] ?? 0), 0), venta = (d?.ocasion ?? []).filter((m: any) => m.estado !== 'vendida')
  const abre = !d ? '' : cierre ? `Hoy cerrado: ${cierre.motivo?.es ?? ''}` : !dia || dia.cerrado ? 'Hoy cerrado' : `Hoy, de ${corta(dia.abre)} a ${corta(dia.cierra)}${dia.partido ? ` y de ${corta(dia.abre2)} a ${corta(dia.cierra2)}` : ''}`
  const av = d?.aviso, avisoSale = av?.activo && av.texto?.es && (!av.desde || av.desde <= hoy) && (!av.hasta || av.hasta >= hoy), modelos: any[] = d?.modelos ?? [], suma = modelos.reduce((s, m) => s + Math.sqrt(m.cc || 1), 0) || 1
  const puestas = REDES.filter((r: any) => d?.redes?.[r.id]?.trim()), apagadas = PARTES.filter(([k]) => d?.secciones?.[k] === false).map(([, n]) => n)
  const precio = (t: any) => (t.oculto ? 'Escondido' : t.precioDesde != null ? `desde ${euros(t.precioDesde)}` : 'sin precio')

  return (
    <div className="mw">
      {error && <p className="mw__error" role="alert">{error}</p>}
      <div className="mw__alto">
        <header className="mw__rot">
          <h1>Toca lo que quieras cambiar</h1>
          <p>Esta es vuestra web. Toca una pieza para cambiar ese trabajo y su precio. Lo demás está debajo. Nada sale en la web hasta pulsar Publicar.{proyecto.webUrl && <> <a href={proyecto.webUrl} target="_blank" rel="noreferrer">Ver la web</a></>}</p>
        </header>
        <div className="mw__mesa"><div className="mesa" role="group" aria-label="Trabajos, por piezas">
          {T.map((t) => { const id = t._id.replace('servicio-', ''), ps = piezasDe(id); if (!ps.length) return null; const [px, py, pw, ph] = PIEZAS[ps[0]].o
            return <a key={id} className={`srv${px > 12 ? ' srv--dcha' : ''}${py + ph > 21 ? ' srv--abajo' : ''}${t.oculto ? ' quita' : ''}`} style={{ '--px': px, '--py': py, '--pw': pw, '--ph': ph } as any} {...a(`servicios;${t._id}`)}><Dibujo ids={ps} /><span className="etq">{t.nombre}, {precio(t)}</span></a> })}
        </div></div>
      </div>
      <ul className="mw__trab">{T.map((t) => <li key={t._id}><a {...a(`servicios;${t._id}`)}><span style={{ width: 48, height: 48 }}><Suelta trabajo={t._id.replace('servicio-', '')} /></span><span>{t.nombre}</span><span>{precio(t)}</span></a></li>)}</ul>
      <div className="mw__cuad">
        <Cuadro ruta="ocasion" tipo="ocasion" tono="ama" titulo="Motos de ocasión" texto={!d ? '' : venta.length ? `${venta.length} a la venta.` : 'Ninguna a la venta. Con una foto del móvil y el precio ya sale en la web.'} ir={venta.length ? 'Ver y subir motos' : 'Subir una moto'}>
          <span className="ft">{[0, 1, 2].map((i) => (venta[i]?.foto ? <img key={i} src={mini(venta[i].foto)} alt="" /> : <i key={i} aria-hidden={!venta[i]} className={venta[i] ? 'sin' : ''}>{venta[i] ? 'Sin foto' : '+'}</i>))}</span></Cuadro>
        <Cuadro ruta="horario" tipo="horario" tono="papel" titulo="Horario y vacaciones" texto={d && <>{abre}.{prox && <><br />Próximo cierre: {prox.motivo?.es}, {fecha(prox.desde)}.</>}</>} ir="Cambiar horas o días">
          <span className="rj" aria-hidden="true">{DIAS.map(([k, n], i) => { const x = H[k] ?? { cerrado: true }, tr = x.cerrado ? [] : [[x.abre, x.cierra], ...(x.partido ? [[x.abre2, x.cierra2]] : [])]; return [<span key={k}>{n === 'Miércoles' ? 'X' : n[0]}</span>, <div key={`${k}d`} className={i === iHoy ? 'hoy' : ''}>{tr.map(([p, q], j) => <i key={j} style={{ left: `${((h(p) - 7) / 15) * 100}%`, width: `${((h(q) - h(p)) / 15) * 100}%` }} />)}</div>] })}</span></Cuadro>
        <Cuadro ruta="aviso" tipo="aviso" tono="rojo" titulo={avisoSale ? 'Hay un aviso puesto' : 'Aviso arriba de la web'} texto={avisoSale ? `«${av.texto.es}»${av.hasta ? `, hasta el ${fecha(av.hasta)}` : ''}` : 'Ahora no sale ninguno. Sirve para avisar de vacaciones o de un cambio de horario.'} ir={avisoSale ? 'Cambiarlo o quitarlo' : 'Poner un aviso'} />
        <Cuadro ruta="modelos" tipo="modelo" tono="graf" titulo="Gama KYMCO" texto={d && `${modelos.filter((m) => !m.oculto).length} modelos en la web. Podéis poner precio y esconder los que no tengáis.`} ir="Cambiar modelos">
          <span className="km" aria-hidden="true">{modelos.map((m) => <i key={m._id} className={m.oculto ? 'no' : ''} style={{ width: `${(Math.sqrt(m.cc || 1) / suma) * 100}%` }} />)}</span></Cuadro>
        <Cuadro ruta="opiniones" tipo="opiniones" tono="acero" titulo={op.media ? `Un ${op.media.toLocaleString('es-ES')} en Google` : 'Opiniones de Google'} texto={d && `${total} opiniones, miradas el ${fecha(op.consultado)}.`} ir="Poner los números de hoy">
          <span className="op" aria-hidden="true">{Array.from({ length: Math.min(total, 600) }, (_, i) => <i key={i} className={i < (op.e5 ?? 0) ? '' : 'no'} />)}</span></Cuadro>
        <Cuadro ruta="galeria" tipo="galeria" tono="rojo" titulo="Fotos del taller" texto={d && (d.galeria?.length ? `${d.galeria.length} en la web.` : 'Todavía no hay ninguna. La fachada, el taller o vosotros.')} ir={d?.galeria?.length ? 'Cambiar fotos' : 'Subir fotos'}>
          <span className="ft">{[0, 1, 2].map((i) => (d?.galeria?.[i]?.foto ? <img key={i} src={mini(d.galeria[i].foto)} alt="" /> : <i key={i} aria-hidden="true">+</i>))}</span></Cuadro>
        <Cuadro ruta="redes" tipo="redes" tono="graf" titulo="Redes" texto={d && (puestas.length ? 'Salen al pie de todas las páginas.' : 'Todavía no hay ninguna. Basta con escribir vuestro @usuario.')} ir={puestas.length ? 'Cambiar redes' : 'Poner redes'}>
          <span className="rd">{REDES.map((r: any) => <span key={r.id} className={puestas.includes(r) ? '' : 'no'}>{r.nombre}</span>)}</span></Cuadro>
        <Cuadro ruta="secciones" tipo="secciones" tono="papel" titulo="Qué sale en la web" texto={d && (apagadas.length ? `Escondido: ${apagadas.join(', ')}.` : 'Ahora sale todo. Podéis esconder lo que no uséis.')} ir="Quitar o poner partes">
          <span className="sc" aria-hidden="true">{PARTES.map(([k]) => <i key={k} className={d?.secciones?.[k] === false ? 'no' : ''} />)}</span></Cuadro>
        <Cuadro ruta="textos" tipo="textos" tono="ama" titulo="Titulares y frases" texto={d?.frase && `«${d.frase}»`} ir="Cambiar textos" />
        <a className="cd cd--graf cd--fin" {...a('negocio')}><span className="mw__n">{d?.negocio?.telefono ?? ''}</span><span className="cd__pie"><span>{d?.negocio?.calle}{d && `. WhatsApp: ${d.negocio?.whatsapp || 'sin poner'}`}</span><span className="cd__ir">Cambiar teléfono, dirección y datos legales</span>{bor.includes('negocio') && <span className="cd__bor">Sin publicar</span>}</span></a>
      </div>
    </div>
  )
}
