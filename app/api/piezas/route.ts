import { bd } from '@/lib/bd';
import { cuerpo, idSesion, json, ruta } from '@/lib/http';
import { estadoDe } from '@/lib/estado';
export const dynamic = 'force-dynamic';
/** Solo informa qué cartas siguen sobre la mesa. Lo que hay debajo nunca se envía. */
export const GET = ruta(async () => {
  const id = await idSesion();
  const f = await bd()`select m.carta, a.carta is not null and not tacoland.es_prueba(${id}) as tomada from tacoland.mazo m left join tacoland.asignacion_pieza a using (carta) order by m.carta`;
  return json(f);
});
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req);
  await bd()`select tacoland.confirmar_pieza(${id}, ${Number.isInteger(b.carta) ? b.carta : null})`;
  return json(await estadoDe(id));
});
