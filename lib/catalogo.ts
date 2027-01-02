import 'server-only';
import { bd } from './bd';
import { FONDOS } from './fondos';
import { MARCOS } from './marcos';
import { GRATIS, MASCOTAS, mueble, prohibido } from './articulos';
import { ANIMACIONES, FONDOS_T, GRATIS_T, JUNTOS, MARCOS_T, PRECIO_T } from './tarjetas';
import DATOS from './catalogo.json';

/** Objeto de Minecraft, grupo, variante, color, categoría y precio sugerido. */
/** Nick pidió que todo lo de la tienda cueste 100 veces lo propuesto; los marcos y fondos llevan el precio que ella puso. */
const POR = 100;
const LISTA: [string, string, string, string, string, number][] = [...(DATOS as [string, string, string, string, string, number][]).map((x) => [...x.slice(0, 5), x[5] * POR] as [string, string, string, string, string, number]),
  ...MASCOTAS.map(([id, n, tono, p]) => [`${id}_spawn_egg`, n, '', tono, 'mascotas', p * POR] as [string, string, string, string, string, number]),
  ...MARCOS.map((n, i) => [`deco:marco_${i}`, `Marco ${n}`, '', '#c21f3a', 'marcos', 3000] as [string, string, string, string, string, number]).slice(GRATIS.marco), ...FONDOS.map((f, i) => [`deco:fondo_${i}`, `Fondo ${f.nombre}`, '', '#c21f3a', 'fondos', 7000] as [string, string, string, string, string, number]).slice(GRATIS.fondo),
  ...MARCOS_T.map((m, i) => [`deco:tmarco_${i}`, `Marco de tarjeta ${m.nombre}`, '', '#4a2a9c', 'tarjetas', PRECIO_T.tmarco] as [string, string, string, string, string, number]).slice(GRATIS_T.tmarco), ...FONDOS_T.map((f, i) => [`deco:tfondo_${i}`, `Fondo de tarjeta ${f}`, '', '#4a2a9c', 'tarjetas', PRECIO_T.tfondo] as [string, string, string, string, string, number]).slice(GRATIS_T.tfondo),
  ...([['tanim', 'Acción', ANIMACIONES], ['tjuntos', 'Acción de pareja', JUNTOS]] as const).flatMap(([t, n, l]) => l.map((x, i) => [`deco:${t}_${i}`, `${n} ${x}`, '', t === 'tanim' ? '#e0762a' : '#e0355a', 'tarjetas', PRECIO_T[t]] as [string, string, string, string, string, number]).slice(GRATIS_T[t]))];
const VERSION = 11, completo = (i: string) => (i.includes(':') ? i : 'minecraft:' + i);
const nombre = (g: string, v: string) => (v ? `${g} (${v.toLowerCase()})` : g);
export const existe = async (id: string) => !prohibido(id) && (LISTA.some((x) => completo(x[0]) === id) || !!(await bd()`select 1 from tacoland.productos where item = ${id} limit 1`).length);

/** Pone en la tienda todo el catálogo la primera vez. Los precios que ya cambió la administración no se tocan. */
export async function asegurarCatalogo() {
  const [e] = await bd()`select catalogo from tacoland.economia where id = 1`; if (e.catalogo >= VERSION) return;
  await bd().begin(async (tx) => {
    const [x] = await tx`select catalogo from tacoland.economia where id = 1 for update`; if (x.catalogo >= VERSION) return;
    await agregar(tx, LISTA.map(([i, grupo, variante, tono, categoria, precio]) => ({ item: completo(i), nombre: nombre(grupo, variante), grupo, variante, tono, categoria, precio })), 'catalogo');
    // Los trajes ya no vienen en el paquete de Minecraft: se retiran, y si alguno llegó a venderse solo se apaga para conservar su historia
    await tx`delete from tacoland.productos p where p.item like 'taco:ropa%' and not exists (select 1 from tacoland.compras c where c.producto_id = p.id)`; await tx`update tacoland.productos set activo = false where item like 'taco:ropa%'`;
    await tx`update tacoland.economia set catalogo = ${VERSION} where id = 1`;
  });
}
const agregar = (tx: any, l: object[], origen: string) => tx`insert into tacoland.productos (item, nombre, grupo, variante, tono, categoria, precio, origen)
  select item, nombre, grupo, variante, tono, categoria, precio, ${origen} from jsonb_to_recordset(${tx.json(l)}::jsonb) as x(item text, nombre text, grupo text, variante text, tono text, categoria text, precio bigint)
  on conflict (item) where origen <> 'manual' do nothing`;

/** Objetos de otros complementos del servidor (los muebles). El juego manda [nombre técnico, si es comida]. */
export async function recibirObjetos(l: unknown): Promise<number> {
  const v = (Array.isArray(l) ? l : []).slice(0, 400).filter((x) => Array.isArray(x) && typeof x[0] === 'string' && x[0].length <= 150 && /^[A-Za-z0-9_.-]+:[A-Za-z0-9_./-]+$/.test(x[0]) && !/^(minecraft|taco):/.test(x[0]) && !x[1] && !prohibido(x[0]) && !/(debug|dummy|icon|invisible|spawn)/i.test(x[0])) as [string][];
  if (!v.length) return 0;
  const [{ n }] = await bd()`select count(*)::int n from tacoland.productos where origen = 'mod'`; if (n > 6000) return 0;
  const r = await agregar(bd(), v.map(([item]) => { const m = mueble(item); return { item, nombre: nombre(m.grupo, m.variante), ...m, precio: m.precio * POR, categoria: 'mod' }; }), 'mod');
  return r.count;
}
