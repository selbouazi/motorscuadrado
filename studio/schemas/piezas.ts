import { defineField, defineType } from 'sanity'

/** De 06:00 a 23:45, cada cuarto de hora: se elige de una lista, sin teclear. */
export const HORAS: string[] = []
for (let m = 6 * 60; m < 24 * 60; m += 15) HORAS.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
export const DIAS = [['lunes', 'Lunes'], ['martes', 'Martes'], ['miercoles', 'Miércoles'], ['jueves', 'Jueves'], ['viernes', 'Viernes'], ['sabado', 'Sábado'], ['domingo', 'Domingo']] as const
export const CARNES = [{ value: 'am', title: 'AM' }, { value: 'a1', title: 'A1' }, { value: 'a2', title: 'A2' }, { value: 'a', title: 'A' }, { value: 'b', title: 'Coche (B)' }]

export const trasDe = (inicio: string, hace: (p: any) => boolean = () => true) => (v: string | undefined, c: { parent?: unknown }) => {
  const p = c.parent as any; if (!hace(p)) return true
  return !v ? 'Falta la hora' : p?.[inicio] && v <= p[inicio] ? 'Tiene que ser más tarde que la anterior' : true
}
export const siHace = (hace: (p: any) => boolean) => (v: string | undefined, c: { parent?: unknown }) => (hace(c.parent) && !v ? 'Falta la hora' : true)

const dos = (name: string, title: string, type: 'string' | 'text') => defineType({
  name, title, type: 'object', options: { columns: 2 },
  fields: [
    defineField({ name: 'es', title: 'Castellano', type, ...(type === 'text' ? { rows: 4 } : {}) } as any),
    defineField({ name: 'ca', title: 'Catalán', type, ...(type === 'text' ? { rows: 4 } : {}) } as any),
  ],
  preview: { select: { title: 'es', subtitle: 'ca' } },
})
export const corto = dos('corto', 'Texto en dos idiomas', 'string')
export const largo = dos('largo', 'Texto largo en dos idiomas', 'text')

/** Campo en castellano y catalán. `max`: aviso si queda largo para el diseño. */
export const enDos = (name: string, title: string, o: { description?: string; largo?: boolean; max?: number; opcional?: boolean; [k: string]: any } = {}) => {
  const { largo: l, max, opcional, description, ...resto } = o
  return defineField({
    name, title, type: l ? 'largo' : 'corto', description: description ?? (l ? 'Si dejas el catalán vacío, en catalán sale el castellano.' : undefined), ...resto,
    validation: (r: any) => [
      r.custom((v: any) => (opcional || v?.es?.trim() ? true : 'Escribe al menos el texto en castellano')),
      ...(max ? [r.custom((v: any) => ([v?.es, v?.ca].some((t) => (t?.length ?? 0) > max) ? `Es largo: mejor por debajo de ${max} letras` : true)).warning()] : []),
    ],
  } as any)
}
/** Foto con recorte. Avisa si es pequeña. */
export const foto = (extra: any = {}) => ({
  type: 'image', options: { hotspot: true, accept: 'image/*' }, fields: [enDos('alt', 'Qué se ve en la foto', { opcional: true, description: 'Para quien usa un lector de pantalla y para Google.' })],
  validation: (r: any) => r.custom((v: any) => { const m = /-(\d+)x(\d+)-/.exec(v?.asset?._ref ?? ''); return m && Math.min(+m[1], +m[2]) < 700 ? 'Es pequeña y se verá borrosa. Prueba con la original del móvil.' : true }).warning(), ...extra,
})
export const fecha = (f?: string) => (f ? f.split('-').reverse().join('/') : '¿qué día?')
