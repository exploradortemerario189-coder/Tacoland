import 'server-only';
import sharp from 'sharp';
import { bd } from './bd';
import { Aviso } from './http';

/** Cada persona es su identidad: el ID y el nombre real de los demás nunca salen de aquí. */
export type Quien = { id: number; nombre: string };
export type Publicacion = { id: number; red: Red; de: Quien; texto: string; en: string; foto: { ancho: number; alto: number } | null; gustos: number; gusto: boolean; comentarios: number; compartidos: number; comparti: boolean; mia: boolean; estado: 'revision' | 'publica' | 'rechazada'; aviso: string | null; comparte: Publicacion | null };
export type Comentario = { id: number; de: Quien; texto: string; en: string; mio: boolean };
export type Red = 'fotos' | 'textos';
export type Muro = { yo: Quien; abierta: boolean; silencio: boolean; revisan: boolean; publicaciones: Publicacion[]; hayMas: boolean; personas: Quien[] };
const PAGINA = 12, LARGO: Record<Red, number> = { fotos: 500, textos: 280 }, AL_DIA: Record<Red, number> = { fotos: 10, textos: 40 };

/* ---------- Lo que no se puede subir ---------- */
// Solo lo explícito: las groserías del diario no se bloquean. Los enlaces no entran porque no se sabe a dónde llevan.
const VETADAS = /\b(porno\w*|porn|pornhub|xvideos|xnxx|onlyfans|hentai|nudes?|packs? (hot|xxx)|foll(ar|ando|ame|arte)|masturb\w*|orgasmos?|semen|eyacul\w*|penes?|vaginas?|clitoris|blow ?jobs?|felacion\w*|zoofil\w*|pedofil\w*|pederast\w*|incest\w*|violarte|gore|snuff|decapit\w*|descuartiz\w*|destrip\w*|desmembr\w*|mutil(ar|ad)\w*)\b/;
const ENLACE = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|gt|io|tv|xyz|gg|app|site|link|info|online)\b)/i;
export function leerTexto(v: unknown, tope: number): string {
  const t = String(v ?? '').replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if ([...t].length > tope || t.length > tope) throw new Aviso('TEXTO', 400, `Puedes escribir hasta ${tope} letras.`);
  const llano = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const letras = llano.replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't');
  if (VETADAS.test(llano) || VETADAS.test(letras)) throw new Aviso('NO_PERMITIDO', 400, 'Aquí no se puede publicar nada explícito ni gore. Cambia el texto.');
  if (ENLACE.test(t)) throw new Aviso('NO_PERMITIDO', 400, 'Aquí no se pueden poner enlaces.');
  return t;
}
/** La foto se vuelve a dibujar desde cero: así se pierde la ubicación y cualquier otro dato que traiga escondido. */
async function leerImagen(v: unknown) {
  const m = typeof v === 'string' && v.length < 1_400_000 ? /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(v) : null;
  if (!m) throw new Aviso('FOTO', 400, 'Esa imagen no se pudo leer. Prueba con otra foto.');
  try {
    const base = sharp(Buffer.from(m[1], 'base64'), { limitInputPixels: 24e6, failOn: 'error' }).rotate().flatten({ background: '#171417' });
    const { data: datos, info } = await base.clone().resize(1080, 1350, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
    const rgb = await base.clone().resize(224, 224, { fit: 'fill' }).toColourspace('srgb').removeAlpha().raw().toBuffer();
    if (Math.max(info.width, info.height) / Math.min(info.width, info.height) > 3) throw new Aviso('FOTO', 400, 'Esa imagen es demasiado alargada.');
    return { datos, ancho: info.width, alto: info.height, rgb };
  } catch (e) { if (e instanceof Aviso) throw e; throw new Aviso('FOTO', 400, 'Esa imagen no se pudo leer. Prueba con otra foto.'); }
}
/** Nivel de contenido sexual según el filtro. Si el filtro falla, la foto espera revisión: nunca pasa sola. */
async function mirar(rgb: Buffer): Promise<'limpia' | 'duda' | 'explicita'> {
  try {
    const { clasificar } = await import('./filtro/modelo.cjs'), c = await clasificar(new Uint8Array(rgb)), x = (c.Porn ?? 0) + (c.Hentai ?? 0);
    return x >= .8 ? 'explicita' : x >= .3 || (c.Sexy ?? 0) >= .5 ? 'duda' : 'limpia';
  } catch (e: any) { console.error('[tacoland] filtro', e?.message); return 'duda'; }
}

/* ---------- Consultas ---------- */
export async function quienSoy(id: number): Promise<Quien> {
  const [y] = await bd()`select i.id, i.nombre, tacoland.termino(${id}) as listo from tacoland.asignacion_identidad a join tacoland.identidades i on i.id = a.identidad_id where a.participante_id = ${id}`;
  if (!y?.listo) throw new Aviso('SIN_TERMINAR', 409); return { id: y.id, nombre: y.nombre };
}
// Lo de la cuenta de pruebas solo lo ve ella
const seVe = (yo: number) => bd()`((x.estado = 'publica' and (not tacoland.es_prueba(x.participante_id) or x.participante_id = ${yo})) or x.participante_id = ${yo})`;
const columnas = (yo: number) => bd()`x.id, x.red, x.texto, x.en, x.estado, x.aviso, x.comparte, x.participante_id = ${yo} as mia, jsonb_build_object('id', i.id, 'nombre', i.nombre) as de,
  case when f.publicacion_id is null then null else jsonb_build_object('ancho', f.ancho, 'alto', f.alto) end as foto,
  (select count(*)::int from tacoland.gustos g where g.publicacion_id = x.id and (g.participante_id = ${yo} or not tacoland.es_prueba(g.participante_id))) as gustos,
  exists (select 1 from tacoland.gustos g where g.publicacion_id = x.id and g.participante_id = ${yo}) as gusto,
  (select count(*)::int from tacoland.comentarios c where c.publicacion_id = x.id and not c.oculto and (c.participante_id = ${yo} or not tacoland.es_prueba(c.participante_id))) as comentarios,
  (select count(*)::int from tacoland.publicaciones c where c.comparte = x.id and (c.participante_id = ${yo} or not tacoland.es_prueba(c.participante_id))) as compartidos,
  exists (select 1 from tacoland.publicaciones c where c.comparte = x.id and c.participante_id = ${yo}) as comparti`;
const tablas = () => bd()`tacoland.publicaciones x join tacoland.asignacion_identidad a on a.participante_id = x.participante_id join tacoland.identidades i on i.id = a.identidad_id left join tacoland.publicaciones_fotos f on f.publicacion_id = x.id`;
const entero = (v: unknown) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : 0; };

