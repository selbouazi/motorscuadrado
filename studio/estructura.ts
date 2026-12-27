import type { StructureResolver } from 'sanity/structure'
import { BellIcon } from '@sanity/icons/Bell'
import { ClockIcon } from '@sanity/icons/Clock'
import { CogIcon } from '@sanity/icons/Cog'
import { DocumentsIcon } from '@sanity/icons/Documents'
import { ImagesIcon } from '@sanity/icons/Images'
import { RocketIcon } from '@sanity/icons/Rocket'
import { ShareIcon } from '@sanity/icons/Share'
import { EyeOpenIcon } from '@sanity/icons/EyeOpen'
import { StarIcon } from '@sanity/icons/Star'
import { TagIcon } from '@sanity/icons/Tag'
import { TextIcon } from '@sanity/icons/Text'
import { WrenchIcon } from '@sanity/icons/Wrench'

export const UNICOS = ['horario', 'aviso', 'opiniones', 'galeria', 'textos', 'redes', 'secciones', 'negocio'] as const

/** El menú, por orden de uso: lo que más se cambia, arriba. */
export const estructura: StructureResolver = (S) => {
  const fijo = (tipo: (typeof UNICOS)[number], titulo: string, icono: any) => S.listItem().id(tipo).title(titulo).icon(icono).child(S.document().schemaType(tipo).documentId(tipo).title(titulo))
  const fichas = (id: string, titulo: string, filtro: string) => S.listItem().id(id).title(titulo).icon(DocumentsIcon).child(
    S.documentList().id(id).title(titulo).schemaType('entrada').apiVersion('2025-02-19').filter(`_type == "entrada" && ${filtro}`).defaultOrdering([{ field: 'creada', direction: 'desc' }]).initialValueTemplates([]).canHandleIntent(() => false))
  return S.list().title('Mi web').items([
    S.listItem().id('ocasion').title('Motos de ocasión').icon(TagIcon).child(S.documentTypeList('ocasion').title('Motos de ocasión').defaultOrdering([{ field: '_createdAt', direction: 'desc' }])),
    fijo('horario', 'Horario, festivos y vacaciones', ClockIcon),
    fijo('aviso', 'Aviso arriba de la web', BellIcon),
    S.divider(),
    S.listItem().id('servicios').title('Trabajos y precios').icon(WrenchIcon).child(S.documentTypeList('servicio').title('Trabajos y precios').defaultOrdering([{ field: 'orden', direction: 'asc' }])),
    S.listItem().id('modelos').title('Gama KYMCO').icon(RocketIcon).child(S.documentTypeList('modelo').title('Gama KYMCO').defaultOrdering([{ field: 'orden', direction: 'asc' }])),
    fijo('opiniones', 'Opiniones de Google', StarIcon),
    fijo('galeria', 'Fotos del taller', ImagesIcon),
    fijo('textos', 'Textos', TextIcon),
    fijo('redes', 'Redes', ShareIcon),
    fijo('secciones', 'Qué sale en la web', EyeOpenIcon),
    fijo('negocio', 'Teléfono, dirección y datos legales', CogIcon),
    S.divider(),
    fichas('en-curso', 'Fichas en curso', '!(estado in ["entregada", "cancelada"])'),
    fichas('cerradas', 'Fichas cerradas', 'estado in ["entregada", "cancelada"]'),
  ])
}
