import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { comprar, productosDe, tiendaDe } from '@/lib/tienda';
export const dynamic = 'force-dynamic';

export const GET = ruta(async (req) => { const id = await idSesion(); return json(req.nextUrl.searchParams.has('productos') ? await productosDe(id) : await tiendaDe(id)); });
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req);
  const [c] = await bd()`select acceso_habilitado from tacoland.configuracion`;
  if (!c.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);
  await bd()`select tacoland.pagar()`;
  await comprar(id, b, 'pagina');
  return json(await tiendaDe(id));
});
