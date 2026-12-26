import { useEffect } from 'react'
import { StateLink, useRouterState } from 'sanity/router'
import type { LayoutProps, NavbarProps, ToolMenuProps } from 'sanity'
import { CSS } from './estilo'
import { LOGO } from './logo'

export const Logo = () => <svg viewBox="0 0 100 100" fill="currentColor" role="img" aria-label="Motos Cuadrado" style={{ width: '100%', height: '100%', display: 'block', background: '#cf1f2a', color: '#f4f3f1' }}><path d={LOGO} /></svg>

/** Dos pantallas. Los formularios (herramienta «web») cuentan como «Mi web»: el taller no tiene que saber que son otra. */
const PANTALLAS = [['taller', 'Taller'], ['mi-web', 'Mi web']] as const
const activa = (n: string | undefined, id: string) => (n === id || (n === 'web' && id === 'mi-web') ? { 'aria-current': 'page' as const } : {})

export function Menu({ activeToolName, context, closeSidebar }: ToolMenuProps) {
  return (
    <nav aria-label="Pantallas" className={`cu-menu${context === 'sidebar' ? ' cu-menu--lado' : ''}`}>
      {PANTALLAS.map(([id, t]) => <StateLink key={id} state={{ tool: id }} onClick={context === 'sidebar' ? closeSidebar : undefined} {...activa(activeToolName, id)}><span>{t}</span></StateLink>)}
    </nav>
  )
}
/** En el móvil, las dos pantallas abajo, a mano del pulgar, como «Llamar» y «Pedir cita» en la web. */
export function Barra(p: NavbarProps) {
  const n = String(useRouterState((r) => r.tool) ?? '')
  return (
    <>
      {p.renderDefault(p)}
      <nav aria-label="Pantallas, abajo" className="cu-abajo">{PANTALLAS.map(([id, t]) => <StateLink key={id} state={{ tool: id }} {...activa(n, id)}>{t}</StateLink>)}</nav>
    </>
  )
}

export function Marco(p: LayoutProps) {
  useEffect(() => { document.documentElement.lang = 'es' }, [])
  return <><style>{CSS}</style>{p.renderDefault(p)}</>
}