export async function muroDe(yo: number, q: { red: unknown; antes?: unknown; de?: unknown; busca?: unknown; una?: unknown }): Promise<Muro> {
  const soy = await quienSoy(yo), sql = bd(), red = q.red === 'textos' ? 'textos' : 'fotos', antes = entero(q.antes), de = entero(q.de), una = entero(q.una), busca = String(q.busca ?? '').trim().slice(0, 60).replace(/[\\%_]/g, '\\$&');
  const [filas, [c], personas] = await Promise.all([
    sql`select ${columnas(yo)} from ${tablas()} where x.red = ${red} and ${seVe(yo)} ${antes ? sql`and x.id < ${antes}` : sql``} ${una ? sql`and x.id = ${una}` : sql``} ${de ? sql`and i.id = ${de}` : sql``} ${busca ? sql`and x.texto ilike ${'%' + busca + '%'}` : sql``}
        and (x.comparte is null or exists (select 1 from tacoland.publicaciones o where o.id = x.comparte and o.estado = 'publica')) order by x.id desc limit ${PAGINA + 1}`,
    sql`select abierta, revisar_fotos, exists (select 1 from tacoland.silenciados where participante_id = ${yo}) as silencio from tacoland.redes`,
    sql`select i.id, i.nombre from tacoland.asignacion_identidad a join tacoland.identidades i on i.id = a.identidad_id join tacoland.participantes p on p.id = a.participante_id where tacoland.termino(p.id) and (not p.prueba or p.id = ${yo}) order by i.nombre`]);
  const pagina = filas.slice(0, PAGINA), otras = pagina.map((f) => f.comparte).filter(Boolean) as number[];
  const originales = otras.length ? await sql`select ${columnas(yo)} from ${tablas()} where x.id in ${sql(otras)}` : [];
  const limpia = (f: any): Publicacion => ({ ...f, comparte: f.comparte ? limpia(originales.find((o) => o.id === f.comparte)!) : null });
  return { yo: soy, abierta: c.abierta, silencio: c.silencio, revisan: c.revisar_fotos, publicaciones: pagina.map(limpia), hayMas: filas.length > PAGINA, personas: personas as unknown as Quien[] };
}
export async function comentariosDe(yo: number, v: unknown): Promise<Comentario[]> {
  await quienSoy(yo); await visible(yo, v);
  return await bd()`select c.id, c.texto, c.en, c.participante_id = ${yo} as mio, jsonb_build_object('id', i.id, 'nombre', i.nombre) as de from tacoland.comentarios c
    join tacoland.asignacion_identidad a on a.participante_id = c.participante_id join tacoland.identidades i on i.id = a.identidad_id
    where c.publicacion_id = ${entero(v)} and not c.oculto and (c.participante_id = ${yo} or not tacoland.es_prueba(c.participante_id)) order by c.id limit 300` as unknown as Comentario[];
}
async function visible(yo: number, v: unknown) {
  const [x] = await bd()`select x.* from tacoland.publicaciones x where x.id = ${entero(v)} and ${seVe(yo)}`;
  if (!x) throw new Aviso('YA_NO_ESTA', 409, 'Esa publicación ya no está.'); return x;
}
/** Con «yo» en 0 mira la administración. */
export async function fotoDe(yo: number, v: unknown): Promise<Buffer> {
  const [f] = await bd()`select f.datos from tacoland.publicaciones_fotos f join tacoland.publicaciones x on x.id = f.publicacion_id where x.id = ${entero(v)} ${yo ? bd()`and ${seVe(yo)}` : bd()``}`;
  if (!f) throw new Aviso('SIN_FOTO', 404, 'Sin foto.'); return f.datos;
}

