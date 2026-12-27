import { set, type ObjectFieldProps } from 'sanity'
import { HORAS } from '../schemas/piezas'

const corta = (t: string) => t.replace(/^0/, '')
const MODOS = { cerrado: 'Cerrado', partido: 'Mañana y tarde', seguido: 'Sin parar' } as const
type Modo = keyof typeof MODOS

/** Un día del horario en una sola fila: qué se hace ese día y sus horas. */
export function Dia({ title, inputProps }: ObjectFieldProps) {
  const v = (inputProps.value ?? { cerrado: true }) as any, solo = !!inputProps.readOnly, modo: Modo = v.cerrado ? 'cerrado' : v.partido ? 'partido' : 'seguido'
  const pon = (o: Record<string, unknown>) => inputProps.onChange(set({ _type: 'dia', ...v, ...o }))
  // Al abrir un día que estaba cerrado, o al partirlo, entran unas horas normales: se corrige en vez de empezar de cero.
  const cambia = (m: Modo) => pon(m === 'cerrado' ? { cerrado: true } : m === 'partido'
    ? { cerrado: false, partido: true, abre: v.abre ?? '09:30', cierra: v.cierra && v.cierra < (v.abre2 ?? '16:00') ? v.cierra : '13:30', abre2: v.abre2 ?? '16:00', cierra2: v.cierra2 ?? '20:00' }
    : { cerrado: false, partido: false, abre: v.abre ?? '09:30', cierra: v.cierra ?? '13:30' })
  const hora = (k: string, que: string) => <select aria-label={`${title}, ${que}`} disabled={solo} value={v[k] ?? ''} onChange={(e) => pon({ [k]: e.target.value })}>{!v[k] && <option value="">Hora</option>}{HORAS.map((h) => <option key={h} value={h}>{corta(h)}</option>)}</select>
  const tramos = modo === 'cerrado' ? [] : [v.abre, v.cierra, ...(modo === 'partido' ? [v.abre2, v.cierra2] : [])], mal = tramos.some((h, i) => !h || (i > 0 && h <= tramos[i - 1]))
  return (
    <div className="di" role="group" aria-label={title}>
      <b>{title}</b>
      <select aria-label={`${title}, qué se hace`} disabled={solo} value={modo} onChange={(e) => cambia(e.target.value as Modo)}>{Object.entries(MODOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      {modo !== 'cerrado' && <span className="di__h">{hora('abre', 'abre')} a {hora('cierra', 'cierra')}</span>}
      {modo === 'partido' && <span className="di__h">{hora('abre2', 'vuelve a abrir')} a {hora('cierra2', 'cierra por la tarde')}</span>}
      {mal && <p role="alert">Cada hora tiene que ser más tarde que la anterior.</p>}
    </div>
  )
}
