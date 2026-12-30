'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tipoDe, type Tipo } from '@/lib/objetos';
import type { Producto, Tienda as Datos } from '@/lib/tienda';
import { Aviso, Dialogo, pedir, useAccion } from './Espectaculo';

const cifra = (v: number) => v.toLocaleString('es-GT');
// Dibujitos propios en pixel art, uno por tipo de producto
const TINTA: Record<string, string> = { r: '#c8322f', R: '#8a1a20', v: '#4f9a4b', c: '#8a5a2e', C: '#5f3a1b', g: '#c9ced6', G: '#8b929d', o: '#e6b245', O: '#a87420', b: '#54b7c9', B: '#2b7f94', w: '#fff6e0', n: '#2b1a18' };
const DIBUJO: Record<Tipo | 'pan' | 'carne', string> = {
  pan: '............/............/......oooo../....oowwoOO./..oowoooooOO/.owwooOoooOO/.oooOoooOoOC/oooooOoooOOC/ooOoooOoOOC./.OOoooOOOC../..OCCCCCC.../............', carne: '......cccc../....cccCCcc./...ccwcccCcc/...cwccccccC/...ccccccccC/...cccccccCC/....ccccCCC./...wwCCCC.../.wwww......./wwww......../.ww........./............',
  comida: '......cv..../.....cvv..../..rrrcrrr.../.rrrrrrrrr../rrwrrrrrrrr./rwwrrrrrrrR./rrrrrrrrrrR./rrrrrrrrrRR./.rrrrrrrrRR./.rrrrrrrRR../..rrrrrRR.../...rr.RR....', herramienta: '..gggggg..../.gGGGGGgg.../......ccGgg./.....cc.GGg./....cc...Gg./...cc....Gg./..cc.....Gg./.cc......G../cc........../C.........../............/............',
  arma: '.........gg./........gwg./.......gwg../......gwg.../.....gwg..../.o..gwg...../.OogwG....../..Ooo......./..cOOo....../.cc..O....../oc........../oo..........', armadura: 'gg........gg/ggg......ggg/gwgg....gggG/gwggggggggGG/.gggwggggGG./..ggwggggG../..ggwggggG../..gggggggG../..gggggggG../..ggggggGG../...ggggGG.../............',
  material: '............/...bbbbbb.../..bwwbbbbB../.bwwbbbbbbB./bbbbbbbbbbBB/BBBBBBBBBBBB/.bbbbbbbbBB./..bbbbbbBB../...bbbbBB.../....bbBB..../.....BB...../............', bloque: '....ww....../..wwoowww.../wwooooooowww/OowwooowwwoO/OoooowwoooOO/OooOoooooOOO/OoooooooOOOO/OoOooooooOOO/OooooOoooOOO/..OoooooOO../....OoOO..../.....O......',
  decoracion: '....nnnn..../....n..n..../...nnnnnn.../..nnnnnnnn../..nowwwwon../..nowwwwon../..nowwwwon../..noowwoon../..noooooon../..nnnnnnnn../...nnnnnn.../............', utilidad: '............/.cccccccccc./cCccccccccCc/cccccccccccc/cccccccccccc/CCCCCggCCCCC/ccccCggCcccc/cccccGGccccc/cCccccccccCc/cccccccccccc/CCCCCCCCCCCC/............',
  otro: '....oo.oo.../.....ooo..../....cccc..../...cwcccc.../..cwcccccC../.cwccccccCC./.cccccccccC./cccccooccccC/cccccooccccC/ccccccccccCC/.cccccccCCC./..CCCCCCCC..',
};
const cual = (id: string) => (/cooked_|rabbit_stew/.test(id) ? 'carne' : /:(bread|cookie|cake|pumpkin_pie|baked_potato)$/.test(id) ? 'pan' : tipoDe(id));
export const Icono = ({ item }: { item: string }) => <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">{DIBUJO[cual(item)].split('/').flatMap((f, y) => [...f].map((c, x) => TINTA[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={TINTA[c]} />))}</svg>;
const ESTADO = { pendiente: 'Te espera en el juego', entregada: 'Entregado', devuelta: 'Devuelto' };
const cada = (m: number) => (m % 1440 === 0 ? (m === 1440 ? 'cada día' : `cada ${m / 1440} días`) : m % 60 === 0 ? (m === 60 ? 'cada hora' : `cada ${m / 60} horas`) : m === 1 ? 'cada minuto' : `cada ${m} minutos`);

