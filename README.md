# Web de Motos Cuadrado

Web estática de Motos Cuadrado, taller y tienda de motos en Cunit. Hecha con [Astro](https://astro.build) y Tailwind CSS; genera HTML puro, sin servidor.

## Páginas

| Castellano | Català |
|---|---|
| `/` Inicio | `/ca/` |
| `/taller/` Servicios + formulario de cita | `/ca/taller/` |
| `/venta/` Gamas, marcas y «¿qué carnet necesito?» | `/ca/venda/` |
| `/contacto/` Dirección, horario, mapa | `/ca/contacte/` |
| `/aviso-legal/`, `/privacidad/`, `/cookies/` | `/ca/avis-legal/`, `/ca/privacitat/`, `/ca/galetes/` |

También se generan `sitemap-index.xml` y `robots.txt`.

## Editar datos sin programar

Todo lo que cambia a menudo está en **`src/data/negocio.json`**:

- `horario`: tramos de cada día, en 24 h. Un día vacío (`[]`) es día cerrado.
- `cierres`: vacaciones y festivos (`desde`, `hasta` opcional, `motivo` en castellano y catalán). El indicador «Abierto ahora / Cerrado» de la cabecera los tiene en cuenta.
- `whatsapp`: número con prefijo, sin `+` ni espacios (p. ej. `34600111222`). Vacío = no se muestran botones de WhatsApp.
- `formulario.web3formsAccessKey`: clave de [Web3Forms](https://web3forms.com), gratuita, creada con el correo del taller. Las citas llegan a ese correo. **Sin clave el formulario muestra un error y pide llamar.**
- `analitica.plausibleDominio`: dominio en [Plausible](https://plausible.io). Vacío = sin analítica ni banner.
- `legal`: titular, CIF y domicilio para el aviso legal y la política de privacidad.
- `marcas`, `concesionarioOficialKymco`, `valoracion`, `redes`.

Después de editar, vuelve a publicar (ver abajo).

## Desarrollo

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:4321.

## Publicar

```powershell
npm run build
```

Sube la carpeta `dist/` a cualquier alojamiento estático con HTTPS (Cloudflare Pages, Netlify o GitHub Pages). En Cloudflare Pages o Netlify basta con conectar este repositorio: comando de compilación `npm run build`, carpeta de salida `dist`. Cada cambio en `main` se publica solo.

Antes de publicar, cambia `SITE` en `astro.config.mjs` por el dominio definitivo.

## Pendiente de confirmar con el cliente

Estos datos salen de directorios públicos y hay que validarlos:

- Número de WhatsApp y correo de contacto (ahora vacíos).
- Razón social, CIF y domicilio legal (ahora `[PENDIENTE]` en las páginas legales).
- Si es concesionario oficial de KYMCO y qué otras marcas vende y repara.
- Numeración exacta del local (187-193 o 177-185) y horario definitivo (martes y jueves).
- Servicios de taller y tarifas; si ofrecen financiación o preparación de ITV.
- Dominio, logotipo, colores y fotos reales del local, del equipo y de las motos.
- Número actual de reseñas en Google (`valoracion.numero`).

## Fase siguiente (prioridad media)

Catálogo de motos en stock con ficha y botón «Me interesa» (el formulario ya admite prellenado con `?modelo=...`), página de accesorios, reseñas reales con permiso y página «Nosotros».
