import { defineArrayMember, defineField, defineType } from 'sanity'
// @ts-ignore: módulo de la web, sin tipos
import { REDES, enlaceRed } from '../../scripts/redes.mjs'
import { DIAS, HORAS, enDos, fecha, foto, siHace, trasDe } from './piezas'

const hora = (name: string, title: string, o: any = {}) => defineField({ name, title, type: 'string', options: { list: HORAS }, ...o })
const DMA = { dateFormat: 'DD/MM/YYYY' }, abierto = (p: any) => !p?.cerrado, partido = (p: any) => !p?.cerrado && !!p?.partido

export const dia = defineType({
  name: 'dia', title: 'Día', type: 'object', options: { columns: 2 },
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

export const horario = uno('horario', 'Horario, festivos y vacaciones', 'Cambia el «Abierto hasta las…», el dibujo del horario y los días que se pueden elegir en la cita.', [
  defineField({ name: 'cierres', title: 'Festivos y vacaciones', type: 'array', of: [defineArrayMember({ type: 'cierre' })], description: 'Los que ya han pasado no molestan.' }),
  ...DIAS.map(([name, title]) => defineField({ name, title, type: 'dia', validation: (r) => r.required() })),
])
export const aviso = uno('aviso', 'Aviso arriba de la web', 'Una frase en lo más alto de todas las páginas. Por ejemplo: «En agosto abrimos solo por la mañana».', [
  defineField({ name: 'activo', title: 'Enseñar el aviso', type: 'boolean', initialValue: false }),
  enDos('texto', 'Aviso', { max: 110, opcional: true }),
  defineField({ name: 'desde', title: 'Desde', type: 'date', options: DMA, description: 'Vacío: sale ya.' }),
  defineField({ name: 'hasta', title: 'Hasta', type: 'date', options: DMA, description: 'Se quita solo al acabar ese día.', validation: (r: any) => r.custom((v: any, c: any) => (v && c.document?.desde > v ? 'Tiene que ser después de «Desde»' : true)) }),
], { validation: (r: any) => r.custom((d: any) => (d?.activo && !d?.texto?.es?.trim() ? 'Escribe el aviso o apágalo' : true)) })

const cuantas = (n: number) => defineField({ name: `e${n}`, title: `De ${n} ${n === 1 ? 'estrella' : 'estrellas'}`, type: 'number', validation: (r: any) => r.required().integer().min(0) })
export const opiniones = uno('opiniones', 'Opiniones de Google', 'Copia los números de vuestra ficha de Google. La web dibuja un cuadrado por opinión y calcula la frase sola.', [
  defineField({ name: 'media', title: 'Nota media', type: 'number', validation: (r: any) => r.required().min(1).max(5) }), ...[5, 4, 3, 2, 1].map(cuantas),
  defineField({ name: 'consultado', title: 'Día en que lo miraste', type: 'date', options: DMA, validation: (r: any) => r.required() }),
  defineField({ name: 'opinionesUrl', title: 'Enlace para pedir opiniones', type: 'url', description: 'En Google: Perfil de empresa, «Pedir reseñas». Se manda por WhatsApp al entregar la moto.', validation: (r: any) => r.uri({ scheme: ['https'] }) }),
])
export const galeria = uno('galeria', 'Fotos del taller', 'Salen en «Dónde estamos». Sin fotos, esa parte no aparece. Si sale gente, con su permiso.', [
  defineField({ name: 'fotos', title: 'Fotos', type: 'array', of: [defineArrayMember(foto() as any)], options: { layout: 'grid' }, validation: (r: any) => r.max(12) }),
])
const SIEMPRE = 'Vacío: se queda el último que hubo.'
export const textos = uno('textos', 'Textos', 'Las frases de la web, en castellano y catalán.', [
  enDos('portadaFrase', 'Portada: frase', { largo: true, max: 130 }), enDos('tallerFrase', 'Página del taller', { largo: true, max: 150 }), enDos('ventaFrase', 'Página de motos', { largo: true, max: 130 }),
  enDos('trabajosTitulo', 'Trabajos: titular', { max: 50, opcional: true, description: SIEMPRE }), enDos('piezasTitulo', 'Pieza vieja y nueva: titular', { max: 50, opcional: true, description: SIEMPRE }), enDos('piezasTexto', 'Pieza vieja y nueva: texto', { largo: true, max: 130, opcional: true, description: SIEMPRE }),
  enDos('carnesTitulo', 'KYMCO por carné: titular', { max: 50, opcional: true, description: SIEMPRE }), enDos('carnesTexto', 'KYMCO por carné: texto', { largo: true, max: 160, opcional: true, description: SIEMPRE }),
  enDos('averiasTitulo', 'Lista de averías: titular', { max: 40, opcional: true, description: SIEMPRE }), enDos('averiasTexto', 'Lista de averías: texto', { largo: true, max: 160, opcional: true, description: SIEMPRE }),
  enDos('itvTitulo', 'ITV: titular', { max: 50, opcional: true, description: SIEMPRE }), enDos('itvTexto', 'ITV: texto', { largo: true, max: 200, opcional: true, description: SIEMPRE }), enDos('ocasionTexto', 'Motos de ocasión: texto', { largo: true, max: 130, opcional: true, description: SIEMPRE }),
  enDos('citaTitulo', 'Cita: titular', { max: 50 }), enDos('citaTexto', 'Cita: texto', { largo: true, max: 160, description: 'Detrás va el teléfono, así que acaba en dos puntos.' }),
  enDos('garantiaTitulo', 'Garantía KYMCO: titular', { max: 60, opcional: true, description: SIEMPRE }), enDos('garantiaTexto', 'Garantía KYMCO: texto', { largo: true, max: 220 }), enDos('packsTitulo', 'Packs de mantenimiento: titular', { max: 60, opcional: true, description: SIEMPRE }), enDos('packsTexto', 'Packs de mantenimiento: texto', { largo: true, max: 240 }),
  enDos('cascoTitulo', 'Cascos: titular', { max: 50 }), enDos('cascoTexto', 'Cascos: texto', { largo: true, max: 240 }), enDos('sitioTexto', 'Dónde estamos', { largo: true, max: 220 }),
])
export const redes = uno('redes', 'Redes', 'Salen al pie de todas las páginas. La que dejes vacía no sale.', REDES.map(({ id, nombre }: any) =>
  defineField({ name: id, title: nombre, type: 'string', placeholder: id === 'facebook' ? 'Pega el enlace de la página' : '@vuestro_usuario', description: id === 'facebook' ? 'Pega el enlace de vuestra página.' : 'Escribe el @usuario o pega el enlace.', validation: (r: any) => r.custom((v: any) => (enlaceRed(id, v) === null ? `No parece una cuenta de ${nombre}. Pega el enlace de vuestro perfil.` : true)) })))

const parte = (name: string, title: string, description: string) => defineField({ name, title, description, type: 'boolean', initialValue: true })
export const secciones = uno('secciones', 'Qué sale en la web', 'Apaga lo que no queráis enseñar. No se borra nada: al encenderlo vuelve igual.', [
  parte('trabajos', 'Trabajos con fotos', 'Portada: los cuadrados de neumáticos, frenos, revisión…'), parte('piezas', 'Pieza vieja y pieza nueva', 'Portada: la comparación que se arrastra.'),
  parte('carnes', 'KYMCO por carné', 'Portada y Motos.'), parte('opiniones', 'Opiniones de Google', 'Portada.'), parte('ocasion', 'Motos de ocasión', 'Motos. Si no hay ninguna subida, tampoco sale.'),
  parte('itv', 'Calculadora de la ITV', 'Taller.'), parte('garantia', 'Garantía y mantenimiento KYMCO', 'Motos.'), parte('cascos', 'Cascos y ropa', 'Motos.'),
])
const nueve = (v?: string) => (!v || /^(\+?34)?\d{9}$/.test(v.replace(/[\s.-]/g, '')) ? true : 'Tiene que tener 9 cifras')
export const negocio = uno('negocio', 'Teléfono, dirección y datos legales', 'Cambian en toda la web a la vez.', [
  defineField({ name: 'telefono', title: 'Teléfono', type: 'string', validation: (r: any) => [r.required(), r.custom(nueve)] }),
  defineField({ name: 'whatsapp', title: 'WhatsApp', type: 'string', description: 'Vacío: no salen botones de WhatsApp en la web.', validation: (r: any) => r.custom(nueve) }),
  defineField({ name: 'email', title: 'Correo', type: 'string', validation: (r: any) => r.email().error('No parece un correo') }),
  defineField({ name: 'calle', title: 'Calle y número', type: 'string', validation: (r: any) => r.required() }),
  defineField({ name: 'codigoPostal', title: 'Código postal', type: 'string', validation: (r: any) => r.required().regex(/^\d{5}$/).error('Son 5 cifras') }),
  defineField({ name: 'marcas', title: 'Marcas de la placa', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' }, validation: (r: any) => r.required().min(1) }),
  defineField({ name: 'titular', title: 'Aviso legal: nombre o razón social', type: 'string' }), defineField({ name: 'cif', title: 'Aviso legal: NIF', type: 'string' }), defineField({ name: 'domicilio', title: 'Aviso legal: domicilio', type: 'string' }), defineField({ name: 'registro', title: 'Aviso legal: datos del registro', type: 'string', description: 'Solo si es una sociedad.' }),
])
