// Hoja A4 para dejar en el taller: venta/hoja-motos-cuadrado.pdf y .png, con el QR de la dirección que haya en venta/datos.json.
// Uso: npm run hoja                                   (necesita Google Chrome instalado)
//      npm run hoja -- https://direccion-de-la-web 400   (dirección y precio solo para esta vez)
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import QRCode from 'qrcode';
import { cuadra, trazado } from '../src/lib/cuadra.ts';
import { rotulo } from '../src/lib/rotulo.ts';

const D = JSON.parse(await fs.readFile('venta/datos.json', 'utf8')), [url, precio] = process.argv.slice(2);
if (url) D.url = url;
if (precio) D.precio = precio;
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((f) => f && existsSync(f));
if (!chrome) throw new Error('No encuentro Google Chrome. Pon su ruta en la variable CHROME.');

const svg = (lineas, alto, hueco, pesos) => { const t = trazado(lineas, alto, hueco, pesos); return `<svg viewBox="0 0 100 ${t.alto.toFixed(2)}" fill="currentColor" aria-hidden="true"><path d="${t.d}"/></svg>`; };
const qr = D.url ? await QRCode.toString(D.url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1c1b1d', light: '#f4f3f100' } }) : '';
const rot = rotulo(true), logo = `<svg viewBox="-60 -50 ${rot.w + 120} ${rot.h + 100}"><rect x="-60" y="-50" width="${rot.w + 120}" height="${rot.h + 100}" fill="#fff"/>${rot.dentro}</svg>`;
const html = (await fs.readFile('venta/hoja.html', 'utf8'))
  .replace('{{titulo}}', svg(['Vuestra web', 'ya está', 'hecha'], 0.76, 0.075))
  .replace('{{precio}}', D.precio ? `<div class="precio">${svg([`${D.precio} €`], 0.42, 0)}<p>Un solo pago</p></div>` : '')
  .replace('{{qr}}', qr ? `<div class="qr">${qr}<p>Probadla en vuestro móvil</p></div>` : `<div class="logo">${logo}</div>`)
  .replace('{{contacto}}', [D.nombre, D.telefono].filter(Boolean).join(', '));

const tmp = path.resolve('venta/.hoja.tmp.html'), base = path.resolve('venta/hoja-motos-cuadrado'), run = promisify(execFile);
await fs.writeFile(tmp, html);
const comun = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=4000'];
try {
  await run(chrome, [...comun, '--no-pdf-header-footer', `--print-to-pdf=${base}.pdf`, pathToFileURL(tmp).href]);
  await run(chrome, [...comun, '--window-size=794,1123', '--force-device-scale-factor=2', `--screenshot=${base}.png`, pathToFileURL(tmp).href]);
} finally { await fs.rm(tmp, { force: true }); }
console.log(`Lista: venta/hoja-motos-cuadrado.pdf${qr ? '' : '\nSin QR: falta la dirección de la web en venta/datos.json'}${D.precio ? '' : '\nSin precio: ponlo en venta/datos.json si quieres que salga'}`);
