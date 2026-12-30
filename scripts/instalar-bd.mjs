// Proceso privado: migraciones, 32 participantes con PIN cifrado, administrador y cartas originales.
// Se puede repetir sin duplicar nada. Opciones: --actualizar-pines  --cambiar-clave-admin
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { cifrar } from '../lib/cripto.mjs';
import { cargarEntorno, conectar } from './entorno.mjs';
cargarEntorno();
const sql = conectar();
const op = new Set(process.argv.slice(2));
try {
  await sql`create schema if not exists tacoland`;
  await sql`create table if not exists tacoland.migraciones (archivo text primary key, en timestamptz default now())`;
  for (const f of readdirSync('supabase/migrations').filter((x) => x.endsWith('.sql')).sort()) {
    if ((await sql`select 1 from tacoland.migraciones where archivo = ${f}`).length) continue;
    await sql.begin(async (tx) => { await tx.unsafe(readFileSync(`supabase/migrations/${f}`, 'utf8')); await tx`insert into tacoland.migraciones (archivo) values (${f})`; });
    console.log('✓ migración', f);
  }
  await sql`alter table tacoland.migraciones enable row level security`;

  const csv = 'private/participantes.csv';
  if (!existsSync(csv)) throw new Error(`Falta ${csv}. Copia ahí el archivo privado que recibiste.`);
  const filas = readFileSync(csv, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((l) => l.split(/[,;]/).map((x) => x.trim().replace(/"/g, '')));
  const mal = filas.filter(([id, pin]) => !/^T-O-[ABCD]-[0-3]-\d$/.test(id) || !/^\d{4}$/.test(pin));
  if (filas.length !== 32 || new Set(filas.map((f) => f[0])).size !== 32 || mal.length) throw new Error(`El CSV debe tener 32 participantes válidos y únicos (hay ${filas.length}, con ${mal.length} inválidos). Si lo abriste en Excel, revisa que no quitara ceros.`);
  await sql.begin(async (tx) => {
    for (const [id, pin] of filas) {
      const [ya] = await tx`select id from tacoland.participantes where codigo = ${id}`;
      if (ya && !op.has('--actualizar-pines')) continue;
      const c = await cifrar(pin);
      if (ya) await tx`update tacoland.participantes set pin_salt = ${c.salt}, pin_hash = ${c.hash} where id = ${ya.id}`;
      else await tx`insert into tacoland.participantes (codigo, bloque, pin_salt, pin_hash) values (${id}, ${id[4]}, ${c.salt}, ${c.hash})`;
    }
  });
  await sql`insert into tacoland.perfiles (participante_id) select id from tacoland.participantes on conflict do nothing`;
  const [{ n }] = await sql`select count(*)::int n from tacoland.participantes where not prueba`;
  console.log(`✓ ${n} participantes`);

  const u = process.env.ADMIN_USUARIO, k = process.env.ADMIN_CLAVE;
  if (!u || !k || k.length < 10) throw new Error('Define ADMIN_USUARIO y ADMIN_CLAVE (mínimo 10 caracteres) en .env.local, o ejecuta "npm run claves".');
  const [a] = await sql`select id from tacoland.administradores where usuario = ${u}`;
  if (!a || op.has('--cambiar-clave-admin')) {
    const c = await cifrar(k);
    await sql`insert into tacoland.administradores (usuario, clave_salt, clave_hash) values (${u}, ${c.salt}, ${c.hash})
              on conflict (usuario) do update set clave_salt = excluded.clave_salt, clave_hash = excluded.clave_hash, intentos = 0, bloqueado_hasta = null`;
    await sql`delete from tacoland.sesiones_admin`;
  }
  console.log(`✓ administrador "${u}"`);

  for (const { id } of await sql`select id from tacoland.tipos_pieza order by orden`) {
    const datos = readFileSync(`assets/cartas/${id}.webp`);
    const sha = createHash('sha256').update(datos).digest('hex');
    await sql`insert into tacoland.imagenes_carta values (${id}, 'image/webp', 1000, 1400, ${sha}, ${datos})
              on conflict (tipo_id) do update set sha256 = excluded.sha256, datos = excluded.datos where imagenes_carta.sha256 <> excluded.sha256`;
  }
  console.log('✓ 12 cartas originales\n\nBase de datos lista.');
} catch (e) { console.error('✗', e.message); process.exitCode = 1; } finally { await sql.end(); }
