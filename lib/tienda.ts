import 'server-only';
import { bd } from './bd';
import { Aviso } from './http';

export type Producto = { id: number; nombre: string; descripcion: string; item: string; cantidad: number; precio: number; existencias: number | null };
export type Compra = { id: number; nombre: string; item: string; cantidad: number; unidades: number; total: number; estado: 'pendiente' | 'entregada' | 'devuelta'; origen: string; en: string };
export type Tienda = { abierta: boolean; dinero: number; deuda: number; productos: Producto[]; compras: Compra[]; pagos: { activos: boolean; piso: number | null; monto: number | null; minutos: number | null; ultimos: { monto: number; en: string }[] } };

export async function tiendaDe(id: number): Promise<Tienda> {
  const sql = bd(); await sql`select tacoland.pagar()`;
  const [[e], [p], productos, compras, ultimos] = await Promise.all([
    sql`select tienda_abierta, pagos_activos, minutos from tacoland.economia where id = 1`,
    sql`select f.dinero::float8, f.deuda::float8, z.piso, tacoland.monto_piso(z.piso)::float8 as monto from tacoland.perfiles f left join tacoland.asignacion_habitacion h using (participante_id) left join tacoland.habitaciones z on z.numero = h.numero where f.participante_id = ${id}`,
    sql`select id, nombre, descripcion, item, cantidad, precio::float8, existencias from tacoland.productos where activo order by precio, nombre`,
    sql`select id::int, nombre, item, cantidad, unidades, total::float8, estado, origen, en from tacoland.compras where participante_id = ${id} order by id desc limit 30`,
    sql`select monto::float8, en from tacoland.pagos where participante_id = ${id} order by id desc limit 5`]);
  return { abierta: e.tienda_abierta, dinero: p?.dinero ?? 0, deuda: p?.deuda ?? 0, productos: e.tienda_abierta ? productos : [], compras, pagos: { activos: e.pagos_activos, piso: p?.piso ?? null, monto: p?.monto ?? null, minutos: e.minutos, ultimos } } as unknown as Tienda;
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
