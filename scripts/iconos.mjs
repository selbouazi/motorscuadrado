// Favicon, icono de móvil, logotipo e imagen para compartir (WhatsApp, redes), a partir de la tipografía y de la mesa.
// Uso: npm run iconos
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { trazado } from '../src/lib/cuadra.ts';

const ROJO = '#cf1f2a', PAPEL = '#f4f3f1';
const bloque = (lineas, x, y, w, alto, hueco, pesos) => {
  const t = trazado(lineas, alto, hueco, pesos);
  return `<path fill="${PAPEL}" transform="translate(${x} ${y}) scale(${w / 100})" d="${t.d}"/>`;
};
const svg = (w, h, dentro, fondo = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${fondo ? `<rect width="${w}" height="${h}" fill="${ROJO}"/>` : ''}${dentro}</svg>`;

// El icono pequeño solo lleva las iniciales; a partir de 180 px cabe el rótulo entero.
const mc = trazado(['MC'], 1, 0), an = 50, chico = svg(64, 64, bloque(['MC'], (64 - an) / 2, (64 - (mc.alto * an) / 100) / 2, an, 1, 0));
const rotulo = (lado, margen) => svg(lado, lado, bloque(['MOTOS', 'CUAD', 'RADO'], margen, margen, lado - margen * 2, 1, 0.075, [1.12, 1, 1]));
await fs.writeFile('public/favicon.svg', chico + '\n');
await sharp(Buffer.from(chico), { density: 288 }).resize(48).png().toFile('public/favicon-48.png');
await sharp(Buffer.from(rotulo(180, 24)), { density: 144 }).resize(180).png().toFile('public/apple-touch-icon.png');
await sharp(Buffer.from(rotulo(512, 64)), { density: 144 }).resize(512).png().toFile('public/img/logo.png');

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
  const letra = svg(1200, 630, bloque(h1, 40, 40, 520, 0.79, 0.04) + bloque(['977 67 48 54'], 40, 512, 520, 0.15, 0), false);
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: ROJO } }).composite([{ input: foto, left: 570, top: 0 }, { input: Buffer.from(letra) }]).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(`public/img/compartir-${lang}.jpg`);
}
for (const f of ['public/favicon.svg', 'public/favicon-48.png', 'public/apple-touch-icon.png', 'public/img/logo.png', 'public/img/compartir-es.jpg', 'public/img/compartir-ca.jpg']) console.log(f, Math.round((await fs.stat(f)).size / 1024 * 10) / 10, 'KB');
