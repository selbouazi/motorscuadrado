// Pasa los renders de blender/salida a imágenes web y escribe el manifiesto de la mesa.
// Uso: npm run imagenes            (solo hace falta si se vuelve a renderizar)
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const SAL = 'blender/salida', PUB = 'public/img';
export const COLOR = { rojo: '#cf1f2a', acero: '#e4e3e0', grafito: '#1c1b1d', amarillo: '#f3b51b' };
const solo = process.argv[2], cuales = process.argv[3]?.split(','); // mesa | escenas [id,id]

/** Lee un PNG de sombra (solo cuenta el alfa), quita el fondo residual y funde los bordes del recorte. */
async function sombra(ruta, funde = 0.12) {
  const { data, info } = await sharp(ruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, a = new Float32Array(w * h), out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) a[i] = data[i * 4 + 3];
  const f = Math.max(4, Math.round(Math.min(w, h) * funde)), s = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, borde = funde ? s(Math.min(x, w - 1 - x) / f) * s(Math.min(y, h - 1 - y) / f) : 1;
    out[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((a[i] - 2) * borde + (Math.random() - 0.5) * 0.9)));
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } });
}

/** Caja real de la pieza (por alfa), en casillas. */
async function caja(ruta, [x, y, w, h]) {
  const { data, info } = await sharp(ruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) if (data[(j * info.width + i) * 4 + 3] > 110) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  return [x + (x0 / info.width) * w, y + (y0 / info.height) * h, x + ((x1 + 1) / info.width) * w, y + ((y1 + 1) / info.height) * h];
}

// Dónde tiene que caer cada pieza para que la mesa mida 24×24 justos: [x0|null, y0|null, x1|null, y1|null]
const ENCAJE = {
  rueda: [0, 0, null, null], amortiguador: [null, 0, null, 9.12], casco: [null, 0, null, null], fijas: [null, 0, 24, null], maneta: [12.64, null, null, 9.1], aceite: [0, 9.85, null, 16.98], disco: [null, 9.85, null, null], pastillas: [null, null, null, 16.98],
  bujia: [null, 9.85, null, 16.98], bateria: [null, 9.85, null, null], pinza: [null, null, null, 16.98], llave: [null, 9.85, null, 16.98], variador: [null, 9.85, 24, null], rodillos: [null, null, 23.95, 16.98],
  correa: [0, 17.8, null, null], pinon: [0, null, null, 24], bombilla: [null, null, null, null], rodamiento: [null, null, null, 24], cadena: [null, 17.8, null, 24], corona: [null, 17.8, null, null], piston: [null, 17.8, null, null], filtro: [null, null, null, 24], espejo: [null, 17.95, 24, 24],
};

/** Coloca rectángulos [id,w,h] en el atlas de menor área (tipo "skyline"), en casillas. */
function empaqueta(rects, hueco) {
  let mejor = null;
  for (let W = 14; W <= 34; W += 0.25) {
    const cielo = [[0, 0, W]], pos = {}; let H = 0, ok = true; // tramos [x, y, ancho]
    for (const [id, w0, h0] of [...rects].sort((p, q) => q[2] - p[2] || q[1] - p[1])) {
      const w = w0 + hueco, h = h0 + hueco; let best = null;
      for (let i = 0; i < cielo.length; i++) { const x = cielo[i][0]; if (x + w > W + 1e-6) break; let y = 0; for (const [cx, cy, cw] of cielo) if (cx < x + w - 1e-6 && cx + cw > x + 1e-6) y = Math.max(y, cy); if (!best || y + h < best[2] - 1e-6) best = [x, y, y + h]; }
      if (!best) { ok = false; break; }
      const [x, y, t] = best; pos[id] = [x, y]; H = Math.max(H, t); const n = [];
      for (const [cx, cy, cw] of cielo) { if (cx + cw <= x || cx >= x + w) { n.push([cx, cy, cw]); continue; } if (cx < x) n.push([cx, cy, x - cx]); if (cx + cw > x + w) n.push([x + w, cy, cx + cw - x - w]); }
      n.push([x, t, w]); n.sort((p, q) => p[0] - q[0]); cielo.splice(0, cielo.length, ...n);
    }
    if (ok && (!mejor || W * H < mejor.W * mejor.H)) mejor = { W, H, pos };
  }
  return mejor;
}

