import { cookies } from 'next/headers';
import { bd } from '@/lib/bd';
import { COOKIE, json, ponerCookie, ruta } from '@/lib/http';
import { huella } from '@/lib/cripto.mjs';
export const POST = ruta(async () => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (t) await bd()`delete from tacoland.sesiones where token_hash = ${huella(t)}`;
  await ponerCookie(COOKIE, '', 0);
  return json({ ok: true });
});
