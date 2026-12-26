/** Los pasos de una moto. Los usan el tablero, la ficha y (con los mismos nombres) worker/index.js y la página «¿Cómo va mi moto?». */
export const ESTADOS = [
  { value: 'nueva', title: 'Por llamar' },
  { value: 'citada', title: 'Con cita' },
  { value: 'taller', title: 'En el taller' },
  { value: 'pieza', title: 'Esperando pieza' },
  { value: 'lista', title: 'Lista para recoger' },
  { value: 'entregada', title: 'Entregada' },
  { value: 'cancelada', title: 'Anulada' },
] as const
export type Estado = (typeof ESTADOS)[number]['value']
export const nombreEstado = (e?: string) => ESTADOS.find((x) => x.value === e)?.title ?? '¿?'

export const PRESUPUESTO = [
  { value: 'borrador', title: 'Sin enviar: el cliente no lo ve' },
  { value: 'pendiente', title: 'Enviado, espera respuesta' },
  { value: 'aceptado', title: 'Aceptado' },
  { value: 'hablar', title: 'Quiere hablarlo' },
]
