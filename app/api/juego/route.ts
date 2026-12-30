import { bd } from '@/lib/bd';
import { Aviso, cuerpo, json, ruta } from '@/lib/http';
import { huella } from '@/lib/cripto.mjs';
import { comprobar, leerCodigo } from '@/lib/ingreso';
import { numeroMascara } from '@/lib/perfil';
export const dynamic = 'force-dynamic';

/** Lo que el servidor de Minecraft necesita para vestir a cada jugador. Nada más sale por aquí. */
async function datosDe(sql: any, jugadores: string[]) {
  const f = await sql`select v.jugador, i.id as identidad_id, i.nombre, t.id as tipo, t.nombre as pieza, t.bando, ah.numero as habitacion
    from tacoland.juego_vinculos v left join tacoland.asignacion_identidad ai on ai.participante_id = v.participante_id left join tacoland.identidades i on i.id = ai.identidad_id
    left join tacoland.asignacion_pieza ap on ap.participante_id = v.participante_id left join tacoland.tipos_pieza t on t.id = ap.tipo_id
    left join tacoland.asignacion_habitacion ah on ah.participante_id = v.participante_id where v.jugador = any(${jugadores})`;
  return Object.fromEntries(f.map((p: any) => [p.jugador, p.nombre && p.tipo && p.habitacion
    ? { listo: true, nombre: p.nombre, mascara: numeroMascara(p.nombre, p.identidad_id), pieza: p.pieza, tipo: p.tipo.split('-')[0], bando: p.bando, habitacion: p.habitacion } : { listo: false }]));
}
/** Solo contesta al servidor del juego, que se identifica con una llave secreta; aquí se guarda su huella, nunca la llave. */
export const POST = ruta(async (req) => {
  const sql = bd(), llave = req.headers.get('x-tacoland-llave') ?? '';
  if (!llave || !(await sql`select 1 from tacoland.juego_llaves where huella = ${huella(llave)}`).length) throw new Aviso('LLAVE', 401, 'Llave del servidor no válida.');
  const b = await cuerpo(req);
  if (b.accion === 'estado') return json({ jugadores: await datosDe(sql, (Array.isArray(b.jugadores) ? b.jugadores : []).slice(0, 100).map(String)) });
  if (b.accion !== 'ingresar') throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
  const jugador = String(b.jugador ?? '').slice(0, 64), nombre = String(b.nombre ?? '').slice(0, 64);
  if (!jugador || !nombre) throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
  const r = await sql.begin(async (tx) => {
    const c = await comprobar(tx, leerCodigo(b.id), String(b.pin ?? '').trim());
    if (!('p' in c)) return c;
    // Un ID es de un solo jugador. La misma persona sí puede volver a entrar si se cambia de mundo
    const [v] = await tx`select jugador, nombre from tacoland.juego_vinculos where participante_id = ${c.p.id}`;
    if (v && v.jugador !== jugador && v.nombre !== nombre) return { ocupado: true } as const;
    await tx`delete from tacoland.juego_vinculos where jugador = ${jugador} or participante_id = ${c.p.id}`;
    await tx`insert into tacoland.juego_vinculos (participante_id, jugador, nombre) values (${c.p.id}, ${jugador}, ${nombre})`;
    await tx`insert into tacoland.historial (actor, accion, participante_id) values ('minecraft', 'ingreso en el juego', ${c.p.id})`;
    return { bien: true } as const;
  });
  if ('mal' in r) throw new Aviso('CREDENCIALES', 401);
  if ('faltan' in r) throw new Aviso('BLOQUEADO', 429, `Demasiados intentos. Vuelve a probar en ${r.faltan} min.`);
  if ('ocupado' in r) throw new Aviso('OCUPADO', 409, 'Ese ID ya lo está usando otro jugador. Avisa a la administración.');
  return json((await datosDe(sql, [jugador]))[jugador]);
}, true);
