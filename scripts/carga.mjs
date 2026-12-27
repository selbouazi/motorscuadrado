// Pasa los datos de la web a studio/carga/cuadrado.ndjson, para empezar el panel con lo que ya hay. Uso: npm run carga; luego, en studio/, npm run cargar.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
export const DATOS = ['negocio', 'ocasion', 'galeria'];
export const leeDatos = () => Object.fromEntries(DATOS.map((n) => [n, JSON.parse(fs.readFileSync(`src/data/${n}.json`, 'utf8'))]));
const dos = (v, t = 'corto') => ({ _type: t, ...v }), sin = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null && !(typeof v === 'string' && v.includes('PENDIENTE'))));
export function documentos({ negocio: n }) {
  return [
    { _id: 'horario', _type: 'horario', cierres: n.cierres.map((c, i) => ({ _key: `c${i}`, _type: 'cierre', ...c, motivo: dos(c.motivo) })), ...Object.fromEntries(Object.entries(n.horario).map(([d, t]) => [d, { _type: 'dia', cerrado: !t.length, partido: t.length > 1, ...(t[0] && { abre: t[0][0], cierra: t[0][1] }), ...(t[1] && { abre2: t[1][0], cierra2: t[1][1] }) }])) },
    { _id: 'aviso', _type: 'aviso', ...sin({ desde: n.aviso.desde, hasta: n.aviso.hasta }), texto: dos(n.aviso.activo ? n.aviso.texto : { es: '', ca: '' }) },
    { _id: 'galeria', _type: 'galeria', fotos: [] },
    { _id: 'redes', _type: 'redes', ...sin(n.redes) },
    sin({ _id: 'negocio', _type: 'negocio', telefono: n.telefono, whatsapp: n.whatsapp, email: n.email, calle: n.direccion.calle, codigoPostal: n.direccion.codigoPostal }),
  ];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = documentos(leeDatos()); fs.mkdirSync('studio/carga', { recursive: true }); fs.writeFileSync('studio/carga/cuadrado.ndjson', d.map((x) => JSON.stringify(x)).join('\n') + '\n'); console.log(`· ${d.length} documentos en studio/carga/cuadrado.ndjson`);
}
