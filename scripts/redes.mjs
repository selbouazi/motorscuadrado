// Las redes del taller. Se puede escribir @usuario, el usuario a secas o pegar el enlace. Lo usan el panel (para avisar) y scripts/cms.mjs.
export const REDES = [
  { id: 'instagram', nombre: 'Instagram', sitio: /(^|\.)instagram\.com$/, base: 'https://www.instagram.com/' },
  { id: 'facebook', nombre: 'Facebook', sitio: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/, base: 'https://www.facebook.com/' },
  { id: 'tiktok', nombre: 'TikTok', sitio: /(^|\.)tiktok\.com$/, base: 'https://www.tiktok.com/@' },
  { id: 'youtube', nombre: 'YouTube', sitio: /(^|\.)(youtube\.com|youtu\.be)$/, base: 'https://www.youtube.com/@' },
];
/** Enlace bueno, '' si está vacío o null si no se entiende. */
export function enlaceRed(id, v) {
  const t = String(v ?? '').trim(), r = REDES.find((x) => x.id === id);
  if (!t) return '';
  if (/^@?[\w.-]{2,60}$/.test(t) && !/\.(com|me|be|es|cat)$/i.test(t)) return r.base + t.replace(/^@/, '');
  try { const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); if (!r.sitio.test(u.hostname) || u.pathname.length < 2) return null; u.protocol = 'https:'; u.searchParams.delete('igsh'); u.searchParams.delete('igshid'); return u.href; } catch { return null; }
}
