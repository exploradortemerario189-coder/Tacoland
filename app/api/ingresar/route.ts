import { bd } from '@/lib/bd';
import { Aviso, COOKIE, cuerpo, falloIp, ipDe, json, ponerCookie, revisarIp, ruta } from '@/lib/http';
import { huella, nuevoToken, verificar } from '@/lib/cripto.mjs';
import { estadoDe } from '@/lib/estado';

const DIAS = 30, FALLOS = 5;
export const POST = ruta(async (req) => {
  const b = await cuerpo(req);
  // Acepta "t-o-a-0-1", "TOA01" o "T O A 0 1"
  const codigo = String(b.id ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).split('').join('-');
  const pin = String(b.pin ?? '').trim();
  const ip = ipDe(req);
  await revisarIp(ip);
  const [conf] = await bd()`select acceso_habilitado from tacoland.configuracion`;
  if (!conf.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);

  const r = await bd().begin(async (tx) => {
    const [p] = await tx`select *, bloqueado_hasta > now() as bloqueado, ceil(extract(epoch from bloqueado_hasta - now()) / 60)::int as faltan
                         from tacoland.participantes where codigo = ${codigo} for update`;
    if (!p) { await verificar(pin, '00'.repeat(16), '00'.repeat(32)); return { mal: true } as const; }
    if (p.bloqueado) return { faltan: p.faltan as number } as const;
    if (!/^\d{4}$/.test(pin) || !(await verificar(pin, p.pin_salt, p.pin_hash))) {
      const cierra = p.intentos + 1 >= FALLOS;
      // 5 fallos: 5 min; cada bloqueo seguido dura el doble, hasta 60 min
      const min = Math.min(60, 5 * 2 ** p.bloqueos);
      await tx`update tacoland.participantes set intentos = ${cierra ? 0 : p.intentos + 1}, bloqueos = bloqueos + ${cierra ? 1 : 0},
               bloqueado_hasta = ${cierra ? tx`now() + ${min} * interval '1 minute'` : tx`null`} where id = ${p.id}`;
      if (cierra) await tx`insert into tacoland.historial (actor, accion, participante_id, detalle) values ('servidor', 'bloqueo por intentos fallidos', ${p.id}, ${tx.json({ minutos: min })})`;
      return cierra ? ({ faltan: min, fallo: true } as const) : ({ mal: true } as const);
    }
    const token = nuevoToken();
    await tx`update tacoland.participantes set intentos = 0, bloqueos = 0, bloqueado_hasta = null,
             primer_ingreso = coalesce(primer_ingreso, now()), ultimo_ingreso = now() where id = ${p.id}`;
    await tx`delete from tacoland.sesiones where expira_en < now()`;
    await tx`insert into tacoland.sesiones (token_hash, participante_id, expira_en) values (${huella(token)}, ${p.id}, now() + ${DIAS} * interval '1 day')`;
    await tx`insert into tacoland.historial (actor, accion, participante_id) values ('participante', 'ingreso', ${p.id})`;
    return { token, id: p.id as number } as const;
  });
  if ('mal' in r) { await falloIp(ip); throw new Aviso('CREDENCIALES', 401); }
  if ('faltan' in r) { await falloIp(ip); throw new Aviso('BLOQUEADO', 429, `Demasiados intentos. Vuelve a probar en ${r.faltan} min.`); }
  await ponerCookie(COOKIE, r.token!, DIAS * 86400);
  return json(await estadoDe(r.id!));
});
