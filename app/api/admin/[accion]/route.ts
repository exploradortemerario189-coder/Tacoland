import { FONDOS } from '@/lib/fondos';
import { cookies } from 'next/headers';
import { bd } from '@/lib/bd';
import { adminSesion, Aviso, COOKIE_ADMIN, cuerpo, falloIp, ipDe, json, ponerCookie, revisarIp, ruta } from '@/lib/http';
import { huella, nuevoToken, verificar } from '@/lib/cripto.mjs';
import { combinar, MENSAJES } from '@/lib/mensajes';
import { estadoDe } from '@/lib/estado';
import { imagenMascara, leerDatos, leerFoto, leerHistoria, perfilDe, respuestaFoto } from '@/lib/perfil';
export const dynamic = 'force-dynamic';

const filas = () => bd()`
  select p.id, p.codigo, p.bloque, p.etapa, p.primer_ingreso, p.ultimo_ingreso, p.finalizado_en, p.bloqueado_hasta > now() as bloqueado,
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
    const [participantes, piezas, identidades, [conf], historial, [{ mazo }], perfiles, sanciones] = await Promise.all([
      filas(),
      sql`select t.id, t.nombre, t.bando, t.cantidad, t.pagina_pdf, t.lema, t.descripcion, t.rasgos, t.funcion, t.reservada, count(a.*)::int as asignadas
          from tacoland.tipos_pieza t left join tacoland.asignacion_pieza a on a.tipo_id = t.id group by t.id order by t.orden`,
      sql`select i.id, i.nombre, i.categoria, i.genero, p.codigo, a.asignada_en from tacoland.identidades i
          left join tacoland.asignacion_identidad a on a.identidad_id = i.id left join tacoland.participantes p on p.id = a.participante_id order by i.id`,
      sql`select * from tacoland.configuracion`,
      sql`select h.id::int, h.en, h.actor, h.accion, h.detalle, p.codigo from tacoland.historial h left join tacoland.participantes p on p.id = h.participante_id order by h.id desc limit 300`,
      sql`select count(*)::int as mazo from tacoland.mazo`,
      sql`select participante_id, nombre, edad, historia, (extract(epoch from foto_en) * 1000)::float8 as foto, deuda::float8, dinero::float8, fondo::int from tacoland.perfiles`,
      sql`select id::int, participante_id, motivo, creada_en from tacoland.sanciones order by id desc`,
    ]);
    return json({ participantes: participantes.map((p) => ({ ...p, estado: ESTADO(p) })), piezas, identidades, historial, mazo, perfiles, sanciones, configuracion: { ...conf, mensajes: combinar(conf.mensajes) } });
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
    const f = await filas();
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
  const b = await cuerpo(req, accion === 'perfil' ? 700_000 : undefined), sql = bd();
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
      for (const k of ['deuda', 'dinero'] as const) if (b[k] !== undefined) { c[k] = b[k] === '' ? 0 : Number(b[k]); if (!(Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 1e12)) throw new Aviso('INVALIDO', 400, 'La deuda y el dinero van en números enteros, sin puntos ni comas.'); }
      if (b.fondo !== undefined) { c.fondo = Number(b.fondo); if (b.fondo === '' || !FONDOS[c.fondo]) throw new Aviso('INVALIDO', 400, 'Ese fondo no existe.'); }
      if (typeof b.historia === 'string') c.historia = leerHistoria(b.historia);
      if (b.foto === null) Object.assign(c, { foto: null, foto_mime: null, foto_en: null });
      else if (b.foto !== undefined) { const f = leerFoto(b.foto); Object.assign(c, { foto: f.datos, foto_mime: f.mime, foto_en: new Date() }); }
      if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
      // El historial no se puede borrar: solo se anota qué campos cambiaron, nunca los datos personales
      const campos = Object.keys(c).filter((k) => !/^foto_/.test(k)).join(', ');
      c.actualizado_en = new Date();
      await sql`insert into tacoland.perfiles ${sql({ participante_id: id, ...c })} on conflict (participante_id) do update set ${sql(c)}`;
      await anotar(yo.usuario, 'perfil editado', { campos, ...(c.deuda !== undefined && { deuda: c.deuda }), ...(c.dinero !== undefined && { dinero: c.dinero }) }, id);
      return json({ ok: true });
    }
    case 'sancion': {
      const id = Number(b.participante) || 0;
      if (b.quitar) { const r = await sql`delete from tacoland.sanciones where id = ${Number(b.quitar) || 0} and participante_id = ${id} returning id`; if (!r.length) throw new Aviso('INVALIDO', 400, 'Esa sanción ya no existe.'); }
      else {
        const motivo = typeof b.motivo === 'string' ? b.motivo.trim() : '';
        if (!motivo || motivo.length > 300) throw new Aviso('INVALIDO', 400, 'Escribe la sanción, con 300 letras como máximo.');
        if (!(await sql`select 1 from tacoland.participantes where id = ${id}`).length) throw new Aviso('INVALIDO', 400, 'Ese participante no existe.');
        await sql`insert into tacoland.sanciones (participante_id, motivo) values (${id}, ${motivo})`;
      }
      await anotar(yo.usuario, b.quitar ? 'sanción quitada' : 'sanción agregada', {}, id);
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
    case 'excepcion': {
      if (b.frase !== 'AUTORIZO') throw new Aviso('FRASE', 400, 'Escribe AUTORIZO para confirmar.');
      await clave(yo.usuario, String(b.clave ?? ''), ipDe(req));
      await sql`select tacoland.excepcion(${b.participante ? Number(b.participante) : null}, ${String(b.alcance)}, ${yo.usuario}, ${String(b.motivo ?? '')})`;
      return json({ ok: true });
    }
  }
  throw new Aviso('INVALIDO', 404, 'No existe.');
});
