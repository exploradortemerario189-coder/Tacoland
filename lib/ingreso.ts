import 'server-only';
import { cifrar, PROVISIONAL, verificar } from './cripto.mjs';

const FALLOS = 5;
/** Acepta "t-o-a-0-1", "TOA01" o "T O A 0 1". */
export const leerCodigo = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).split('').join('-');
type Resultado = { mal: true } | { faltan: number } | { p: any };
/** Revisa ID y PIN dentro de una transacción. Lo usan la página y el servidor de Minecraft, así que comparten el tope de intentos. */
export async function comprobar(tx: any, codigo: string, pin: string): Promise<Resultado> {
  const [p] = await tx`select *, bloqueado_hasta > now() as bloqueado, ceil(extract(epoch from bloqueado_hasta - now()) / 60)::int as faltan
                       from tacoland.participantes where codigo = ${codigo} for update`;
  if (!p) { await verificar(pin, '00'.repeat(16), '00'.repeat(32)); return { mal: true }; }
  if (p.bloqueado) return { faltan: p.faltan };
  const provisional = p.prueba && p.pin_provisional;
  if (!/^\d{4}$/.test(pin) || !(await verificar(pin, p.pin_salt, p.pin_hash, provisional ? PROVISIONAL : undefined))) {
    const cierra = p.intentos + 1 >= FALLOS;
    // 5 fallos: 5 min; cada bloqueo seguido dura el doble, hasta 60 min
    const min = Math.min(60, 5 * 2 ** p.bloqueos);
    await tx`update tacoland.participantes set intentos = ${cierra ? 0 : p.intentos + 1}, bloqueos = bloqueos + ${cierra ? 1 : 0},
             bloqueado_hasta = ${cierra ? tx`now() + ${min} * interval '1 minute'` : tx`null`} where id = ${p.id}`;
    if (cierra) await tx`insert into tacoland.historial (actor, accion, participante_id, detalle) values ('servidor', 'bloqueo por intentos fallidos', ${p.id}, ${tx.json({ minutos: min })})`;
    return cierra ? { faltan: min } : { mal: true };
  }
  await tx`update tacoland.participantes set intentos = 0, bloqueos = 0, bloqueado_hasta = null where id = ${p.id}`;
  if (provisional) { const c = await cifrar(pin); await tx`update tacoland.participantes set pin_salt = ${c.salt}, pin_hash = ${c.hash}, pin_provisional = false where id = ${p.id}`; }
  return { p };
}
