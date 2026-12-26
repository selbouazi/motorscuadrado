import { defineArrayMember, defineField, defineType } from 'sanity'
import { ESTADOS, PRESUPUESTO, nombreEstado } from '../estados'

const ro = { readOnly: true }
/** Una moto que pasa por el taller. liveEdit: se guarda al momento, sin botón de publicar. */
export const entrada = defineType({
  name: 'entrada', title: 'Ficha de moto', type: 'document', liveEdit: true,
  description: 'Se guarda sola. Los datos del cliente solo se ven aquí dentro: no salen en la web.',
  groups: [{ name: 'moto', title: 'La moto', default: true }, { name: 'cliente', title: 'Lo que ve el cliente' }, { name: 'mas', title: 'Más datos' }],
  fields: [
    defineField({ name: 'estado', title: 'Cómo va', type: 'string', group: ['moto', 'cliente'], options: { list: [...ESTADOS], layout: 'radio' }, validation: (r) => r.required() }),
    defineField({ name: 'moto', title: 'Moto', type: 'string', group: 'moto', validation: (r) => r.required().error('¿Qué moto es?') }),
    defineField({ name: 'matricula', title: 'Matrícula', type: 'string', group: 'moto' }),
    defineField({ name: 'nombre', title: 'Cliente', type: 'string', group: 'moto', validation: (r) => r.required().error('Falta el nombre') }),
    defineField({ name: 'telefono', title: 'Teléfono', type: 'string', group: 'moto', validation: (r) => r.custom((v) => ((v ?? '').replace(/\D/g, '').length >= 9 ? true : 'Le faltan cifras')) }),
    defineField({ name: 'averias', title: 'Qué le pasa', type: 'array', of: [defineArrayMember({ type: 'string' })], group: 'moto' }),
    defineField({ name: 'notas', title: 'Lo que contó el cliente', type: 'text', rows: 3, group: 'moto' }),
    defineField({ name: 'interno', title: 'Notas del taller', type: 'text', rows: 4, group: 'moto', description: 'Solo para vosotros.' }),
    defineField({ name: 'mensaje', title: 'Mensaje para el cliente', type: 'text', rows: 3, group: 'cliente', description: 'Sale en «¿Cómo va mi moto?». Por ejemplo: «El disco tiene marca, te hemos preparado el presupuesto».' }),
    defineField({
      name: 'presupuesto', title: 'Presupuesto', type: 'object', group: 'cliente',
      fields: [
        defineField({ name: 'importe', title: 'Importe con IVA, en euros', type: 'number', validation: (r) => r.min(0) }),
        defineField({ name: 'detalle', title: 'Qué incluye', type: 'text', rows: 3 }),
        defineField({ name: 'estado', title: 'Respuesta', type: 'string', initialValue: 'borrador', options: { list: PRESUPUESTO, layout: 'radio' } }),
        defineField({ name: 'respondido', title: 'Cuándo contestó', type: 'datetime', ...ro, hidden: ({ value }) => !value }),
        defineField({ name: 'aceptadoPor', title: 'Importe que aceptó', type: 'number', ...ro, hidden: ({ value }) => !value }),
      ],
      validation: (r) => r.custom((p: any) => (p?.estado === 'aceptado' && p.aceptadoPor && p.aceptadoPor !== p.importe ? `El cliente aceptó ${p.aceptadoPor} €. Con el importe nuevo tiene que volver a aceptarlo.` : true)).warning(),
    }),
    defineField({ name: 'codigo', title: 'Código del cliente', type: 'string', group: ['cliente', 'mas'], ...ro, description: 'Con esto y las 4 últimas cifras de su teléfono ve cómo va la moto.' }),
    defineField({ name: 'franjas', title: 'Cuándo le va bien', type: 'array', of: [defineArrayMember({ type: 'string' })], group: 'mas', ...ro }),
    defineField({ name: 'idioma', title: 'Idioma', type: 'string', group: 'mas', options: { list: [{ value: 'es', title: 'Castellano' }, { value: 'ca', title: 'Catalán' }], layout: 'radio' }, description: 'En este idioma se escriben los WhatsApp.' }),
    defineField({ name: 'origen', title: 'Cómo entró', type: 'string', group: 'mas', ...ro, options: { list: [{ value: 'web', title: 'Por la web' }, { value: 'mostrador', title: 'En el mostrador' }] } }),
    defineField({ name: 'creada', title: 'Entrada', type: 'datetime', group: 'mas', ...ro }),
    defineField({ name: 'movida', title: 'Último cambio de paso', type: 'datetime', group: 'mas', ...ro }),
    defineField({ name: 'consentimiento', title: 'Aceptó la privacidad', type: 'datetime', group: 'mas', ...ro, hidden: ({ value }) => !value }),
  ],
  preview: { select: { m: 'moto', n: 'nombre', e: 'estado' }, prepare: ({ m, n, e }) => ({ title: `${m ?? 'Moto'} · ${n ?? ''}`, subtitle: nombreEstado(e) }) },
})
