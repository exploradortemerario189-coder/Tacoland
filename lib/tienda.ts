import 'server-only';
import { bd } from './bd';
import { Aviso } from './http';
import { CATEGORIAS } from './articulos';
import { asegurarCatalogo } from './catalogo';

export type Producto = { id: number; nombre: string; descripcion: string; item: string; cantidad: number; precio: number; existencias: number | null; grupo: string; variante: string; tono: string; categoria: string };
export type Compra = { id: number; nombre: string; item: string; cantidad: number; unidades: number; total: number; estado: 'pendiente' | 'entregada' | 'devuelta'; origen: string; en: string; tono: string | null; categoria: string | null };
/** sello cambia cuando cambia algo del catálogo: así la lista completa solo se vuelve a pedir si hace falta. */
export type Tienda = { abierta: boolean; dinero: number; deuda: number; sello: string; compras: Compra[]; pagos: { activos: boolean; piso: number | null; monto: number | null; descuento: number; sinTienda: boolean; minutos: number | null; faltan: number | null; ultimos: { monto: number; en: string }[] } };

export async function tiendaDe(id: number): Promise<Tienda> {
  const sql = bd(); await sql`select tacoland.pagar()`; await asegurarCatalogo();
  const [[e], [p], [s], compras, ultimos] = await Promise.all([
    sql`select tienda_abierta, pagos_activos, minutos, ceil(minutos * 60 * (repartidos + 1) - transcurrido - extract(epoch from clock_timestamp() - revisado_en))::float8 as faltan from tacoland.economia where id = 1`,
    sql`select f.dinero::float8, f.deuda::float8, z.piso, tacoland.monto_piso(z.piso)::float8 as monto, tacoland.descuento_de(f.participante_id, now()) as descuento, exists (select 1 from tacoland.sanciones s where s.participante_id = f.participante_id and s.efecto = 'tienda' and (s.hasta is null or s.hasta > now())) as sin_tienda from tacoland.perfiles f left join tacoland.asignacion_habitacion h using (participante_id) left join tacoland.habitaciones z on z.numero = h.numero where f.participante_id = ${id}`,
    sql`select count(*) || '-' || coalesce(extract(epoch from max(tocado)), 0) as sello from tacoland.productos`,
    sql`select c.id::int, c.nombre, c.item, c.cantidad, c.unidades, c.total::float8, c.estado, c.origen, c.en, x.tono, x.categoria from tacoland.compras c left join tacoland.productos x on x.id = c.producto_id where c.participante_id = ${id} order by c.id desc limit 30`,
    sql`select monto::float8, en from tacoland.pagos where participante_id = ${id} order by id desc limit 5`]);
  return { abierta: e.tienda_abierta, dinero: p?.dinero ?? 0, deuda: p?.deuda ?? 0, sello: s.sello, compras, pagos: { activos: e.pagos_activos, piso: p?.piso ?? null, monto: p?.monto == null ? null : p.monto - Math.floor((p.monto * p.descuento) / 100), descuento: p?.descuento ?? 0, sinTienda: !!p?.sin_tienda, minutos: e.minutos, faltan: e.pagos_activos ? Math.max(0, e.faltan) : null, ultimos } } as unknown as Tienda;
}
export async function productosDe(): Promise<Producto[]> {
  const sql = bd(); await asegurarCatalogo();
  if (!(await sql`select tienda_abierta from tacoland.economia where id = 1`)[0].tienda_abierta) return [];
  return await sql`select id, nombre, descripcion, item, cantidad, precio::float8, existencias, coalesce(nullif(grupo, ''), nombre) as grupo, variante, tono, categoria from tacoland.productos where activo and item not like 'deco:%' order by grupo, precio, variante` as unknown as Producto[];
}
/** Para el menú del juego, que solo puede mostrar botones: por categorías, luego grupos y luego variantes. */
const POR_PAGINA = 30, sencillo = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function menuDe(b: any) {
  const l = await productosDe(), g = new Map<string, Producto[]>();
  const buscar = typeof b.buscar === 'string' ? sencillo(b.buscar.trim()).slice(0, 40) : '', cat = typeof b.categoria === 'string' ? b.categoria : '';
  if (typeof b.grupo === 'string') return { productos: l.filter((p) => p.grupo === b.grupo && (!cat || p.categoria === cat)).slice(0, 100).map((p) => ({ id: p.id, nombre: p.nombre, variante: p.variante, descripcion: p.descripcion, cantidad: p.cantidad, precio: p.precio, existencias: p.existencias })) };
  if (!buscar && !cat) return { categorias: CATEGORIAS.map(([id, nombre]) => ({ id, nombre, n: l.filter((p) => p.categoria === id).length })).filter((c) => c.n) };
  for (const p of l) if ((!cat || p.categoria === cat) && (!buscar || sencillo(p.nombre).includes(buscar))) g.set(p.grupo, [...(g.get(p.grupo) ?? []), p]);
  const todos = [...g], paginas = Math.max(1, Math.ceil(todos.length / POR_PAGINA)), pagina = Math.min(paginas - 1, Math.max(0, Number(b.pagina) || 0));
  return { pagina, paginas, grupos: todos.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map(([nombre, v]) => ({ nombre, n: v.length, desde: Math.min(...v.map((p) => p.precio)), hasta: Math.max(...v.map((p) => p.precio)) })) };
}
/** El precio que vio la persona viaja con la compra: si cambió mientras tanto, no se cobra otro. */
export async function comprar(id: number, b: any, origen: 'juego' | 'pagina'): Promise<number> {
  const n = [b.producto, b.unidades, b.precio];
  if (!n.every((x) => Number.isSafeInteger(x)) || typeof b.solicitud !== 'string' || b.solicitud.length < 8 || b.solicitud.length > 80) throw new Aviso('INVALIDO', 400, 'Solicitud inválida.');
  const [r] = await bd()`select tacoland.comprar(${id}, ${b.producto}, ${b.unidades}, ${b.precio}, ${origen}, ${b.solicitud})::int as compra`;
  return r.compra;
}
/** Lee "1-8, 10" como lista de habitaciones. */
export function leerHabitaciones(t: string): number[] {
  const l: number[] = [];
  for (const x of t.split(/[,;\s]+/).filter(Boolean)) { const m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(x), a = Number(m?.[1]), b = Number(m?.[2] ?? m?.[1]); if (!m || a < 1 || b > 32 || a > b) throw new Aviso('INVALIDO', 400, `No entiendo «${x}». Escribe las habitaciones así: 1-8, 10.`); for (let i = a; i <= b; i++) l.push(i); }
  return l;
}
