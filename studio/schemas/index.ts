import { TALLER } from '../tablero/activo'
import { corto, largo } from './piezas'
import { entrada } from './entrada'
import { ocasion } from './motos'
import { aviso, cierre, dia, galeria, horario, negocio, redes } from './web'

export const schemaTypes = [corto, largo, dia, cierre, ocasion, horario, aviso, galeria, redes, negocio, ...(TALLER ? [entrada] : [])]
