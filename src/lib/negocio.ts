import data from '../data/negocio.json';
import textosPanel from '../data/textos.json';
import { REDES } from '../../scripts/redes.mjs';
import { routes, ui, type Lang, type RouteKey } from './i18n';

export { REDES };
export const negocio = data;

/** Texto que el taller puede cambiar desde el panel. Sin catalán, sale el castellano. */
export const texto = (k: keyof typeof textosPanel, lang: Lang) => textosPanel[k][lang] || textosPanel[k].es;

export const diasClave = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
export const horario = diasClave.map((d) => (data.horario as Record<string, string[][]>)[d] ?? []);

export const telHref = `tel:${data.telefonoInternacional}`;
export const telUnido = data.telefono.replace(/ /g, '\u00a0');
export const direccionLinea = `${data.direccion.calle}, ${data.direccion.codigoPostal} ${data.direccion.localidad} (${data.direccion.provincia})`;
const DE_SIEMPRE = 'Avinguda de Barcelona, 187-193', mudado = data.direccion.calle !== DE_SIEMPRE;
export const comoLlegarUrl = (q = encodeURIComponent(mudado ? direccionLinea : 'Motos Cuadrado, Avinguda de Barcelona, Cunit')) => `https://www.google.com/maps/dir/?api=1&destination=${q}`;
/** Con la dirección de siempre, el punto exacto; si la cambian en el panel, la busca Google. */
export const mapaUrl = (lang: Lang, q = mudado ? encodeURIComponent(direccionLinea) : `${data.coordenadas.lat},${data.coordenadas.lng}`) => `https://maps.google.com/maps?q=${q}&z=17&hl=${lang}&output=embed`;
/** La calle en renglones para el rótulo grande: «Avinguda de / Barcelona / 187-193». */
export const calleRotulo = (calle = data.direccion.calle) => {
  const [via, ...num] = calle.split(',').map((x) => x.trim()), p = via.split(/\s+/), corte = p.length > 2 ? Math.ceil(p.length / 2) : 1;
  return [p.slice(0, corte).join(' '), p.slice(corte).join(' '), num.join(', ')].filter(Boolean);
};

/** Las partes de la web que el taller puede quitar desde el panel. */
export const sale = (s: keyof typeof data.secciones) => data.secciones[s] !== false;
export const redes = REDES.map(({ id, nombre }) => ({ nombre, url: (data.redes as Record<string, string>)[id] })).filter((r) => r.url);

export function whatsappHref(lang: Lang, texto?: string): string | null {
  if (!data.whatsapp) return null;
  return `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(texto ?? ui[lang].waMensaje)}`;
}

/** El formulario de cita está en estas páginas; desde el resto se va al de contacto. */
export const citaHref = (lang: Lang, page: RouteKey) =>
  page === 'inicio' || page === 'taller' || page === 'contacto' ? '#cita' : `${routes.contacto[lang]}#cita`;

const quitaCero = (h: string) => h.replace(/^0/, '');

/** Horario como filas legibles: [["Lunes", "9:30 a 13:30 y 16:00 a 20:00"], …] */
export function horarioFilas(lang: Lang, hs = horario): [string, string][] {
  const t = ui[lang], y = lang === 'es' ? ' y ' : ' i ';
  return hs.map((tramos, i) => [t.dias[i], tramos.length ? tramos.map(([a, b]) => `${quitaCero(a)} a ${quitaCero(b)}`).join(y) : t.cerradoDia]);
}

/** Agrupa los días que comparten horario, aunque no sean seguidos: "Lunes, miércoles, jueves y viernes". */
export function horarioResumen(lang: Lang, hs = horario): [string, string][] {
  const grupos = new Map<string, string[]>();
  for (const [dia, txt] of horarioFilas(lang, hs)) grupos.set(txt, [...(grupos.get(txt) ?? []), dia]);
  const lista = new Intl.ListFormat(lang, { type: 'conjunction' });
  return [...grupos].map(([txt, dias]) => {
    const l = lista.format(dias.map((d) => d.toLowerCase()));
    return [l[0].toUpperCase() + l.slice(1), txt];
  });
}

