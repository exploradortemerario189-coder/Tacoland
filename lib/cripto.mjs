// Compartido por el servidor y por los scripts privados de instalación.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const derivar = (clave, salt) => new Promise((ok, no) => {
  const pepper = process.env.PIN_PEPPER;
  if (!pepper || pepper.length < 32) return no(new Error('Falta PIN_PEPPER'));
  const previa = createHmac('sha256', pepper).update(clave).digest();
  scrypt(previa, Buffer.from(salt, 'hex'), 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k)));
});
export async function cifrar(clave) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: (await derivar(clave, salt)).toString('hex') };
}
export async function verificar(clave, salt, hash) {
  return timingSafeEqual(await derivar(clave, salt), Buffer.from(hash, 'hex'));
}
export const nuevoToken = () => randomBytes(32).toString('base64url');
export const huella = (t) => createHash('sha256').update(t).digest('hex');
