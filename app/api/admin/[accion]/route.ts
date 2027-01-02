import { GRATIS } from '@/lib/articulos';
import { FONDOS } from '@/lib/fondos';
import { cookies } from 'next/headers';
import { asegurarCatalogo, existe } from '@/lib/catalogo';
import { duracion, queHace } from '@/lib/sanciones';
import { bd } from '@/lib/bd';
import { adminSesion, Aviso, COOKIE_ADMIN, cuerpo, falloIp, ipDe, json, ponerCookie, revisarIp, ruta } from '@/lib/http';
import { cifrar, huella, nuevoToken, verificar } from '@/lib/cripto.mjs';
import { combinar, MENSAJES } from '@/lib/mensajes';
import { civilDe, guardarSkin, participanteDe } from '@/lib/civil';
import { dirigirRedes, pendientesDeRedes, redesAdmin } from '@/lib/redes';
import { PRECIO_T } from '@/lib/tarjetas';
import { estadoDe } from '@/lib/estado';
import { imagenMascara, leerDatos, leerFoto, leerHistoria, perfilDe, respuestaFoto } from '@/lib/perfil';
export const dynamic = 'force-dynamic';

const filas = () => bd()`
  select p.id, p.codigo, p.bloque, p.etapa, p.prueba, p.pin_hash <> repeat('0', 64) as con_pin, p.primer_ingreso, p.ultimo_ingreso, p.finalizado_en, p.bloqueado_hasta > now() as bloqueado,
         i.nombre as identidad, ai.genero, ai.asignada_en as identidad_en, t.id as pieza_id, t.nombre as pieza, t.bando, ap.confirmada_en as pieza_en,
         ah.numero as habitacion, ah.confirmada_en as habitacion_en, pp.tipo_id as prevista, jv.nombre as minecraft, tacoland.es_reservado(p.id) as reservado
  from tacoland.participantes p
  left join tacoland.asignacion_identidad ai on ai.participante_id = p.id left join tacoland.identidades i on i.id = ai.identidad_id
  left join tacoland.asignacion_pieza ap on ap.participante_id = p.id left join tacoland.tipos_pieza t on t.id = ap.tipo_id
  left join tacoland.asignacion_habitacion ah on ah.participante_id = p.id
  left join tacoland.piezas_previstas pp on pp.participante_id = p.id
  left join tacoland.juego_vinculos jv on jv.participante_id = p.id
  order by p.codigo`;
const ESTADO = (p: any) => p.finalizado_en ? 'Participación confirmada' : p.primer_ingreso ? 'En proceso' : 'Pendiente';

async function clave(usuario: string, valor: string, ip: string) {
  await revisarIp(ip);
  const r = await bd().begin(async (tx) => {
    const [a] = await tx`select *, bloqueado_hasta > now() as bloqueado from tacoland.administradores where usuario = ${usuario} for update`;
    if (!a) { await verificar(valor, '00'.repeat(16), '00'.repeat(32)); return null; }
    if (a.bloqueado) return 'bloqueado' as const;
    if (await verificar(valor, a.clave_salt, a.clave_hash)) { await tx`update tacoland.administradores set intentos = 0 where id = ${a.id}`; return a; }
    const cierra = a.intentos + 1 >= 5;
    await tx`update tacoland.administradores set intentos = ${cierra ? 0 : a.intentos + 1}, bloqueado_hasta = ${cierra ? tx`now() + interval '15 minutes'` : tx`null`} where id = ${a.id}`;
    return null;
  });
  if (r === 'bloqueado') throw new Aviso('BLOQUEADO', 429, 'Demasiados intentos. Espera 15 minutos.');
  if (!r) { await falloIp(ip); throw new Aviso('CREDENCIALES', 401, 'Usuario o contraseña incorrectos.'); }
  return r;
}
const anotar = (usuario: string, accion: string, detalle: any = {}, p: number | null = null) =>
  bd()`insert into tacoland.historial (actor, accion, participante_id, detalle) values (${'admin:' + usuario}, ${accion}, ${p}, ${bd().json(detalle)})`;

