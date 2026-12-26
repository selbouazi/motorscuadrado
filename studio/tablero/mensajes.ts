import type { Estado } from '../estados'

export interface Ficha {
  _id: string; estado: Estado; moto?: string; nombre?: string; telefono?: string; matricula?: string; averias?: string[]; notas?: string; franjas?: string[]
  codigo?: string; idioma?: 'es' | 'ca'; origen?: string; creada?: string; movida?: string; interno?: string
  presupuesto?: { importe?: number; detalle?: string; estado?: string; aceptadoPor?: number }
}
export const euros = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)

/** Número para wa.me. Los fijos (9 y 8) no tienen WhatsApp normal: null. */
export function paraWhatsapp(t = '') {
  let n = t.replace(/\D/g, ''); if (n.startsWith('00')) n = n.slice(2)
  if (n.length === 9) n = `34${n}`
  return n.length < 10 || (n.startsWith('34') && !/^34[67]\d{8}$/.test(n)) ? null : n
}
/** Si el importe cambió después de aceptarlo, vuelve a estar pendiente. Igual que en worker/index.js. */
export const respuesta = (p: Ficha['presupuesto']) => (p?.importe && p.importe > 0 ? (p.estado === 'aceptado' && p.aceptadoPor !== p.importe ? 'pendiente' : p.estado) : undefined)

/** El WhatsApp que toca en cada paso, en el idioma del cliente. El taller lo repasa antes de enviarlo. */
export function mensaje(f: Ficha, webUrl = '', opinionesUrl = '') {
  const ca = f.idioma === 'ca', web = webUrl.replace(/\/$/, ''), n = (f.nombre ?? '').trim().split(' ')[0], m = f.moto ?? 'moto', es = !ca
  const enlace = web && f.codigo ? `${web}${ca ? '/ca/la-meva-moto/' : '/mi-moto/'}#${f.codigo}` : '', sigue = enlace && (es ? ` Aquí ves cómo va: ${enlace}` : ` Aquí veus com va: ${enlace}`)
  const hola = es ? `Hola${n && ` ${n}`}, somos Motos Cuadrado.` : `Hola${n && ` ${n}`}, som Motos Cuadrado.`, imp = f.presupuesto?.importe
  if (respuesta(f.presupuesto) === 'pendiente' && imp && ['taller', 'pieza', 'citada'].includes(f.estado))
    return es ? `${hola} El presupuesto para la ${m} es de ${euros(imp)}, IVA incluido${f.presupuesto?.detalle ? `: ${f.presupuesto.detalle}` : ''}. ${enlace ? `Puedes aceptarlo aquí: ${enlace}` : '¿Seguimos adelante?'}`
      : `${hola} El pressupost per a la ${m} és de ${euros(imp)}, IVA inclòs${f.presupuesto?.detalle ? `: ${f.presupuesto.detalle}` : ''}. ${enlace ? `El pots acceptar aquí: ${enlace}` : 'Tirem endavant?'}`
  switch (f.estado) {
    case 'nueva': return es ? `${hola} Nos ha llegado tu cita para la ${m}. ¿Qué día te va bien traerla?` : `${hola} Ens ha arribat la teva cita per a la ${m}. Quin dia et va bé portar-la?`
    case 'citada': return es ? `${hola} Te esperamos con la ${m}. Si no puedes venir, dínoslo por aquí.` : `${hola} T'esperem amb la ${m}. Si no pots venir, digue'ns-ho per aquí.`
    case 'pieza': return es ? `${hola} Para la ${m} hemos tenido que pedir una pieza. Te avisamos cuando llegue.${sigue}` : `${hola} Per a la ${m} hem hagut de demanar una peça. T'avisem quan arribi.${sigue}`
    case 'lista': return es ? `${hola} La ${m} ya está lista. Puedes pasar a recogerla.` : `${hola} La ${m} ja està llesta. Pots passar a recollir-la.`
    case 'entregada': return es ? `${hola} Gracias por confiar en nosotros. ¿Qué tal va la ${m}?${opinionesUrl ? ` Si quieres, puedes dejar tu opinión aquí: ${opinionesUrl}` : ''}` : `${hola} Gràcies per confiar en nosaltres. Com va la ${m}?${opinionesUrl ? ` Si vols, pots deixar la teva opinió aquí: ${opinionesUrl}` : ''}`
    default: return es ? `${hola} Ya tenemos la ${m} en el taller.${sigue}` : `${hola} Ja tenim la ${m} al taller.${sigue}`
  }
}
