// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import negocio from './src/data/negocio.json' with { type: 'json' };
import { existsSync, readFileSync, rmSync } from 'node:fs';

// Dominio definitivo. Lo usan canonical, hreflang, sitemap y la imagen que sale al compartir el enlace.
const DOMINIO = 'https://www.motoscuadrado.es';

// Mientras es propuesta se usa la dirección donde esté subida (la de venta/datos.json o la que da el alojamiento):
// si no, al pasar el enlace por WhatsApp no saldría la imagen.
const { CF_PAGES_URL, NETLIFY, URL: NETLIFY_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;
// venta/ no está en GitHub: solo existe en el ordenador donde se hizo la web.
const datos = new URL('./venta/datos.json', import.meta.url);
const hoja = existsSync(datos) ? JSON.parse(readFileSync(datos, 'utf8')) : {};
const provisional = hoja.url || (VERCEL_PROJECT_PRODUCTION_URL && `https://${VERCEL_PROJECT_PRODUCTION_URL}`) || (NETLIFY && NETLIFY_URL) || CF_PAGES_URL;
const SITE = negocio.publicado || !provisional ? DOMINIO : new URL(provisional).origin;

// Mejor que la compilación se pare a que la web salga con un formulario que no llega a nadie.
if (negocio.publicado && process.argv.includes('build')) {
  const falta = [
    !negocio.citasEnPanel && !negocio.formulario.web3formsAccessKey && !negocio.whatsapp && 'a dónde llegan las citas ("citasEnPanel", "web3formsAccessKey" o "whatsapp")',
    !negocio.fachadaConPermiso && 'el permiso del taller para la foto de la fachada, public/img/taller/ ("fachadaConPermiso")',
    /PENDIENTE/.test(JSON.stringify(negocio.legal)) && 'los datos del aviso legal ("legal")',
  ].filter(Boolean);
  if (falta.length) throw new Error(`Para publicar falta rellenar en src/data/negocio.json ${falta.join(' y ')}.`);
}

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
  integrations: [
    // El gestor de prueba (public/gestor/) solo va con la propuesta.
    { name: 'sin-gestor-de-prueba', hooks: { 'astro:build:done': ({ dir }) => { if (negocio.publicado) rmSync(new URL('gestor/', dir), { recursive: true, force: true }); } } },
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', ca: 'ca-ES' } },
      filter: (url) => !/\/(propuesta|proposta|guia|mi-moto|la-meva-moto|ejemplo-[a-z0-9-]+)\//.test(url),
    }),
  ],
});
