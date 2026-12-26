import { defineCliConfig } from 'sanity/cli'
import proyecto from './proyecto.json'

const demo = !!process.env.SANITY_STUDIO_DEMO
export default defineCliConfig({
  api: { projectId: demo ? 'demo' : proyecto.projectId || 'falta-id', dataset: proyecto.dataset },
  // El panel se publica en https://<studioHost>.sanity.studio
  studioHost: proyecto.studioHost || undefined,
  server: { port: demo ? 3335 : 3336 },
  vite: (config) => ({ ...config, server: { ...config.server, fs: { ...config.server?.fs, allow: ['..'] } } }),
})
