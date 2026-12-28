# Web de Motos Cuadrado

Web de Motos Cuadrado, taller y tienda de motos en Cunit. Hecha con [Astro](https://astro.build) y CSS a mano; genera HTML puro. En castellano y catalán. Lleva un **panel de [Sanity](https://www.sanity.io)** (`studio/`) para que el taller gestione la web y las motos que entran, y un servidor pequeño (`worker/`) que solo atiende las citas y los presupuestos.

Ahora mismo es una **propuesta**: no la indexa Google, lo dice el pie y existe una página para el dueño, `/propuesta/`. Las carpetas `docs/` y `venta/` no se suben a GitHub.

## Páginas

| Castellano | Català | Qué hay |
|---|---|---|
| `/` | `/ca/` | La mesa de piezas, trabajos, antes y después, KYMCO por carné, opiniones, cita y horario |
| `/taller/` | `/ca/taller/` | 12 trabajos con síntomas para marcar, cuándo toca la ITV y la cita |
| `/venta/` | `/ca/venda/` | Gama KYMCO, motos de ocasión, garantía y equipamiento |
| `/venta/<moto>/` | `/ca/venda/<moto>/` | Una página por cada moto de ocasión |
| `/guia/` | `/ca/guia/` | Guía del gestor de prueba. Al publicar no sale |
| `/gestor/` | | Gestor de prueba, sin contraseña: los cambios se quedan en el navegador de cada uno (`npm run gestor`). Al publicar no sale |
| `/mi-moto/` | `/ca/la-meva-moto/` | El cliente ve cómo va su moto y acepta el presupuesto. Sin panel, es una demostración, y al publicar no sale |
| `/contacto/` | `/ca/contacte/` | Horario, dirección, mapa y cita |
| `/aviso-legal/`, `/privacidad/`, `/cookies/` | `/ca/avis-legal/`, `/ca/privacitat/`, `/ca/galetes/` | Legales |
| `/propuesta/` | `/ca/proposta/` | Para el dueño. Desaparece al publicar |

## El panel

Qué se puede hacer, cómo conectarlo y qué pasa con los datos de los clientes: [studio/LEEME.md](studio/LEEME.md). Para enseñarlo ya, sin cuenta ni internet:

```powershell
npm run panel:demo
```

Abre http://localhost:3335.

**El panel ya está conectado.** Horario, vacaciones, aviso, motos de ocasión, fotos, redes, teléfono y dirección se cambian allí: al compilar se sobrescribe lo que haya de eso en `src/data/`. Todo lo demás se cambia en los archivos.

## Cambiar datos sin panel

Lo que cambia a menudo está en **`src/data/negocio.json`**:

- `publicado`: ponlo en `true` cuando el taller la compre. Quita los avisos de propuesta y deja que Google la indexe.
- `propuesta`: tu nombre y tu teléfono, para que salgan al final de `/propuesta/`. Vacío = no salen.
- `horario`: tramos de cada día, en 24 h. Un día vacío (`[]`) es día cerrado.
- `cierres`: vacaciones y festivos. El "Abierto hasta las…" los tiene en cuenta.
- `whatsapp`: número con prefijo, sin `+` ni espacios (`34600111222`). Vacío = no salen botones de WhatsApp.
- `formulario.web3formsAccessKey`: clave gratuita de [Web3Forms](https://web3forms.com) creada con el correo del taller. Las citas llegan ahí.
- `citasEnPanel`: en `true`, las citas van al tablero del taller. Necesita el servidor.
- `aviso`: una frase arriba de la web, con fechas.
- `valoracion`: nota de Google y cuántas opiniones hay de cada estrella (`reparto` tiene que sumar `numero`).
- `marcas`, `servicioOficial`, `legal`, `redes`, `analitica`.

**A dónde van las citas:** con `citasEnPanel`, al panel. Con clave de Web3Forms, al correo. Sin clave pero con WhatsApp, se abre WhatsApp con el mensaje escrito. Sin ninguna de las dos, la web enseña el mensaje que llegaría y avisa de que no se ha enviado.

Los trabajos del taller y sus síntomas están en `src/data/servicios.json`; los modelos, en `kymco.json`; las motos de ocasión, en `ocasion.json`; las frases, en `textos.json`.

## Desarrollo

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:4321.

```powershell
npm run pruebas
```

Comprueba el panel y el servidor sin cuenta de Sanity.

## Publicar

```powershell
npm run build
```

Sin panel, sube `dist/` a cualquier alojamiento estático con HTTPS (comando `npm run build`, carpeta `dist`). Con citas en el panel hace falta Cloudflare Workers, ya configurado en `wrangler.jsonc`: los pasos están en [studio/LEEME.md](studio/LEEME.md).

- **Para enseñarla:** pon en `venta/datos.json` la dirección donde la vayas a subir y compila. Así sale la imagen al pasar el enlace por WhatsApp. En Vercel, Netlify y Cloudflare Pages se coge sola si compilan ellos.
- **Cuando la compren:** cambia `DOMINIO` en `astro.config.mjs` por el dominio definitivo y pon `"publicado": true`. Si falta a dónde mandar las citas o los datos del aviso legal, la compilación se para y lo dice.

Para enseñarla sirve cualquier alojamiento. Para la web definitiva no uses el plan gratuito de Vercel: sus [condiciones](https://vercel.com/legal/terms) lo limitan a uso no comercial. Cloudflare Pages tiene [plan gratuito](https://developers.cloudflare.com/pages/platform/limits/) con dominio propio.

## Hoja para dejar en el taller

Con la dirección ya puesta en `venta/datos.json`, ejecuta:

```powershell
npm run hoja
```

Genera `venta/hoja-motos-cuadrado.pdf` (A4, con QR) y su `.png`. En la misma carpeta está `recorrido-movil.mp4`, un vídeo vertical de 33 segundos para mandar por WhatsApp.

## Imágenes

Todas las piezas son modelos 3D propios hechos por código en Blender (`blender/`). Solo hace falta volver a generarlas si cambias una pieza:

```powershell
npm run imagenes
```

`npm run iconos` rehace el favicon, el logotipo y la imagen que sale al compartir el enlace.

## Letra

[Anybody](https://fonts.google.com/specimen/Anybody) (rótulos) y [Golos Text](https://fonts.google.com/specimen/Golos+Text), las dos con licencia OFL y recortadas en `public/fuentes/`. Los titulares en bloque se miden al compilar (`src/lib/cuadra.ts`): cada línea lleva el tamaño y la anchura de letra que hace falta para que todas midan lo mismo.
