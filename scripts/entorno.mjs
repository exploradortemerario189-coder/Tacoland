import { readFileSync, existsSync } from 'node:fs';
import postgres from 'postgres';
export function cargarEntorno() {
  if (!existsSync('.env.local')) return;
  for (const l of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
}
export function conectar() {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes('TU_CLAVE')) { console.error('✗ Falta DATABASE_URL en .env.local (mira docs/DESPLIEGUE.md).'); process.exit(1); }
  return postgres(url, { prepare: false, max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : 'require', onnotice() {} });
}
