import { lee, marca } from './hoja';

const mesa = document.getElementById('mesa')!, hoja = document.getElementById('hoja');
const enlaces = [...mesa.querySelectorAll<HTMLAnchorElement>('a.srv')];
const movil = matchMedia('(max-width: 59.99rem)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
let abierta: HTMLAnchorElement | null = null;

if (hoja) {
  enlaces.forEach((a) => { a.setAttribute('role', 'button'); a.setAttribute('aria-expanded', 'false'); a.setAttribute('aria-controls', 'hoja'); });

  const cierra = (foco = true) => {
    if (!abierta) return;
    abierta.classList.remove('activa'); abierta.setAttribute('aria-expanded', 'false');
    hoja.hidden = true;
    if (foco) abierta.focus({ preventScroll: true });
    abierta = null;
  };
  const abre = (a: HTMLAnchorElement) => {
    if (abierta === a) return cierra();
    const id = a.dataset.s!, h = lee()[id] ?? [];
    if (abierta) { abierta.classList.remove('activa'); abierta.setAttribute('aria-expanded', 'false'); hoja.hidden = true; }
    abierta = a; a.classList.add('activa'); a.setAttribute('aria-expanded', 'true');
    hoja.querySelectorAll<HTMLElement>('[data-hoja]').forEach((s) => { s.hidden = s.dataset.hoja !== id; });
    hoja.querySelectorAll<HTMLInputElement>(`[data-marca="${id}"]`).forEach((c) => { c.checked = h.includes(+c.value); });
    void hoja.offsetWidth; // reinicia la entrada al cambiar de pieza
    hoja.hidden = false; hoja.scrollTop = 0;
    hoja.focus({ preventScroll: true });
    if (movil.matches) {
      const cab = document.querySelector('.cabecera')!.getBoundingClientRect().bottom;
      scrollTo({ top: scrollY + mesa.getBoundingClientRect().top - cab - 8, behavior: quieto.matches ? 'auto' : 'smooth' });
    }
  };

  mesa.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.srv');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); abre(a);
  });
  mesa.addEventListener('keydown', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.srv');
    if (a && e.key === ' ') { e.preventDefault(); abre(a); }
  });
  hoja.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-cierra]');
    if (b) cierra(b.dataset.cierra !== 'cita');
  });
  hoja.addEventListener('change', (e) => {
    const c = e.target as HTMLInputElement;
    if (c.dataset.marca) marca(c.dataset.marca, +c.value, c.checked);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
}

// Al terminar de encajar, una pieza se asoma un momento: así se ve que se pueden tocar.
mesa.addEventListener('montada', () => {
  const a = enlaces.find((x) => x.dataset.s === 'neumaticos');
  if (!a || abierta) return;
  a.classList.add('asoma');
  setTimeout(() => a.classList.remove('asoma'), 1500);
});

// La luz sigue al ratón: las sombras se mueven según la altura de cada pieza.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !quieto.matches) {
  const zona = mesa.closest<HTMLElement>('.portada') ?? mesa, tope = (v: number) => Math.max(-1.4, Math.min(1.4, v));
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const paso = () => {
    x += (tx - x) * 0.1; y += (ty - y) * 0.1;
    mesa.style.setProperty('--lx', x.toFixed(3)); mesa.style.setProperty('--ly', y.toFixed(3));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(paso) : 0;
  };
  zona.addEventListener('pointermove', (e) => {
    const r = mesa.getBoundingClientRect();
    tx = tope(((e.clientX - r.left) / r.width) * 2 - 1); ty = tope(((e.clientY - r.top) / r.height) * 2 - 1);
    raf ||= requestAnimationFrame(paso);
  });
}
