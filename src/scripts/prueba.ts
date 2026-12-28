// Solo mientras la web es una propuesta: si en este navegador se ha publicado algo en el gestor de prueba (/gestor/), la página lo enseña.
// Los datos vienen de studio/demo/navegador.mjs con la forma de src/data/. No sale nada del aparato.
import { calleRotulo, cierresProximos, comoLlegarUrl, cuadricula, diasAbierto, direccionLinea, horarioFilas, horarioResumen, mapaUrl, negocio, texto, diasClave, REDES } from '../lib/negocio';
import { datosMoto, estadoTxt, motos, type Ocasion } from '../lib/ocasion';
import { euros } from '../lib/servicios';
import { ui, type Lang } from '../lib/i18n';

const todos = <T extends HTMLElement = HTMLElement>(s: string, en: ParentNode = document) => [...en.querySelectorAll<T>(s)], uno = <T extends HTMLElement = HTMLElement>(s: string, en: ParentNode = document) => en.querySelector<T>(s);
const nbsp = (t: string) => t.replace(/ /g, '\u00a0'), foto = (id: string) => localStorage.getItem(`cuadrado-foto:${id}`) ?? '';
/** Un elemento con los mismos estilos de Astro que otro. */
const como = (ref: Element, tag: string, txt = '') => { const e = document.createElement(tag); for (const a of ref.attributes) if (a.name.startsWith('data-astro-cid')) e.setAttribute(a.name, ''); e.textContent = txt; return e; };
const lista = (dl: HTMLElement | null, filas: [string, string][]) => { if (!dl) return; const m = dl.children[0]; dl.replaceChildren(...filas.map(([d, h]) => { const f = m.cloneNode(true) as HTMLElement; f.children[0].textContent = d; f.children[1].textContent = h; return f; })); };

/** Rótulo a medida: cada renglón ocupa todo el ancho. Al compilar se calcula con la fuente; aquí se mide en pantalla. */
function rotulo(b: HTMLElement | null, lineas: string[]) {
  if (!b) return; const m = b.querySelector('span')!, ancho = lineas.length > 1 ? 100 : parseFloat(m.style.fontStretch) || 100;
  b.replaceChildren(...lineas.flatMap((l, i) => { const s = m.cloneNode() as HTMLElement; s.textContent = l; s.style.fontStretch = `${ancho}%`; s.style.setProperty('--t', '10'); s.style.setProperty('--x', '0'); s.style.justifySelf = 'start'; s.style.width = 'max-content'; return i ? [' ', s] : [s]; }));
  document.fonts.ready.then(() => { for (const s of b.querySelectorAll('span')) { const w = s.getBoundingClientRect().width; if (w) s.style.setProperty('--t', ((10 * b.clientWidth) / w).toFixed(3)); } });
}

