// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Cambia SITE por el dominio definitivo antes de publicar (canonical, hreflang y sitemap lo usan).
const SITE = 'https://www.motoscuadrado.es';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', ca: 'ca-ES' } },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
