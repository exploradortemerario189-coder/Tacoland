'use client';
import { useState, type FormEvent } from 'react';
import { COMUNES, TODOS_LOS_IDS } from '@/lib/objetos';
import type { Enviar } from './Direccion';
import { Icono } from './Tienda';

const cifra = (v: number) => v.toLocaleString('es-GT');
const nombreDe = (id: string) => COMUNES.find((x) => x[1] === id)?.[0] ?? id.replace('minecraft:', '');
/** Lo escrito puede ser "Pan" o "bread"; se guarda siempre el nombre técnico. */
const idDe = (t: string) => { const q = t.trim().toLowerCase(); return COMUNES.find((x) => x[0].toLowerCase() === q)?.[1] ?? (q ? 'minecraft:' + q.replace(/^minecraft:/, '').replace(/\s+/g, '_') : ''); };
const rangos = (l: number[]) => { const r: string[] = []; for (let i = 0; i < l.length; ) { let j = i; while (l[j + 1] === l[j] + 1) j++; r.push(j > i ? `${l[i]}-${l[j]}` : `${l[i]}`); i = j + 1; } return r.join(', '); };
export default function TiendaAdmin({ d, enviar }: { d: any; enviar: Enviar }) {
  const e = d.economia;
  return <><section className="panel"><h2>Tienda {e.tienda_abierta ? 'abierta' : 'cerrada'}</h2><p>{e.tienda_abierta ? 'Los participantes pueden comprar en la página y en el juego.' : 'Nadie puede comprar todavía. Agrega tus productos y ábrela cuando quieras.'}</p><button className={`btn ${e.tienda_abierta ? 'claro' : ''}`} style={{ marginTop: 12 }} onClick={() => enviar('economia', { tienda_abierta: !e.tienda_abierta }, e.tienda_abierta ? 'Tienda cerrada.' : 'Tienda abierta.')}>{e.tienda_abierta ? 'Cerrar la tienda' : 'Abrir la tienda'}</button></section>
    <section><h2>Agregar un producto</h2><Producto enviar={enviar} /></section>
    <section><h2>Productos</h2>{d.productos.length ? <div className="pz-grid">{d.productos.map((p: any) => <Producto key={p.id} p={p} enviar={enviar} />)}</div> : <p className="nota">Todavía no hay productos.</p>}</section>
    <Pagos d={d} enviar={enviar} />
    <section><h2>Últimas 100 compras</h2>{d.compras.length ? <div className="tabla"><table><thead><tr>{['Fecha y hora', 'Quién', 'Producto', 'Total', 'Desde', 'Estado', 'Acciones'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{d.compras.map((c: any) => <tr key={c.id}><td>{new Date(c.en).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{c.identidad ?? '—'} ({c.codigo})</td><td>{c.nombre} × {c.unidades}</td><td>{cifra(c.total)}</td><td>{c.origen === 'juego' ? 'El juego' : 'La página'}</td><td>{{ pendiente: 'Por entregar', entregada: 'Entregada', devuelta: 'Devuelta' }[c.estado as string]}</td><td>{c.estado === 'pendiente' && <button className="btn claro" onClick={() => { if (confirm(`¿Devolver ${cifra(c.total)} a ${c.identidad ?? c.codigo}? Ya no recibirá ${c.nombre}.`)) enviar('devolver', { compra: c.id }, 'Dinero devuelto.'); }}>Devolver</button>}</td></tr>)}</tbody></table></div> : <p className="nota">Todavía no hay compras.</p>}</section>
    <datalist id="objetos">{COMUNES.map(([n]) => <option key={n} value={n} />)}{TODOS_LOS_IDS.map((x) => <option key={x} value={x} />)}</datalist></>;
}
function Producto({ p, enviar }: { p?: any; enviar: Enviar }) {
  const [f, setF] = useState<Record<string, string>>({});
  const base: Record<string, string> = p ? { objeto: nombreDe(p.item), nombre: p.nombre, descripcion: p.descripcion, cantidad: String(p.cantidad), precio: String(p.precio), existencias: p.existencias === null ? '' : String(p.existencias) } : { objeto: '', nombre: '', descripcion: '', cantidad: '1', precio: '', existencias: '' };
  const v = (k: string) => f[k] ?? base[k], s = (k: string) => (x: any) => setF({ ...f, [k]: x.target.value });
  const guardar = async (x: FormEvent) => { x.preventDefault(); const { objeto, ...r } = p ? f : { ...base, ...f }; const c: any = { ...r, ...(objeto !== undefined && { item: idDe(objeto) }) }; if (!p && !c.nombre) c.nombre = objeto; if (await enviar('producto', p ? { id: p.id, ...c } : c, p ? 'Producto guardado.' : `${c.nombre} agregado.`)) setF({}); };
  return <form className="pz-card" style={p && !p.activo ? { opacity: .75 } : undefined} onSubmit={guardar}>
    {p && <div className="cab" style={{ gridTemplateColumns: '64px 1fr' }}><Icono item={p.item} /><div><h3>{p.nombre}</h3><p>{p.activo ? 'A la venta' : 'Fuera de venta'} · {p.ventas === 1 ? '1 venta' : `${p.ventas} ventas`}</p></div></div>}
    <label>Objeto de Minecraft<input list="objetos" value={v('objeto')} onChange={s('objeto')} placeholder="Escribe: Pan, Antorcha, Espada…" autoComplete="off" required /></label>
    <label>Nombre en la tienda<input value={v('nombre')} onChange={s('nombre')} maxLength={60} placeholder={v('objeto') || 'Igual que el objeto'} autoComplete="off" /></label>
    <label>Descripción (opcional)<input value={v('descripcion')} onChange={s('descripcion')} maxLength={200} autoComplete="off" /></label>
    <div className="dos" style={{ gridTemplateColumns: '1fr 1fr' }}><label>Precio<input type="number" min={0} step={1} value={v('precio')} onChange={s('precio')} required /></label><label>Cuántos entrega<input type="number" min={1} max={256} step={1} value={v('cantidad')} onChange={s('cantidad')} required /></label></div>
    <label>Existencias (vacío = sin límite)<input type="number" min={0} step={1} value={v('existencias')} onChange={s('existencias')} /></label>
    <div className="fila"><button className="btn" disabled={!!p && !Object.keys(f).length}>{p ? 'Guardar' : 'Agregar producto'}</button>{p && <><button type="button" className="btn claro" onClick={() => enviar('producto', { id: p.id, activo: !p.activo }, p.activo ? `${p.nombre} salió de la venta.` : `${p.nombre} está a la venta.`)}>{p.activo ? 'Quitar de la venta' : 'Poner a la venta'}</button><button type="button" className="btn claro" onClick={() => { if (confirm(`¿Borrar ${p.nombre}? Las compras ya hechas se conservan.`)) enviar('producto', { id: p.id, borrar: true }, 'Producto borrado.'); }}>Borrar</button></>}</div></form>;
}
function Pagos({ d, enviar }: { d: any; enviar: Enviar }) {
  const e = d.economia, guardados: string[] = []; for (const x of d.pisos) guardados[x.piso - 1] = rangos(x.habitaciones);
  const [f, setF] = useState<Record<string, string>>({}), [pisos, setPisos] = useState<string[] | null>(null);
  const v = (k: string) => f[k] ?? String(e[k] ?? ''), s = (k: string) => (x: any) => setF({ ...f, [k]: x.target.value }), l = pisos ?? Array.from({ length: guardados.length }, (_, i) => guardados[i] ?? '');
  // Vista previa con la regla: desde el piso 3, cada uno gana la suma de los dos de abajo
  const gana: (number | null)[] = []; for (let i = 0; i < l.length; i++) gana.push(i < 2 ? (v(`monto${i + 1}`) === '' ? null : Number(v(`monto${i + 1}`))) : gana[i - 1] === null || gana[i - 2] === null ? null : gana[i - 1]! + gana[i - 2]!);
  const cuantos = (n: number) => { if (!Number.isInteger(n) || n < 0 || n > 20) return; setPisos(Array.from({ length: n }, (_, i) => l[i] ?? '')); };
  const parejo = () => setPisos(l.map((_, i) => { const a = Math.floor((i * 32) / l.length) + 1, b = Math.floor(((i + 1) * 32) / l.length); return a === b ? `${a}` : `${a}-${b}`; }));
  const guardar = async (x: FormEvent) => { x.preventDefault(); if (await enviar('economia', { ...f, ...(pisos && { pisos }) }, 'Pagos guardados.')) { setF({}); setPisos(null); } };
  const sucio = !!pisos || !!Object.keys(f).length;
  return <section className="panel"><h2>Pagos por piso {e.pagos_activos ? 'en marcha' : 'en pausa'}</h2><p>Tú pones lo que ganan los pisos 1 y 2. Desde el 3, cada piso gana la suma de los dos de abajo.</p>
    <form className="dos" style={{ marginTop: 14 }} onSubmit={guardar}>
      <label>Gana el piso 1<input type="number" min={0} step={1} value={v('monto1')} onChange={s('monto1')} required /></label><label>Gana el piso 2<input type="number" min={0} step={1} value={v('monto2')} onChange={s('monto2')} required /></label>
      <label>Se paga cada (minutos)<input type="number" min={1} max={10080} step={1} value={v('minutos')} onChange={s('minutos')} placeholder="60 = cada hora" required /></label>
      <label>¿A quién se le paga?<select value={v('a_quien')} onChange={s('a_quien')} required><option value="" disabled>Elige una opción</option><option value="conectados">Solo a quien esté dentro del juego</option><option value="todos">A todos, aunque no estén jugando</option></select></label>
      <label>¿Cuántos pisos hay?<input type="number" min={1} max={20} step={1} value={l.length || ''} onChange={(x) => cuantos(Number(x.target.value))} required /></label>
      <div style={{ alignSelf: 'end' }}><button type="button" className="btn claro" disabled={!l.length} onClick={parejo}>Repartir las 32 habitaciones parejo</button></div>
      <div style={{ gridColumn: '1/-1', display: 'grid', gap: 10 }}>{l.map((t, i) => <label key={i}>Piso {i + 1}{gana[i] !== null && !Number.isNaN(gana[i]) && ` · gana ${cifra(gana[i]!)}`}<input value={t} onChange={(x) => setPisos(l.map((q, j) => (j === i ? x.target.value : q)))} placeholder="Habitaciones, por ejemplo: 1-8, 10" autoComplete="off" /></label>)}</div>
      <div className="fila"><button className="btn" disabled={!sucio}>Guardar pagos</button><button type="button" className={`btn ${e.pagos_activos ? 'peligro' : ''}`} disabled={sucio && !e.pagos_activos} onClick={() => { if (e.pagos_activos || confirm('¿Empezar los pagos? El tiempo de todos empieza a contar desde ahora.')) enviar('economia', { pagos_activos: !e.pagos_activos, desde_cero: !e.pagos_activos }, e.pagos_activos ? 'Pagos en pausa.' : 'Los pagos están en marcha.'); }}>{e.pagos_activos ? 'Pausar los pagos' : 'Empezar los pagos'}</button>{sucio && !e.pagos_activos && <span>Guarda los cambios antes de empezar.</span>}</div></form></section>;
}
