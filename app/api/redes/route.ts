import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { comentariosDe, hacerEnRedes, muroDe } from '@/lib/redes';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export const GET = ruta(async (req) => {
  const id = await idSesion(), q = req.nextUrl.searchParams;
  if (q.has('comentarios')) return json(await comentariosDe(id, q.get('comentarios')));
  return json(await muroDe(id, { red: q.get('red'), antes: q.get('antes'), de: q.get('de'), busca: q.get('busca'), una: q.get('una') }));
});
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req, 1_500_000);
  const [c] = await bd()`select acceso_habilitado from tacoland.configuracion`;
  if (!c.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);
  return json({ ok: true, ...(await hacerEnRedes(id, b)) });
});
