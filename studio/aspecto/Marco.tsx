import { useEffect } from 'react'
import { StateLink, useRouterState } from 'sanity/router'
import type { LayoutProps, NavbarProps, ToolMenuProps } from 'sanity'
import { CSS } from './estilo'
import { rotulo } from '../../src/lib/rotulo'
import { TALLER } from '../tablero/activo'

const SVG = (apilado: boolean) => { const r = rotulo(apilado); return `<svg viewBox="-60 -50 ${r.w + 120} ${r.h + 100}" style="display:block;width:100%;height:100%;background:#fff" aria-hidden="true">${r.dentro}</svg>` }
/** El rótulo del taller, el mismo que en la web. */
export const Logo = ({ enLinea = false }: { enLinea?: boolean }) => <span role="img" aria-label="Motos Cuadrado" style={{ display: 'block', width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: SVG(!enLinea) }} />

/** «Taller» solo sale si está en marcha. Los formularios (herramienta «web») cuentan como «Mi web»: el taller no tiene que saber que son otra. */
const PANTALLAS = [...(TALLER ? [['taller', 'Taller']] : []), ['mi-web', 'Mi web']]
const activa = (n: string | undefined, id: string) => (n === id || (n === 'web' && id === 'mi-web') ? { 'aria-current': 'page' as const } : {})

export function Menu({ activeToolName, context, closeSidebar }: ToolMenuProps) {
  return (
    <nav aria-label="Pantallas" className={`cu-menu${context === 'sidebar' ? ' cu-menu--lado' : ''}`}>
      {PANTALLAS.map(([id, t]) => <StateLink key={id} state={{ tool: id }} onClick={context === 'sidebar' ? closeSidebar : undefined} {...activa(activeToolName, id)}><span>{t}</span></StateLink>)}
    </nav>
  )
}
/** En el móvil, abajo, a mano del pulgar. Sin el tablero no hay barras: «Mi web» se basta sola. */
export function Barra(p: NavbarProps) {
  const n = String(useRouterState((r) => r.tool) ?? '')
  if (!TALLER) return <></>
  return (
    <>
      {p.renderDefault(p)}
      <nav aria-label="Pantallas, abajo" className="cu-abajo">{PANTALLAS.map(([id, t]) => <StateLink key={id} state={{ tool: id }} {...activa(n, id)}>{t}</StateLink>)}</nav>
    </>
  )
}

export function Marco(p: LayoutProps) {
  useEffect(() => { document.documentElement.lang = 'es'; document.documentElement.classList.toggle('con-barra', TALLER) }, [])
  return <><style>{CSS}</style>{p.renderDefault(p)}</>
}
