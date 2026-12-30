import { bd } from '@/lib/bd';
import { cuerpo, idSesion, json, ruta } from '@/lib/http';
import { estadoDe } from '@/lib/estado';
export const dynamic = 'force-dynamic';
export const GET = ruta(async () => {
  const id = await idSesion();
  return json(await bd()`select numero, ocupada and not tacoland.es_prueba(${id}) as ocupada from public.disponibilidad_habitaciones order by numero`);
});
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req);
  await bd()`select tacoland.confirmar_habitacion(${id}, ${Number.isInteger(b.numero) ? b.numero : null})`;
  return json(await estadoDe(id));
});
