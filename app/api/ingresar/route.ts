import { bd } from '@/lib/bd';
import { Aviso, COOKIE, cuerpo, falloIp, ipDe, json, ponerCookie, revisarIp, ruta } from '@/lib/http';
import { huella, nuevoToken } from '@/lib/cripto.mjs';
import { estadoDe } from '@/lib/estado';
import { comprobar, leerCodigo } from '@/lib/ingreso';

const DIAS = 30;
export const POST = ruta(async (req) => {
  const b = await cuerpo(req), codigo = leerCodigo(b.id), pin = String(b.pin ?? '').trim(), ip = ipDe(req);
  await revisarIp(ip);
  const [conf] = await bd()`select acceso_habilitado from tacoland.configuracion`;
  if (!conf.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);

  const r = await bd().begin(async (tx) => {
    const c = await comprobar(tx, codigo, pin);
    if (!('p' in c)) return c;
    const token = nuevoToken(), id = c.p.id as number;
    await tx`update tacoland.participantes set primer_ingreso = coalesce(primer_ingreso, now()), ultimo_ingreso = now() where id = ${id}`;
    await tx`delete from tacoland.sesiones where expira_en < now()`;
    await tx`insert into tacoland.sesiones (token_hash, participante_id, expira_en) values (${huella(token)}, ${id}, now() + ${DIAS} * interval '1 day')`;
    await tx`insert into tacoland.historial (actor, accion, participante_id) values ('participante', 'ingreso', ${id})`;
    return { token, id };
  });
  if ('mal' in r) { await falloIp(ip); throw new Aviso('CREDENCIALES', 401); }
  if ('faltan' in r) { await falloIp(ip); throw new Aviso('BLOQUEADO', 429, `Demasiados intentos. Vuelve a probar en ${r.faltan} min.`); }
  await ponerCookie(COOKIE, r.token, DIAS * 86400);
  return json(await estadoDe(r.id));
});
