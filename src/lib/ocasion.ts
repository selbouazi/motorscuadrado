// Motos de ocasión. Se llevan desde el panel; aquí solo se leen (src/data/ocasion.json).
import datos from '../data/ocasion.json';
import { negocio } from './negocio';
import type { Lang } from './i18n';

export interface FotoWeb { src: string; peq: string; w: number; h: number; alt?: { es?: string; ca?: string } }
export interface Ocasion {
  slug: string; nombre: string; precio: number | null; ano: number | null; km: number | null; cc: number | null; color?: string;
  carnes: string[]; estado: 'disponible' | 'reservada' | 'vendida'; garantiaMeses: number | null;
  texto?: { es?: string; ca?: string }; fotos: FotoWeb[]; ejemplo?: boolean;
}

// Solo en la propuesta y si el taller aún no tiene ninguna: enseñan cómo quedaría. Siempre con la etiqueta "Ejemplo".
const ejemplo = (slug: string, o: Partial<Ocasion>): Ocasion => ({
  slug, nombre: '', precio: null, ano: null, km: null, cc: null, carnes: [], estado: 'disponible', garantiaMeses: null, fotos: [], ejemplo: true,
  texto: { es: 'Aquí va lo que contaríais en el mostrador: de quién era, qué se le ha hecho en el taller y qué lleva puesto.', ca: "Aquí va el que explicaríeu al taulell: de qui era, què se li ha fet al taller i què porta posat." }, ...o,
});
const ejemplos = [
  ejemplo('ejemplo-scooter-125', { nombre: 'Scooter 125', precio: 1950, ano: 2021, km: 12400, cc: 125, carnes: ['a1', 'a2', 'a', 'b'], garantiaMeses: 12 }),
  ejemplo('ejemplo-naked-500', { nombre: 'Naked 500', precio: 4600, ano: 2020, km: 18900, cc: 471, carnes: ['a2', 'a'], garantiaMeses: 12, estado: 'reservada' }),
  ejemplo('ejemplo-ciclomotor-50', { nombre: 'Ciclomotor 50', precio: 980, ano: 2019, km: 7300, cc: 49, carnes: ['am', 'a1', 'a2', 'a', 'b'], garantiaMeses: 12 }),
];
const peso = { disponible: 0, reservada: 1, vendida: 2 };
const reales = datos as unknown as Ocasion[];
export const motos: Ocasion[] = (reales.length ? reales : negocio.publicado ? [] : ejemplos).toSorted((a, b) => peso[a.estado] - peso[b.estado]);

export const rutaMoto = (m: Ocasion) => ({ es: `/venta/${m.slug}/`, ca: `/ca/venda/${m.slug}/` });
export const estadoTxt = (m: Ocasion, lang: Lang) => ({ disponible: 'Disponible', reservada: 'Reservada', vendida: lang === 'es' ? 'Vendida' : 'Venuda' })[m.estado];
const num = (n: number, lang: Lang) => n.toLocaleString(lang === 'es' ? 'es-ES' : 'ca-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions);
export const datosMoto = (m: Ocasion, lang: Lang) => [m.ano && String(m.ano), m.km != null && `${num(m.km, lang)}\u00a0km`, m.cc && `${num(m.cc, lang)}\u00a0cc`].filter(Boolean) as string[];
export const carnesMoto = (m: Ocasion) => {
  const min = ['am', 'a1', 'a2', 'a'].find((x) => m.carnes.includes(x)), b = m.carnes.includes('b') && 'B';
  return [min?.toUpperCase(), b].filter(Boolean).join(' o ');
};
