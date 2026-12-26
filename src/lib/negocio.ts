import data from '../data/negocio.json';
import { ui, type Lang } from './i18n';

export const negocio = data;

export const diasClave = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;

export const telHref = `tel:${data.telefonoInternacional}`;

export const direccionLinea = `${data.direccion.calle}, ${data.direccion.codigoPostal} ${data.direccion.localidad} (${data.direccion.provincia})`;

export const comoLlegarUrl = `https://www.google.com/maps/dir/?api=1&destination=${data.coordenadas.lat},${data.coordenadas.lng}`;

export function whatsappHref(lang: Lang, texto?: string): string | null {
  if (!data.whatsapp) return null;
  const msg = texto ?? ui[lang].waMensaje;
  return `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(msg)}`;
}

/** Horario como filas legibles: [["Lunes", "9:30–13:30 · 16:00–20:00"], ...] */
export function horarioFilas(lang: Lang): [string, string][] {
  const t = ui[lang];
  return diasClave.map((d, i) => {
    const tramos = (data.horario as Record<string, string[][]>)[d] ?? [];
    const txt = tramos.length ? tramos.map(([a, b]) => `${quitaCero(a)}–${quitaCero(b)}`).join(' · ') : t.cerradoDia;
    return [t.dias[i], txt];
  });
}

/** Agrupa días consecutivos con el mismo horario: "Lunes a viernes". */
export function horarioResumen(lang: Lang): [string, string][] {
  const filas = horarioFilas(lang);
  const out: [string, string][] = [];
  let i = 0;
  while (i < filas.length) {
    let j = i;
    while (j + 1 < filas.length && filas[j + 1][1] === filas[i][1]) j++;
    const conector = lang === 'es' ? ' a ' : ' a ';
    const y = lang === 'es' ? ' y ' : ' i ';
    const label = j === i ? filas[i][0] : j === i + 1 ? filas[i][0] + y + filas[j][0].toLowerCase() : filas[i][0] + conector + filas[j][0].toLowerCase();
    out.push([label, filas[i][1]]);
    i = j + 1;
  }
  return out;
}

function quitaCero(h: string) {
  return h.replace(/^0/, '');
}

type Cierre = { desde: string; hasta?: string; motivo: { es: string; ca: string } };

/** Cierres que aún no han terminado, a partir de la fecha de compilación. */
export function cierresProximos(lang: Lang, hoy = new Date()) {
  const hoyISO = hoy.toISOString().slice(0, 10);
  return (data.cierres as Cierre[])
    .filter((c) => (c.hasta ?? c.desde) >= hoyISO)
    .sort((a, b) => a.desde.localeCompare(b.desde))
    .map((c) => ({ ...c, texto: formateaCierre(c, lang) }));
}

function formateaCierre(c: Cierre, lang: Lang) {
  const loc = lang === 'es' ? 'es-ES' : 'ca-ES';
  const f = (iso: string) =>
    new Date(iso + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'long' });
  const rango = c.hasta && c.hasta !== c.desde ? `${f(c.desde)} – ${f(c.hasta)}` : f(c.desde);
  return `${rango}: ${c.motivo[lang]}`;
}

/** Datos que necesita el script de "Abierto ahora" en el navegador. */
export const estadoConfig = {
  horario: diasClave.map((d) => (data.horario as Record<string, string[][]>)[d] ?? []),
  cierres: (data.cierres as Cierre[]).map((c) => [c.desde, c.hasta ?? c.desde]),
};

/** schema.org: datos estructurados de negocio local. */
export function jsonLd(site: string) {
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const spec: object[] = [];
  diasClave.forEach((d, i) => {
    for (const [opens, closes] of (data.horario as Record<string, string[][]>)[d] ?? []) {
      spec.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: dayNames[i], opens, closes });
    }
  });
  const especiales = (data.cierres as Cierre[]).map((c) => ({
    '@type': 'OpeningHoursSpecification',
    validFrom: c.desde,
    validThrough: c.hasta ?? c.desde,
    opens: '00:00',
    closes: '00:00',
  }));
  const sameAs = [data.redes.instagram, data.redes.facebook].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': ['MotorcycleRepair', 'MotorcycleDealer'],
    '@id': `${site}#negocio`,
    name: data.nombre,
    url: site,
    telephone: data.telefonoInternacional,
    ...(data.email ? { email: data.email } : {}),
    image: `${site}favicon.svg`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: data.direccion.calle,
      postalCode: data.direccion.codigoPostal,
      addressLocality: data.direccion.localidad,
      addressRegion: data.direccion.provincia,
      addressCountry: data.direccion.pais,
    },
    geo: { '@type': 'GeoCoordinates', latitude: data.coordenadas.lat, longitude: data.coordenadas.lng },
    hasMap: data.googleMapsUrl,
    areaServed: ['Cunit', 'Calafell', 'Cubelles', 'Segur de Calafell', 'El Vendrell'],
    openingHoursSpecification: spec,
    ...(especiales.length ? { specialOpeningHoursSpecification: especiales } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}
