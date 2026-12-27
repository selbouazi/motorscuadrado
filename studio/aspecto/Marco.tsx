import { useEffect } from 'react'
import { StateLink, useRouterState } from 'sanity/router'
import type { LayoutProps, NavbarProps, ToolMenuProps } from 'sanity'
import { CSS } from './estilo'
import { LOGO } from './logo'
import { TALLER } from '../tablero/activo'

export const Logo = () => <svg viewBox="0 0 100 100" fill="currentColor" role="img" aria-label="Motos Cuadrado" style={{ width: '100%', height: '100%', display: 'block', background: '#cf1f2a', color: '#f4f3f1' }}><path d={LOGO} /></svg>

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
/** En el móvil, abajo, a mano del pulgar. Con una sola pantalla, es el botón para volver a los cuadros. */
export function Barra(p: NavbarProps) {
  const n = String(useRouterState((r) => r.tool) ?? '')
  return (
    <>
      {p.renderDefault(p)}
      {TALLER ? <nav aria-label="Pantallas, abajo" className="cu-abajo">{PANTALLAS.map(([id, t]) => <StateLink key={id} state={{ tool: id }} {...activa(n, id)}>{t}</StateLink>)}</nav>
        : n === 'web' && <nav aria-label="Volver" className="cu-abajo"><StateLink state={{ tool: 'mi-web' }}>Volver a Mi web</StateLink></nav>}
    </>
  )
}

export function Marco(p: LayoutProps) {
  useEffect(() => { document.documentElement.lang = 'es' }, [])
  return <><style>{CSS}</style>{p.renderDefault(p)}</>
}
