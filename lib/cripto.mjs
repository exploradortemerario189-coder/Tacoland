// Compartido por el servidor y por los scripts privados de instalación.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const derivar = (clave, salt, pepper = process.env.PIN_PEPPER) => new Promise((ok, no) => {
  if (!pepper || pepper.length < 32) return no(new Error('Falta PIN_PEPPER'));
  const previa = createHmac('sha256', pepper).update(clave).digest();
  scrypt(previa, Buffer.from(salt, 'hex'), 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k)));
});
export async function cifrar(clave) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: (await derivar(clave, salt)).toString('hex') };
}
export async function verificar(clave, salt, hash, pepper) {
  return timingSafeEqual(await derivar(clave, salt, pepper), Buffer.from(hash, 'hex'));
}
// Solo para la cuenta de pruebas: un PIN puesto desde la base, sin conocer PIN_PEPPER. Al primer ingreso se vuelve a cifrar con el secreto.
export const PROVISIONAL = 'tacoland-cuenta-de-pruebas-provisional';
export async function cifrarProvisional(clave) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: (await derivar(clave, salt, PROVISIONAL)).toString('hex') };
}
export const nuevoToken = () => randomBytes(32).toString('base64url');
export const huella = (t) => createHash('sha256').update(t).digest('hex');