/* ---------- Acciones ---------- */
export async function hacerEnRedes(yo: number, b: Record<string, any>) {
  await quienSoy(yo); const sql = bd();
  const [c] = await sql`select abierta, revisar_fotos, exists (select 1 from tacoland.silenciados where participante_id = ${yo}) as silencio from tacoland.redes`;
  // Borrar lo propio y reportar se puede siempre
  if (b.accion === 'borrar') { await sql`delete from tacoland.publicaciones where id = ${entero(b.id)} and participante_id = ${yo}`; return {}; }
  if (b.accion === 'borrar_comentario') { await sql`delete from tacoland.comentarios c using tacoland.publicaciones x where c.id = ${entero(b.id)} and x.id = c.publicacion_id and (c.participante_id = ${yo} or x.participante_id = ${yo})`; return {}; }
  if (b.accion === 'reportar') { await visible(yo, b.id); await reportar(yo, 'publicacion_id', entero(b.id)); return {}; }
  if (b.accion === 'reportar_comentario') {
    const [k] = await sql`select publicacion_id from tacoland.comentarios where id = ${entero(b.id)} and not oculto`; if (!k) return {};
    await visible(yo, k.publicacion_id); await reportar(yo, 'comentario_id', entero(b.id)); return {};
  }
  if (!c.abierta) throw new Aviso('REDES_CERRADAS', 403, 'Las redes están cerradas por ahora.');
  if (c.silencio) throw new Aviso('SILENCIO', 403, 'La dirección te quitó el permiso de publicar y comentar.');
  if (b.accion === 'gusto') {
    const x = await visible(yo, b.id); if (x.estado !== 'publica') throw new Aviso('YA_NO_ESTA', 409, 'Esa publicación todavía no es pública.');
    if (b.si) await sql`insert into tacoland.gustos values (${x.id}, ${yo}) on conflict do nothing`; else await sql`delete from tacoland.gustos where publicacion_id = ${x.id} and participante_id = ${yo}`; return {};
  }
  if (b.accion === 'comentar') {
    const x = await visible(yo, b.id), t = leerTexto(b.texto, 280); if (!t) throw new Aviso('TEXTO', 400, 'Escribe algo.');
    if (x.estado !== 'publica') throw new Aviso('YA_NO_ESTA', 409, 'Esa publicación todavía no es pública.');
    const [{ n }] = await sql`select count(*)::int n from tacoland.comentarios where participante_id = ${yo} and en > now() - interval '1 day'`;
    if (n >= 200) throw new Aviso('TOPE', 429, 'Ya comentaste mucho por hoy. Sigue mañana.');
    await sql`insert into tacoland.comentarios (publicacion_id, participante_id, texto) values (${x.id}, ${yo}, ${t})`; return {};
  }
  if (b.accion === 'compartir') {
    const x = await visible(yo, b.id); if (x.red !== 'textos' || x.estado !== 'publica' || x.comparte) throw new Aviso('YA_NO_ESTA', 409, 'Eso no se puede compartir.');
    if (b.si) await sql`insert into tacoland.publicaciones (participante_id, red, comparte) values (${yo}, 'textos', ${x.id}) on conflict do nothing`; else await sql`delete from tacoland.publicaciones where comparte = ${x.id} and participante_id = ${yo}`; return {};
  }
  if (b.accion !== 'publicar' || !(b.red === 'fotos' || b.red === 'textos')) throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
  const red: Red = b.red, texto = leerTexto(b.texto, LARGO[red]);
  if (red === 'fotos' && !b.foto) throw new Aviso('FOTO', 400, 'Elige una foto.');
  if (!texto && !b.foto) throw new Aviso('TEXTO', 400, 'Escribe algo.');
  const [{ n }] = await sql`select count(*)::int n from tacoland.publicaciones where participante_id = ${yo} and red = ${red} and comparte is null and en > now() - interval '1 day'`;
  if (n >= AL_DIA[red]) throw new Aviso('TOPE', 429, `Puedes publicar ${AL_DIA[red]} veces al día. Sigue mañana.`);
  if (!b.foto) { await sql`insert into tacoland.publicaciones (participante_id, red, texto) values (${yo}, ${red}, ${texto})`; return { estado: 'publica' }; }
  const f = await leerImagen(b.foto), juicio = await mirar(f.rgb);
  if (juicio === 'explicita') {
    await sql`insert into tacoland.historial (actor, accion, participante_id) values ('filtro', 'foto explícita bloqueada', ${yo})`;
    throw new Aviso('NO_PERMITIDO', 400, 'Esa foto parece tener contenido explícito y no se puede subir.');
  }
  const estado = c.revisar_fotos || juicio === 'duda' ? 'revision' : 'publica';
  await sql.begin(async (tx) => {
    const [p] = await tx`insert into tacoland.publicaciones (participante_id, red, texto, estado, aviso) values (${yo}, ${red}, ${texto}, ${estado}, ${juicio === 'duda' ? 'El filtro no está seguro de esta foto.' : null}) returning id`;
    await tx`insert into tacoland.publicaciones_fotos (publicacion_id, datos, ancho, alto) values (${p.id}, ${f.datos}, ${f.ancho}, ${f.alto})`;
  });
  return { estado };
}
/** Con tres reportes de personas distintas se esconde sola hasta que la administración la mire. */
async function reportar(yo: number, campo: 'publicacion_id' | 'comentario_id', id: number) {
  const sql = bd();
  await sql`insert into tacoland.reportes ${sql({ [campo]: id, participante_id: yo })} on conflict do nothing`;
  const [{ n }] = await sql`select count(*)::int n from tacoland.reportes where ${sql(campo)} = ${id} and not atendido and not tacoland.es_prueba(participante_id)`;
  if (n < 3) return;
  if (campo === 'publicacion_id') await sql`update tacoland.publicaciones set estado = 'revision', aviso = 'Se escondió por los reportes.' where id = ${id} and not revisada and estado = 'publica'`;
  else await sql`update tacoland.comentarios set oculto = true where id = ${id} and not revisado`;
}

