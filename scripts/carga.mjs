// Pasa los datos de la web a studio/carga/cuadrado.ndjson, para empezar el panel con lo que ya hay. Uso: npm run carga; luego, en studio/, npm run cargar.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
export const DATOS = ['negocio', 'servicios', 'kymco', 'textos', 'ocasion', 'galeria'];
export const leeDatos = () => Object.fromEntries(DATOS.map((n) => [n, JSON.parse(fs.readFileSync(`src/data/${n}.json`, 'utf8'))]));
const LARGOS = new Set(['portadaFrase', 'tallerFrase', 'ventaFrase', 'citaTexto', 'garantiaTexto', 'packsTexto', 'cascoTexto', 'sitioTexto', 'piezasTexto', 'carnesTexto', 'averiasTexto', 'itvTexto', 'ocasionTexto']);
const dos = (v, t = 'corto') => ({ _type: t, ...v }), sin = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null && !(typeof v === 'string' && v.includes('PENDIENTE'))));
export function documentos({ negocio: n, servicios, kymco, textos }) {
  const v = n.valoracion;
  return [
    ...servicios.map((s, i) => sin({ _id: `servicio-${s.id}`, _type: 'servicio', orden: (i + 1) * 10, nombre: dos(s.nombre), que: dos(s.que), sintomas: s.sintomas.es.map((es, k) => ({ _key: `s${k}`, _type: 'corto', es, ca: s.sintomas.ca[k] })), precioDesde: s.precioDesde, plazo: s.plazo.es ? dos(s.plazo) : null, oculto: s.oculto })),
    ...kymco.modelos.map(({ id, precio, tipo, ...m }, i) => ({ _id: `modelo-${id}`, _type: 'modelo', orden: (i + 1) * 10, ...m, ...(precio !== '' && { precio }) })),
    { _id: 'horario', _type: 'horario', cierres: n.cierres.map((c, i) => ({ _key: `c${i}`, _type: 'cierre', ...c, motivo: dos(c.motivo) })), ...Object.fromEntries(Object.entries(n.horario).map(([d, t]) => [d, { _type: 'dia', cerrado: !t.length, partido: t.length > 1, ...(t[0] && { abre: t[0][0], cierra: t[0][1] }), ...(t[1] && { abre2: t[1][0], cierra2: t[1][1] }) }])) },
    { _id: 'aviso', _type: 'aviso', ...sin({ activo: n.aviso.activo, desde: n.aviso.desde, hasta: n.aviso.hasta }), texto: dos(n.aviso.texto) },
    sin({ _id: 'opiniones', _type: 'opiniones', media: v.media, ...Object.fromEntries([5, 4, 3, 2, 1].map((k) => [`e${k}`, v.reparto[k]])), consultado: v.consultado, opinionesUrl: n.opinionesUrl }),
    { _id: 'galeria', _type: 'galeria', fotos: [] },
    { _id: 'textos', _type: 'textos', ...Object.fromEntries(Object.entries(textos).map(([k, t]) => [k, dos(t, LARGOS.has(k) ? 'largo' : 'corto')])) },
    { _id: 'redes', _type: 'redes', ...sin(n.redes) }, { _id: 'secciones', _type: 'secciones', ...n.secciones },
    sin({ _id: 'negocio', _type: 'negocio', telefono: n.telefono, whatsapp: n.whatsapp, email: n.email, calle: n.direccion.calle, codigoPostal: n.direccion.codigoPostal, marcas: n.marcas, titular: n.legal.titular, cif: n.legal.cif, domicilio: n.legal.domicilio, registro: n.legal.registro }),
  ];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = documentos(leeDatos()); fs.mkdirSync('studio/carga', { recursive: true }); fs.writeFileSync('studio/carga/cuadrado.ndjson', d.map((x) => JSON.stringify(x)).join('\n') + '\n'); console.log(`· ${d.length} documentos en studio/carga/cuadrado.ndjson`);
}
