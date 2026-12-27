import { defineArrayMember, defineField, defineType } from 'sanity'
import { euros } from '../tablero/mensajes'
import { enDos, foto } from './piezas'

const EST = [{ value: 'disponible', title: 'Disponible' }, { value: 'reservada', title: 'Reservada' }, { value: 'vendida', title: 'Vendida' }]
export const ocasion = defineType({
  name: 'ocasion', title: 'Moto de ocasión', type: 'document',
  description: 'Al publicarla sale en la web en un minuto, con su propia página para pasarla por WhatsApp. Para quitarla: menú de abajo, «Cancelar publicación».',
  fields: [
    defineField({ name: 'fotos', title: 'Fotos', type: 'array', of: [defineArrayMember(foto() as any)], options: { layout: 'grid' }, description: 'La primera es la portada. Arrástralas para ordenarlas. Tapa la matrícula si no quieres que se vea.', validation: (r) => r.max(12) }),
    defineField({ name: 'nombre', title: 'Marca y modelo', type: 'string', description: 'Por ejemplo: Honda PCX 125. Si lo cambias, cambia también su enlace.', validation: (r) => r.required().error('Falta el nombre') }),
    defineField({ name: 'estado', title: 'Estado', type: 'string', initialValue: 'disponible', options: { list: EST, layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    defineField({ name: 'precio', title: 'Precio, en euros', type: 'number', description: 'Vacío: sale «Preguntar precio».', validation: (r) => r.min(0) }),
    defineField({ name: 'ano', title: 'Año', type: 'number', validation: (r) => r.integer().min(1950).max(new Date().getFullYear() + 1) }),
    defineField({ name: 'km', title: 'Kilómetros', type: 'number', validation: (r) => r.integer().min(0) }),
    enDos('texto', 'Descripción', { largo: true, opcional: true, description: 'Lo que contarías por teléfono: color, garantía, carné, revisiones…' }),
  ],
  preview: { select: { t: 'nombre', p: 'precio', e: 'estado', media: 'fotos.0' }, prepare: ({ t, p, e, media }) => ({ title: t, media, subtitle: [EST.find((x) => x.value === e)?.title, p != null && euros(p)].filter(Boolean).join(' · ') }) },
})
