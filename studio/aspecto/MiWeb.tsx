import { useCallback, useEffect, useRef, useState } from 'react'
import { useClient, useWorkspace } from 'sanity'
import { useRouter } from 'sanity/router'
import { BellIcon } from '@sanity/icons/Bell'
import { CalendarIcon } from '@sanity/icons/Calendar'
import { ChevronRightIcon } from '@sanity/icons/ChevronRight'
import { ClockIcon } from '@sanity/icons/Clock'
import { ImagesIcon } from '@sanity/icons/Images'
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice'
import { TagIcon } from '@sanity/icons/Tag'
import proyecto from '../proyecto.json'
import { DIAS } from '../schemas/piezas'
import { Aviso, Cierres, Contacto, Fotos, Horario, Moto, Motos, dia, frase, hoyISO, type Guarda, type Pantalla } from './Pantallas'
import { LOGO } from './logo'

/** El gestor entero: una lista de seis cosas y, al tocar una, su pantalla con un botón de guardar. Sin borradores ni nada más de Sanity a la vista. */
const PRUEBA = !!process.env.SANITY_STUDIO_PRUEBA, WEB = PRUEBA ? '/' : proyecto.webUrl
const TODO = `{ "horario": *[_id == "horario"][0], "aviso": *[_id == "aviso"][0], "negocio": *[_id == "negocio"][0], "redes": *[_id == "redes"][0],
  "galeria": *[_id == "galeria"][0]{ fotos[]{ ..., "url": asset->url } }, "ocasion": *[_type == "ocasion"] | order(_createdAt desc){ ..., fotos[]{ ..., "url": asset->url } } }`
const PANTALLAS: Record<string, [string, Pantalla]> = {
  horario: ['Horario', Horario], cierres: ['Días que cerráis', Cierres], aviso: ['Aviso', Aviso], motos: ['Motos en venta', Motos], fotos: ['Fotos del taller', Fotos], contacto: ['Teléfono y redes', Contacto],
}

