import { bd } from '@/lib/bd';
import { Aviso, cuerpo, json, ruta } from '@/lib/http';
import { huella } from '@/lib/cripto.mjs';
import { comprobar, leerCodigo } from '@/lib/ingreso';
import { textoCivil } from '@/lib/civil';
import { numeroMascara } from '@/lib/perfil';
import { cuanto, queHace } from '@/lib/sanciones';
import { recibirObjetos } from '@/lib/catalogo';
import { comprar, menuDe, tiendaDe } from '@/lib/tienda';
export const dynamic = 'force-dynamic';

/** Lo que el servidor de Minecraft necesita para vestir a cada jugador. Nada más sale por aquí. */
async function datosDe(sql: any, jugadores: string[]) {
  const f = await sql`select v.jugador, i.id as identidad_id, i.nombre, t.id as tipo, t.nombre as pieza, t.bando, ah.numero as habitacion, ai.genero, (select pi.nombre from tacoland.asignacion_identidad pa join tacoland.identidades pi on pi.id = pa.identidad_id where pa.participante_id = tacoland.pareja_de(v.participante_id)) as pareja
    from tacoland.juego_vinculos v left join tacoland.asignacion_identidad ai on ai.participante_id = v.participante_id left join tacoland.identidades i on i.id = ai.identidad_id
    left join tacoland.asignacion_pieza ap on ap.participante_id = v.participante_id left join tacoland.tipos_pieza t on t.id = ap.tipo_id
    left join tacoland.asignacion_habitacion ah on ah.participante_id = v.participante_id where v.jugador = any(${jugadores})`;
  return Object.fromEntries(f.map((p: any) => [p.jugador, p.nombre && p.tipo && p.habitacion
    ? { listo: true, nombre: p.nombre, mascara: numeroMascara(p.nombre, p.identidad_id), pieza: p.pieza, tipo: p.tipo.split('-')[0], bando: p.bando, habitacion: p.habitacion, civil: textoCivil(p.genero, p.pareja) } : { listo: false }]));
}
/** Solo contesta al servidor del juego, que se identifica con una llave secreta; aquí se guarda su huella, nunca la llave. */
export const POST = ruta(async (req) => {
  const sql = bd(), llave = req.headers.get('x-tacoland-llave') ?? '';
  if (!llave || !(await sql`select 1 from tacoland.juego_llaves where huella = ${huella(llave)}`).length) throw new Aviso('LLAVE', 401, 'Llave del servidor no válida.');
  const b = await cuerpo(req, 80_000);
  const quien = async () => { const [v] = await sql`select participante_id from tacoland.juego_vinculos where jugador = ${String(b.jugador ?? '')}`; if (!v) throw new Aviso('SIN_VINCULO', 409, 'Primero ingresa con tu ID y tu PIN.'); return v.participante_id as number; };
  if (b.accion === 'estado') {
    const js = (Array.isArray(b.jugadores) ? b.jugadores : []).slice(0, 100).map(String);
    // Primero se paga con lo que ya se sabía de cada quien; después se anota que siguen conectados
    await sql`select tacoland.pagar()`; await sql`update tacoland.juego_vinculos set visto = now() where jugador = any(${js})`;
    const [jugadores, saldos, pendientes, sanciones, pagos, propuestas] = await Promise.all([datosDe(sql, js),
      sql`select v.jugador, f.dinero::float8, f.deuda::float8 from tacoland.juego_vinculos v join tacoland.perfiles f using (participante_id) where v.jugador = any(${js})`,
      sql`select v.jugador, c.id::int, c.nombre, c.item, (c.cantidad * c.unidades)::int as cantidad from tacoland.compras c join tacoland.juego_vinculos v using (participante_id) where c.estado = 'pendiente' and not tacoland.es_prueba(c.participante_id) and v.jugador = any(${js}) order by c.id limit 300`,
      sql`select v.jugador, s.id::int, s.motivo, s.efecto, s.porcentaje, s.monto::float8, ceil(extract(epoch from s.hasta - tacoland.reloj()))::float8 as faltan from tacoland.sanciones s join tacoland.juego_vinculos v using (participante_id) where v.jugador = any(${js}) and (s.hasta is null or s.hasta > tacoland.reloj()) order by s.id`,
      sql`select distinct on (v.jugador) v.jugador, p.id::int, p.monto::float8, p.bruto::float8, p.descuento from tacoland.pagos p join tacoland.juego_vinculos v using (participante_id) where v.jugador = any(${js}) and p.en > now() - interval '30 minutes' order by v.jugador, p.id desc`,
      sql`select v.jugador, r.id::int, r.tipo, i.nombre as de from tacoland.propuestas r join tacoland.juego_vinculos v on v.participante_id = r.para join tacoland.asignacion_identidad a on a.participante_id = r.de join tacoland.identidades i on i.id = a.identidad_id where v.jugador = any(${js}) order by r.id`]);
    return json({ jugadores, saldos: Object.fromEntries(saldos.map((s) => [s.jugador, [s.dinero, s.deuda]])), pendientes, sanciones: js.map((j) => ({ jugador: j, lista: sanciones.filter((s) => s.jugador === j).map((s) => ({ id: s.id, motivo: s.motivo, efecto: s.efecto === 'perdida' ? 'aviso' : s.efecto, porcentaje: s.porcentaje, faltan: s.faltan, hace: queHace(s as any), termina: cuanto({ activa: true, faltan: s.faltan, efecto: s.efecto }) })) })), pagos, propuestas });
  }
  if (b.accion === 'tienda') { const id = await quien(), t = await tiendaDe(id), m = await menuDe(id, b); return json({ abierta: t.abierta, dinero: t.dinero, deuda: t.deuda, pagos: t.pagos, ...m }); }
  if (b.accion === 'objetos') return json({ nuevos: await recibirObjetos(b.objetos) });
  if (b.accion === 'comprar') {
    await sql`select tacoland.pagar()`; const id = await quien(), compra = await comprar(id, b, 'juego');
    const [c] = await sql`select c.id::int, c.nombre, c.item, (c.cantidad * c.unidades)::int as cantidad, c.total::float8, c.estado, f.dinero::float8, f.deuda::float8, tacoland.es_prueba(c.participante_id) as prueba from tacoland.compras c join tacoland.perfiles f using (participante_id) where c.id = ${compra}`;
    const { prueba, ...r } = c;
    // Compra de mentira: el juego recibe cero unidades de un objeto que sí conoce, así que no entrega nada
    return json(prueba ? { ...r, item: 'minecraft:stone', cantidad: 0 } : r);
  }
  if (b.accion === 'entregado') { await sql`update tacoland.compras set estado = 'entregada', cerrada_en = now() where estado = 'pendiente' and id = any(${(Array.isArray(b.compras) ? b.compras : []).slice(0, 300).map(Number).filter(Number.isSafeInteger)}::bigint[])`; return json({ ok: true }); }
  if (b.accion === 'fallida') {
    // El juego no reconoce ese objeto: se devuelve el dinero y el producto sale de la venta
    const id = Number(b.compra); if (!Number.isSafeInteger(id)) throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
    const [r] = await sql`select tacoland.devolver(${id}) as bien`;
    if (r.bien) { await sql`update tacoland.productos set activo = false where id = (select producto_id from tacoland.compras where id = ${id})`; await sql`insert into tacoland.historial (actor, accion, detalle) values ('minecraft', 'compra devuelta: el juego no reconoce el objeto', ${sql.json({ compra: id })})`; }
    return json({ ok: true });
  }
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