/** "De lunes a viernes, mañana y tarde", sacado del horario para que no se quede viejo. */
export function diasAbierto(lang: Lang, hs = horario) {
  const t = ui[lang], es = lang === 'es', ab = hs.map((x, i) => (x.length ? i : -1)).filter((i) => i >= 0), n = (i: number) => t.dias[i].toLowerCase();
  if (!ab.length) return es ? 'Llámanos antes de venir' : "Truca'ns abans de venir";
  const seguidos = ab.length > 2 && ab.at(-1)! - ab[0] === ab.length - 1;
  const dias = seguidos ? `${es ? 'De' : 'De'} ${n(ab[0])} a ${n(ab.at(-1)!)}` : new Intl.ListFormat(lang).format(ab.map(n));
  const partido = ab.every((i) => hs[i].some(([a]) => a < '14:00') && hs[i].some(([a]) => a >= '14:00'));
  const f = `${dias}${partido ? (es ? ', mañana y tarde' : ', matí i tarda') : ''}`;
  return f[0].toUpperCase() + f.slice(1);
}

/** El dibujo del horario, en medias horas: desde qué hora, cuántas columnas, qué horas se rotulan y qué casillas van en rojo. */
export function cuadricula(hs = horario) {
  const h = (s: string) => +s.slice(0, 2) + +s.slice(3) / 60, puntos = hs.flat(2).map(h);
  const de = puntos.length ? Math.floor(Math.min(...puntos)) : 9, a = puntos.length ? Math.ceil(Math.max(...puntos)) + 0.5 : 20.5, n = (a - de) * 2;
  return { de, n, horas: Array.from({ length: 12 }, (_, i) => de + i * 2).filter((x) => (x - de) * 2 + 3 <= n), filas: hs.map((tr) => Array.from({ length: n }, (_, i) => tr.some(([p, q]) => de + i / 2 >= h(p) && de + i / 2 < h(q)))) };
}

type Cierre = { desde: string; hasta?: string; motivo: { es: string; ca: string } };

/** Cierres que aún no han terminado, a partir de la fecha de compilación. */
export function cierresProximos(lang: Lang, hoy = new Date(), lista = data.cierres as Cierre[]) {
  const hoyISO = hoy.toISOString().slice(0, 10), loc = lang === 'es' ? 'es-ES' : 'ca-ES';
  const f = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'long' });
  return lista
    .filter((c) => (c.hasta ?? c.desde) >= hoyISO)
    .sort((a, b) => a.desde.localeCompare(b.desde))
    .map((c) => ({ ...c, fecha: c.hasta && c.hasta !== c.desde ? `${f(c.desde)} a ${f(c.hasta)}` : f(c.desde), porque: c.motivo[lang] }));
}

/** Datos que necesita el script de "Abierto ahora" en el navegador. */
export const estadoConfig = {
  horario,
  cierres: (data.cierres as Cierre[]).map((c) => [c.desde, c.hasta ?? c.desde]),
};

/** schema.org: datos estructurados de negocio local. */
export function jsonLd(site: string, lang: Lang) {
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const spec = horario.flatMap((tramos, i) => tramos.map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dayNames[i], opens, closes })));
  const especiales = (data.cierres as Cierre[]).map((c) => ({ '@type': 'OpeningHoursSpecification', validFrom: c.desde, validThrough: c.hasta ?? c.desde, opens: '00:00', closes: '00:00' }));
  const sameAs = [data.googleMapsUrl, ...redes.map((r) => r.url)].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': ['MotorcycleRepair', 'MotorcycleDealer'],
    '@id': `${site}#negocio`,
    name: data.nombre,
    description: ui[lang].actividad,
    url: site,
    telephone: data.telefonoInternacional,
    ...(data.email ? { email: data.email } : {}),
    image: `${site}img/compartir-${lang}.jpg`,
    logo: `${site}img/logo.png`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: data.direccion.calle,
      postalCode: data.direccion.codigoPostal,
      addressLocality: data.direccion.localidad,
      addressRegion: data.direccion.provincia,
      addressCountry: data.direccion.pais,
    },
    ...(mudado ? {} : { geo: { '@type': 'GeoCoordinates', latitude: data.coordenadas.lat, longitude: data.coordenadas.lng } }),
    hasMap: data.googleMapsUrl,
    areaServed: ['Cunit', 'Segur de Calafell', 'Cubelles', 'Calafell'],
    amenityFeature: { '@type': 'LocationFeatureSpecification', name: lang === 'es' ? 'Entrada accesible en silla de ruedas' : 'Entrada accessible amb cadira de rodes', value: true },
    openingHoursSpecification: spec,
    ...(especiales.length ? { specialOpeningHoursSpecification: especiales } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}
