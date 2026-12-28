// Compila el gestor de prueba en public/gestor/: el panel de verdad, con los datos en el navegador de cada persona y sin contraseña.
// Uso: npm run gestor. Hay que repetirlo si cambia algo de studio/ o si cambian los datos de partida (npm run carga). El resultado se sube a GitHub para no compilar el panel en cada publicación.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const raiz = path.resolve('.'), fin = path.join(raiz, 'public/gestor'), tmp = path.join(raiz, 'studio/.sanity/gestor');
fs.rmSync(tmp, { recursive: true, force: true });
const r = spawnSync(process.execPath, ['node_modules/sanity/bin/sanity', 'build', tmp, '-y', '--no-source-maps'], { cwd: 'studio', stdio: 'inherit', env: { ...process.env, SANITY_STUDIO_DEMO: '1', SANITY_STUDIO_PRUEBA: '1', SANITY_STUDIO_BASEPATH: '/gestor' } });
if (r.status) process.exit(r.status);
const { build } = await import(pathToFileURL(createRequire(path.join(raiz, 'studio/package.json')).resolve('vite')).href);
await build({ configFile: false, root: path.join(raiz, 'studio'), logLevel: 'warn', publicDir: false, build: { outDir: path.join(tmp, 'nube'), emptyOutDir: true, lib: { entry: path.join(raiz, 'studio/demo/navegador.mjs'), formats: ['iife'], name: 'cuadradoNube', fileName: () => 'nube.js' } } });
const { createHash } = await import('node:crypto'), js = fs.readFileSync(path.join(tmp, 'nube/nube.js')), nom = `nube-${createHash('sha1').update(js).digest('hex').slice(0, 8)}.js`;
fs.writeFileSync(path.join(tmp, 'static', nom), js); fs.rmSync(path.join(tmp, 'nube'), { recursive: true });
let html = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');
html = html.replace(/<link rel="(preconnect|dns-prefetch)"[^>]*>/g, '').replace('<html lang="en">', '<html lang="es">').replace(/<title>.*?<\/title>/, '<title>Gestor de prueba | Motos Cuadrado</title>').replace(/<script[^>]*sanity-cdn\.com[^>]*><\/script>/g, '').replace(/href="\/static\//g, 'href="/gestor/static/').replace('<head>', `<head><script src="/gestor/static/${nom}"></script>`);
if (!html.includes(nom)) throw new Error('No se ha podido poner la nube de prueba en index.html');
fs.writeFileSync(path.join(tmp, 'index.html'), html);
for (const f of fs.readdirSync(path.join(tmp, 'static'))) if (/\.(create-schema|create-tools)\.json$|create-manifest|\.map$/.test(f)) fs.rmSync(path.join(tmp, 'static', f));
fs.rmSync(fin, { recursive: true, force: true }); fs.cpSync(tmp, fin, { recursive: true }); fs.rmSync(tmp, { recursive: true });
console.log('· Gestor de prueba en public/gestor/');