export function pinta(p: any) {
  const lang = document.documentElement.lang as Lang, es = lang === 'es', t = ui[lang], n = p.negocio, hs: string[][][] = diasClave.map((d) => n.horario[d] ?? []);

  // Teléfono y dirección, allí donde salgan
  const linea = `${n.direccion.calle}, ${n.direccion.codigoPostal} ${n.direccion.localidad} (${n.direccion.provincia})`, cambios = [[nbsp(negocio.telefono), nbsp(n.telefono)], [negocio.telefono, n.telefono], [direccionLinea, linea]].filter(([a, b]) => a !== b);
  if (n.telefono !== negocio.telefono) { rotulo(uno('.pie__tel .bloque'), [n.telefono]); uno('.pie__tel')?.setAttribute('aria-label', `${t.llamarAl} ${n.telefono}`); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let x = w.nextNode(); x; x = w.nextNode()) for (const [a, b] of cambios) if (x.nodeValue!.includes(a)) x.nodeValue = x.nodeValue!.replaceAll(a, b);
  todos<HTMLAnchorElement>('a[href^="tel:"]').forEach((a) => (a.href = `tel:${n.telefonoInternacional}`));
  if (n.direccion.calle !== negocio.direccion.calle || n.direccion.codigoPostal !== negocio.direccion.codigoPostal) {
    rotulo(uno('.donde__calle'), calleRotulo(n.direccion.calle)); const q = encodeURIComponent(linea);
    todos<HTMLAnchorElement>('[data-evento="como-llegar"]').forEach((a) => (a.href = comoLlegarUrl(q))); const m = uno('[data-mapa]'); if (m) m.dataset.src = mapaUrl(lang, q);
  }
  const dir = uno('.pie address')!;
  if (n.whatsapp && !negocio.whatsapp) {
    const wa = `https://wa.me/${n.whatsapp}?text=${encodeURIComponent(t.waMensaje)}`, b = uno<HTMLAnchorElement>('.barra__wa'); if (b) { b.href = wa; b.hidden = false; b.parentElement!.classList.add('barra--tres'); }
    const a = como(dir, 'a', t.whatsapp) as HTMLAnchorElement; a.href = wa; dir.append(document.createElement('br'), a);
  }
  if (n.email && !negocio.email) { const a = como(dir, 'a', n.email) as HTMLAnchorElement; a.href = `mailto:${n.email}`; dir.append(document.createElement('br'), a); }

  // Aviso y redes
  const tira = uno('#tira'), av = n.aviso.activo && (n.aviso.texto[lang] || n.aviso.texto.es), hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (tira) { tira.firstElementChild!.textContent = av || ''; tira.hidden = !av || !!(n.aviso.desde && hoy < n.aviso.desde) || !!(n.aviso.hasta && hoy > n.aviso.hasta); }
  const ul = uno('.pie__redes'), hay = REDES.filter((r) => n.redes[r.id]);
  if (ul) { const m = ul.children[0]; ul.hidden = !hay.length; if (hay.length) ul.replaceChildren(...hay.map((r) => { const l = m.cloneNode(true) as HTMLElement, a = l.querySelector('a')!; a.href = n.redes[r.id]; a.textContent = r.nombre; return l; })); }

  // Horario: pie, dibujo, lista, titular, cierres y días de la cita
  lista(uno('.pie__horario'), horarioResumen(lang, hs)); lista(uno('.donde__horas'), horarioFilas(lang, hs));
  const reloj = uno('[data-reloj]');
  if (reloj) {
    const g = cuadricula(hs), i0 = reloj.querySelector('.reloj__dia i')!, h0 = reloj.querySelector('.reloj__horas span')!; reloj.dataset.de = String(g.de); reloj.style.setProperty('--n', String(g.n));
    uno('.reloj__horas', reloj)!.replaceChildren(...g.horas.map((x) => { const s = h0.cloneNode() as HTMLElement; s.textContent = String(x); s.style.setProperty('--c', String((x - g.de) * 2 + 1)); return s; }));
    todos('.reloj__dia', reloj).forEach((f, d) => f.replaceChildren(f.children[0], ...g.filas[d].map((on) => { const i = i0.cloneNode() as HTMLElement; i.className = on ? 'on' : ''; return i; })));
    const d = diasAbierto(lang, hs), h = uno('#donde-t'); if (h) h.textContent = h.closest('.donde--portada') ? `${es ? 'En' : 'A'} Cunit, ${d[0].toLowerCase()}${d.slice(1)}` : d;
  }
  const ci = uno('.donde__cierres'), cs = cierresProximos(lang, new Date(), n.cierres).slice(0, 3); if (ci) { ci.hidden = !cs.length; ci.querySelector('span')!.textContent = `${new Intl.ListFormat(lang).format(cs.map((c) => `${c.fecha} (${c.porque})`))}.`; }
  const fr = uno('.franjas__plano'), si = fr?.querySelector('.franja:not(.franja--no)');
  if (fr && si) {
    const dias = hs.map((x, i) => ({ i, tr: [x.some(([a]) => a < '14:00'), x.some(([a]) => a >= '14:00')] })).filter((d) => d.tr.some(Boolean)), rot = [...fr.children].filter((e) => e.matches('span:not([class])')), cab = fr.querySelector('.franjas__dia')!, por = es ? ['por la mañana', 'por la tarde'] : ['al matí', 'a la tarda'];
    fr.style.setProperty('--n', String(dias.length));
    fr.replaceChildren(rot[0], ...dias.map((d) => { const s = cab.cloneNode() as HTMLElement; s.textContent = t.diasLetra[d.i]; return s; }), ...[0, 1].flatMap((k) => [rot[k + 1], ...dias.map((d) => { if (!d.tr[k]) { const s = como(cab, 'span'); s.className = 'franja franja--no'; return s; } const l = si.cloneNode(true) as HTMLElement, c = l.querySelector('input')!; c.checked = false; c.value = `${t.dias[d.i].toLowerCase()} ${por[k]}`; c.setAttribute('aria-label', `${t.dias[d.i]} ${por[k]}`); return l; })]));
  }

  // Motos de ocasión: las de ejemplo conservan su etiqueta y su página
  const oc = uno('.ocas__lista');
  if (oc) {
    const m = oc.children[0] as HTMLElement, hueco = m.querySelector('.foto')!, tag0 = oc.querySelector('.oc__tag')!, peso = { disponible: 0, reservada: 1, vendida: 2 } as const;
    const ms = (p.ocasion as (Ocasion & { id: string })[]).toSorted((a, b) => peso[a.estado] - peso[b.estado]); (oc.closest('section') as HTMLElement).hidden = !ms.length;
    oc.replaceChildren(...ms.map((o) => {
      const ej = motos.find((x) => x.ejemplo && x.slug === o.id), l = m.cloneNode(true) as HTMLElement, a = l.querySelector('a')!, f = l.querySelector('.oc__foto')!; l.className = `oc oc--${o.estado}`;
      if (ej) a.href = es ? `/venta/${ej.slug}/` : `/ca/venda/${ej.slug}/`; else a.removeAttribute('href');
      const src = o.fotos[0] && foto(o.fotos[0] as unknown as string); let im: HTMLElement = hueco.cloneNode(true) as HTMLElement; if (src) { im = como(hueco, 'img'); im.className = 'foto'; (im as HTMLImageElement).src = src; (im as HTMLImageElement).alt = o.nombre; }
      const et = [ej && (es ? 'Ejemplo' : 'Exemple'), o.estado !== 'disponible' && (ej ? estadoTxt(o, lang).toLowerCase() : estadoTxt(o, lang))].filter(Boolean).join(', '); f.replaceChildren(im); if (et) { const s = tag0.cloneNode() as HTMLElement; s.textContent = et; f.append(s); }
      l.querySelector('h3')!.textContent = o.nombre.replace(' (ejemplo)', ''); l.querySelector('.oc__precio')!.textContent = o.precio != null ? euros(o.precio, lang) : es ? 'Preguntar precio' : 'Preguntar preu';
      const da = l.querySelector('.oc__datos')!; da.replaceChildren(...datosMoto({ ...o, cc: o.cc ?? ej?.cc ?? null }, lang).map((x) => como(da, 'span', x))); return l;
    }));
    if (ms.some((o) => !motos.some((x) => x.slug === o.id))) { const e = uno('.ocas__cab .entradilla'); if (e) e.textContent = texto('ocasionTexto', lang); }
  }
  const ga = uno('.gale'), pl = uno('.gale__plano'), fs = (p.galeria as string[]).map(foto).filter(Boolean);
  if (ga && pl) { ga.hidden = !fs.length; const m = pl.querySelector('.foto')!; pl.replaceChildren(...fs.map((s) => { const i = como(m, 'img') as HTMLImageElement; i.className = 'foto'; i.src = s; i.alt = ''; return i; })); }

  const barra = uno('#prueba'); if (barra) { barra.hidden = false; barra.querySelector('button')!.addEventListener('click', () => { Object.keys(localStorage).filter((k) => /^cuadrado-(gestor|prueba|foto)/.test(k)).forEach((k) => localStorage.removeItem(k)); location.reload(); }); }
}
