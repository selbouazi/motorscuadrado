// Los catorce motivos por los que alguien entra por la puerta. Cada uno agrupa piezas de la mesa de la portada.
// El contenido está en src/data/servicios.json, que se puede cambiar desde el panel.
import datos from '../data/servicios.json';
import type { Lang } from './i18n';

type Texto = Record<Lang, string>;
export interface Servicio {
  id: string;
  piezas: string[];
  nombre: Texto;
  /** Rótulo que se ajusta al ancho de la hoja (una o dos líneas). */
  rotulo?: Record<Lang, string[]>;
  toca: Texto;
  que: Texto;
  sintomas: Record<Lang, string[]>;
  /** "busca": no es una avería, es una compra. */
  tipo?: 'busca';
  /** Euros. null = no se enseña precio. */
  precioDesde: number | null;
  /** Cuánto se tarda, si el taller lo quiere decir: "En el día". */
  plazo: Texto;
  /** El taller no lo hace: no sale en ninguna página y su pieza queda de adorno. */
  oculto: boolean;
}

export const servicios = datos as unknown as Servicio[];
export const visibles = servicios.filter((s) => !s.oculto);

export const euros = (n: number, lang: Lang) => n.toLocaleString(lang === 'es' ? 'es-ES' : 'ca-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0, useGrouping: 'always' } as Intl.NumberFormatOptions);

/** Lo que necesita el navegador para enseñar la hoja de taller: { id: [nombre, [síntomas]] } */
export const serviciosMin = (lang: Lang) => Object.fromEntries(visibles.map((s) => [s.id, [s.nombre[lang], s.sintomas[lang]]]));
