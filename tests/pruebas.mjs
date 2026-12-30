// Pruebas de punta a punta. Necesitan la app encendida (npm run build && npm start) y REINICIAN el evento.
// Por seguridad solo corren contra una base local, salvo que agregues --borrar-datos.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cargarEntorno, conectar } from '../scripts/entorno.mjs';
cargarEntorno();
const URLB = process.env.URL_PRUEBAS ?? 'http://localhost:3000';
if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') && !process.argv.includes('--borrar-datos')) { console.error('Estas pruebas borran las asignaciones. Agrega --borrar-datos solo si es una base de ensayo.'); process.exit(1); }
const sql = conectar();
const gente = readFileSync('private/participantes.csv', 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
class Cliente {
  cookies = {};
  async ir(ruta, cuerpo, extra = {}) {
    const r = await fetch(URLB + ruta, { method: cuerpo === undefined ? 'GET' : 'POST', body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      headers: { cookie: Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '), ...(cuerpo === undefined ? {} : { origin: URLB, 'content-type': 'application/json' }), ...extra } });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'), i = kv.indexOf('='); this.cookies[kv.slice(0, i)] = kv.slice(i + 1); this.crudo = c; }
    const tipo = r.headers.get('content-type') ?? '';
    return { s: r.status, h: r.headers, d: tipo.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
  }
}
let bien = 0, mal = 0;
const prueba = async (n, f) => { try { const x = await f(); bien++; console.log(`✓ ${n}${x ? ` — ${x}` : ''}`); } catch (e) { mal++; console.log(`✗ ${n}\n    ${e.message}`); } };
const todos = (l, f) => Promise.all(l.map(f));
const admin = new Cliente();
const exc = (alcance, participante) => admin.ir('/api/admin/excepcion', { alcance, participante, motivo: 'prueba automática', frase: 'AUTORIZO', clave: process.env.ADMIN_CLAVE });
try {
  assert.equal((await admin.ir('/api/admin/ingresar', { usuario: process.env.ADMIN_USUARIO, clave: process.env.ADMIN_CLAVE })).s, 200, 'panel');
  await sql`delete from tacoland.fallos_ip`;
  assert.equal((await exc('evento')).s, 200);
  await admin.ir('/api/admin/configuracion', { acceso_habilitado: true, etapa_piezas: true, etapa_identidades: true, etapa_habitaciones: true, modalidad_piezas: 'oculta', habitaciones_exclusivas: true });
  const C = gente.map(() => new Cliente());
  let E;

  await prueba('1 y 20. Las 32 credenciales ingresan al mismo tiempo', async () => { const t = Date.now(); E = await todos(gente, ([id, pin], i) => C[i].ir('/api/ingresar', { id, pin })); E.forEach((r, i) => { assert.equal(r.s, 200, gente[i][0]); assert.equal(r.d.codigo, gente[i][0]); }); return `${Date.now() - t} ms`; });
  await prueba('2. Exactamente 32 participantes, 8 por bloque, y no se admite uno más', async () => {
    const f = await sql`select bloque, count(*)::int n from tacoland.participantes group by 1 order by 1`; assert.deepEqual(f.map((x) => x.n), [8, 8, 8, 8]);
    await assert.rejects(sql`insert into tacoland.participantes (codigo, bloque, pin_salt, pin_hash) values ('T-O-D-3-9','D','x','x')`, /CUPO_COMPLETO/); });
  await prueba('6. Exactamente 47 identidades disponibles al inicio', async () => { const [x] = await sql`select (select count(*)::int from tacoland.identidades) t, (select count(*)::int from tacoland.asignacion_identidad) a`; assert.deepEqual({ ...x }, { t: 47, a: 0 }); });
  await prueba('10. Exactamente 32 habitaciones', async () => assert.deepEqual((await C[0].ir('/api/habitaciones')).d.map((h) => h.numero), Array.from({ length: 32 }, (_, i) => i + 1)));
  await prueba('Las cartas ocultas no revelan nada (API, imagen y saltos de etapa)', async () => {
    const r = await C[0].ir('/api/piezas'); assert.equal(r.d.length, 32); r.d.forEach((c) => assert.deepEqual(Object.keys(c).sort(), ['carta', 'tomada']));
    assert.equal((await C[0].ir('/api/carta')).s, 404); assert.equal((await C[0].ir('/api/piezas', { carta: 1 })).d.error, 'PASO_INVALIDO');
    assert.equal((await C[0].ir('/api/identidad', { genero: 'mujer' })).d.error, 'PASO_INVALIDO'); assert.equal((await C[0].ir('/api/habitaciones', { numero: 1 })).d.error, 'PASO_INVALIDO');
    assert.equal((await C[0].ir('/api/yo')).d.pieza, null); });

  await todos(C, (c) => c.ir('/api/avanzar', { desde: 'invitacion' })); await todos(C, (c) => c.ir('/api/avanzar', { desde: 'escenario' }));
  await prueba('15a. 32 personas quieren la misma carta: solo una la obtiene', async () => { const r = await todos(C, (c) => c.ir('/api/piezas', { carta: 7 })); assert.equal(r.filter((x) => x.s === 200).length, 1); assert.equal(r.filter((x) => x.d.error === 'CARTA_OCUPADA').length, 31); });
  await prueba('5. Todas las piezas se reparten respetando el inventario del PDF', async () => {
    await todos(C, async (c) => { for (;;) { const y = await c.ir('/api/yo'); if (y.d.pieza) return; const l = (await c.ir('/api/piezas')).d.filter((x) => !x.tomada); await c.ir('/api/piezas', { carta: l[Math.floor(Math.random() * l.length)].carta }); } });
    const f = await sql`select t.id, t.cantidad, count(a.*)::int n from tacoland.tipos_pieza t left join tacoland.asignacion_pieza a on a.tipo_id = t.id group by t.id`; f.forEach((x) => assert.equal(x.n, x.cantidad, x.id)); return '8+2+2+2+1+1 por bando'; });
  const RES = ['T-O-A-0-1', 'T-O-A-0-2', 'T-O-A-0-3', 'T-O-A-0-4', 'T-O-A-0-5'];
  const quien = async () => (await sql`select codigo, t.nombre, t.bando from tacoland.asignacion_pieza a join tacoland.participantes p on p.id = a.participante_id join tacoland.tipos_pieza t on t.id = a.tipo_id`);
  const revisar = async () => { const f = await quien(); assert.equal(f.length, 32); const reales = f.filter((x) => /Rey|Dama/.test(x.nombre)); assert.equal(reales.length, 4); reales.forEach((x) => assert.ok(RES.includes(x.codigo), `${x.codigo}: ${x.nombre}`)); };
  await prueba('Los 2 reyes y las 2 damas quedan entre T-O-A-0-1 y T-O-A-0-5', async () => { await revisar();
    await assert.rejects(sql.begin(async (tx) => { await tx`select set_config('tacoland.excepcion', 'si', true)`; await tx`update tacoland.asignacion_pieza set tipo_id = 'rey-rojo' where participante_id = (select id from tacoland.participantes where codigo = 'T-O-B-0-9')`; }), /PIEZA_RESERVADA/);
    assert.ok(!/reserv/i.test(JSON.stringify([(await C[0].ir('/api/yo')).d, (await C[0].ir('/api/piezas')).d]))); });
  await prueba('4. Cada quien descarga únicamente su carta original', async () => { const { createHash } = await import('node:crypto'); await todos(C, async (c, i) => { const r = await c.ir('/api/carta'); assert.equal(r.h.get('content-type'), 'image/webp'); const [a] = await sql`select tipo_id from tacoland.asignacion_pieza a join tacoland.participantes p on p.id = a.participante_id where codigo = ${gente[i][0]}`; assert.equal(createHash('sha256').update(r.d).digest('hex'), createHash('sha256').update(readFileSync(`assets/cartas/${a.tipo_id}.webp`)).digest('hex')); }); });
  await prueba('7, 8 y 15b. 32 identidades simultáneas (3 clics cada una): una por persona, sin repetir', async () => { const r = await todos(C, async (c) => (await Promise.all([1, 2, 3].map(() => c.ir('/api/identidad', { genero: C.indexOf(c) % 3 ? 'mujer' : 'hombre' })))).map((x) => x.d.identidad.nombre)); r.forEach((x) => assert.equal(new Set(x).size, 1)); assert.equal(new Set(r.map((x) => x[0])).size, 32);
    const f = await sql`select a.genero g, i.genero n from tacoland.asignacion_identidad a join tacoland.identidades i on i.id = a.identidad_id`; f.forEach((x) => assert.ok(x.n === 'ambos' || x.n === x.g)); });
  await prueba('9. La identidad no cambia: ni por la API ni directamente en la base', async () => {
    const a = (await C[3].ir('/api/yo')).d.identidad.nombre; assert.equal((await C[3].ir('/api/identidad', { id: 1, nombre: 'Otro' })).d.identidad.nombre, a);
    await assert.rejects(sql`update tacoland.asignacion_identidad set identidad_id = 47 where participante_id = 1`, /ASIGNACION_BLOQUEADA/); await assert.rejects(sql`delete from tacoland.asignacion_identidad`, /ASIGNACION_BLOQUEADA/);
    assert.equal((await admin.ir('/api/admin/identidad', { id: 5, nombre: 'Cambio' })).d.error, 'CATALOGO_BLOQUEADO'); });
  await todos(C, (c) => c.ir('/api/avanzar', { desde: 'identidad' }));
  await prueba('11 y 15c. 32 personas confirman la habitación 17: solo una la obtiene', async () => { const r = await todos(C, (c) => c.ir('/api/habitaciones', { numero: 17 })); assert.equal(r.filter((x) => x.s === 200).length, 1); assert.equal(r.filter((x) => x.d.error === 'HABITACION_OCUPADA').length, 31); assert.deepEqual(Object.keys((await C[0].ir('/api/habitaciones')).d[16]).sort(), ['numero', 'ocupada']); });
  await prueba('19. Repetir operaciones no crea asignaciones nuevas', async () => {
    await todos(C, async (c) => { for (;;) { if ((await c.ir('/api/yo')).d.habitacion) return; const l = (await c.ir('/api/habitaciones')).d.filter((x) => !x.ocupada); await c.ir('/api/habitaciones', { numero: l[Math.floor(Math.random() * l.length)].numero }); } });
    const antes = await todos(C, async (c) => JSON.stringify((await c.ir('/api/yo')).d));
    await todos(C, (c) => Promise.all([c.ir('/api/piezas', { carta: 1 }), c.ir('/api/identidad', {}), c.ir('/api/habitaciones', { numero: 1 }), c.ir('/api/avanzar', { desde: 'invitacion' })]));
    assert.deepEqual(await todos(C, async (c) => JSON.stringify((await c.ir('/api/yo')).d)), antes); });
  await prueba('12. Pieza y habitación quedan bloqueadas en la base', async () => { for (const t of ['asignacion_pieza', 'asignacion_habitacion']) { await assert.rejects(sql`delete from ${sql('tacoland.' + t)}`, /ASIGNACION_BLOQUEADA/); await assert.rejects(sql.unsafe(`truncate tacoland.${t}`), /INALTERABLE/); } const [x] = await sql`select count(distinct numero)::int n from tacoland.asignacion_habitacion`; assert.equal(x.n, 32); });
  await prueba('13 y 14. Al salir y volver desde otro dispositivo, todo sigue igual', async () => { await todos(gente, async ([id, pin], i) => { const a = (await C[i].ir('/api/yo')).d; await C[i].ir('/api/salir', {}); assert.equal((await C[i].ir('/api/yo')).s, 401); const otro = new Cliente(), b = (await otro.ir('/api/ingresar', { id, pin })).d; assert.deepEqual(b, a); assert.equal(b.etapa, 'final'); C[i] = otro; }); });
  await prueba('3. Nadie ve datos ajenos ni entra al panel', async () => {
    const ids = await todos(C, async (c) => (await c.ir('/api/yo?codigo=T-O-A-0-1&id=1')).d.codigo); assert.deepEqual(ids, gente.map((g) => g[0]));
    for (const r of ['datos', 'exportar', 'carta?id=rey-rojo']) assert.equal((await C[1].ir('/api/admin/' + r)).s, 401); assert.equal((await C[1].ir('/api/admin/configuracion', { acceso_habilitado: false })).s, 401);
    assert.equal((await C[1].ir('/api/salir', {}, { origin: 'https://otro-sitio.com' })).s, 403); });
  await prueba('Perfiles: cada quien ve solo el suyo y solo cambia nombre, edad, foto e historia', async () => {
    const pid = async (i) => (await sql`select id from tacoland.participantes where codigo = ${gente[i][0]}`)[0].id, a = await pid(6), foto = 'data:image/webp;base64,' + readFileSync('assets/cartas/rey-rojo.webp').toString('base64');
    assert.equal((await new Cliente().ir('/api/perfil')).s, 401); assert.equal((await C[6].ir('/api/admin/perfil', { participante: a, nombre: 'X' })).s, 401); assert.equal((await C[6].ir('/api/admin/foto?id=' + a)).s, 401);
    assert.equal((await admin.ir('/api/admin/perfil', { participante: a, nombre: 'Persona Prueba', edad: '21' })).s, 200);
    const r = await C[6].ir('/api/perfil', { historia: ' Había una vez… ', participante_id: 1, foto }); assert.equal(r.s, 200, JSON.stringify(r.d)); assert.equal(r.d.nombre, 'Persona Prueba'); assert.equal(r.d.edad, 21); assert.equal(r.d.historia, 'Había una vez…'); assert.ok(r.d.foto);
    const f = await C[6].ir('/api/perfil/foto'); assert.equal(f.h.get('content-type'), 'image/webp'); assert.ok(f.d.equals(readFileSync('assets/cartas/rey-rojo.webp')));
    const o = (await C[7].ir('/api/perfil?id=' + a)).d; assert.deepEqual([o.nombre, o.edad, o.historia, o.foto, o.deuda, o.dinero, o.sanciones.length], [null, null, '', null, 0, 0, 0]); assert.equal(o.mascara, true); const mk = await C[7].ir('/api/perfil/mascara?id=' + a), otra = await C[6].ir('/api/perfil/mascara'); assert.match(mk.h.get('content-type'), /svg/); assert.ok(mk.d.toString('utf8').split('<rect').length > 40); assert.notEqual(mk.d.toString('utf8'), otra.d.toString('utf8')); assert.equal((await new Cliente().ir('/api/perfil/mascara')).s, 401); assert.equal((await C[7].ir('/api/admin/mascara?id=' + a)).s, 401); assert.equal((await admin.ir('/api/admin/mascara?id=' + a)).d.toString('utf8'), otra.d.toString('utf8')); assert.ok([0, 1, 2].includes(o.fondo)); assert.ok(['hombre', 'mujer'].includes(o.genero)); assert.ok(!('identidad_id' in o)); assert.equal((await C[7].ir('/api/perfil/foto?id=' + a)).s, 404);
    for (const m of ['data:image/png;base64,' + Buffer.from('<svg onload=alert(1)>').toString('base64'), 'https://x.com/a.png', 5]) assert.equal((await C[6].ir('/api/perfil', { foto: m })).s, 400);
    assert.equal((await C[6].ir('/api/perfil', { historia: 'a'.repeat(2001) })).s, 400); { const y = (await C[6].ir('/api/perfil', { nombre: ' Nombre Nuevo ', edad: '34' })).d; assert.deepEqual([y.nombre, y.edad], ['Nombre Nuevo', 34]); } for (const m of [{ edad: 0 }, { edad: 'x' }, { nombre: 'a'.repeat(81) }, { deuda: 0, dinero: 5 }]) assert.equal((await C[6].ir('/api/perfil', m)).s, 400); assert.equal((await admin.ir('/api/admin/perfil', { participante: a, edad: 200 })).s, 400); assert.equal((await admin.ir('/api/admin/perfil', { participante: 9999, nombre: 'x' })).s, 400);
    assert.equal((await admin.ir('/api/admin/foto?id=' + a)).s, 200); assert.ok(!(await admin.ir('/api/admin/exportar')).d.toString('utf8').includes('Persona Prueba')); const [h] = await sql`select count(*)::int n from tacoland.historial where detalle::text like '%Persona Prueba%'`; assert.equal(h.n, 0);
    assert.equal((await C[6].ir('/api/admin/sancion', { participante: a, motivo: 'x' })).s, 401); assert.equal((await admin.ir('/api/admin/perfil', { participante: a, deuda: '5000', dinero: '120', fondo: '2' })).s, 200); assert.equal((await admin.ir('/api/admin/sancion', { participante: a, motivo: 'Llegó tarde' })).s, 200);
    const q = (await C[6].ir('/api/perfil', { historia: 'Sigo aquí', deuda: 0, dinero: 999999, sanciones: [], genero: 'x' })).d; assert.deepEqual([q.deuda, q.dinero, q.fondo, q.sanciones.map((y) => y.motivo)], [5000, 120, 2, ['Llegó tarde']]); assert.equal((await C[7].ir('/api/perfil')).d.sanciones.length, 0);
    for (const m of [{ deuda: -1 }, { dinero: 1.5 }, { fondo: 70 }]) assert.equal((await admin.ir('/api/admin/perfil', { participante: a, ...m })).s, 400); assert.equal((await admin.ir('/api/admin/sancion', { participante: a, motivo: ' ' })).s, 400);
    { const u = (await admin.ir('/api/admin/perfil?id=' + a)).d; assert.deepEqual([u.perfil.deuda, u.perfil.historia, u.estado.codigo, u.perfil.sanciones.length], [5000, 'Sigo aquí', gente[6][0], 1]); assert.ok(!/pin/i.test(Object.keys({ ...u.perfil, ...u.estado }).join())); } assert.equal((await C[6].ir('/api/admin/perfil?id=' + a)).s, 401); assert.equal((await admin.ir('/api/admin/perfil?id=9999')).s, 404);
    assert.equal((await admin.ir('/api/admin/sancion', { participante: a, quitar: q.sanciones[0].id })).s, 200); assert.equal((await C[6].ir('/api/perfil')).d.sanciones.length, 0); await admin.ir('/api/admin/perfil', { participante: a, deuda: '', dinero: '' });
    { const w = (await C[6].ir('/api/perfil', { fondo: 1, marco: 8, color: 6 })).d; assert.equal((await C[6].ir('/api/perfil', { fondo: 9 })).d.fondo, 9); assert.deepEqual([w.fondo, w.marco, w.color, w.historia], [1, 8, 6, 'Sigo aquí']); const z = (await C[7].ir('/api/perfil')).d; assert.deepEqual([z.marco, z.color], [0, 0]); } for (const m of [{ fondo: 15 }, { marco: 14 }, { color: 7 }, { marco: -1 }, { marco: '1' }, { color: 1.5 }, { fondo: null }]) assert.equal((await C[6].ir('/api/perfil', m)).s, 400);
    assert.equal((await C[6].ir('/api/perfil', { foto: null })).d.foto, null); await admin.ir('/api/admin/perfil', { participante: a, nombre: '', edad: '', historia: '' }); });
  await prueba('Minecraft: solo con la llave, un ID por jugador, y entrega máscara, pieza y habitación', async () => {
    const llave = 'llave-de-prueba', { createHash } = await import('node:crypto'); await sql`delete from tacoland.juego_vinculos`; await sql`insert into tacoland.juego_llaves (huella) values (${createHash('sha256').update(llave).digest('hex')}) on conflict do nothing`;
    const juego = async (c, k = llave) => { const r = await fetch(URLB + '/api/juego', { method: 'POST', body: JSON.stringify(c), headers: { 'content-type': 'application/json', 'x-tacoland-llave': k } }); return { s: r.status, d: await r.json() }; };
    assert.equal((await juego({ accion: 'estado', jugadores: [] }, 'otra')).s, 401); assert.equal((await juego({ accion: 'estado', jugadores: ['a'] }, '')).s, 401); assert.deepEqual((await juego({ accion: 'estado', jugadores: ['j1'] })).d.jugadores, {});
    const [a, pa] = gente[6], [b, pb] = gente[7]; assert.equal((await juego({ accion: 'ingresar', jugador: 'j1', nombre: 'Uno', id: a, pin: pa === '0000' ? '1111' : '0000' })).s, 401);
    const r = await juego({ accion: 'ingresar', jugador: 'j1', nombre: 'Uno', id: a.replace(/-/g, '').toLowerCase(), pin: pa }); assert.equal(r.s, 200, JSON.stringify(r.d)); const e = (await C[6].ir('/api/yo')).d; assert.deepEqual([r.d.nombre, r.d.pieza, r.d.bando, r.d.listo], [e.identidad.nombre, e.pieza.nombre, e.pieza.bando, true]); assert.ok(r.d.habitacion >= 1 && r.d.habitacion <= 32); assert.ok(r.d.mascara >= 0 && r.d.mascara < 47); assert.deepEqual(Object.keys(r.d).sort(), ['bando', 'habitacion', 'listo', 'mascara', 'nombre', 'pieza', 'tipo']);
    assert.equal((await juego({ accion: 'ingresar', jugador: 'j2', nombre: 'Dos', id: a, pin: pa })).s, 409); assert.equal((await juego({ accion: 'ingresar', jugador: 'j2', nombre: 'Dos', id: b, pin: pb })).s, 200); assert.equal((await juego({ accion: 'ingresar', jugador: 'j9', nombre: 'Uno', id: a, pin: pa })).s, 200);
    assert.deepEqual(Object.keys((await juego({ accion: 'estado', jugadores: ['j9', 'j2', 'j1'] })).d.jugadores).sort(), ['j2', 'j9']); const p = (await admin.ir('/api/admin/datos')).d.participantes.find((x) => x.codigo === a); assert.equal(p.minecraft, 'Uno'); assert.equal((await C[6].ir('/api/admin/desvincular', { participante: p.id })).s, 401); assert.equal((await admin.ir('/api/admin/desvincular', { participante: p.id })).s, 200); assert.deepEqual(Object.keys((await juego({ accion: 'estado', jugadores: ['j9', 'j2'] })).d.jugadores), ['j2']); });
  await prueba('17. El panel muestra todo y la exportación no lleva PIN', async () => { const d = (await admin.ir('/api/admin/datos')).d; assert.equal(d.participantes.filter((p) => p.finalizado_en && p.pieza && p.identidad && p.habitacion).length, 32); const t = JSON.stringify(d); assert.ok(!/pin_|_hash|_salt/i.test(t)); const csv = (await admin.ir('/api/admin/exportar')).d.toString('utf8'); assert.equal(csv.trim().split('\r\n').length, 33); assert.ok(!/\bpin\b/i.test(csv)); });
  await prueba('18. Las credenciales no están en el sitio público, el código ni la base', async () => {
    const leer = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? (/node_modules|private|\.git$|cache/.test(f) ? [] : leer(p)) : [p]; });
    for (const f of [...leer('.next/static'), ...leer('app'), ...leer('components'), ...leer('lib'), ...leer('supabase'), ...leer('docs'), ...leer('scripts')]) { const t = readFileSync(f, 'utf8'); for (const [id, pin] of gente) assert.ok(!(t.includes(id) && t.includes(pin)), `${f}: ${id}`); }
    for (const p of await sql`select codigo, pin_hash, pin_salt from tacoland.participantes`) { assert.match(p.pin_hash, /^[0-9a-f]{64}$/); } const [s] = await sql`select count(distinct pin_salt)::int n from tacoland.participantes`; assert.equal(s.n, 32); assert.match(C[0].crudo, /HttpOnly/i); assert.match(C[0].crudo, /Secure/i); });
  await prueba('RLS: el rol público de Supabase no lee nada privado', async () => { await sql.begin(async (tx) => { await tx`set local role anon`; assert.equal((await tx`select * from public.disponibilidad_habitaciones`).length, 32); }); for (const q of ['select * from tacoland.participantes', 'select * from tacoland.perfiles', 'select * from tacoland.sanciones', 'select * from tacoland.mazo', 'select tacoland.asignar_identidad(1)', "update public.disponibilidad_habitaciones set ocupada = false"]) await assert.rejects(sql.begin(async (tx) => { await tx`set local role anon`; await tx.unsafe(q); }), /permission denied/); });
  await prueba('Las reglas no pueden contradecir lo ya confirmado', async () => { assert.equal((await admin.ir('/api/admin/configuracion', { modalidad_piezas: 'aleatoria' })).d.error, 'REGLA_BLOQUEADA'); assert.equal((await admin.ir('/api/admin/configuracion', { habitaciones_exclusivas: false })).d.error, 'REGLA_BLOQUEADA'); assert.equal((await admin.ir('/api/admin/pieza', { id: 'rey-rojo', cantidad: 3 })).d.error, 'INVENTARIO_BLOQUEADO'); await assert.rejects(sql`delete from tacoland.historial`, /INALTERABLE/); });
  await prueba('Excepción administrativa: exige contraseña y frase, libera y queda registrada', async () => {
    const [p] = await sql`select id from tacoland.participantes where codigo = ${gente[4][0]}`; const a = (await C[4].ir('/api/yo')).d;
    assert.equal((await admin.ir('/api/admin/excepcion', { alcance: 'habitacion', participante: p.id, motivo: 'prueba', frase: 'AUTORIZO', clave: 'incorrecta' })).s, 401);
    assert.equal((await exc('habitacion', p.id)).s, 200); const b = (await C[4].ir('/api/yo')).d; assert.equal(b.etapa, 'habitacion'); assert.equal(b.identidad.nombre, a.identidad.nombre);
    assert.equal((await C[4].ir('/api/habitaciones', { numero: a.habitacion.numero })).d.etapa, 'final');
    assert.equal((await exc('pieza', p.id)).s, 200); assert.equal((await C[4].ir('/api/yo')).d.etapa, 'pieza'); const l = (await C[4].ir('/api/piezas')).d.find((x) => !x.tomada); await C[4].ir('/api/piezas', { carta: l.carta }); assert.equal((await C[4].ir('/api/identidad', {})).s, 200); const z = (await C[4].ir('/api/avanzar', { desde: 'identidad' })).d; assert.equal(z.etapa, 'final'); assert.equal(z.habitacion.numero, a.habitacion.numero);
    const [h] = await sql`select count(*)::int n from tacoland.historial where accion like 'EXCEPCIÓN%' and participante_id = ${p.id}`; assert.ok(h.n >= 2); });
  await prueba('Etapas cerradas y acceso deshabilitado se respetan en el servidor', async () => {
    await exc('evento'); await admin.ir('/api/admin/configuracion', { etapa_piezas: false }); const c = new Cliente(); await c.ir('/api/ingresar', { id: 'toa01', pin: gente[0][1] }); await c.ir('/api/avanzar', { desde: 'invitacion' }); await c.ir('/api/avanzar', { desde: 'escenario' }); assert.equal((await c.ir('/api/piezas', { carta: 1 })).d.error, 'ETAPA_CERRADA');
    await admin.ir('/api/admin/configuracion', { etapa_piezas: true, acceso_habilitado: false }); assert.equal((await new Cliente().ir('/api/ingresar', { id: gente[1][0], pin: gente[1][1] })).d.error, 'ACCESO_CERRADO'); assert.equal((await c.ir('/api/piezas', { carta: 1 })).d.error, 'ACCESO_CERRADO'); await admin.ir('/api/admin/configuracion', { acceso_habilitado: true }); });
  await prueba('Modalidades aleatoria y preasignada', async () => {
    const pasa = async (i) => { const c = new Cliente(); await c.ir('/api/ingresar', { id: gente[i][0], pin: gente[i][1] }); await c.ir('/api/avanzar', { desde: 'invitacion' }); await c.ir('/api/avanzar', { desde: 'escenario' }); return c.ir('/api/piezas', {}); };
    await exc('evento'); await admin.ir('/api/admin/configuracion', { modalidad_piezas: 'aleatoria' }); assert.ok((await pasa(0)).d.pieza);
    await exc('evento'); await admin.ir('/api/admin/configuracion', { modalidad_piezas: 'preasignada' }); const [p] = await sql`select id from tacoland.participantes where codigo = ${gente[1][0]}`; const [z] = await sql`select id from tacoland.participantes where codigo = ${gente[12][0]}`; assert.equal((await admin.ir('/api/admin/prevista', { participante: z.id, tipo: 'rey-rojo' })).d.error, 'PIEZA_RESERVADA'); const [q] = await sql`select id from tacoland.participantes where codigo = ${gente[2][0]}`;
    await admin.ir('/api/admin/prevista', { participante: p.id, tipo: 'dama-negro' }); assert.equal((await admin.ir('/api/admin/prevista', { participante: q.id, tipo: 'dama-negro' })).d.error, 'SIN_CUPO'); const r = (await pasa(1)).d.pieza; assert.equal(`${r.nombre} ${r.bando}`, 'Dama negras'); assert.equal((await pasa(2)).d.error, 'SIN_PIEZA_PREVISTA');
    await admin.ir('/api/admin/prevista', { participante: p.id, tipo: '' }); });
  await prueba('La reserva se cumple en 80 repartos completos, en cualquier orden', async () => {
    const vistos = {};
    for (let k = 0; k < 80; k++) {
      await sql`select tacoland.excepcion(null, 'evento', 'prueba', 'simulación')`;
      await sql`update tacoland.configuracion set modalidad_piezas = ${k % 5 ? 'oculta' : 'aleatoria'}`;
      await sql`update tacoland.participantes set etapa = 'pieza'`;
      const orden = await sql`select id, row_number() over (order by random())::int c from tacoland.participantes order by random()`;
      for (const o of orden) await sql`select tacoland.confirmar_pieza(${o.id}, ${o.c})`;
      await revisar(); for (const x of await quien()) if (RES.includes(x.codigo)) { const n = /Rey|Dama/.test(x.nombre) ? `${x.nombre} ${x.bando}` : 'otra'; (vistos[x.codigo] ??= {})[n] = (vistos[x.codigo][n] ?? 0) + 1; }
      const f = await sql`select t.cantidad, count(a.*)::int n from tacoland.tipos_pieza t left join tacoland.asignacion_pieza a on a.tipo_id = t.id group by t.id`; f.forEach((x) => assert.equal(x.n, x.cantidad));
    }
    for (const c of RES) assert.equal(Object.keys(vistos[c]).length, 5, c); return RES.map((c) => `${c} otra: ${vistos[c].otra}`).join(', '); });
  await prueba('Hombre o mujer: es obligatorio y nadie recibe un nombre del otro grupo, sea cual sea la mezcla', async () => {
    const c = new Cliente(); await exc('evento'); await admin.ir('/api/admin/configuracion', { modalidad_piezas: 'aleatoria' }); await c.ir('/api/ingresar', { id: gente[20][0], pin: gente[20][1] }); await c.ir('/api/avanzar', { desde: 'invitacion' }); await c.ir('/api/avanzar', { desde: 'escenario' }); await c.ir('/api/piezas', {});
    assert.equal((await c.ir('/api/identidad', {})).d.error, 'FALTA_GENERO'); assert.equal((await c.ir('/api/identidad', { genero: 'x' })).d.error, 'FALTA_GENERO'); assert.equal((await c.ir('/api/identidad', { genero: 'mujer' })).d.identidad.genero, 'mujer');
    for (let h = 0; h <= 31; h++) for (let k = 0; k < 3; k++) {
      await sql`select tacoland.excepcion(null, 'evento', 'prueba', 'simulación')`; await sql`update tacoland.participantes set etapa = 'significado'`;
      const l = await sql`select id from tacoland.participantes order by random()`; const g = l.map((_, i) => (i < h ? 'hombre' : 'mujer')); if (k) g.sort(() => Math.random() - .5); if (k === 2) g.sort().reverse();
      for (let i = 0; i < 32; i++) await sql`select tacoland.asignar_identidad(${l[i].id}, ${g[i]})`;
      const f = await sql`select a.genero g, i.genero n from tacoland.asignacion_identidad a join tacoland.identidades i on i.id = a.identidad_id`; assert.equal(f.length, 32); f.forEach((x) => assert.ok(x.n === 'ambos' || x.n === x.g, `${h} hombres: ${x.g} recibió nombre de ${x.n}`));
    } return 'de 0 a 31 hombres, en 96 repartos'; });
  await prueba('Límite de intentos: 5 fallos bloquean, incluso con el PIN correcto', async () => { const c = new Cliente(), [id, pin] = gente[9]; const r = await todos([1, 2, 3, 4, 5, 6, 7, 8], () => c.ir('/api/ingresar', { id, pin: pin === '0000' ? '1111' : '0000' })); assert.equal(r.filter((x) => x.s === 401).length, 4); assert.equal(r.filter((x) => x.s === 429).length, 4); assert.equal((await c.ir('/api/ingresar', { id, pin })).s, 429); });
  await exc('evento'); await admin.ir('/api/admin/configuracion', { modalidad_piezas: 'oculta' }); await sql`delete from tacoland.fallos_ip`;
} catch (e) { mal++; console.error('✗ La preparación falló:', e); } finally { await sql.end(); }
console.log(`\n${bien} pruebas superadas, ${mal} con problemas. (La 16, uso en teléfono, se revisa visualmente.)`);
process.exit(mal ? 1 : 0);
