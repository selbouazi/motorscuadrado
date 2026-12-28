import { buildLegacyTheme, defineConfig } from 'sanity'
import { route } from 'sanity/router'
import { structureTool } from 'sanity/structure'
import { esESLocale } from '@sanity/locale-es-es'
import { WrenchIcon } from '@sanity/icons/Wrench'
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe'
import proyecto from './proyecto.json'
import { UNICOS, estructura } from './estructura'
import { schemaTypes } from './schemas'
import { TALLER } from './tablero/activo'
import { Tablero } from './tablero/Tablero'
import { Barra, Logo, Marco, Menu } from './aspecto/Marco'
import { MiWeb } from './aspecto/MiWeb'

// `prueba`: el gestor de /gestor/, con los datos en el navegador de cada persona (demo/navegador.mjs).
const demo = !!process.env.SANITY_STUDIO_DEMO, prueba = !!process.env.SANITY_STUDIO_PRUEBA
// Las pantallas fijas no se crean: ya están. Las fichas de motos solo nacen en el tablero o en la web,
// que les ponen un identificador privado («entrada.…»); creadas de otra forma, sus datos serían públicos.
const FIJOS = new Set<string>(UNICOS), SIN_NUEVO = new Set<string>([...FIJOS, 'entrada'])
const ACCIONES = new Set(['publish', 'discardChanges', 'restore'])

// Los colores de la web (src/styles/global.css). El resto del aspecto está en aspecto/estilo.ts.
const theme = buildLegacyTheme({
  '--font-family-base': "'Golos Text', system-ui, sans-serif", '--black': '#1c1b1e', '--white': '#ffffff', '--gray': '#6b686e', '--gray-base': '#6b686e', '--component-bg': '#ffffff', '--component-text-color': '#1c1b1e',
  '--brand-primary': '#cf1f2a', '--focus-color': '#1c1b1e', '--default-button-color': '#6b686e', '--default-button-primary-color': '#cf1f2a', '--default-button-success-color': '#cf1f2a', '--default-button-warning-color': '#f5b41d', '--default-button-danger-color': '#a51620',
  '--state-info-color': '#cf1f2a', '--state-success-color': '#1c6b43', '--state-warning-color': '#f5b41d', '--state-danger-color': '#a51620', '--main-navigation-color': '#cf1f2a', '--main-navigation-color--inverted': '#f4f3f1',
})

export default defineConfig({
  name: 'cuadrado',
  title: prueba ? 'Motos Cuadrado · Prueba' : demo ? 'Motos Cuadrado · Demostración' : 'Motos Cuadrado',
  icon: () => <Logo />,
  theme,
  studio: { components: { layout: Marco, navbar: Barra, toolMenu: Menu } },
  projectId: demo ? 'demo' : proyecto.projectId || 'falta-id',
  dataset: proyecto.dataset,
  ...(demo && { apiHost: prueba ? 'https://gestor.invalid' : 'http://localhost:3334' }),
  tools: (t) => [...(TALLER ? [{ name: 'taller', title: 'Taller', icon: WrenchIcon, component: Tablero }] : []), { name: 'mi-web', title: 'Mi web', icon: EarthGlobeIcon, component: MiWeb, router: route.create('/', [route.create('/:ver', [route.create('/:id')])]) }, ...t],
  // Los formularios de Sanity solo hacen falta para las fichas del tablero.
  plugins: [...(TALLER ? [structureTool({ name: 'web', title: 'Formularios', icon: EarthGlobeIcon, structure: estructura })] : []), esESLocale()],
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  announcements: { enabled: false },
  schema: { types: schemaTypes, templates: (t) => t.filter(({ schemaType }) => !SIN_NUEVO.has(schemaType)) },
  document: {
    comments: { enabled: false },
    actions: (a, { schemaType }) => (schemaType === 'entrada' ? a.filter(({ action }) => action === 'delete') : FIJOS.has(schemaType) ? a.filter(({ action }) => action && ACCIONES.has(action)) : a),
    newDocumentOptions: (o) => o.filter(({ templateId }) => !SIN_NUEVO.has(templateId)),
  },
})
