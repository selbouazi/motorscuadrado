import { defineArrayMember, defineField, defineType } from 'sanity'
// @ts-ignore: módulo de la web, sin tipos
import { REDES, enlaceRed } from '../../scripts/redes.mjs'
import { Dia } from '../aspecto/Dia'
import { DIAS, HORAS, enDos, fecha, foto, siHace, trasDe } from './piezas'

const hora = (name: string, title: string, o: any = {}) => defineField({ name, title, type: 'string', options: { list: HORAS }, ...o })
const DMA = { dateFormat: 'DD/MM/YYYY' }, abierto = (p: any) => !p?.cerrado, partido = (p: any) => !p?.cerrado && !!p?.partido

export const dia = defineType({
  name: 'dia', title: 'Día', type: 'object', components: { field: Dia as any },
  fields: [
    defineField({ name: 'cerrado', title: 'Cerrado todo el día', type: 'boolean', initialValue: false }),
    defineField({ name: 'partido', title: 'Cierra a mediodía', type: 'boolean', initialValue: true, hidden: ({ parent }) => !abierto(parent) }),
    hora('abre', 'Abre', { hidden: ({ parent }: any) => !abierto(parent), validation: (r: any) => r.custom(siHace(abierto)) }),
    hora('cierra', 'Cierra', { hidden: ({ parent }: any) => !abierto(parent), validation: (r: any) => r.custom(trasDe('abre', abierto)) }),
    hora('abre2', 'Vuelve a abrir', { hidden: ({ parent }: any) => !partido(parent), validation: (r: any) => r.custom(trasDe('cierra', partido)) }),
    hora('cierra2', 'Cierra por la tarde', { hidden: ({ parent }: any) => !partido(parent), validation: (r: any) => r.custom(trasDe('abre2', partido)) }),
  ],
})
export const cierre = defineType({
  name: 'cierre', title: 'Cierre', type: 'object',
  fields: [
    defineField({ name: 'desde', title: 'Día', type: 'date', options: DMA, validation: (r) => r.required().error('Elige el día') }),
    defineField({ name: 'hasta', title: 'Hasta', type: 'date', options: DMA, description: 'Solo si son varios días.', validation: (r) => r.custom((v, c) => (v && (c.parent as any)?.desde > v ? 'Tiene que ser después del primer día' : true)) }),
    enDos('motivo', 'Motivo', { description: 'Sale en la web: Navidad, vacaciones, fiesta mayor…' }),
  ],
  preview: { select: { d: 'desde', h: 'hasta', m: 'motivo.es' }, prepare: ({ d, h, m }) => ({ title: m || 'Cierre', subtitle: `${fecha(d)}${h && h !== d ? ` al ${fecha(h)}` : ''}` }) },
})
const uno = (name: string, title: string, description: string, fields: any[], o: any = {}) => defineType({ name, title, type: 'document', description, fields, preview: { prepare: () => ({ title }) }, ...o })

export const horario = uno('horario', 'Horario y vacaciones', 'Cambia en toda la web a la vez.', [
  ...DIAS.map(([name, title]) => defineField({ name, title, type: 'dia', validation: (r) => r.required() })),
  defineField({ name: 'cierres', title: 'Festivos y vacaciones', type: 'array', of: [defineArrayMember({ type: 'cierre' })], description: 'Los días que cerráis. Los que ya han pasado se pueden dejar.' }),
])
export const aviso = uno('aviso', 'Aviso', 'Una frase en lo más alto de todas las páginas. Por ejemplo: «En agosto abrimos solo por la mañana».', [
  enDos('texto', 'Aviso', { max: 110, opcional: true, description: 'Para quitarlo, borra el texto y publica.' }),
  defineField({ name: 'desde', title: 'Desde', type: 'date', options: DMA, description: 'Vacío: sale ya.' }),
  defineField({ name: 'hasta', title: 'Hasta', type: 'date', options: DMA, description: 'Se quita solo al acabar ese día.', validation: (r: any) => r.custom((v: any, c: any) => (v && c.document?.desde > v ? 'Tiene que ser después de «Desde»' : true)) }),
  // De antes: ahora sale si hay texto.
  defineField({ name: 'activo', type: 'boolean', hidden: true }),
])

export const galeria = uno('galeria', 'Fotos del taller', 'Salen en «Dónde estamos». Sin fotos, esa parte no aparece. Si sale gente, con su permiso.', [
  defineField({ name: 'fotos', title: 'Fotos', type: 'array', of: [defineArrayMember(foto() as any)], options: { layout: 'grid' }, validation: (r: any) => r.max(12) }),
])
export const redes = uno('redes', 'Redes', 'Salen al pie de todas las páginas. La que dejes vacía no sale.', REDES.map(({ id, nombre }: any) =>
  defineField({ name: id, title: nombre, type: 'string', placeholder: id === 'facebook' ? 'Pega el enlace de la página' : '@vuestro_usuario', description: id === 'facebook' ? 'Pega el enlace de vuestra página.' : 'Escribe el @usuario o pega el enlace.', validation: (r: any) => r.custom((v: any) => (enlaceRed(id, v) === null ? `No parece una cuenta de ${nombre}. Pega el enlace de vuestro perfil.` : true)) })))
const nueve = (v?: string) => (!v || /^(\+?34)?\d{9}$/.test(v.replace(/[\s.-]/g, '')) ? true : 'Tiene que tener 9 cifras')
export const negocio = uno('negocio', 'Teléfono y dirección', 'Cambian en toda la web a la vez.', [
  defineField({ name: 'telefono', title: 'Teléfono', type: 'string', validation: (r: any) => [r.required(), r.custom(nueve)] }),
  defineField({ name: 'whatsapp', title: 'WhatsApp', type: 'string', description: 'Vacío: no salen botones de WhatsApp en la web.', validation: (r: any) => r.custom(nueve) }),
  defineField({ name: 'email', title: 'Correo', type: 'string', validation: (r: any) => r.email().error('No parece un correo') }),
  defineField({ name: 'calle', title: 'Calle y número', type: 'string', validation: (r: any) => r.required() }),
  defineField({ name: 'codigoPostal', title: 'Código postal', type: 'string', validation: (r: any) => r.required().regex(/^\d{5}$/).error('Son 5 cifras') }),
  // Ya no se cambia aquí, pero está en el documento: sin esto, Sanity avisa de un campo desconocido.
  defineField({ name: 'marcas', type: 'array', of: [defineArrayMember({ type: 'string' })], hidden: true }),
])