async function mesa() {
  const dir = path.join(SAL, 'mesa'), out = path.join(PUB, 'mesa'); await fs.mkdir(out, { recursive: true });
  const ids = Object.keys(ENCAJE), datos = {}; let tot = 0;
  await Promise.all(ids.map(async (id) => {
    const d = JSON.parse(await fs.readFile(path.join(dir, id + '.json'), 'utf8')), base = path.join(dir, id);
    const c = await caja(base + '.png', d.obj), e = ENCAJE[id];
    // escala uniforme si hay dos topes en vertical; si no, solo desplaza
    const k = e[1] != null && e[3] != null ? (e[3] - e[1]) / (c[3] - c[1]) : 1, ajusta = (v, a, b, t0, t1) => { const m = (a + b) / 2, m2 = t0 != null && t1 != null ? (t0 + t1) / 2 : t0 != null ? t0 + ((b - a) * k) / 2 : t1 != null ? t1 - ((b - a) * k) / 2 : m; return (v - m) * k + m2; };
    const mueve = ([x, y, w, h]) => [ajusta(x, c[0], c[2], e[0], e[2]), ajusta(y, c[1], c[3], e[1], e[3]), w * k, h * k].map((v) => +v.toFixed(3));
    datos[id] = { base, o: mueve(d.obj), s: mueve(d.sombra), z: +d.alto.toFixed(2) };
    // recorte suelto, para las fichas de /taller/
    const b = await sharp(base + '.png').resize({ width: Math.round(Math.min(d.obj[2] * 84, d.obj[2] * k * 70)), kernel: 'lanczos3' }).webp({ quality: 80, alphaQuality: 88, effort: 6, smartSubsample: true }).toBuffer(); tot += b.length; await fs.writeFile(path.join(out, id + '.webp'), b);
  }));
  const man = { piezas: {}, atlas: {} }, monta = async (nombre, campo, hueco, tams, lee, q) => {
    const at = empaqueta(ids.map((id) => [id, datos[id][campo][2], datos[id][campo][3]]), hueco); man.atlas[campo] = [at.W, at.H].map((v) => +v.toFixed(3));
    for (const id of ids) (man.piezas[id] ??= { o: datos[id].o, s: datos[id].s, z: datos[id].z })['a' + campo] = at.pos[id].map((v) => +(v + hueco / 2).toFixed(3));
    return Promise.all(tams.map(async ([suf, ppc]) => {
      const W = Math.round(at.W * ppc), H = Math.round(at.H * ppc);
      const capas = await Promise.all(ids.map(async (id) => ({ input: await (await lee(datos[id].base)).resize({ width: Math.round(datos[id][campo][2] * ppc), height: Math.round(datos[id][campo][3] * ppc), fit: 'fill', kernel: 'lanczos3' }).png().toBuffer(), left: Math.round((at.pos[id][0] + hueco / 2) * ppc), top: Math.round((at.pos[id][1] + hueco / 2) * ppc) })));
      const png = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(capas).png().toBuffer(), f = path.join(out, nombre + suf);
      const [a, w] = await Promise.all([sharp(png).avif({ quality: q, effort: 6, chromaSubsampling: '4:4:4' }).toBuffer(), sharp(png).webp({ quality: q + 22, alphaQuality: 85, effort: 5 }).toBuffer()]);
      await fs.writeFile(f + '.avif', a); await fs.writeFile(f + '.webp', w); return `${nombre + suf} ${W}×${H}: avif ${(a.length / 1024) | 0} KB, webp ${(w.length / 1024) | 0} KB`;
    }));
  };
  const r = (await Promise.all([monta('_piezas', 'o', 0.2, [['', 56], ['-p', 36]], (b) => sharp(b + '.png'), 58), monta('_sombras', 's', 0.3, [['', 14]], (b) => sombra(b + '_s.png'), 40)])).flat();
  await fs.writeFile('src/data/mesa.json', JSON.stringify(man) + '\n');
  console.log(`mesa: ${ids.length} piezas sueltas ${(tot / 1024) | 0} KB\n  ` + r.join('\n  '));
}

