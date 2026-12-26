import { defineArrayMember, defineField, defineType } from 'sanity'
import { createElement } from 'react'
import { Suelta } from '../aspecto/Pieza'
import { euros } from '../tablero/mensajes'
import { CARNES, enDos, foto } from './piezas'

const EST = [{ value: 'disponible', title: 'Disponible' }, { value: 'reservada', title: 'Reservada' }, { value: 'vendida', title: 'Vendida' }]
export const ocasion = defineType({
  name: 'ocasion', title: 'Moto de ocasión', type: 'document',
  description: 'Al publicarla sale en la web en unos minutos, con su propia página para pasarla por WhatsApp. Para quitarla: menú de abajo, «Cancelar publicación».',
  fields: [
    defineField({ name: 'fotos', title: 'Fotos', type: 'array', of: [defineArrayMember(foto() as any)], options: { layout: 'grid' }, description: 'La primera es la portada. Arrástralas para ordenarlas. Tapa la matrícula si no quieres que se vea.', validation: (r) => r.max(12) }),
    defineField({ name: 'nombre', title: 'Marca y modelo', type: 'string', description: 'Por ejemplo: Honda PCX 125. Si lo cambias, cambia también su enlace.', validation: (r) => r.required().error('Falta el nombre') }),
    defineField({ name: 'estado', title: 'Estado', type: 'string', initialValue: 'disponible', options: { list: EST, layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    defineField({ name: 'precio', title: 'Precio, en euros', type: 'number', description: 'Vacío: sale «Preguntar precio».', validation: (r) => r.min(0) }),
    defineField({ name: 'ano', title: 'Año', type: 'number', validation: (r) => r.integer().min(1950).max(new Date().getFullYear() + 1) }),
    defineField({ name: 'km', title: 'Kilómetros', type: 'number', validation: (r) => r.integer().min(0) }),
    defineField({ name: 'cc', title: 'Cilindrada, en cc', type: 'number', validation: (r) => r.integer().min(0) }),
    defineField({ name: 'color', title: 'Color', type: 'string' }),
    defineField({ name: 'carnes', title: 'Qué carnés sirven', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { list: CARNES, layout: 'grid' } }),
    defineField({ name: 'garantiaMeses', title: 'Garantía, en meses', type: 'number', validation: (r) => r.integer().min(0) }),
    enDos('texto', 'Descripción', { largo: true, opcional: true }),
  ],
  preview: { select: { t: 'nombre', p: 'precio', e: 'estado', media: 'fotos.0' }, prepare: ({ t, p, e, media }) => ({ title: t, media, subtitle: [EST.find((x) => x.value === e)?.title, p != null && euros(p)].filter(Boolean).join(' · ') }) },
})

export const modelo = defineType({
  name: 'modelo', title: 'Modelo KYMCO', type: 'document',
  description: 'La gama que sale en «¿Qué KYMCO puedes llevar con tu carné?».',
  fields: [
    defineField({ name: 'nombre', title: 'Modelo, sin poner KYMCO', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'precio', title: 'Precio desde, en euros', type: 'number', description: 'Vacío: no sale ningún precio.', validation: (r) => r.min(0) }),
    defineField({ name: 'oculto', title: 'Esconder de la web', type: 'boolean', initialValue: false }),
    defineField({ name: 'cc', title: 'Cilindrada, en cc', type: 'number', validation: (r) => r.required().positive() }),
    defineField({ name: 'cv', title: 'Potencia, en CV', type: 'number', validation: (r) => r.required().positive() }),
    defineField({ name: 'kg', title: 'Peso, en kg', type: 'number', validation: (r) => r.required().positive() }),
    defineField({ name: 'asiento', title: 'Altura del asiento, en mm', type: 'number', validation: (r) => r.required().min(400).max(1100) }),
    defineField({ name: 'carnes', title: 'Qué carnés sirven', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { list: [...CARNES, { value: 'b21', title: 'Coche (B) desde 21 años' }, { value: 'hom', title: 'Depende de la homologación' }] }, validation: (r) => r.required().min(1) }),
    defineField({ name: 'url', title: 'Su página en kymco.es', type: 'url', validation: (r) => r.required().uri({ scheme: ['https'] }) }),
    defineField({ name: 'orden', title: 'Orden', type: 'number', initialValue: 200, description: 'De menor a mayor.' }),
  ],
  preview: { select: { t: 'nombre', c: 'cc', p: 'precio', o: 'oculto' }, prepare: ({ t, c, p, o }) => ({ title: t, subtitle: [`${c ?? '?'} cc`, p != null && `desde ${euros(p)}`, o && 'escondido'].filter(Boolean).join(' · ') }) },
})

const EN_PORTADA = ['neumaticos', 'frenos', 'variador', 'revision', 'luces', 'transmision', 'equipamiento', 'moto', 'nose']
export const servicio = defineType({
  name: 'servicio', title: 'Trabajo', type: 'document',
  description: 'Cada trabajo va unido a una pieza de la portada. Puedes cambiar lo que cuenta, los síntomas y el precio.',
  fields: [
    enDos('nombre', 'Nombre', { readOnly: true, description: 'Va unido al dibujo de la pieza.' }),
    enDos('que', 'Qué hacéis', { max: 110 }),
    defineField({ name: 'precioDesde', title: 'Precio desde, en euros con IVA', type: 'number', description: 'Vacío: no sale ningún precio.', validation: (r) => r.min(0) }),
    enDos('plazo', 'Cuánto tardáis', { opcional: true, max: 24, description: 'Por ejemplo: «En el día». Vacío: no sale.' }),
    defineField({ name: 'sintomas', title: 'Lo que puede marcar el cliente', type: 'array', of: [defineArrayMember({ type: 'corto' })], validation: (r) => r.required().min(2).max(6) }),
    defineField({ name: 'oculto', title: 'No lo hacemos: esconder de la web', type: 'boolean', initialValue: false, readOnly: ({ document }) => EN_PORTADA.includes(String(document?._id).replace(/^drafts\./, '').replace('servicio-', '')), description: 'Los que tienen un cuadro grande en la portada no se pueden esconder.' }),
    defineField({ name: 'orden', title: 'Orden', type: 'number', hidden: true }),
  ],
  preview: { select: { id: '_id', t: 'nombre.es', p: 'precioDesde', q: 'que.es', o: 'oculto' }, prepare: ({ id, t, p, q, o }) => ({ title: t, media: () => createElement(Suelta, { trabajo: String(id).replace(/^drafts\./, '').replace('servicio-', '') }), subtitle: o ? 'Escondido' : p != null ? `Desde ${p} €` : q }) },
})