/* ---------- Administración ---------- */
const PENDIENTE = () => bd()`(x.estado = 'revision' or exists (select 1 from tacoland.reportes r where r.publicacion_id = x.id and not r.atendido))`;
export const pendientesDeRedes = async () => (await bd()`select (select count(*) from tacoland.publicaciones x where ${PENDIENTE()})::int + (select count(distinct comentario_id) from tacoland.reportes where comentario_id is not null and not atendido)::int as n`)[0].n as number;
export async function redesAdmin() {
  const sql = bd(), c = sql`x.id, x.red, x.texto, x.en, x.estado, x.aviso, p.id as participante, p.codigo, p.prueba, i.nombre, f.publicacion_id is not null as foto, exists (select 1 from tacoland.silenciados s where s.participante_id = p.id) as silencio,
    (select count(*)::int from tacoland.reportes r where r.publicacion_id = x.id and not r.atendido) as reportes`, t = sql`${tablas()} join tacoland.participantes p on p.id = x.participante_id`;
  const [[conf], pendientes, recientes, comentarios, silenciados] = await Promise.all([
    sql`select abierta, revisar_fotos from tacoland.redes`, sql`select ${c} from ${t} where ${PENDIENTE()} order by x.id limit 60`,
    sql`select ${c} from ${t} where not ${PENDIENTE()} and x.comparte is null order by x.id desc limit 40`,
    sql`select c.id, c.texto, c.en, c.oculto, p.id as participante, p.codigo, p.prueba, i.nombre, exists (select 1 from tacoland.silenciados s where s.participante_id = p.id) as silencio, (select count(*)::int from tacoland.reportes r where r.comentario_id = c.id and not r.atendido) as reportes
        from tacoland.comentarios c join tacoland.participantes p on p.id = c.participante_id join tacoland.asignacion_identidad a on a.participante_id = p.id join tacoland.identidades i on i.id = a.identidad_id order by reportes desc, c.id desc limit 60`,
    sql`select p.id as participante, p.codigo, i.nombre from tacoland.silenciados s join tacoland.participantes p on p.id = s.participante_id left join tacoland.asignacion_identidad a on a.participante_id = p.id left join tacoland.identidades i on i.id = a.identidad_id order by s.en desc`]);
  return { ...conf, pendientes, recientes, comentarios, silenciados };
}
/** Devuelve qué anotar en el historial. */
export async function dirigirRedes(b: Record<string, any>): Promise<{ accion: string; detalle?: any; de?: number }> {
  const sql = bd(), id = entero(b.id);
  if (b.op === 'ajustes') {
    const c: any = {}; for (const k of ['abierta', 'revisar_fotos']) if (typeof b[k] === 'boolean') c[k] = b[k];
    if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
    await sql`update tacoland.redes set ${sql(c)}`; return { accion: 'redes: ajustes', detalle: c };
  }
  if (b.op === 'silencio') {
    if (b.si) await sql`insert into tacoland.silenciados (participante_id) select id from tacoland.participantes where id = ${id} on conflict do nothing`; else await sql`delete from tacoland.silenciados where participante_id = ${id}`;
    return { accion: b.si ? 'redes: ya no puede publicar' : 'redes: puede publicar otra vez', de: id };
  }
  if (['aprobar', 'rechazar', 'borrar'].includes(b.op)) {
    const [x] = b.op === 'borrar' ? await sql`delete from tacoland.publicaciones where id = ${id} returning participante_id, red`
      : await sql`update tacoland.publicaciones set estado = ${b.op === 'aprobar' ? 'publica' : 'rechazada'}, revisada = true, aviso = null where id = ${id} returning participante_id, red`;
    if (!x) throw new Aviso('YA_NO_ESTA', 409, 'Esa publicación ya no está.');
    await sql`update tacoland.reportes set atendido = true where publicacion_id = ${id}`;
    return { accion: `redes: publicación ${{ aprobar: 'aprobada', rechazar: 'rechazada', borrar: 'borrada' }[b.op as 'borrar']}`, detalle: { red: x.red }, de: x.participante_id };
  }
  if (b.op === 'comentario_bien' || b.op === 'comentario_borrar') {
    const [x] = b.op === 'comentario_borrar' ? await sql`delete from tacoland.comentarios where id = ${id} returning participante_id` : await sql`update tacoland.comentarios set oculto = false, revisado = true where id = ${id} returning participante_id`;
    if (!x) throw new Aviso('YA_NO_ESTA', 409, 'Ese comentario ya no está.');
    await sql`update tacoland.reportes set atendido = true where comentario_id = ${id}`;
    return { accion: b.op === 'comentario_borrar' ? 'redes: comentario borrado' : 'redes: comentario aprobado', de: x.participante_id };
  }
  throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
}
