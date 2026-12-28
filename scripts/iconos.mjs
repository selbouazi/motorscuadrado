// Favicon, icono de móvil, logotipo e imagen para compartir (WhatsApp, redes), a partir del rótulo del taller, la tipografía y la mesa.
// Uso: npm run iconos
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { trazado } from '../src/lib/cuadra.ts';
import { letraC, rotulo } from '../src/lib/rotulo.ts';

const ROJO = '#cf1f2a', PAPEL = '#f4f3f1';
const bloque = (lineas, x, y, w, alto, hueco, pesos) => {
  const t = trazado(lineas, alto, hueco, pesos);
  return `<path fill="${PAPEL}" transform="translate(${x} ${y}) scale(${w / 100})" d="${t.d}"/>`;
};
const svg = (w, h, dentro, fondo = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${fondo ? `<rect width="${w}" height="${h}" fill="${ROJO}"/>` : ''}${dentro}</svg>`;

// El rótulo sobre una placa blanca, como en la fachada. En el icono pequeño solo cabe la «C».
const placa = (x, y, w, h, aire, apilado) => { const r = rotulo(apilado), k = Math.min((w - aire * 2) / r.w, (h - aire * 2) / r.h); return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><g transform="translate(${x + (w - r.w * k) / 2} ${y + (h - r.h * k) / 2}) scale(${k})">${r.dentro}</g>`; };
const chico = svg(64, 64, `<rect width="64" height="64" fill="#fff"/><g transform="translate(-306.8 -5.25) scale(.2322 .1935)">${letraC}</g>`, false), cuadro = (lado, margen) => svg(lado, lado, placa(0, lado * 0.26, lado, lado * 0.48, margen, true));
await fs.writeFile('public/favicon.svg', chico + '\n');
await sharp(Buffer.from(chico), { density: 288 }).resize(48).png().toFile('public/favicon-48.png');
await sharp(Buffer.from(cuadro(180, 10)), { density: 144 }).resize(180).png().toFile('public/apple-touch-icon.png');
await sharp(Buffer.from(cuadro(512, 28)), { density: 144 }).resize(512).png().toFile('public/img/logo.png');

/** La mesa de la portada, compuesta a tamaño fijo sobre el rojo. */
async function mesa(lado) {
  const { piezas } = JSON.parse(await fs.readFile('src/data/mesa.json', 'utf8')), P = 56, Q = 14, M = 3; // casillas de aire para las sombras
  const L = Math.round((24 + M * 2) * P), px = (v, p) => Math.round(v * p);
  const recorte = (f, [ax, ay], [, , w, h], p, k) => sharp(f).extract({ left: px(ax, p), top: px(ay, p), width: px(w, p), height: px(h, p) }).resize({ width: px(w, p * k), height: px(h, p * k), fit: 'fill' }).png().toBuffer();
  const capas = [];
  for (const [campo, atlas, p, k] of [['s', '_sombras', Q, P / Q], ['o', '_piezas', P, 1]])
    capas.push(...(await Promise.all(Object.values(piezas).map(async (d) => ({ input: await recorte(`public/img/mesa/${atlas}.webp`, d['a' + campo], d[campo], p, k), left: px(d[campo][0] + M, P), top: px(d[campo][1] + M, P) })))));
  const todo = await sharp({ create: { width: L, height: L, channels: 3, background: ROJO } }).composite(capas).png().toBuffer();
  const c = Math.round(P * 0.9); // un poco de aire alrededor de la cuadrícula
  return sharp(todo).extract({ left: M * P - c, top: M * P - c, width: 24 * P + 2 * c, height: 24 * P + 2 * c }).resize(lado).png().toBuffer();
}
const foto = await mesa(630);
await sharp(await mesa(1200)).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile('venta/mesa.jpg'); // para la hoja de venta
for (const [lang, h1] of Object.entries({ es: ['El taller de motos', 'de Cunit donde', 'todo', 'cuadra'], ca: ['El taller de motos', 'de Cunit on', 'tot', 'quadra'] })) {
  const letra = svg(1200, 630, bloque(h1, 40, 40, 520, 0.79, 0.04) + placa(40, 500, 520, 90, 14), false);
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: ROJO } }).composite([{ input: foto, left: 570, top: 0 }, { input: Buffer.from(letra) }]).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(`public/img/compartir-${lang}.jpg`);
}
for (const f of ['public/favicon.svg', 'public/favicon-48.png', 'public/apple-touch-icon.png', 'public/img/logo.png', 'public/img/compartir-es.jpg', 'public/img/compartir-ca.jpg']) console.log(f, Math.round((await fs.stat(f)).size / 1024 * 10) / 10, 'KB');
