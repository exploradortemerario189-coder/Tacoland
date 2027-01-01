import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { civilDe, decorar, guardarSkin, participanteDe } from '@/lib/civil';
export const dynamic = 'force-dynamic';

export const GET = ruta(async () => json(await civilDe(await idSesion())));
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req, 120_000), sql = bd();
  const [c] = await sql`select acceso_habilitado from tacoland.configuracion`;
  if (!c.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);
  if (b.accion === 'decorar') await decorar(id, b);
  else if (b.accion === 'skin') await guardarSkin(id, b.skin);
  else if (b.accion === 'proponer') {
    if (!Number.isSafeInteger(b.pago) || b.pago < 0) throw new Aviso('PAGO_INVALIDO', 400);
    await sql`select tacoland.pagar()`; await sql`select tacoland.proponer(${id}, ${await participanteDe(b.persona, id)}, ${String(b.tipo)}, ${b.pago})`;
  } else if (b.accion === 'responder') {
    await sql`select tacoland.pagar()`; await sql`select tacoland.responder(${id}, ${Number.isSafeInteger(b.propuesta) ? b.propuesta : 0}, ${b.acepta === true})`;
  } else if (b.accion === 'cancelar') await sql`delete from tacoland.propuestas where de = ${id} and id = ${Number.isSafeInteger(b.propuesta) ? b.propuesta : 0}`;
  else throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
  return json(await civilDe(id));
});
