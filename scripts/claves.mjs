// Crea .env.local (si falta) y completa los secretos vacíos. Nunca reemplaza uno existente.
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
let t = readFileSync(existsSync('.env.local') ? '.env.local' : '.env.example', 'utf8');
const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
const clave = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => abc[randomInt(abc.length)]).join('')).join('-');
const poner = (k, v) => { t = t.replace(new RegExp(`^${k}=[ \\t]*$`, 'm'), `${k}=${v}`); };
poner('PIN_PEPPER', randomBytes(32).toString('hex'));
poner('ADMIN_CLAVE', clave);
writeFileSync('.env.local', t, { mode: 0o600 });
console.log('✓ .env.local listo. Ahí están tu usuario y contraseña del panel (ADMIN_USUARIO y ADMIN_CLAVE).');
