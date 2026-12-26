interface Moto { estado: string; moto: string; mensaje?: string; actualizada?: string; presupuesto?: { importe: number; detalle?: string; estado: 'pendiente' | 'aceptado' | 'hablar' } }
document.querySelectorAll<HTMLElement>('[data-mimoto]').forEach((s) => {
  const C = JSON.parse(s.dataset.cfg!), T = C.T, q = <E extends HTMLElement>(x: string) => s.querySelector<E>(`[data-${x}]`)!;
  const form = s.querySelector('form')!, cod = form.elements.namedItem('codigo') as HTMLInputElement, tel = form.elements.namedItem('tel4') as HTMLInputElement, boton = form.querySelector('button')!, rot = boton.querySelector('span')!;
  const pon = (e: HTMLElement, t = '') => { e.textContent = t; e.hidden = !t; };
  const avisa = (t: string, conTel = true) => { q('aviso').replaceChildren(t); if (t && conTel) q('aviso').append(' ', q<HTMLTemplateElement>('tel').content.cloneNode(true), '.'); };
  const pide = async (ruta: string, extra = {}) => {
    const r = await fetch(ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: cod.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), tel4: tel.value, ...extra }) });
    return { estado: r.status, datos: r.ok ? await r.json() : null };
  };
  const PASO: Record<string, number> = { nueva: 0, citada: 0, taller: 1, pieza: 1, lista: 2, entregada: 3 };
  function pinta(m: Moto) {
    const n = PASO[m.estado] ?? -1, [h, p] = T.est[m.estado] ?? T.est.taller, pre = m.presupuesto;
    s.querySelectorAll('.mim__pasos li').forEach((li, i) => { li.classList.toggle('hecho', i < n || (i === n && n >= 2)); li.classList.toggle('ahora', i === n && n < 2); i === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    pon(q('moto'), m.moto); q('h').textContent = h; q('p').textContent = p; pon(q('msj'), m.mensaje);
    q('pre').hidden = !pre;
    if (pre) {
      q('imp').textContent = pre.importe.toLocaleString(C.lang === 'es' ? 'es-ES' : 'ca-ES', { style: 'currency', currency: 'EUR' }); pon(q('det'), pre.detalle);
      q('pide').hidden = pre.estado !== 'pendiente'; q('hecho').textContent = pre.estado === 'aceptado' ? T.si : pre.estado === 'hablar' ? T.hablar : '';
    }
    q('hora').hidden = m.estado !== 'lista'; const o = s.querySelector<HTMLElement>('[data-opi]'); if (o) o.hidden = m.estado !== 'entregada';
    pon(q('act'), m.actualizada ? `${T.act}: ${new Date(m.actualizada).toLocaleString(C.lang === 'es' ? 'es-ES' : 'ca-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}` : '');
    q('res').hidden = false;
  }
  const ejemplo: Moto = { estado: 'taller', moto: T.ej.moto, mensaje: T.ej.mensaje, presupuesto: { importe: 148.5, detalle: T.ej.detalle, estado: 'pendiente' } };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); avisa('');
    if (C.demo) { pinta(ejemplo); q('res').focus(); return; }
    if (cod.value.replace(/[^A-Za-z0-9]/g, '').length !== 6 || !/^\d{4}$/.test(tel.value)) { avisa(T.falta, false); (/^\d{4}$/.test(tel.value) ? cod : tel).focus(); return; }
    boton.disabled = true; rot.textContent = T.buscando; q('res').hidden = true;
    try {
      const r = await pide('/api/moto');
      if (r.datos) { pinta(r.datos); q('res').focus(); } else avisa(r.estado === 404 ? T.nada : r.estado === 429 ? T.muchas : T.falla);
    } catch { avisa(T.falla); }
    boton.disabled = false; rot.textContent = T.ver;
  });
  q('pide').addEventListener('click', async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-acepta]'); if (!b) return;
    const acepta = b.dataset.acepta === '1';
    if (C.demo) return pinta({ ...ejemplo, presupuesto: { ...ejemplo.presupuesto!, estado: acepta ? 'aceptado' : 'hablar' } });
    const bs = q('pide').querySelectorAll('button'); bs.forEach((x) => (x.disabled = true));
    try { const r = await pide('/api/presupuesto', { acepta }); if (r.datos) pinta(r.datos); else avisa(T.falla); } catch { avisa(T.falla); }
    bs.forEach((x) => (x.disabled = false));
  });
  // El enlace que manda el taller lleva el código detrás de la almohadilla: así no viaja al servidor ni queda en registros.
  const h = decodeURIComponent(location.hash.slice(1)).toUpperCase();
  if (!C.demo && /^[A-Z0-9]{6}$/.test(h)) { cod.value = h; tel.focus(); }
});
