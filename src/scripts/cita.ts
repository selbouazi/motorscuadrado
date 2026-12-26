import { lee, marca, vacia } from './hoja';

document.querySelectorAll<HTMLFormElement>('[data-cita]').forEach((form) => {
  const C = JSON.parse(form.dataset.cfg!), L = C.L;
  const sec = form.closest('section')!, caja = sec.querySelector<HTMLElement>('[data-marcado]')!, lista = caja.querySelector('ul')!;
  const res = form.querySelector<HTMLElement>('[data-res]')!, boton = form.querySelector<HTMLButtonElement>('[data-enviar]')!, rotulo = boton.querySelector('span')!;
  const notas = form.elements.namedItem('notas') as HTMLTextAreaElement, moto = form.elements.namedItem('moto') as HTMLInputElement;
  const que = form.querySelector<HTMLElement>('[data-que]')!;

  form.querySelector('[data-hoy]')!.textContent = new Intl.DateTimeFormat(C.lang === 'es' ? 'es-ES' : 'ca-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(new Date());
  // Llega con el modelo puesto desde la gama KYMCO: /contacto/?moto=KYMCO%20Agility%20S%20125
  const q = new URLSearchParams(location.search).get('moto');
  if (q) { moto.value = q.slice(0, 80); notas.value = new URLSearchParams(location.search).has('ocasion') ? (C.lang === 'es' ? 'Quiero ver esta moto de ocasión.' : "Vull veure aquesta moto d'ocasió.") : C.lang === 'es' ? 'Quiero información y precio.' : 'Vull informació i preu.'; }

  const textos = () => Object.entries(lee()).filter(([id]) => C.S[id]).map(([id, is]) => [id, C.S[id][0], is.map((i) => C.S[id][1][i]).filter(Boolean)] as [string, string, string[]]);
  const enFrase = (a: string[]) => { const f = new Intl.ListFormat(C.lang).format(a.map((x) => x[0].toLowerCase() + x.slice(1))); return f[0].toUpperCase() + f.slice(1); };

  function pinta() {
    const t = textos();
    caja.hidden = !t.length;
    notas.required = !t.length;
    que.textContent = t.length ? L.mas : L.que;
    lista.replaceChildren(...t.map(([id, nombre, ss]) => {
      const li = document.createElement('li'), im = new Image(), d = document.createElement('div'), s = document.createElement('strong'), b = document.createElement('button');
      im.src = `/img/mesa/${C.foto[id]}.webp`; im.alt = ''; im.width = im.height = 72; s.textContent = nombre; d.append(s, enFrase(ss));
      b.type = 'button'; b.textContent = L.quitar; b.setAttribute('aria-label', `${L.quitar} ${nombre}`);
      b.addEventListener('click', () => { lee()[id].forEach((i) => marca(id, i, false)); (lista.querySelector('button') ?? notas).focus(); });
      li.append(im, d, b); return li;
    }));
  }
  document.addEventListener('hoja', pinta);
  addEventListener('pageshow', pinta);
  pinta();

  const mensaje = () => {
    const f = new FormData(form), v = (k: string) => String(f.get(k) ?? '').trim(), fr = f.getAll('franja').map(String), t = textos();
    return [
      L.cabecera,
      `${L.nombre}: ${v('nombre')}`,
      `${L.tel}: ${v('telefono')}`,
      `${L.moto}: ${v('moto')}`,
      ...(t.length ? [`${L.pasa}: ${t.map(([, n, ss]) => `${n} (${enFrase(ss).toLowerCase()})`).join('; ')}`] : []),
      ...(v('notas') ? [`${t.length ? L.notas : L.pasa}: ${v('notas')}`] : []),
      `${L.bien}: ${fr.length ? new Intl.ListFormat(C.lang).format(fr) : L.cualquiera}`,
    ].join('\n');
  };
  const muestra = (sel: string, texto?: string) => {
    res.replaceChildren(form.querySelector<HTMLTemplateElement>(sel)!.content.cloneNode(true));
    if (texto) res.querySelector('pre')!.textContent = texto;
    res.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.classList.add('intentado');
    if (!form.checkValidity()) {
      const mal = form.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:invalid, textarea:invalid')!;
      res.textContent = mal.name === 'telefono' && mal.value.trim() ? L.telMal : L.faltan;
      mal.focus();
      return;
    }
    if ((form.elements.namedItem('botcheck') as HTMLInputElement).checked) return;
    const texto = mensaje();
    if (C.modo === 'muestra') return muestra('[data-muestra]', texto);
    if (C.modo === 'whatsapp') { (window as any).mcEvento?.('cita'); location.href = `https://wa.me/${C.wa}?text=${encodeURIComponent(texto)}`; return; }
    boton.disabled = true; rotulo.textContent = L.enviando;
    try {
      const f = new FormData(form), v = (k: string) => String(f.get(k) ?? '').trim();
      // Al panel del taller, que devuelve el código para seguir la moto.
      const alPanel = async () => {
        const r = await fetch('/api/cita', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: v('nombre'), telefono: v('telefono'), moto: v('moto'), averias: textos().map(([, n, ss]) => `${n}: ${enFrase(ss).toLowerCase()}`), notas: v('notas'), franjas: f.getAll('franja').map(String), idioma: C.lang, privacidad: true }) });
        if (!r.ok) throw new Error(); return (await r.json()).codigo as string;
      };
      const alCorreo = async () => {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: C.clave, subject: `${L.cabecera}: ${f.get('moto')}`, from_name: 'Web Motos Cuadrado', nombre: f.get('nombre'), telefono: f.get('telefono'), message: texto }),
      });
      if (!(await r.json()).success) throw new Error();
      };
      // Con las dos vías puestas basta con que llegue por una: la cita no se pierde.
      const [panel, correo] = await Promise.allSettled([C.modo === 'panel' ? alPanel() : Promise.reject(), C.clave ? alCorreo() : Promise.reject()]);
      if (panel.status === 'rejected' && correo.status === 'rejected') throw new Error();
      form.reset(); form.classList.remove('intentado'); vacia(); muestra('[data-ok]');
      if (panel.status === 'fulfilled') { const c = res.querySelector<HTMLElement>('[data-con-codigo]')!; c.hidden = false; c.querySelector('[data-codigo]')!.textContent = panel.value; c.querySelector<HTMLAnchorElement>('[data-enlace]')!.hash = panel.value; } (window as any).mcEvento?.('cita');
    } catch { muestra('[data-error]'); }
    boton.disabled = false; rotulo.textContent = L.enviar;
  });
});