export default function Tienda({ volver }: { volver: () => void }) {
  const { ocupado, error, setError, hacer } = useAccion();
  const [t, setT] = useState<Datos | null>(null), [elegido, setElegido] = useState<Producto | null>(null), [n, setN] = useState(1), [hecho, setHecho] = useState('');
  const solicitud = useRef('');
  const cargar = useCallback(async () => { try { setT(await pedir<Datos>('/api/tienda')); } catch (e) { setError((e as Error).message); } }, [setError]);
  useEffect(() => { cargar(); const r = setInterval(() => { if (!document.hidden) cargar(); }, 20000); return () => clearInterval(r); }, [cargar]);
  const max = elegido && t ? Math.min(64, elegido.existencias ?? 64, elegido.precio ? Math.floor(t.dinero / elegido.precio) : 64) : 0;
  // El mismo número de solicitud se repite si falla la red: así nunca se cobra dos veces
  const abrir = (p: Producto) => { solicitud.current = crypto.randomUUID(); setN(1); setHecho(''); setError(''); setElegido(p); };
  const comprar = () => hacer(async () => { const p = elegido!; setT(await pedir<Datos>('/api/tienda', { producto: p.id, unidades: n, precio: p.precio, solicitud: solicitud.current })); setElegido(null); setHecho(`Compraste ${p.nombre}${n > 1 ? ` × ${n}` : ''}. Te llega solo cuando estés dentro del juego.`); }, () => { cargar(); });
  return <main className="merc">
    <div className="toldo" aria-hidden="true" />
    <header><button className="pf-b" onClick={volver}>Volver</button><h1>Tienda</h1></header>
    <section className="bolsa" aria-label="Tu dinero"><div><h2>Dinero disponible</h2><p>{t ? cifra(t.dinero) : '…'}</p></div><div className="debe"><h2>Deuda</h2><p>{t ? cifra(t.deuda) : '…'}</p></div>
      {t?.pagos.activos && t.pagos.piso && t.pagos.monto !== null && t.pagos.minutos && <p className="paga">Estás en el piso {t.pagos.piso}: ganas {cifra(t.pagos.monto)} {cada(t.pagos.minutos)}.</p>}</section>
    {hecho && <p className="merc-bien" role="status">{hecho}</p>}{!elegido && <Aviso>{error}</Aviso>}
    {t && !t.abierta && <p className="vacia">La tienda está cerrada por ahora. Vuelve más tarde.</p>}
    {t?.abierta && !t.productos.length && <p className="vacia">Todavía no hay productos en los estantes.</p>}
    <ul className="estante">{t?.productos.map((p) => { const agotado = p.existencias === 0, falta = p.precio - t.dinero; return <li key={p.id} className={agotado ? 'agotado' : ''}>
      <span className="caja"><Icono item={p.item} />{p.cantidad > 1 && <b>×{p.cantidad}</b>}</span><h2>{p.nombre}</h2>{p.descripcion && <p>{p.descripcion}</p>}{p.existencias !== null && !agotado && <small>{p.existencias === 1 ? 'Queda 1' : `Quedan ${p.existencias}`}</small>}
      <strong>{p.precio ? cifra(p.precio) : 'Gratis'}</strong><button className="pf-b" disabled={agotado || falta > 0} onClick={() => abrir(p)} aria-label={`Comprar ${p.nombre}`}>{agotado ? 'Agotado' : falta > 0 ? `Te faltan ${cifra(falta)}` : 'Comprar'}</button></li>; })}</ul>
    {!!t?.compras.length && <section className="recibos"><h2>Mis compras</h2><ul>{t.compras.map((c) => <li key={c.id}><span>{c.nombre}{c.unidades > 1 && ` × ${c.unidades}`}<small>{new Date(c.en).toLocaleString('es-GT', { dateStyle: 'medium', timeStyle: 'short' })}</small></span><span className={`sello ${c.estado}`}>{ESTADO[c.estado]}</span><b>{cifra(c.total)}</b></li>)}</ul></section>}
    <Dialogo abierto={!!elegido} cerrar={() => setElegido(null)} titulo={elegido?.nombre ?? ''}>{elegido && t && <>
      <span className="caja grande"><Icono item={elegido.item} /></span>
      <div className="cuantos"><button aria-label="Uno menos" disabled={n <= 1 || ocupado} onClick={() => setN(n - 1)}>−</button><output aria-live="polite">{n}</output><button aria-label="Uno más" disabled={n >= max || ocupado} onClick={() => setN(n + 1)}>+</button></div>
      <p className="texto">{elegido.cantidad * n > 1 && `Recibes ${elegido.cantidad * n} en total.\n`}Pagas {cifra(elegido.precio * n)} y te quedan {cifra(t.dinero - elegido.precio * n)}.</p><Aviso>{error}</Aviso>
      <div className="botones"><button className="boton" disabled={ocupado || n > max} onClick={comprar}>{ocupado ? 'Comprando…' : 'Comprar'}</button><button className="boton sec" disabled={ocupado} onClick={() => setElegido(null)}>Mejor no</button></div></>}</Dialogo>
  </main>;
}
