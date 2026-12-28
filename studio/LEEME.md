# Panel de Motos Cuadrado

Lo abre el taller desde el móvil o el ordenador, en español y con los colores de la web. Es una pantalla con seis cuadros: se toca uno, se cambia y se pulsa *Publicar*. En un minuto está en la web.

| Cuadro | Qué se cambia |
|---|---|
| Horario y vacaciones | Una fila por día y los días que se cierra |
| Aviso | Una frase arriba de la web, con fecha de inicio y de fin |
| Motos de ocasión | Fotos, precio, año, kilómetros, estado y descripción |
| Redes | Instagram, Facebook, TikTok y YouTube: el @usuario o el enlace |
| Fotos del taller | Hasta 12 |
| Teléfono y dirección | También WhatsApp y correo. El rótulo de la calle y el mapa cambian solos |

**Lo demás no está a propósito**, para que sea fácil y nadie rompa el diseño. Los textos, los trabajos y sus precios, la gama KYMCO, las opiniones, las marcas, los datos legales y qué partes salen se cambian en `src/data/` y se suben a GitHub. En Sanity quedan documentos viejos de esas partes (`textos`, `secciones`, `opiniones`, `servicio-…`, `modelo-…`): la web ya no los lee.

## El tablero del taller (apagado)

Hay una segunda pantalla, «Taller», para llevar las motos que entran y salen: citas, fichas de clientes, WhatsApp ya escritos y presupuestos que se aceptan en `/mi-moto/`. Solo sale con `"citasEnPanel": true` en `src/data/negocio.json`, y necesita los pasos 6 a 8. Para verla en la demostración: `$env:SANITY_STUDIO_TALLER=1; npm run demo`.

## Enseñarlo sin cuenta

En `studio/`, `npm run demo` y abrir http://localhost:3335. Es el panel de verdad con motos inventadas. No usa internet ni guarda nada: al cerrarlo se olvida.

### El gestor de prueba, con un enlace y sin contraseña

https://motorscuadrado.vercel.app/gestor/ es este mismo panel para que el taller lo pruebe antes de decidirse. Cada persona cambia su copia, que se queda en su navegador: no llega al panel de verdad ni la ve nadie más. En ese navegador la web enseña los cambios, con una barra arriba para quitarlos (`src/scripts/prueba.ts`). La guía para el dueño está en `/guia/`.

- Se compila con `npm run gestor` (en la raíz) y se sube con el resto: `public/gestor/`. **Hay que repetirlo si cambia algo de `studio/` o los datos de partida.**
- `demo/nube.mjs` hace de Sanity; `demo/navegador.mjs` la mete en el navegador.
- Con `"publicado": true` desaparecen el gestor de prueba, la guía y la propuesta. El de verdad sigue en motos-cuadrado.sanity.studio, con cuenta.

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

El aspecto está en `aspecto/`: `estilo.ts` (colores y letras, los de `src/styles/global.css`), `Marco.tsx` (barras), `MiWeb.tsx` (los cuadros) y `Dia.tsx` (cada fila del horario). Si se cambia un color en la web, hay que cambiarlo también en `estilo.ts` y en el tema de `sanity.config.tsx`. Tras actualizar Sanity, mirar la demo: algunos retoques dependen de nombres internos suyos y podrían perderse, sin que el panel deje de funcionar.

Al compilar, `scripts/cms.mjs` lee lo publicado y escribe `src/data/*.json` y `public/img/cms/`. Si Sanity no responde o algo está mal rellenado, la web se queda con lo último bueno y lo dice. `worker/index.js` es lo único que se ejecuta en el servidor: guarda la cita, busca una moto por su código y apunta la respuesta al presupuesto. `npm run pruebas`, en la raíz, comprueba todo sin cuenta.
