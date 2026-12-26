import mesa from '../../src/data/mesa.json'
import servicios from '../../src/data/servicios.json'
import atlas from '../../public/img/mesa/_piezas.webp'
import sombras from '../../public/img/mesa/_sombras.webp'
import type { CSSProperties } from 'react'

type P = { o: number[]; s: number[]; z: number; ao: number[]; as: number[] }
export const PIEZAS = mesa.piezas as unknown as Record<string, P>
export const piezasDe = (id: string) => servicios.find((s) => s.id === id)?.piezas ?? []
const r = (v: number) => +v.toFixed(3)
/** Recorta una pieza de la imagen única de la web, igual que src/components/Mesa.astro. */
const caja = ([x, y, w, h]: number[], [ax, ay]: number[], [W, H]: number[], img: string) => ({ '--x': x, '--y': y, '--w': w, '--h': h, '--bx': `${r((ax / (W - w)) * 100)}%`, '--by': `${r((ay / (H - h)) * 100)}%`, '--bw': `${r((W / w) * 100)}%`, '--bh': `${r((H / h) * 100)}%`, backgroundImage: `url(${img})` }) as CSSProperties
export const Dibujo = ({ ids }: { ids: string[] }) => <>
  {ids.map((id) => <i key={`s${id}`} className="s" style={caja(PIEZAS[id].s, PIEZAS[id].as, mesa.atlas.s, sombras)} />)}
  {ids.map((id) => <i key={id} className="o" style={caja(PIEZAS[id].o, PIEZAS[id].ao, mesa.atlas.o, atlas)} />)}
</>
/** La pieza principal de un trabajo, suelta, para listas. */
const sueltas = import.meta.glob('../../public/img/mesa/[!_]*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
export const Suelta = ({ trabajo }: { trabajo: string }) => { const u = sueltas[`../../public/img/mesa/${piezasDe(trabajo)[0]}.webp`]; return u ? <img className="pz" src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : null }
