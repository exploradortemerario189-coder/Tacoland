import 'server-only';
import { bd } from './bd';
import { Aviso } from './http';
import { asegurarCatalogo } from './catalogo';
import { numeroMascara } from './perfil';
import { ANIMACIONES, EFECTOS, FONDOS_T, GRATIS_T, JUNTOS, MARCOS_T, MOVIMIENTOS, SE_COMPRA, type Pieza_T, type Tarjeta } from './tarjetas';

/** A cada quien se le nombra por el número de su identidad: el ID de los demás nunca sale de aquí. La habitación sí se muestra, por decisión de la dirección. */
export type Persona = { id: number; nombre: string; genero: 'hombre' | 'mujer' | null; pareja: number | null; habitacion: number; /** La ven todos, por decisión de la dirección. */ pieza: { nombre: string; bando: string; simbolo: { cuerpo: string; detalle: string } } | null; mascara: number; skin: number | null; tarjeta: Tarjeta };
export type Propuesta = { id: number; tipo: 'boda' | 'divorcio'; persona: number; mia: boolean; yo: number; otro: number };
export type Civil = { yo: number | null; dinero: number; precio: number; personas: Persona[]; propuestas: Propuesta[]; minis: Record<number, string>;
  adornos: { abierta: boolean; mios: Record<Pieza_T, number[]>; venta: Record<string, { id: number; precio: number; nombre: string }> } };
const TARJETA = { fondo: 0, marco: 0, color1: '#8a1a2e', color2: '#e8ab35', movimiento: 1, efecto: 0, animacion: 1, juntos: 1 };

