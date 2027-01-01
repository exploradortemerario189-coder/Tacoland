import 'server-only';
import { bd } from './bd';
import { Aviso } from './http';
import { GRATIS } from './articulos';
import { asegurarCatalogo } from './catalogo';
import type { Sancion } from './sanciones';
import { FONDOS } from './fondos';
import { COLORES, MARCOS } from './marcos';
import { mascara, NOMBRES } from './mascaras.mjs';

export type Perfil = { nombre: string | null; edad: number | null; genero: 'hombre' | 'mujer' | null; historia: string; foto: number | null; deuda: number; dinero: number; fondo: number; marco: number; color: number;
  sanciones: Sancion[]; mascara: boolean; adornos: Adornos };
/** Lo que ya es suyo y lo que cuesta el resto. */
export type Adornos = { abierta: boolean; mios: { marco: number[]; fondo: number[] }; venta: Record<string, { id: number; precio: number }> };

// Si la administración cambia un nombre, la máscara se sigue encontrando por su número de identidad
const cualMascara = (nombre: string | null, id: number | null): string | null => (nombre && NOMBRES.includes(nombre) ? nombre : id ? NOMBRES[id - 1] ?? null : null);

/** Posición de la máscara en la lista, que es la misma del complemento de Minecraft; -1 si no tiene. */
export const numeroMascara = (nombre: string | null, id: number | null) => NOMBRES.indexOf(cualMascara(nombre, id) ?? '');

/** La máscara sola como imagen, en pixel art y con medidas fijas para que cualquier navegador la muestre. */
export const imagenMascara = async (id: number) => pintar((await bd()`select i.id, i.nombre from tacoland.asignacion_identidad a join tacoland.identidades i on i.id = a.identidad_id where a.participante_id = ${id}`)[0]);
/** La misma imagen buscando por identidad; solo de las que ya tienen dueño. */
export const imagenDeIdentidad = async (id: number) => pintar((await bd()`select i.id, i.nombre from tacoland.identidades i where i.id = ${id} and exists (select 1 from tacoland.asignacion_identidad a where a.identidad_id = i.id)`)[0]);
function pintar(f: any) {
  const cual = f ? cualMascara(f.nombre, f.id) : null;
  if (!cual) throw new Aviso('SIN_MASCARA', 404, 'Sin máscara todavía.');
  const px: { x: number; y: number; color: string }[] = mascara(cual), xs = px.map((q) => q.x), ys = px.map((q) => q.y), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 16}" height="${h * 16}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${px.map((q) => `<rect x="${q.x - x}" y="${q.y - y}" width="1" height="1" fill="${q.color}"/>`).join('')}</svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, no-cache' } });
}

/** Perfil completo de un participante. La máscara sale de la identidad que ya le tocó; si aún no tiene, va vacía. */
export async function perfilDe(id: number): Promise<Perfil> {
  await asegurarCatalogo();
  const [[p], sanciones, mios, venta, [e]] = await Promise.all([
    bd()`select f.nombre, f.edad, coalesce(f.historia, '') as historia, (extract(epoch from f.foto_en) * 1000)::float8 as foto, coalesce(f.deuda, 0)::float8 as deuda, coalesce(f.dinero, 0)::float8 as dinero,
           coalesce(f.fondo, 0)::int as fondo, coalesce(f.marco, 0)::int as marco, coalesce(f.color, 0)::int as color, ai.genero, ai.identidad_id, i.nombre as identidad
         from tacoland.participantes q left join tacoland.perfiles f on f.participante_id = q.id
         left join tacoland.asignacion_identidad ai on ai.participante_id = q.id left join tacoland.identidades i on i.id = ai.identidad_id where q.id = ${id}`,
    bd()`select id::int, motivo, efecto, porcentaje, monto::float8, creada_en, hasta, (hasta is null or hasta > tacoland.reloj()) as activa, ceil(extract(epoch from hasta - tacoland.reloj()))::float8 as faltan from tacoland.sanciones where participante_id = ${id} order by (hasta is null or hasta > tacoland.reloj()) desc, id desc`,
    bd()`select tipo, numero from tacoland.adornos where participante_id = ${id}`, bd()`select id, item, precio::float8 from tacoland.productos where activo and item ~ '^deco:(marco|fondo)_'`, bd()`select tienda_abierta or tacoland.es_prueba(${id}) as tienda_abierta from tacoland.economia where id = 1`]);
  const { identidad_id, identidad, ...resto } = p;
  const de = (t: 'marco' | 'fondo') => [...Array(GRATIS[t]).keys(), ...mios.filter((x) => x.tipo === t).map((x) => x.numero)];
  return { ...resto, sanciones, adornos: { abierta: e.tienda_abierta, mios: { marco: de('marco'), fondo: de('fondo') }, venta: Object.fromEntries(venta.map((x) => [x.item.slice(5), { id: x.id, precio: x.precio }])) }, mascara: !!cualMascara(identidad, identidad_id) } as unknown as Perfil;
}
export const LIMITE_HISTORIA = 2000;

