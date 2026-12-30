'use client';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CATEGORIAS, nombreCategoria } from '@/lib/articulos';
import type { Enviar } from './Direccion';
import { pedir } from './Espectaculo';
import Icono from './Icono';
import { agrupar, coincide } from './Tienda';

const cifra = (v: number) => v.toLocaleString('es-GT');
const rangos = (l: number[]) => { const r: string[] = []; for (let i = 0; i < l.length; ) { let j = i; while (l[j + 1] === l[j] + 1) j++; r.push(j > i ? `${l[i]}-${l[j]}` : `${l[i]}`); i = j + 1; } return r.join(', '); };
const reloj = (seg: number) => { const m = Math.max(1, Math.ceil(seg / 60)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
export default function TiendaAdmin({ d, enviar }: { d: any; enviar: Enviar }) {
  const e = d.economia;
  return <><Pagos d={d} enviar={enviar} />
    <section className="panel"><h2>Tienda {e.tienda_abierta ? 'abierta' : 'cerrada'}</h2><p>{e.tienda_abierta ? 'Los participantes pueden comprar en la página y en el juego.' : 'Nadie puede comprar todavía. Revisa los precios y ábrela cuando quieras.'}</p><button className={`btn ${e.tienda_abierta ? 'claro' : ''}`} style={{ marginTop: 12 }} onClick={() => enviar('economia', { tienda_abierta: !e.tienda_abierta }, e.tienda_abierta ? 'Tienda cerrada.' : 'Tienda abierta.')}>{e.tienda_abierta ? 'Cerrar la tienda' : 'Abrir la tienda'}</button></section>
    <Productos sello={e.sello} enviar={enviar} />
    <section><h2>Últimas 100 compras</h2>{d.compras.length ? <div className="tabla"><table><thead><tr>{['Fecha y hora', 'Quién', 'Producto', 'Total', 'Desde', 'Estado', 'Acciones'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{d.compras.map((c: any) => <tr key={c.id}><td>{new Date(c.en).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{c.identidad ?? '—'} ({c.codigo})</td><td>{c.nombre} × {c.unidades}</td><td>{cifra(c.total)}</td><td>{c.origen === 'juego' ? 'El juego' : 'La página'}</td><td>{{ pendiente: 'Por entregar', entregada: 'Entregada', devuelta: 'Devuelta' }[c.estado as string]}</td><td>{c.estado === 'pendiente' && <button className="btn claro" onClick={() => { if (confirm(`¿Devolver ${cifra(c.total)} a ${c.identidad ?? c.codigo}? Ya no recibirá ${c.nombre}.`)) enviar('devolver', { compra: c.id }, 'Dinero devuelto.'); }}>Devolver</button>}</td></tr>)}</tbody></table></div> : <p className="nota">Todavía no hay compras.</p>}</section></>;
}
const POR = 24;
function Productos({ sello, enviar }: { sello: string; enviar: Enviar }) {
  const [l, setL] = useState<any[] | null>(null), [cat, setCat] = useState(''), [texto, setTexto] = useState(''), [pag, setPag] = useState(0), [porc, setPorc] = useState(''), [igual, setIgual] = useState('');
  useEffect(() => { let vivo = true; pedir<any[]>('/api/admin/productos').then((x) => { if (vivo) setL(x); }, () => {}); return () => { vivo = false; }; }, [sello]);
  const q = texto.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), g = useMemo(() => agrupar((l ?? []).filter((p) => (!cat || p.categoria === cat) && (!q || coincide(p, q)))), [l, cat, q]);
  const paginas = Math.max(1, Math.ceil(g.length / POR)), p = Math.min(pag, paginas - 1), donde = cat ? nombreCategoria(cat) : 'toda la tienda', venta = l?.filter((x) => x.activo).length ?? 0;
  return <section><h2>Artículos y precios</h2><p className="nota">{l ? `${cifra(venta)} artículos a la venta, contando cada color.` : 'Cargando…'} Los precios son una propuesta: cámbialos como quieras y se ven al momento en la página y en el juego. Los muebles del mod aparecen aquí solos cuando el servidor se conecta.</p>
    <div className="panel" style={{ display: 'grid', gap: 12 }}><div className="dos"><label>Buscar<input type="search" value={texto} onChange={(e) => { setTexto(e.target.value); setPag(0); }} placeholder="Lana, espada, sofá…" /></label><label>Categoría<select value={cat} onChange={(e) => { setCat(e.target.value); setPag(0); }}><option value="">Todas</option>{CATEGORIAS.filter(([id]) => l?.some((x) => x.categoria === id)).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label></div>
      <form className="fila" onSubmit={async (e) => { e.preventDefault(); const n = Number(porc); if (confirm(`¿${n > 0 ? 'Subir' : 'Bajar'} ${Math.abs(n)} % los precios de ${donde}?`) && await enviar('productos', { porcentaje: porc, categoria: cat }, 'Precios cambiados.')) setPorc(''); }}><label>Subir o bajar los precios de {donde} (%)<input type="number" min={-90} max={1000} step={1} value={porc} onChange={(e) => setPorc(e.target.value)} placeholder="Ejemplo: 20 o -20" required /></label><button className="btn">Aplicar</button></form>
      {cat && <form className="fila" onSubmit={async (e) => { e.preventDefault(); if (confirm(`¿Poner ${cifra(Number(igual))} a todo lo de ${donde}?`) && await enviar('productos', { precio: igual, categoria: cat }, 'Precios cambiados.')) setIgual(''); }}><label>Un mismo precio para todo lo de {donde}<input type="number" min={0} step={1} value={igual} onChange={(e) => setIgual(e.target.value)} placeholder="Ejemplo: 3000" required /></label><button className="btn">Aplicar</button></form>}</div>
    <div className="pz-grid" style={{ marginTop: 14 }}>{g.slice(p * POR, (p + 1) * POR).map((x) => <Grupo key={x.clave} nombre={x.nombre} v={x.v} enviar={enviar} />)}</div>
    {l && !g.length && <p className="nota">No hay nada con ese nombre.</p>}
    {paginas > 1 && <div className="fila" style={{ marginTop: 14 }}><button className="btn claro" disabled={!p} onClick={() => setPag(p - 1)}>Anterior</button><span>Página {p + 1} de {paginas}</span><button className="btn claro" disabled={p >= paginas - 1} onClick={() => setPag(p + 1)}>Siguiente</button></div>}</section>;
}
function Grupo({ nombre, v, enviar }: { nombre: string; v: any[]; enviar: Enviar }) {
  const ids = v.map((x) => x.id), igual = v.every((x) => x.precio === v[0].precio), activos = v.filter((x) => x.activo).length, titulo = v.length > 1 ? nombre : v[0].nombre;
  const alternar = (l: any[], n: string, a: boolean) => enviar('productos', { ids: l.map((x) => x.id), activo: a }, a ? `${n} está a la venta.` : `${n} salió de la venta.`);
  return <div className="pz-card" style={activos ? undefined : { opacity: .7 }}><div className="cab" style={{ gridTemplateColumns: '56px 1fr' }}><Icono item={v[0].item} tono={v[0].tono} /><div><h3>{titulo}</h3><p>{v.length > 1 && `${v.length} opciones · `}{activos === v.length ? 'A la venta' : activos ? `${activos} a la venta` : 'Fuera de venta'}</p></div></div>
    <Precio ids={ids} precio={igual ? v[0].precio : null} nombre={titulo} todos={v.length > 1} enviar={enviar} />
    <button type="button" className="btn claro" style={{ justifySelf: 'start' }} onClick={() => alternar(v, titulo, !activos)}>{activos ? 'Quitar de la venta' : 'Poner a la venta'}</button>
    {v.length > 1 && <details><summary>Ver cada opción</summary>{v.map((x) => <div key={x.id} className="opcion"><Icono item={x.item} tono={x.tono} /><span>{x.variante || 'Normal'}</span><Precio ids={[x.id]} precio={x.precio} nombre={x.nombre} enviar={enviar} /><button type="button" className="btn claro" onClick={() => alternar([x], x.nombre, !x.activo)}>{x.activo ? 'Quitar' : 'Poner'}</button></div>)}</details>}</div>;
}
function Precio({ ids, precio, nombre, todos, enviar }: { ids: number[]; precio: number | null; nombre: string; todos?: boolean; enviar: Enviar }) {
  const [x, setX] = useState<string | null>(null), v = x ?? (precio === null ? '' : String(precio));
  return <form className="precio" onSubmit={async (e: FormEvent) => { e.preventDefault(); if (await enviar('productos', { ids, precio: v }, `Precio de ${nombre} guardado.`)) setX(null); }}><label>{todos ? 'Precio de todas' : 'Precio'}<input type="number" min={0} step={1} value={v} onChange={(e) => setX(e.target.value)} placeholder={precio === null ? 'Varios' : ''} aria-label={`Precio de ${nombre}`} required /></label><button className="btn" disabled={x === null || x === String(precio)}>Guardar</button></form>;
}
function Pagos({ d, enviar }: { d: any; enviar: Enviar }) {
  const e = d.economia, guardados: string[] = []; for (const x of d.pisos) guardados[x.piso - 1] = rangos(x.habitaciones);
  const [pisos, setPisos] = useState<string[] | null>(null), l = pisos ?? Array.from({ length: guardados.length }, (_, i) => guardados[i] ?? '');
  // Regla: desde el piso 3, cada uno gana la suma de los dos de abajo
  const gana: number[] = []; for (let i = 0; i < Math.max(2, l.length); i++) gana.push(i < 2 ? e[`monto${i + 1}`] : gana[i - 1] + gana[i - 2]);
  const cuantos = (n: number) => { if (!Number.isInteger(n) || n < 0 || n > 20) return; setPisos(Array.from({ length: n }, (_, i) => l[i] ?? '')); };
  const parejo = () => setPisos(l.map((_, i) => { const a = Math.floor((i * 32) / l.length) + 1, b = Math.floor(((i + 1) * 32) / l.length); return a === b ? `${a}` : `${a}-${b}`; }));
  const guardar = async (x: FormEvent) => { x.preventDefault(); if (await enviar('economia', { pisos }, 'Pisos guardados.')) setPisos(null); };
  const horas = e.minutos / 60, listo = !!d.pisos.length && !pisos;
  return <section className="panel"><h2>Pagos {e.pagos_activos ? 'en marcha' : e.empezado_en ? 'en pausa' : 'sin empezar'}</h2><p>El piso 1 gana {cifra(gana[0])} y el piso 2 gana {cifra(gana[1])}, cada {horas} horas. Desde el 3, cada piso gana la suma de los dos de abajo. Nadie puede cambiar el dinero a mano.</p>
    {e.pagos_activos && <p><b>Próximo pago en {reloj(e.faltan)}.</b>{e.repartidos > 0 && ` Ya se ha pagado ${e.repartidos === 1 ? 'una vez' : `${e.repartidos} veces`}.`}</p>}
    <div className="fila" style={{ marginTop: 14 }}><button type="button" className={`btn empezar ${e.pagos_activos ? 'peligro' : ''}`} disabled={!listo && !e.pagos_activos} onClick={() => { if (confirm(e.pagos_activos ? '¿Pausar los pagos? El tiempo se detiene para todos.' : e.empezado_en ? '¿Continuar los pagos? El tiempo sigue donde se quedó.' : `¿Empezar? Las ${horas} horas empiezan a contar desde ahora.`)) enviar('economia', { pagos_activos: !e.pagos_activos }, e.pagos_activos ? 'Pagos en pausa.' : 'Los pagos están en marcha.'); }}>{e.pagos_activos ? 'Pausar' : e.empezado_en ? 'Continuar' : 'Empezar'}</button>{!listo && !e.pagos_activos && <span>{pisos ? 'Guarda los pisos antes de empezar.' : 'Primero di cuántos pisos hay y qué habitaciones van en cada uno.'}</span>}</div>
    <form style={{ marginTop: 18, display: 'grid', gap: 12 }} onSubmit={guardar}><div className="dos"><label>¿Cuántos pisos hay?<input type="number" min={1} max={20} step={1} value={l.length || ''} onChange={(x) => cuantos(Number(x.target.value))} required /></label><div style={{ alignSelf: 'end' }}><button type="button" className="btn claro" disabled={!l.length} onClick={parejo}>Repartir las 32 habitaciones parejo</button></div></div>
      {l.map((t, i) => <label key={i}>Piso {i + 1} · gana {cifra(gana[i])}<input value={t} onChange={(x) => setPisos(l.map((q, j) => (j === i ? x.target.value : q)))} placeholder="Habitaciones, por ejemplo: 1-8, 10" autoComplete="off" /></label>)}
      <button className="btn" style={{ justifySelf: 'start' }} disabled={!pisos}>Guardar pisos</button></form></section>;
}
