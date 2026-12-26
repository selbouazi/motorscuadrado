// "Todo cuadra": al compilar se mide la tipografía real y se calcula el tamaño de cada línea
// para que todas midan lo mismo y el bloque tenga la altura exacta que se pide.
import fs from 'node:fs';
// @ts-ignore fontkit no publica tipos
import * as fontkit from 'fontkit';

const fuente = fontkit.create(fs.readFileSync('public/fuentes/anybody-cuadrada.woff2'));
const EM = fuente.unitsPerEm;
export const CAP = fuente.capHeight / EM;
const [MIN, MAX] = [50, 150];
const variantes = new Map<number, any>();

function compone(texto: string, wdth: number) {
  const w = Math.round(wdth * 100) / 100;
  if (!variantes.has(w)) variantes.set(w, fuente.getVariation({ wdth: w }));
  return variantes.get(w).layout(texto);
}

/** Ancho de tinta de una línea, en em, y el aire que la primera letra deja a su izquierda. */
function mide(texto: string, wdth: number) {
  const r = compone(texto, wdth), g = r.glyphs, u = g[g.length - 1];
  const ini = g[0].bbox.minX / EM, fin = (u.advanceWidth - u.bbox.maxX) / EM;
  return { ancho: r.advanceWidth / EM - ini - fin, ini };
}

const busca = (f: (w: number) => number, meta: number) => {
  // f decrece con la anchura
  let a = MIN, b = MAX;
  if (f(a) <= meta) return a;
  if (f(b) >= meta) return b;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) > meta) a = m; else b = m; }
  return (a + b) / 2;
};

export interface Linea { texto: string; wdth: number; tam: number; ini: number; cap: number }

/**
 * @param alto   altura del bloque dividida entre su anchura (1 = cuadrado)
 * @param hueco  aire entre líneas, en fracción de la anchura
 * @param pesos  opcional: cuánto crece cada línea respecto a su tamaño natural
 */
export function cuadra(lineas: string[], alto = 1, hueco = 0.035, pesos?: number[]) {
  const T = lineas.map((l) => l.toLocaleUpperCase('es')), n = T.length, libre = alto - hueco * (n - 1);
  const cap = (t: string, w: number) => CAP / mide(t, w).ancho;
  const comun = busca((w) => T.reduce((s, t) => s + cap(t, w), 0), libre);
  let caps = T.map((t, i) => cap(t, comun) * (pesos?.[i] ?? 1));
  const k = libre / caps.reduce((a, b) => a + b, 0);
  if (pesos) caps = caps.map((c) => c * k);
  const out: Linea[] = T.map((texto, i) => {
    const wdth = pesos ? busca((w) => cap(texto, w), caps[i]) : comun, m = mide(texto, wdth), tam = 1 / m.ancho;
    return { texto: lineas[i], wdth, tam, ini: m.ini, cap: tam * CAP };
  });
  const suma = out.reduce((s, l) => s + l.cap, 0);
  return { lineas: out, hueco: n > 1 ? (alto - suma) / (n - 1) : 0, alto: n > 1 ? alto : suma };
}

/** Lo mismo, pero en trazado SVG (viewBox 0 0 100 alto×100): para el logotipo y los iconos. */
export function trazado(lineas: string[], alto = 1, hueco = 0.06, pesos?: number[]) {
  const b = cuadra(lineas, alto, hueco, pesos);
  let y = 0, d = '';
  for (const l of b.lineas) {
    const r = compone(l.texto.toLocaleUpperCase('es'), l.wdth), k = (l.tam * 100) / EM, base = (y + l.cap) * 100;
    let x = -l.ini * l.tam * 100;
    r.glyphs.forEach((g: any, i: number) => {
      const p = r.positions[i];
      d += g.path.scale(k, -k).translate(x + p.xOffset * k, base).toSVG();
      x += p.xAdvance * k;
    });
    y += l.cap + b.hueco;
  }
  return { d: d.replace(/-?\d+\.\d+/g, (v) => String(+(+v).toFixed(2))), alto: b.alto * 100 };
}
