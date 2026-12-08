// Falla el build si una ruta de la app no está cubierta por el .htaccess (daría 404 real).
import { readFileSync } from 'fs';
const root = new URL('..', import.meta.url);
const router = readFileSync(new URL('src/app/router.tsx', root), 'utf8');
const ht = readFileSync(new URL('public/.htaccess', root), 'utf8');
const m = ht.match(/RewriteRule \^\(([^)]*)\)\(\/\.\*\)\?\$ \/index\.html/);
if (!m) { console.error('check-htaccess: no se encontró la lista de rutas en public/.htaccess'); process.exit(1); }
const allowed = new Set(m[1].split('|'));
const first = [...router.matchAll(/<Route[^>]*\spath="\/([^/":*"]+)/g)].map((x) => x[1]);
const missing = [...new Set(first)].filter((s) => !allowed.has(s));
if (missing.length) { console.error(`check-htaccess: faltan en public/.htaccess: ${missing.join(', ')}`); process.exit(1); }
console.log('check-htaccess: ok');