/** Acepta solo JPEG, PNG o WebP reales: se revisa el contenido, no lo que diga el navegador. */
export function leerFoto(v: unknown): { datos: Buffer; mime: string } {
  const m = typeof v === 'string' ? /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(v) : null;
  const datos = m ? Buffer.from(m[1], 'base64') : Buffer.alloc(0);
  const mime = datos.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'image/jpeg'
    : datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png'
    : datos.subarray(0, 4).toString('latin1') === 'RIFF' && datos.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : null;
  if (!mime) throw new Aviso('FOTO', 400, 'Esa imagen no se pudo leer. Prueba con otra foto.');
  if (datos.length > 450_000) throw new Aviso('FOTO', 413, 'La imagen pesa demasiado. Prueba con otra foto.');
  return { datos, mime };
}
export function leerHistoria(v: string) {
  const t = v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
  if (t.length > LIMITE_HISTORIA) throw new Aviso('HISTORIA', 400, `La historia puede tener hasta ${LIMITE_HISTORIA} letras.`);
  return t;
}
/** Nombre real y edad: los puede escribir el participante o la administración. */
export function leerDatos(b: any) {
  const c: { nombre?: string | null; edad?: number | null } = {};
  if (typeof b.nombre === 'string') { c.nombre = b.nombre.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() || null; if ((c.nombre?.length ?? 0) > 80) throw new Aviso('INVALIDO', 400, 'El nombre puede tener hasta 80 letras.'); }
  if (b.edad !== undefined) { c.edad = b.edad === '' || b.edad === null ? null : Number(b.edad); if (c.edad !== null && !(Number.isInteger(c.edad) && c.edad >= 1 && c.edad <= 120)) throw new Aviso('INVALIDO', 400, 'Escribe la edad en años, entre 1 y 120.'); }
  return c;
}
/** Decoración del perfil: fondo, marco de la foto y color del marco. */
export function leerDecoracion(b: any) {
  const c: { fondo?: number; marco?: number; color?: number } = {};
  for (const [k, tope] of [['fondo', FONDOS.length], ['marco', MARCOS.length], ['color', COLORES.length]] as const) if (b[k] !== undefined) {
    if (!Number.isInteger(b[k]) || b[k] < 0 || b[k] >= tope) throw new Aviso('INVALIDO', 400, 'Esa opción no existe.');
    c[k] = b[k]; }
  return c;
}
export const respuestaFoto = (f: any) => {
  if (!f?.foto) throw new Aviso('SIN_FOTO', 404, 'Sin foto.');
  return new Response(new Uint8Array(f.foto), { headers: { 'Content-Type': f.foto_mime, 'Cache-Control': 'private, no-cache' } });
};
/** Solo se puede poner lo que es gratis o ya se compró. */
export async function revisarAdornos(id: number, c: { fondo?: number; marco?: number }) {
  for (const t of ['marco', 'fondo'] as const) { const n = c[t]; if (n !== undefined && n >= GRATIS[t] && !(await bd()`select 1 from tacoland.adornos where participante_id = ${id} and tipo = ${t} and numero = ${n}`).length) throw new Aviso('SIN_COMPRAR', 403, t === 'marco' ? 'Primero compra ese marco.' : 'Primero compra ese fondo.'); }
}
