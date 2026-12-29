import { bd } from '@/lib/bd';
import { cuerpo, idSesion, json, ruta } from '@/lib/http';
import { estadoDe } from '@/lib/estado';
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req);
  await bd()`select tacoland.avanzar(${id}, ${String(b.desde ?? '')})`;
  return json(await estadoDe(id));
});
