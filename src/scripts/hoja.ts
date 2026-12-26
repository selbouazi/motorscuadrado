// Hoja de taller: lo que el visitante va marcando. Vive solo en su navegador, hasta que cierra la pestaña.
export type Hoja = Record<string, number[]>;
const CLAVE = 'mc-hoja';
let memoria: Hoja = {};

export function lee(): Hoja {
  try { return JSON.parse(sessionStorage.getItem(CLAVE) || '{}'); } catch { return memoria; }
}
function guarda(h: Hoja) {
  memoria = h;
  try { sessionStorage.setItem(CLAVE, JSON.stringify(h)); } catch { /* navegación privada: vale con la memoria */ }
  document.dispatchEvent(new CustomEvent('hoja'));
}
export function marca(id: string, i: number, si: boolean) {
  const h = lee(), s = new Set(h[id] ?? []);
  si ? s.add(i) : s.delete(i);
  if (s.size) h[id] = [...s].sort((a, b) => a - b); else delete h[id];
  guarda(h);
}
export const vacia = () => guarda({});
export const cuenta = () => Object.values(lee()).reduce((n, a) => n + a.length, 0);
