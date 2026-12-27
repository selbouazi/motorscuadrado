# Panel de Motos Cuadrado

Lo abre el taller desde el móvil o el ordenador, en español, y tiene los colores, las letras y las piezas de la web. Son dos pantallas: arriba en el ordenador, abajo en el móvil.

**Taller**: las motos que están entrando y saliendo. Se guarda solo.

| Columna | Qué se hace |
|---|---|
| Por llamar | Llegan las citas pedidas en la web, con la avería y cuándo le va bien al cliente |
| Con cita, En el taller, Para recoger, Entregadas | Se pasa la ficha con un botón o arrastrándola |
| En cada ficha | Llamar, WhatsApp con el mensaje ya escrito (en castellano o catalán) y presupuesto |

El cliente ve el paso, el mensaje y el presupuesto en `/mi-moto/` con su código y las 4 últimas cifras de su teléfono, y puede aceptar el presupuesto.

**Mi web**: lo que sale en la página. Se toca una pieza de la mesa para cambiar ese trabajo y su precio, o un cuadro para lo demás. Los cuadros enseñan lo que hay ahora y ponen «Sin publicar» si queda algo a medias. Nada cambia hasta pulsar *Publicar*.

| Dónde se toca | Qué se cambia |
|---|---|
| Motos de ocasión | Fotos, precio, kilómetros, estado. Cada una tiene su página |
| Horario, festivos y vacaciones | Horas de cada día y cierres |
| Aviso arriba de la web | Una frase con fecha de inicio y de fin |
| Una pieza (Trabajos y precios) | Qué hacéis, síntomas, precio desde, plazo; esconder los que no hacéis |
| Gama KYMCO | Modelos, precio desde, esconder o añadir |
| Opiniones de Google | Nota, cuántas de cada estrella y el enlace para pedir más |
| Titulares y frases | Los textos de cada parte, en castellano y catalán |
| Redes | Instagram, Facebook, TikTok y YouTube: el @usuario o el enlace |
| Qué sale en la web | Quitar o poner partes enteras: ITV, opiniones, KYMCO por carné… |
| Fotos del taller, Teléfono, dirección y datos legales | Lo que dice su nombre. Al cambiar la dirección cambian también el rótulo y el mapa |

No está en el panel: el diseño, los titulares grandes de arriba de cada página (van encajados letra a letra), las piezas 3D y las páginas legales (salvo los datos del titular).

## Enseñarlo sin cuenta

En `studio/`, `npm run demo` y abrir http://localhost:3335. Es el panel de verdad con motos y clientes inventados. No usa internet ni guarda nada: al cerrarlo se olvida.

## Privacidad

- El proyecto gratuito de Sanity es público: cualquiera puede leer lo que se publica en la web. **Las fichas de clientes no**, porque su identificador lleva un punto (`entrada.…`) y [Sanity solo enseña esos documentos con clave](https://www.sanity.io/docs/content-lake/ids). Por eso las fichas solo se crean desde el tablero o la web. No hay que crearlas de otra forma.
- Las fotos sí son públicas siempre. No hay fotos en las fichas de clientes; no añadirlas.
- El tablero avisa cuando hay fichas cerradas hace más de un año y las borra con un botón.

## Puesta en marcha (una vez)

Los pasos 1 a 5 están hechos el 26/12/2026: proyecto «Motos Cuadrado», `yeh4611n`. Faltan del 6 al 10.

1. **Entrar:** en `studio/`, `npm install` y `npx sanity login`.
2. **Crear el proyecto** y copiar su ID en `proyecto.json`:
   `npx sanity projects create "Motos Cuadrado" --dataset=production --dataset-visibility=public`
3. **Cargar lo que ya tiene la web:** en la raíz, `npm run carga`; en `studio/`, `npm run cargar`. No pisa lo que ya haya.
4. **Probarlo:** en `studio/`, `npm run dev` y abrir http://localhost:3336. Para verlo en la web local, `npm run cms` en la raíz. Ese puerto ya tiene permiso (`npx sanity cors add http://localhost:3336 --credentials`).
5. **Publicar el panel:** `npm run deploy` en `studio/`. Está en https://motos-cuadrado.sanity.studio. Hay que repetirlo cada vez que se cambie algo de `studio/`.
6. **Publicar la web con su servidor en Cloudflare:** Workers, conectar el repositorio; compilar con `npm run build` y publicar con `npx wrangler deploy` (la configuración está en `wrangler.jsonc`).
7. **Dar permiso al servidor:** en sanity.io/manage → *API* → *Tokens*, crear uno de tipo *Editor*. En Cloudflare, guardarlo como secreto con el nombre `SANITY_TOKEN`. No va en ningún archivo.
8. **Encender las citas:** `"citasEnPanel": true` en `src/data/negocio.json` y la dirección de la web en `webUrl`, en `proyecto.json` (para los enlaces de WhatsApp). Volver a publicar web y panel.
9. **Invitar al taller:** sanity.io/manage → proyecto → *Members*.
10. **La web se actualiza sola (hecho en Vercel, 27/12/2026):** al publicar algo de «Mi web», el webhook «Actualizar la web» de Sanity avisa al *deploy hook* «Panel de Sanity» de Vercel y la web se vuelve a compilar. Las fichas de clientes no avisan. Para ver si llegó: `npx sanity hooks logs`. Quien tenga el enlace puede recompilar la web, así que no va en ningún archivo. **Al pasar a Cloudflare** hay que crear allí otro *deploy hook* y cambiar la dirección en sanity.io/manage → *API* → *Webhooks*. Si se añade un tipo nuevo a «Mi web», hay que sumarlo al filtro.

## Cómo funciona por dentro

El aspecto está en `aspecto/`: `estilo.ts` (colores y letras, los de `src/styles/global.css`), `Marco.tsx` (barras) y `MiWeb.tsx` (la portada). La mesa sale de los mismos archivos que la web (`src/data/mesa.json` y `public/img/mesa/`). Si se cambia un color en la web, hay que cambiarlo también en `estilo.ts` y en el tema de `sanity.config.tsx`. Tras actualizar Sanity, mirar la demo: algunos retoques dependen de nombres internos suyos y podrían perderse, sin que el panel deje de funcionar.

Al compilar, `scripts/cms.mjs` lee lo publicado y escribe `src/data/*.json` y `public/img/cms/`. Si Sanity no responde o algo está mal rellenado, la web se queda con lo último bueno y lo dice. `worker/index.js` es lo único que se ejecuta en el servidor: guarda la cita, busca una moto por su código y apunta la respuesta al presupuesto. `npm run pruebas`, en la raíz, comprueba todo sin cuenta.