const ESCENAS = { neumaticos: ['rojo', 1480, 760], kymco: ['acero', 1240, 760], 'llave-roja': ['rojo', 1240, 700], frenos: ['grafito', 1160, 760, 420], variador: ['amarillo', 840, 640, 420], cascos: ['rojo', 760, 560, 420], revision: ['amarillo', 680, 560, 420], cadena: ['acero', 340], tuerca: ['grafito', 110],
  'p-taller': ['grafito', 1320, 760], 'p-motos': ['acero', 1320, 760] };
for (const [id, c] of Object.entries({ neumaticos: 'rojo', frenos: 'grafito', revision: 'amarillo', variador: 'acero', bateria: 'acero', transmision: 'rojo', encendido: 'grafito', motor: 'amarillo', suspension: 'rojo', golpe: 'acero', nose: 'amarillo' })) ESCENAS['f-' + id] = [c, 720, 420];
for (const p of ['pastillas', 'neumatico', 'bujia', 'correa']) for (const v of ['nueva', 'vieja']) ESCENAS[`${p}-${v}`] = ['acero', 1300, 760];

async function guarda(im, nombre, anchos) {
  let t = 0;
  await Promise.all(anchos.map(async (w) => {
    const r = im.clone().resize({ width: w }), n = path.join(PUB, 'escenas', `${nombre}-${w}`);
    const a = await r.clone().avif({ quality: 56, effort: 6, chromaSubsampling: '4:4:4' }).toBuffer(); await fs.writeFile(n + '.avif', a); t += a.length;
    await fs.writeFile(n + '.webp', await r.clone().webp({ quality: 80, effort: 5, smartSubsample: true }).toBuffer());
  }));
  return `${nombre} ${(t / 1024) | 0}`;
}

async function escenas() {
  await fs.mkdir(path.join(PUB, 'escenas'), { recursive: true }); const dir = path.join(SAL, 'escenas'), r = [];
  for (const [id, [col, ...anchos]] of Object.entries(ESCENAS)) {
    if (cuales && !cuales.includes(id)) continue;
    const f = path.join(dir, id + '.png'); if (!(await fs.stat(f).catch(() => 0))) continue;
    const { width: w, height: h } = await sharp(f).metadata(), s = await (await sombra(path.join(dir, id + '_s.png'), /^(p-|llave-roja)/.test(id) ? 0.14 : 0)).resize(w, h).png().toBuffer();
    const b = await sharp({ create: { width: w, height: h, channels: 3, background: COLOR[col] } }).composite([{ input: s }, { input: f }]).png().toBuffer(); r.push(await guarda(sharp(b), id, anchos));
  }
  for (const [id, ...a] of [['full-luces', 600, 380], ['full-cascos', 1960, 1000]]) { if (cuales && !cuales.includes(id)) continue; const f = path.join(dir, id + '.png'); if (!(await fs.stat(f).catch(() => 0))) continue; if (id === 'full-luces') { r.push(await guarda(sharp(f), 'luces', a)); continue; }
    const { width: w, height: h } = await sharp(f).metadata(), q = Math.round(w * 0.006); // sin el filo de pared que asoma alrededor de la estantería
    r.push(await guarda(sharp(await sharp(f).extract({ left: q, top: q, width: w - 2 * q, height: h - 2 * q }).png().toBuffer()), 'estanteria', a)); }
  console.log('escenas (KB avif): ' + r.join(' · '));
}
if (!solo || solo === 'mesa') await mesa();
if (!solo || solo === 'escenas') await escenas();