/** «id» es quien mira; con 0 mira la administración, que ve a todos pero no tiene tarjeta. */
export async function civilDe(id: number): Promise<Civil> {
  await asegurarCatalogo(); const sql = bd();
  const [gente, propuestas, [e], [p], mios, venta, minis] = await Promise.all([
    sql`select p.id as pid, i.id, i.nombre, h.numero as habitacion, a.genero, tacoland.pareja_de(p.id) as con, t.fondo, t.marco, t.color1, t.color2, t.movimiento, t.efecto, t.animacion, t.juntos, (extract(epoch from t.skin_en) * 1000)::float8 as skin,
          case when z.id is null then null else jsonb_build_object('nombre', z.nombre, 'bando', z.bando, 'simbolo', z.simbolo) end as pieza
        from tacoland.participantes p join tacoland.asignacion_identidad a on a.participante_id = p.id join tacoland.identidades i on i.id = a.identidad_id
        join tacoland.asignacion_habitacion h on h.participante_id = p.id left join tacoland.tarjetas t on t.participante_id = p.id
        left join tacoland.asignacion_pieza ap on ap.participante_id = p.id left join tacoland.tipos_pieza z on z.id = ap.tipo_id
        where not p.prueba or p.id = ${id} order by h.numero, i.nombre`,
    sql`select id::int, tipo, de, para, paga_de::float8, paga_para::float8 from tacoland.propuestas where de = ${id} or para = ${id} order by id`,
    sql`select precio_boda::float8 as precio, tienda_abierta or tacoland.es_prueba(${id}) as abierta from tacoland.economia where id = 1`,
    sql`select dinero::float8 from tacoland.perfiles where participante_id = ${id}`,
    sql`select tipo, numero from tacoland.adornos where participante_id = ${id} and tipo in ('tmarco', 'tfondo', 'tanim', 'tjuntos')`,
    sql`select id, item, nombre, precio::float8 from tacoland.productos where activo and item ~ '^deco:t(marco|fondo|anim|juntos)_'`,
    sql`select id, mini from tacoland.fondos_tarjeta`]);
  const de = new Map(gente.map((g) => [g.pid, g.id])), yo = gente.find((g) => g.pid === id);
  const personas = gente.map((g) => ({ id: g.id, nombre: g.nombre, genero: g.genero, pareja: g.con ? de.get(g.con) ?? null : null,
    habitacion: g.habitacion, pieza: g.pieza, mascara: numeroMascara(g.nombre, g.id), skin: g.skin ?? null, tarjeta: g.color1 ? { fondo: g.fondo, marco: g.marco, color1: g.color1, color2: g.color2, movimiento: g.movimiento, efecto: g.efecto, animacion: g.animacion, juntos: g.juntos } : TARJETA }));
  // La boda de la cuenta de pruebas solo la ve ella, en las dos tarjetas
  const mia = personas.find((g) => g.id === yo?.id), suya = mia?.pareja ? personas.find((g) => g.id === mia.pareja) : undefined; if (suya && !suya.pareja) suya.pareja = mia!.id;
  // Dos personas distintas podrían llevar la misma identidad solo si una es la cuenta de pruebas: entonces gana la suya
  const de_ = (t: Pieza_T) => [...Array.from({ length: GRATIS_T[t] }, (_, i) => i), ...mios.filter((m) => m.tipo === t).map((m) => m.numero)];
  return { yo: yo?.id ?? null, dinero: p?.dinero ?? 0, precio: e.precio, personas,
    propuestas: propuestas.filter((x) => de.has(x.de) && de.has(x.para)).map((x) => { const mia = x.de === id; return { id: x.id, tipo: x.tipo, persona: de.get(mia ? x.para : x.de)!, mia, yo: mia ? x.paga_de : x.paga_para, otro: mia ? x.paga_para : x.paga_de }; }),
    minis: Object.fromEntries(minis.map((m) => [m.id, m.mini])),
    adornos: { abierta: e.abierta, mios: { tmarco: de_('tmarco'), tfondo: de_('tfondo'), tanim: de_('tanim'), tjuntos: de_('tjuntos') }, venta: Object.fromEntries(venta.map((v) => [v.item.slice(5), { id: v.id, precio: v.precio, nombre: v.nombre }])) } } as Civil;
}
/** De número de identidad a participante. */
export async function participanteDe(identidad: unknown, mira: number): Promise<number> {
  const n = Number(identidad), [f] = Number.isSafeInteger(n) ? await bd()`select participante_id as id from tacoland.asignacion_identidad where identidad_id = ${n} and (not prueba or participante_id = ${mira}) order by prueba limit 1` : [];
  if (!f) throw new Aviso('PERSONA_INVALIDA', 409); return f.id;
}
export async function decorar(id: number, b: any) {
  const c: Partial<Tarjeta> = {}, entero = (k: 'marco' | 'movimiento' | 'efecto' | 'animacion' | 'juntos', tope: number) => { if (b[k] === undefined) return; if (!Number.isInteger(b[k]) || b[k] < 0 || b[k] >= tope) throw new Aviso('INVALIDO', 400, 'Esa opción no existe.'); c[k] = b[k]; };
  entero('marco', MARCOS_T.length); entero('movimiento', MOVIMIENTOS.length); entero('efecto', EFECTOS.length); entero('animacion', ANIMACIONES.length); entero('juntos', JUNTOS.length);
  for (const k of ['color1', 'color2'] as const) if (b[k] !== undefined) { const v = String(b[k]).toLowerCase(); if (!/^#[0-9a-f]{6}$/.test(v)) throw new Aviso('INVALIDO', 400, 'Ese color no existe.'); c[k] = v; }
  if (b.fondo !== undefined) { if (!Number.isInteger(b.fondo) || b.fondo < 0 || (b.fondo >= FONDOS_T.length && !(await bd()`select 1 from tacoland.fondos_tarjeta where id = ${b.fondo > 2e9 ? 0 : b.fondo}`).length)) throw new Aviso('INVALIDO', 400, 'Ese fondo no existe.'); c.fondo = b.fondo; }
  if (!Object.keys(c).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
  for (const [k, t] of Object.entries(SE_COMPRA) as [keyof typeof SE_COMPRA, Pieza_T][]) { const n = c[k]; if (n !== undefined && n >= GRATIS_T[t] && !(await bd()`select 1 from tacoland.adornos where participante_id = ${id} and tipo = ${t} and numero = ${n}`).length) throw new Aviso('SIN_COMPRAR', 403, `Primero compra ${{ tmarco: 'ese marco', tfondo: 'ese fondo', tanim: 'esa acción', tjuntos: 'esa acción de pareja' }[t]}.`); }
  if (!(await bd()`select tacoland.termino(${id}) as si`)[0].si) throw new Aviso('SIN_TERMINAR', 409);
  await bd()`insert into tacoland.tarjetas ${bd()({ participante_id: id, ...c })} on conflict (participante_id) do update set ${bd()(c)}`;
}
/** Solo entra un PNG con medidas de skin; «null» la quita. */
export async function guardarSkin(id: number, v: unknown) {
  if (v === null) { await bd()`update tacoland.tarjetas set skin = null, skin_en = null where participante_id = ${id}`; return; }
  const m = typeof v === 'string' ? /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(v) : null, d = m ? Buffer.from(m[1], 'base64') : Buffer.alloc(0);
  const w = d.length > 33 ? d.readUInt32BE(16) : 0, h = w ? d.readUInt32BE(20) : 0;
  if (d.subarray(0, 8).toString('latin1') !== '\x89PNG\r\n\x1a\n' || d.subarray(12, 16).toString('latin1') !== 'IHDR' || ![64, 128].includes(w) || !(h === w || (w === 64 && h === 32))) throw new Aviso('SKIN', 400, 'Eso no parece una skin. Tiene que ser el archivo de 64 × 64.');
  if (d.length > 70_000) throw new Aviso('SKIN', 413, 'Esa skin pesa demasiado.');
  if (!(await bd()`select tacoland.termino(${id}) as si`)[0].si) throw new Aviso('SIN_TERMINAR', 409);
  await bd()`insert into tacoland.tarjetas (participante_id, skin, skin_en) values (${id}, ${d}, now()) on conflict (participante_id) do update set skin = excluded.skin, skin_en = excluded.skin_en`;
}
/** Lo que dice el juego debajo del nombre. */
export const textoCivil = (genero: string | null, pareja: string | null) => { const a = genero === 'mujer' ? 'a' : 'o'; return pareja ? `Casad${a} con ${pareja}` : `Solter${a}`; };