export const GET = ruta(async (req, ctx) => {
  const { accion } = await ctx.params;
  await adminSesion();
  const sql = bd();
  if (accion === 'datos') {
    await sql`select tacoland.pagar()`; await asegurarCatalogo();
    const [participantes, piezas, identidades, [conf], historial, [{ mazo }], perfiles, sanciones, [economia], compras, cuartos] = await Promise.all([
      filas(),
      sql`select t.id, t.nombre, t.bando, t.cantidad, t.pagina_pdf, t.lema, t.descripcion, t.rasgos, t.funcion, t.reservada, count(a.*)::int as asignadas
          from tacoland.tipos_pieza t left join tacoland.asignacion_pieza a on a.tipo_id = t.id and a.carta is not null group by t.id order by t.orden`,
      sql`select i.id, i.nombre, i.categoria, i.genero, p.codigo, a.asignada_en from tacoland.identidades i
          left join tacoland.asignacion_identidad a on a.identidad_id = i.id and not a.prueba left join tacoland.participantes p on p.id = a.participante_id order by i.id`,
      sql`select * from tacoland.configuracion`,
      sql`select h.id::int, h.en, h.actor, h.accion, h.detalle, p.codigo from tacoland.historial h left join tacoland.participantes p on p.id = h.participante_id order by h.id desc limit 300`,
      sql`select count(*)::int as mazo from tacoland.mazo`,
      sql`select participante_id, nombre, edad, historia, (extract(epoch from foto_en) * 1000)::float8 as foto, deuda::float8, dinero::float8, fondo::int from tacoland.perfiles`,
      sql`select participante_id, id::int, motivo, efecto, porcentaje, monto::float8, creada_en, hasta, (hasta is null or hasta > tacoland.reloj()) as activa, ceil(extract(epoch from hasta - tacoland.reloj()))::float8 as faltan from tacoland.sanciones order by id desc`,
      sql`select tienda_abierta, pagos_activos, monto1::float8, monto2::float8, minutos, empezado_en, pausado_en, repartidos, ceil(minutos * 60 * (repartidos + 1) - transcurrido - case when pagos_activos then extract(epoch from clock_timestamp() - revisado_en) else 0 end)::float8 as faltan, (select count(*) || '-' || coalesce(extract(epoch from max(tocado)), 0) from tacoland.productos) as sello from tacoland.economia where id = 1`,
      sql`select c.id::int, c.nombre, c.cantidad, c.unidades, c.total::float8, c.estado, c.origen, c.en, p.codigo, i.nombre as identidad from tacoland.compras c join tacoland.participantes p on p.id = c.participante_id left join tacoland.asignacion_identidad a on a.participante_id = p.id left join tacoland.identidades i on i.id = a.identidad_id order by c.id desc limit 100`,
      sql`select z.numero, tacoland.monto_piso(z.numero)::float8 as monto, coalesce(i.nombre, p.codigo) as quien from tacoland.habitaciones z left join tacoland.asignacion_habitacion h on h.numero = z.numero and not tacoland.es_prueba(h.participante_id) left join tacoland.participantes p on p.id = h.participante_id left join tacoland.asignacion_identidad a on a.participante_id = p.id left join tacoland.identidades i on i.id = a.identidad_id order by z.numero, p.codigo`,
    ]);
    return json({ redes: await pendientesDeRedes(), participantes: participantes.map((p) => ({ ...p, estado: ESTADO(p) })), piezas, identidades, historial, mazo, perfiles, sanciones, economia, compras, cuartos, configuracion: { ...conf, mensajes: combinar(conf.mensajes) } });
  }
  if (accion === 'productos') return json(await sql`select id, nombre, item, cantidad, precio::float8, existencias, activo, coalesce(nullif(grupo, ''), nombre) as grupo, variante, tono, categoria from tacoland.productos order by grupo, precio, variante`);
  if (accion === 'redes') return json(await redesAdmin());
  if (accion === 'civil') {
    const [civil, matrimonios, fondos] = await Promise.all([civilDe(0),
      sql`select m.id::int, m.en, m.fin, m.pago_a::float8, m.pago_b::float8, coalesce(ia.nombre, pa.codigo) as a, coalesce(ib.nombre, pb.codigo) as b from tacoland.matrimonios m join tacoland.participantes pa on pa.id = m.a join tacoland.participantes pb on pb.id = m.b
          left join tacoland.asignacion_identidad aa on aa.participante_id = m.a left join tacoland.identidades ia on ia.id = aa.identidad_id left join tacoland.asignacion_identidad ab on ab.participante_id = m.b left join tacoland.identidades ib on ib.id = ab.identidad_id where not m.prueba order by m.id desc`,
      sql`select f.id, x.id as producto, x.nombre, x.precio::float8, x.activo, (select count(*)::int from tacoland.adornos a where a.tipo = 'tfondo' and a.numero = f.id) as duenos from tacoland.fondos_tarjeta f left join tacoland.productos x on x.item = 'deco:tfondo_' || f.id order by f.id desc`]);
    return json({ civil, matrimonios, fondos });
  }
  if (accion === 'carta') {
    const [c] = await sql`select mime, datos from tacoland.imagenes_carta where tipo_id = ${req.nextUrl.searchParams.get('id') ?? ''}`;
    if (!c) throw new Aviso('CARTA_INVALIDA', 404);
    return new Response(new Uint8Array(c.datos), { headers: { 'Content-Type': c.mime, 'Cache-Control': 'private, max-age=3600' } });
  }
  if (accion === 'perfil') {
    const id = Number(req.nextUrl.searchParams.get('id')) || 0;
    if (!(await sql`select 1 from tacoland.participantes where id = ${id}`).length) throw new Aviso('INVALIDO', 404, 'Ese participante no existe.');
    const [estado, perfil] = await Promise.all([estadoDe(id), perfilDe(id)]);
    return json({ estado, perfil });
  }
  if (accion === 'mascara') return imagenMascara(Number(req.nextUrl.searchParams.get('id')) || 0);
  if (accion === 'foto') return respuestaFoto((await sql`select foto, foto_mime from tacoland.perfiles where participante_id = ${Number(req.nextUrl.searchParams.get('id')) || 0}`)[0]);
  if (accion === 'exportar') {
    const f = (await filas()).filter((p) => !p.prueba);
    const hora = (d: Date | null) => d ? new Date(d).toLocaleString('es-GT', { timeZone: 'America/Guatemala', dateStyle: 'short', timeStyle: 'medium' }) : '';
    const celda = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const filasCsv = [['ID', 'Bloque', 'Identidad ficticia', 'Pieza', 'Bando', 'Habitación', 'Estado', 'Ingreso', 'Finalización'],
      ...f.map((p) => [p.codigo, p.bloque, p.identidad, p.pieza, p.bando, p.habitacion, ESTADO(p), hora(p.primer_ingreso), hora(p.finalizado_en)])];
    return new Response('\uFEFF' + filasCsv.map((r) => r.map(celda).join(',')).join('\r\n'), {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="tacoland-resultados.csv"' } });
  }
  throw new Aviso('INVALIDO', 404, 'No existe.');
});

export const POST = ruta(async (req, ctx) => {
  const { accion } = await ctx.params;
  const b = await cuerpo(req, accion === 'perfil' || accion === 'fondo_tarjeta' ? 700_000 : undefined), sql = bd();
  if (accion === 'ingresar') {
    const a = await clave(String(b.usuario ?? ''), String(b.clave ?? ''), ipDe(req));
    const t = nuevoToken();
    await sql`delete from tacoland.sesiones_admin where expira_en < now()`;
    await sql`insert into tacoland.sesiones_admin values (${huella(t)}, ${a.id}, now() + interval '12 hours')`;
    await ponerCookie(COOKIE_ADMIN, t, 43200);
    await anotar(a.usuario, 'ingreso al panel');
    return json({ ok: true });
  }
  const yo = await adminSesion();
  switch (accion) {
    case 'salir': {
      const t = (await cookies()).get(COOKIE_ADMIN)?.value;
      if (t) await sql`delete from tacoland.sesiones_admin where token_hash = ${huella(t)}`;
      await ponerCookie(COOKIE_ADMIN, '', 0);
      return json({ ok: true });
    }
    case 'configuracion': {
      const campos = ['acceso_habilitado', 'etapa_piezas', 'etapa_identidades', 'etapa_habitaciones', 'habitaciones_exclusivas'] as const;
      const c: Record<string, any> = {};
      for (const k of campos) if (typeof b[k] === 'boolean') c[k] = b[k];
      if (typeof b.modalidad_piezas === 'string') c.modalidad_piezas = b.modalidad_piezas;
      if (b.mensajes && typeof b.mensajes === 'object') {
        const m: Record<string, string> = {};
        for (const k of Object.keys(MENSAJES)) if (typeof b.mensajes[k] === 'string' && b.mensajes[k].trim()) m[k] = b.mensajes[k].slice(0, 800);
        c.mensajes = sql.json(m);
      }
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      await sql`update tacoland.configuracion set ${sql(c)} where id = 1`;
      await anotar(yo.usuario, 'configuración', { ...c, mensajes: c.mensajes ? 'actualizados' : undefined });
      return json({ ok: true });
    }
    case 'pieza': {
      const c: Record<string, any> = {};
      if (typeof b.lema === 'string') c.lema = b.lema.slice(0, 200);
      if (typeof b.descripcion === 'string') c.descripcion = b.descripcion.slice(0, 1200);
      if (typeof b.funcion === 'string') c.funcion = b.funcion.trim().slice(0, 1200) || null;
      if (Array.isArray(b.rasgos)) c.rasgos = b.rasgos.map((x: any) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 6);
      if (Number.isInteger(b.cantidad)) c.cantidad = b.cantidad;
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      await sql.begin(async (tx) => {
        const [antes] = await tx`select cantidad from tacoland.tipos_pieza where id = ${String(b.id)} for update`;
        if (!antes) throw new Aviso('CARTA_INVALIDA', 404);
        await tx`update tacoland.tipos_pieza set ${tx(c)} where id = ${String(b.id)}`;
        if ('cantidad' in c && c.cantidad !== antes.cantidad) await tx`select tacoland.barajar_mazo()`;
      });
      await anotar(yo.usuario, 'pieza editada', { id: b.id, ...c });
      return json({ ok: true });
    }
    case 'prevista': {
      if (!b.tipo) await sql`delete from tacoland.piezas_previstas where participante_id = ${Number(b.participante)}`;
      else await sql.begin(async (tx) => {
        const [t] = await tx`select cantidad from tacoland.tipos_pieza where id = ${String(b.tipo)} for update`;
        const [{ n }] = await tx`select count(*)::int n from tacoland.piezas_previstas where tipo_id = ${String(b.tipo)} and participante_id <> ${Number(b.participante)}`;
        if (!t || n >= t.cantidad) throw new Aviso('SIN_CUPO', 409, 'Ya no queda cupo de esa pieza en el inventario.');
        const [ya] = await tx`select 1 from tacoland.asignacion_pieza where participante_id = ${Number(b.participante)}`;
        if (ya) throw new Aviso('REGLA_BLOQUEADA', 409, 'Ese participante ya confirmó su pieza.');
        await tx`insert into tacoland.piezas_previstas values (${Number(b.participante)}, ${String(b.tipo)}) on conflict (participante_id) do update set tipo_id = excluded.tipo_id`;
      });
      await anotar(yo.usuario, 'pieza prevista', { tipo: b.tipo || null }, Number(b.participante));
      return json({ ok: true });
    }
    case 'identidad': {
      const c: Record<string, any> = {};
      if (typeof b.nombre === 'string') c.nombre = b.nombre.trim();
      if (typeof b.genero === 'string') c.genero = b.genero;
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      await sql`update tacoland.identidades set ${sql(c)} where id = ${Number(b.id)}`;
      await anotar(yo.usuario, 'identidad editada', { id: b.id, ...c });
      return json({ ok: true });
    }
    case 'perfil': {
      const id = Number(b.participante), c: Record<string, any> = leerDatos(b);
      if (!(await sql`select 1 from tacoland.participantes where id = ${id || 0}`).length) throw new Aviso('INVALIDO', 400, 'Ese participante no existe.');
      if (b.dinero !== undefined) throw new Aviso('DINERO', 403, 'El dinero no lo puede cambiar nadie: solo sube con los pagos y baja con las compras.');
      if (b.deuda !== undefined) { c.deuda = b.deuda === '' ? 0 : Number(b.deuda); if (!(Number.isInteger(c.deuda) && c.deuda >= 0 && c.deuda <= 1e12)) throw new Aviso('INVALIDO', 400, 'La deuda va en números enteros, sin puntos ni comas.'); }
      if (b.fondo !== undefined) { c.fondo = Number(b.fondo); if (b.fondo === '' || !FONDOS[c.fondo]) throw new Aviso('INVALIDO', 400, 'Ese fondo no existe.'); }
      if (typeof b.historia === 'string') c.historia = leerHistoria(b.historia);
      if (b.foto === null) Object.assign(c, { foto: null, foto_mime: null, foto_en: null });
      else if (b.foto !== undefined) { const f = leerFoto(b.foto); Object.assign(c, { foto: f.datos, foto_mime: f.mime, foto_en: new Date() }); }
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      // El historial no se puede borrar: solo se anota qué campos cambiaron, nunca los datos personales
      const campos = Object.keys(c).filter((k) => !/^foto_/.test(k)).join(', ');
      c.actualizado_en = new Date();
      await sql`insert into tacoland.perfiles ${sql({ participante_id: id, ...c })} on conflict (participante_id) do update set ${sql(c)}`;
      // Si la administración le pone un fondo de los que cuestan, ya es suyo
      if (c.fondo >= GRATIS.fondo) await sql`insert into tacoland.adornos (participante_id, tipo, numero) values (${id}, 'fondo', ${c.fondo}) on conflict do nothing`;
      await anotar(yo.usuario, 'perfil editado', { campos, ...(c.deuda !== undefined && { deuda: c.deuda }) }, id);
      return json({ ok: true });
    }
    case 'producto': {
      const id = Number(b.id) || 0;
      if (b.borrar) { await sql`delete from tacoland.productos where id = ${id}`; await anotar(yo.usuario, 'producto borrado', { id }); return json({ ok: true }); }
      const c: Record<string, any> = {}, entero = (k: string, min: number, max: number, t: string) => { if (b[k] === undefined) return; const n = b[k] === '' ? NaN : Number(b[k]); if (!Number.isInteger(n) || n < min || n > max) throw new Aviso('INVALIDO', 400, t); c[k] = n; };
      if (b.nombre !== undefined) { c.nombre = String(b.nombre).trim(); if (!c.nombre || c.nombre.length > 60) throw new Aviso('INVALIDO', 400, 'Ponle un nombre, con 60 letras como máximo.'); }
      if (b.descripcion !== undefined) c.descripcion = String(b.descripcion).trim().slice(0, 200);
      if (b.item !== undefined) { c.item = String(b.item).trim().toLowerCase(); if (!c.item.includes(':')) c.item = 'minecraft:' + c.item; if (!(await existe(c.item))) throw new Aviso('INVALIDO', 400, 'Ese objeto no existe o no se puede vender.'); }
      entero('precio', 0, 1e9, 'El precio va en números enteros, sin puntos ni comas.'); entero('cantidad', 1, 256, 'Cada compra puede entregar entre 1 y 256 objetos.');
      if (b.existencias === '' || b.existencias === null) c.existencias = null; else entero('existencias', 0, 1e6, 'Las existencias van en números enteros. Déjalo vacío si no hay límite.');
      if (typeof b.activo === 'boolean') c.activo = b.activo;
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      if (id) { if (!(await sql`update tacoland.productos set ${sql(c)} where id = ${id} returning id`).length) throw new Aviso('INVALIDO', 400, 'Ese producto ya no existe.'); }
      else { if (!c.nombre || !c.item || c.precio === undefined) throw new Aviso('INVALIDO', 400, 'Faltan el nombre, el objeto o el precio.'); await sql`insert into tacoland.productos ${sql(c)}`; }
      await anotar(yo.usuario, id ? 'producto editado' : 'producto agregado', { ...(id && { id }), ...c });
      return json({ ok: true });
    }
    case 'productos': {
      const ids = Array.isArray(b.ids) ? b.ids.slice(0, 9000).map(Number).filter(Number.isSafeInteger) : null, cat = typeof b.categoria === 'string' ? b.categoria : '';
      const cuales = ids ? sql`id = any(${ids}::int[])` : cat ? sql`categoria = ${cat}` : sql`true`; let r;
      if (b.precio !== undefined) { const n = b.precio === '' ? NaN : Number(b.precio); if (!Number.isInteger(n) || n < 0 || n > 1e9) throw new Aviso('INVALIDO', 400, 'El precio va en números enteros, sin puntos ni comas.'); r = await sql`update tacoland.productos set precio = ${n} where ${cuales}`; }
      else if (b.porcentaje !== undefined) { const n = b.porcentaje === '' ? NaN : Number(b.porcentaje); if (!Number.isInteger(n) || n < -90 || n > 1000 || !n) throw new Aviso('INVALIDO', 400, 'Escribe un porcentaje entre -90 y 1000.'); r = await sql`update tacoland.productos set precio = least(1000000000, case when precio = 0 then 0 else greatest(1, round(precio * (100 + ${n}::numeric) / 100)) end) where ${cuales}`; }
      else if (typeof b.activo === 'boolean') r = await sql`update tacoland.productos set activo = ${b.activo} where ${cuales}`;
      else throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      await anotar(yo.usuario, 'productos editados', { cuantos: r.count, ...(cat && { categoria: cat }), ...(b.precio !== undefined && { precio: Number(b.precio) }), ...(b.porcentaje !== undefined && { porcentaje: Number(b.porcentaje) }), ...(typeof b.activo === 'boolean' && { activo: b.activo }) });
      return json({ ok: true });
    }
    case 'fondo_tarjeta': {
      if (b.borrar) {
        const id = Number(b.borrar) | 0;
        // Si alguien ya lo compró, solo sale de la venta: lo que se paga no se pierde
        const queda = await sql.begin(async (tx) => {
          const usado = (await tx`select 1 from tacoland.adornos where tipo = 'tfondo' and numero = ${id} limit 1`).length > 0;
          if (usado) await tx`update tacoland.productos set activo = false where item = ${'deco:tfondo_' + id}`;
          else { await tx`delete from tacoland.productos where item = ${'deco:tfondo_' + id}`; await tx`delete from tacoland.fondos_tarjeta where id = ${id}`; }
          return usado;
        });
        await anotar(yo.usuario, queda ? 'fondo de tarjeta fuera de venta' : 'fondo de tarjeta borrado', { fondo: id }); return json({ ok: true, queda });
      }
      const nombre = String(b.nombre ?? '').trim(), precio = b.precio === undefined ? PRECIO_T.tfondo : b.precio === '' ? NaN : Number(b.precio), mini = String(b.mini ?? '');
      if (!nombre || nombre.length > 40) throw new Aviso('INVALIDO', 400, 'Ponle un nombre al fondo, con 40 letras como máximo.');
      if (!Number.isInteger(precio) || precio < 0 || precio > 1e9) throw new Aviso('INVALIDO', 400, 'El precio va en números enteros, sin puntos ni comas.');
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(mini) || mini.length > 4000) throw new Aviso('FOTO', 400, 'Esa imagen no se pudo leer. Prueba con otra.');
      const f = leerFoto(b.imagen), id = await sql.begin(async (tx) => {
        const [x] = await tx`insert into tacoland.fondos_tarjeta (datos, mime, mini) values (${f.datos}, ${f.mime}, ${mini}) returning id`;
        await tx`insert into tacoland.productos (item, nombre, grupo, variante, tono, categoria, precio) values (${'deco:tfondo_' + x.id}, ${nombre}, ${nombre}, '', '#4a2a9c', 'tarjetas', ${precio})`; return x.id;
      });
      await anotar(yo.usuario, 'fondo de tarjeta agregado', { fondo: id, nombre, precio }); return json({ ok: true });
    }
    case 'redes': { const r = await dirigirRedes(b); await anotar(yo.usuario, r.accion, r.detalle, r.de ?? null); return json({ ok: true }); }
    case 'quitar_skin': {
      const id = await participanteDe(b.persona, 0); await guardarSkin(id, null); await anotar(yo.usuario, 'skin quitada', {}, id); return json({ ok: true });
    }
    case 'boda': {
      const n = b.precio === '' ? NaN : Number(b.precio); if (!Number.isInteger(n) || n < 0 || n > 1e9) throw new Aviso('INVALIDO', 400, 'El precio va en números enteros, sin puntos ni comas.');
      await sql`update tacoland.economia set precio_boda = ${n} where id = 1`; await anotar(yo.usuario, 'precio de boda y divorcio', { precio: n }); return json({ ok: true });
    }
    case 'devolver': {
      const [r] = await sql`select tacoland.devolver(${Number(b.compra) || 0}) as bien`;
      if (!r.bien) throw new Aviso('INVALIDO', 400, 'Esa compra ya se entregó o ya se devolvió.');
      await anotar(yo.usuario, 'compra devuelta', { compra: Number(b.compra) });
      return json({ ok: true });
    }
    case 'economia': {
      const c: Record<string, any> = {};
      if (typeof b.tienda_abierta === 'boolean') c.tienda_abierta = b.tienda_abierta;
      await sql.begin(async (tx) => {
        // Lo ganado hasta ahora se paga con las reglas anteriores
        await tx`select tacoland.pagar()`;
        if (Object.keys(c).length) await tx`update tacoland.economia set ${tx(c)} where id = 1`;
        if (typeof b.pagos_activos === 'boolean') {
          // Las 6 horas corren desde la primera vez que se pulsa Empezar; tras una pausa siguen donde iban
          await tx`update tacoland.economia set pagos_activos = ${b.pagos_activos}, revisado_en = clock_timestamp(), empezado_en = case when ${b.pagos_activos}::boolean then coalesce(empezado_en, now()) else empezado_en end where id = 1 and pagos_activos <> ${b.pagos_activos}`;
        }
      });
      await anotar(yo.usuario, 'tienda y pagos', { ...c, ...(typeof b.pagos_activos === 'boolean' && { pagos_activos: b.pagos_activos }) });
      return json({ ok: true });
    }
    case 'sancion': {
      // Lo que ya se ganó se paga con las sanciones que había; el cambio cuenta desde este momento
      await sql`select tacoland.pagar()`;
      if (b.quitar) {
        const id = Number(b.participante) || 0, r = await sql`delete from tacoland.sanciones where id = ${Number(b.quitar) || 0} and participante_id = ${id} returning motivo`;
        if (!r.length) throw new Aviso('INVALIDO', 400, 'Esa sanción ya no existe.');
        await anotar(yo.usuario, 'sanción quitada', {}, id); return json({ ok: true });
      }
      const ids = [...new Set((Array.isArray(b.participantes) ? b.participantes : [b.participante]).map(Number))].slice(0, 33), motivo = typeof b.motivo === 'string' ? b.motivo.trim() : '';
      const efecto = b.efecto === undefined ? 'aviso' : String(b.efecto), porcentaje = efecto === 'descuento' || efecto === 'perdida' ? Number(b.porcentaje) : null, minutos = b.minutos === undefined || b.minutos === null ? null : Number(b.minutos);
      if (!motivo || motivo.length > 300) throw new Aviso('INVALIDO', 400, 'Explica la sanción, con 300 letras como máximo.');
      if (!['descuento', 'tienda', 'aviso', 'perdida'].includes(efecto)) throw new Aviso('INVALIDO', 400, 'Elige qué hace la sanción.');
      if (porcentaje !== null && !(Number.isInteger(porcentaje) && porcentaje >= 1 && porcentaje <= 100)) throw new Aviso('INVALIDO', 400, 'El porcentaje va de 1 a 100.');
      if (minutos !== null && !(Number.isInteger(minutos) && minutos >= 1 && minutos <= 525600)) throw new Aviso('INVALIDO', 400, 'Escribe cuánto dura, con un número mayor que cero.');
      const solicitud = typeof b.solicitud === 'string' ? b.solicitud : '', quitado: Record<number, number> = {}; if (efecto === 'perdida' && (solicitud.length < 8 || solicitud.length > 80)) throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
      if (!ids.length) throw new Aviso('INVALIDO', 400, 'Elige al menos a una persona.');
      await sql.begin(async (tx) => {
        if ((await tx`select 1 from tacoland.participantes where id = any(${ids})`).length !== ids.length) throw new Aviso('INVALIDO', 400, 'Ese participante no existe.');
        if (efecto === 'perdida') for (const id of ids.sort((x, y) => x - y)) quitado[id] = (await tx`select tacoland.quitar_dinero(${id}, ${porcentaje}, ${motivo}, ${solicitud})::float8 as m`)[0].m;
        else for (const id of ids) await tx`insert into tacoland.sanciones (participante_id, motivo, efecto, porcentaje, hasta) values (${id}, ${motivo}, ${efecto}, ${porcentaje}, tacoland.reloj() + ${minutos}::int * interval '1 minute')`;
      });
      for (const id of ids) await anotar(yo.usuario, 'sanción agregada', { efecto: queHace({ efecto, porcentaje, monto: quitado[id] }), duracion: efecto === 'perdida' ? 'permanente' : minutos ? duracion(minutos * 60) : 'hasta que se quite' }, id);
      return json({ ok: true });
    }
    case 'desvincular': {
      const id = Number(b.participante) || 0;
      if (!(await sql`delete from tacoland.juego_vinculos where participante_id = ${id} returning 1`).length) throw new Aviso('INVALIDO', 400, 'Ese ID no está en uso en Minecraft.');
      await anotar(yo.usuario, 'desvinculado de Minecraft', {}, id);
      return json({ ok: true });
    }
    case 'desbloquear': {
      await sql`update tacoland.participantes set intentos = 0, bloqueos = 0, bloqueado_hasta = null where id = ${Number(b.participante)}`;
      await anotar(yo.usuario, 'acceso desbloqueado', {}, Number(b.participante));
      return json({ ok: true });
    }
    case 'prueba': {
      // Solo toca la cuenta de pruebas: ni el PIN ni el recorrido de nadie más se pueden cambiar desde aquí
      const [p] = await sql`select id from tacoland.participantes where prueba`;
      if (!p) throw new Aviso('INVALIDO', 404, 'No hay cuenta de pruebas.');
      if (b.reiniciar) { await sql`select tacoland.excepcion(${p.id}, 'todo', ${yo.usuario}, 'cuenta de pruebas')`; return json({ ok: true }); }
      if (b.recargar) { await sql`select tacoland.recargar_prueba()`; await anotar(yo.usuario, 'cuenta de pruebas recargada', {}, p.id); return json({ ok: true }); }
      const pin = String(b.pin ?? '').trim();
      if (!/^\d{4}$/.test(pin)) throw new Aviso('INVALIDO', 400, 'El PIN lleva 4 números.');
      const c = await cifrar(pin);
      await sql`update tacoland.participantes set pin_salt = ${c.salt}, pin_hash = ${c.hash}, pin_provisional = false, intentos = 0, bloqueos = 0, bloqueado_hasta = null where id = ${p.id}`;
      await sql`delete from tacoland.sesiones where participante_id = ${p.id}`;
      await anotar(yo.usuario, 'PIN de la cuenta de pruebas cambiado', {}, p.id);
      return json({ ok: true });
    }
    case 'excepcion': {
      if (b.frase !== 'AUTORIZO') throw new Aviso('FRASE', 400, 'Escribe AUTORIZO para confirmar.');
      await clave(yo.usuario, String(b.clave ?? ''), ipDe(req));
      await sql`select tacoland.excepcion(${b.participante ? Number(b.participante) : null}, ${String(b.alcance)}, ${yo.usuario}, ${String(b.motivo ?? '')})`;
      return json({ ok: true });
    }
  }
  throw new Aviso('INVALIDO', 404, 'No existe.');
});