export function MiWeb() {
  const cliente = useClient({ apiVersion: '2025-02-19' }), router = useRouter(), auth = useWorkspace().auth as any, caja = useRef<HTMLDivElement>(null)
  const [d, setD] = useState<any>(null), [error, setError] = useState('')
  // Lo escrito y sin guardar no se pierde al volver atrás: se queda aquí y la lista lo dice.
  const [medias, setMedias] = useState<Record<string, any>>({})
  const { ver, id } = router.state as { ver?: string; id?: string }, clave = id ? `${ver}/${id}` : ver ?? ''
  const trae = useCallback(async () => { try { setD(await cliente.fetch(TODO, {}, { perspective: 'published', useCdn: false } as any)); setError('') } catch { setError('No hay conexión. Prueba otra vez en un momento.') } }, [cliente])
  useEffect(() => { trae(); addEventListener('focus', trae); return () => removeEventListener('focus', trae) }, [trae])
  useEffect(() => { caja.current?.scrollTo(0, 0); caja.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }) }, [clave])
  const hayMedias = Object.keys(medias).length > 0
  useEffect(() => { if (!hayMedias) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f) }, [hayMedias])

  const ir = (v?: string, i?: string) => router.navigate(i ? { ver: v, id: i } : v ? { ver: v } : {})
  const deja = (v: any) => setMedias(({ [clave]: _, ...m }) => (v === undefined ? m : { ...m, [clave]: v }))
  /** Guarda directamente en lo publicado y quita el borrador que hubiera de antes. */
  const guarda: Guarda = async (cambios) => {
    const t = cliente.transaction()
    for (const { id: _id, tipo = _id, pon, quita, borra } of cambios) { if (borra) t.delete(_id); else t.createIfNotExists({ _id, _type: tipo } as any).patch(_id, (p) => p.set(pon ?? {}).unset(quita ?? [])); t.delete(`drafts.${_id}`) }
    await t.commit({ visibility: 'sync' } as any); await trae()
  }
  const sube = async (f: File) => { const a = await cliente.assets.upload('image', f, { filename: f.name }); return { _type: 'image', _key: a._id.slice(6, 18), asset: { _type: 'reference', _ref: a._id }, url: a.url } }

  if (!d) return <div className="mw"><p className="mw__carga" role="status">{error || 'Un momento…'}</p></div>
  const [titulo, P] = ver === 'motos' && id ? [id === 'nueva' ? 'Poner una moto' : 'Cambiar la moto', Moto] : PANTALLAS[ver ?? ''] ?? ['', null]
  if (P) return (
    <div className="mw" ref={caja}>
      <header className="mw__cab"><button type="button" onClick={() => ir(id ? 'motos' : undefined)}><span aria-hidden="true">‹</span> Volver</button></header>
      <main className="mw__col"><h1 tabIndex={-1}>{titulo}</h1>{error && <p className="mal" role="alert">{error}</p>}<P key={clave} d={d} id={id} media={medias[clave]} deja={deja} guarda={guarda} sube={sube} ir={ir} web={WEB} /></main>
    </div>
  )

  const hoy = hoyISO(), prox = (d.horario?.cierres ?? []).filter((c: any) => (c.hasta || c.desde) >= hoy).sort((a: any, b: any) => a.desde.localeCompare(b.desde))[0], av = d.aviso, cerrado = prox && prox.desde <= hoy
  const n = d.ocasion.filter((m: any) => m.estado !== 'vendida').length, f = d.galeria?.fotos?.length ?? 0, hd = d.horario?.[DIAS[(new Date().getDay() + 6) % 7][0]]
  const filas: [string, any, string][] = [
    ['horario', ClockIcon, cerrado || !hd || hd.cerrado ? 'Hoy cerrado' : `Hoy, de ${frase(hd)}`],
    ['cierres', CalendarIcon, prox ? `${prox.motivo?.es}, ${dia(prox.desde)}` : 'Ninguno puesto'],
    ['aviso', BellIcon, av?.texto?.es?.trim() && !(av.hasta && av.hasta < hoy) ? `«${av.texto.es}»` : 'Ninguno puesto'],
    ['motos', TagIcon, n ? `${n} en venta` : 'Ninguna'],
    ['fotos', ImagesIcon, f ? `${f} ${f === 1 ? 'foto' : 'fotos'}` : 'Ninguna'],
    ['contacto', MobileDeviceIcon, d.negocio?.telefono ?? ''],
  ]
  return (
    <div className="mw" ref={caja}>
      <header className="mw__rot"><div className="mw__col"><svg viewBox="0 0 100 100" fill="currentColor" role="img" aria-label="Motos Cuadrado"><path d={LOGO} /></svg><h1 tabIndex={-1}>¿Qué quieres cambiar?</h1></div></header>
      <main className="mw__col">
        {error && <p className="mal" role="alert">{error}</p>}
        <ul className="mw__lista">{filas.map(([k, I, t]) => <li key={k}><button type="button" onClick={() => ir(k)}><I aria-hidden="true" /><span><b>{PANTALLAS[k][0]}</b><small>{t}</small>{Object.keys(medias).some((x) => x.split('/')[0] === k) && <em>Sin guardar</em>}</span><ChevronRightIcon aria-hidden="true" /></button></li>)}</ul>
        {WEB && <a className="bt bt--hueco" href={WEB} {...(!PRUEBA && { target: '_blank', rel: 'noreferrer' })}>Ver la web</a>}
        {PRUEBA ? <p className="mw__nota">Es una prueba: lo que cambies solo lo ves tú, en este aparato. <a href="/guia/">Cómo se usa</a><button type="button" onClick={() => { setMedias({}); setTimeout(() => (window as any).gestorDePrueba?.deCero()) }}>Dejarlo como estaba</button></p>
          : auth?.logout && <p className="mw__nota"><button type="button" onClick={() => auth.logout()}>Salir de la cuenta</button></p>}
      </main>
    </div>
  )
}
