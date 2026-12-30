'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIAS } from '@/lib/articulos';
import type { Producto, Tienda as Datos } from '@/lib/tienda';
import { Aviso, Dialogo, pedir, useAccion } from './Espectaculo';
import Icono from './Icono';

const cifra = (v: number) => v.toLocaleString('es-GT'), sencillo = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Junta las variantes (colores, maderas…) de un mismo artículo. */
export function agrupar<T extends { grupo: string; categoria: string }>(l: T[]) { const m = new Map<string, T[]>(); for (const p of l) { const k = p.categoria + '|' + p.grupo, g = m.get(k); if (g) g.push(p); else m.set(k, [p]); } return [...m.entries()].map(([clave, v]) => ({ clave, nombre: v[0].grupo, v })); }
export const coincide = (p: { nombre: string }, q: string) => sencillo(p.nombre).includes(q);
const ESTADO = { pendiente: 'Te espera en el juego', entregada: 'Entregado', devuelta: 'Devuelto' };
const cada = (m: number) => (m % 1440 === 0 ? (m === 1440 ? 'cada día' : `cada ${m / 1440} días`) : m % 60 === 0 ? (m === 60 ? 'cada hora' : `cada ${m / 60} horas`) : m === 1 ? 'cada minuto' : `cada ${m} minutos`);

