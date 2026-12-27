import type { StructureResolver } from 'sanity/structure'
import { BellIcon } from '@sanity/icons/Bell'
import { ClockIcon } from '@sanity/icons/Clock'
import { CogIcon } from '@sanity/icons/Cog'
import { DocumentsIcon } from '@sanity/icons/Documents'
import { ImagesIcon } from '@sanity/icons/Images'
import { ShareIcon } from '@sanity/icons/Share'
import { TagIcon } from '@sanity/icons/Tag'
import { TALLER } from './tablero/activo'

export const UNICOS = ['horario', 'aviso', 'galeria', 'redes', 'negocio'] as const

/** El menú, en el mismo orden que los cuadros de «Mi web». */
export const estructura: StructureResolver = (S) => {
  const fijo = (tipo: (typeof UNICOS)[number], titulo: string, icono: any) => S.listItem().id(tipo).title(titulo).icon(icono).child(S.document().schemaType(tipo).documentId(tipo).title(titulo))
  const fichas = (id: string, titulo: string, filtro: string) => S.listItem().id(id).title(titulo).icon(DocumentsIcon).child(
    S.documentList().id(id).title(titulo).schemaType('entrada').apiVersion('2025-02-19').filter(`_type == "entrada" && ${filtro}`).defaultOrdering([{ field: 'creada', direction: 'desc' }]).initialValueTemplates([]).canHandleIntent(() => false))
  return S.list().title('Mi web').items([
    fijo('horario', 'Horario y vacaciones', ClockIcon),
    fijo('aviso', 'Aviso', BellIcon),
    S.listItem().id('ocasion').title('Motos de ocasión').icon(TagIcon).child(S.documentTypeList('ocasion').title('Motos de ocasión').defaultOrdering([{ field: '_createdAt', direction: 'desc' }])),
    fijo('redes', 'Redes', ShareIcon),
    fijo('galeria', 'Fotos del taller', ImagesIcon),
    fijo('negocio', 'Teléfono y dirección', CogIcon),
    ...(TALLER ? [S.divider(), fichas('en-curso', 'Fichas en curso', '!(estado in ["entregada", "cancelada"])'), fichas('cerradas', 'Fichas cerradas', 'estado in ["entregada", "cancelada"]')] : []),
  ])
}