const reloj = (seg: number) => { const m = Math.max(1, Math.ceil(seg / 60)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const TANDA = 40, orden = (p: { categoria: string }) => CATEGORIAS.findIndex(([id]) => id === p.categoria);

export default function Tienda({ volver }: { volver: () => void }) {
  const { ocupado, error, setError, hacer } = useAccion();
  const [t, setT] = useState<Datos | null>(null), [productos, setProductos] = useState<Producto[] | null>(null), [elegido, setElegido] = useState<Producto | null>(null), [n, setN] = useState(1), [hecho, setHecho] = useState('');
  const [cat, setCat] = useState(''), [texto, setTexto] = useState(''), [tope, setTope] = useState(TANDA);
  const solicitud = useRef(''), sello = useRef('');
  const recibir = useCallback(async (d: Datos) => { setT(d); const s = d.abierta + d.sello; if (s !== sello.current) { const l = d.abierta ? await pedir<Producto[]>('/api/tienda?productos=1') : []; sello.current = s; setProductos(l); setElegido((e) => (e ? l.find((p) => p.id === e.id) ?? null : null)); } }, []);
  const cargar = useCallback(async () => { try { await recibir(await pedir<Datos>('/api/tienda')); } catch (e) { setError((e as Error).message); } }, [recibir, setError]);
  useEffect(() => { cargar(); const r = setInterval(() => { if (!document.hidden) cargar(); }, 20000); return () => clearInterval(r); }, [cargar]);
  const q = sencillo(texto.trim()), grupos = useMemo(() => agrupar((productos ?? []).filter((p) => (q ? coincide(p, q) : !cat || p.categoria === cat))).sort((a, b) => orden(a.v[0]) - orden(b.v[0])), [productos, cat, q]);
  const cats = useMemo(() => CATEGORIAS.filter(([id]) => productos?.some((p) => p.categoria === id)), [productos]);
  const hermanos = useMemo(() => (elegido ? productos?.filter((p) => p.grupo === elegido.grupo && p.categoria === elegido.categoria) ?? [] : []), [elegido, productos]);
  const max = elegido && t ? Math.min(64, elegido.existencias ?? 64, elegido.precio ? Math.floor(t.dinero / elegido.precio) : 64) : 0;
  // El mismo número de solicitud se repite si falla la red: así nunca se cobra dos veces
  const elegir = (p: Producto) => { solicitud.current = crypto.randomUUID(); setN(1); setError(''); setElegido(p); };
  const comprar = () => hacer(async () => { const p = elegido!; const d = await pedir<Datos>('/api/tienda', { producto: p.id, unidades: n, precio: p.precio, solicitud: solicitud.current }); setElegido(null); setHecho(`Compraste ${p.nombre}${n > 1 ? ` × ${n}` : ''}. Te llega solo cuando estés dentro del juego.`); await recibir(d); }, () => { cargar(); });
  const ir = (c: string) => { setCat(c); setTexto(''); setTope(TANDA); };
  return <main className="merc">
    <div className="toldo" aria-hidden="true" />
    <header><button className="pf-b" onClick={volver}>Volver</button><h1>Tienda</h1></header>
    <section className="bolsa" aria-label="Tu dinero"><div><h2>Dinero disponible</h2><p>{t ? cifra(t.dinero) : '…'}</p></div><div className="debe"><h2>Deuda</h2><p>{t ? cifra(t.deuda) : '…'}</p></div>
      {t?.pagos.activos && t.pagos.habitacion && t.pagos.monto !== null && t.pagos.minutos && <p className="paga">Estás en la habitación {t.pagos.habitacion}: ganas {cifra(t.pagos.monto)} {cada(t.pagos.minutos)}.{t.pagos.faltan !== null && ` Tu próximo pago llega en ${reloj(t.pagos.faltan)}.`}{t.pagos.descuento > 0 && ` Ya tiene el ${t.pagos.descuento} % menos por sanción.`}</p>}</section>
    {t?.pagos.sinTienda && <p className="merc-mal" role="status">Tienes una sanción: por ahora puedes mirar, pero no comprar. Los detalles están en tu perfil.</p>}
    {t?.abierta && <p className="paga">Los marcos y fondos de tu perfil se compran en «Mi perfil», con el botón Decorar.</p>}
    {hecho && <p className="merc-bien" role="status">{hecho}</p>}{!elegido && <Aviso>{error}</Aviso>}
    {t && !t.abierta && <p className="vacia">La tienda está cerrada por ahora. Vuelve más tarde.</p>}
    {t?.abierta && productos && !productos.length && <p className="vacia">Todavía no hay productos en los estantes.</p>}
    {!!productos?.length && <><input className="busca" type="search" value={texto} onChange={(e) => { setTexto(e.target.value); setTope(TANDA); }} placeholder="Buscar: lana roja, puerta, sofá…" aria-label="Buscar en la tienda" />
      {!q && <nav className="pasillos" aria-label="Categorías"><button aria-pressed={!cat} onClick={() => ir('')}>Todo</button>{cats.map(([id, nombre]) => <button key={id} aria-pressed={cat === id} onClick={() => ir(id)}>{nombre}</button>)}</nav>}
      {!grupos.length && <p className="vacia">No hay nada con ese nombre.</p>}</>}
    <ul className="estante">{t && grupos.slice(0, tope).map(({ clave, nombre, v }) => { const p = v[[...nombre].reduce((x, c) => x + c.charCodeAt(0), 0) % v.length], ps = v.map((x) => x.precio), min = Math.min(...ps), varia = min !== Math.max(...ps), agotado = v.every((x) => x.existencias === 0); return <li key={clave} className={agotado ? 'agotado' : ''}><button onClick={() => { setHecho(''); elegir(p); }}>
      <span className="caja"><Icono item={p.item} tono={p.tono} />{p.cantidad > 1 && <b>×{p.cantidad}</b>}</span><span className="nom">{v.length > 1 ? nombre : p.nombre}</span>
      {v.length > 1 && <span className="tonos">{v.slice(0, 7).map((x) => <i key={x.id} style={{ background: x.tono }} />)}<small>{v.length} opciones</small></span>}
      <strong className={min > t.dinero ? 'caro' : ''}>{varia && <small>desde </small>}{min ? cifra(min) : 'Gratis'}</strong>{agotado && <small>Agotado</small>}</button></li>; })}</ul>
    {grupos.length > tope && <button className="pf-b mas" onClick={() => setTope(tope + TANDA)}>Ver más artículos</button>}
    {!!t?.compras.length && <section className="recibos"><h2>Mis compras</h2><ul>{t.compras.map((c) => <li key={c.id}><span>{c.nombre}{c.unidades > 1 && ` × ${c.unidades}`}<small>{new Date(c.en).toLocaleString('es-GT', { dateStyle: 'medium', timeStyle: 'short' })}</small></span><span className={`sello ${c.estado}`}>{ESTADO[c.estado]}</span><b>{cifra(c.total)}</b></li>)}</ul></section>}
    <Dialogo abierto={!!elegido} cerrar={() => setElegido(null)} titulo={elegido ? (hermanos.length > 1 ? elegido.grupo : elegido.nombre) : ''}>{elegido && t && <>
      <span className="caja grande"><Icono item={elegido.item} tono={elegido.tono} /></span>
      {hermanos.length > 1 && <><p className="cual" aria-live="polite">{elegido.variante}</p><div className="muestras" role="group" aria-label="Elige cuál">{hermanos.map((p) => <button key={p.id} aria-pressed={p.id === elegido.id} aria-label={p.variante || p.nombre} title={p.variante} onClick={() => elegir(p)}><Icono item={p.item} tono={p.tono} /></button>)}</div></>}
      {elegido.descripcion && <p className="texto">{elegido.descripcion}</p>}
      {max > 0 ? <><div className="cuantos"><button aria-label="Uno menos" disabled={n <= 1 || ocupado} onClick={() => setN(n - 1)}>−</button><output aria-live="polite">{n}</output><button aria-label="Uno más" disabled={n >= max || ocupado} onClick={() => setN(n + 1)}>+</button></div>
        {max > 9 && <div className="saltos">{[1, 16, 32, 64].filter((x) => x <= max).map((x) => <button key={x} aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}</div>}
        <p className="texto">{elegido.cantidad > 1 && `Recibes ${elegido.cantidad * n} en total.\n`}Pagas {cifra(elegido.precio * n)} y te quedan {cifra(t.dinero - elegido.precio * n)}.</p></> : <p className="texto">{elegido.existencias === 0 ? 'Este se agotó.' : `Cuesta ${cifra(elegido.precio)}. Te faltan ${cifra(elegido.precio - t.dinero)}.`}</p>}<Aviso>{error}</Aviso>
      <div className="botones"><button className="boton" disabled={ocupado || max < 1 || n > max} onClick={comprar}>{ocupado ? 'Comprando…' : 'Comprar'}</button><button className="boton sec" disabled={ocupado} onClick={() => setElegido(null)}>Mejor no</button></div></>}</Dialogo>
  </main>;
}
