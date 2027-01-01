'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Enviar } from './Direccion';
import { pedir } from './Espectaculo';
import Tarjeta, { urlFondo, urlMascara } from './Tarjeta';

const cifra = (v: number) => v.toLocaleString('es-GT'), fecha = (d: string) => new Date(d).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' });
type Lista = { imagen: string; mini: string };
/** Recorta a lo ancho (12 por 5) en el teléfono, a la altura que se elija, y prepara la versión diminuta que va desenfocada detrás. */
async function preparar(i: HTMLImageElement, alto: number): Promise<Lista> {
  const W = 1100, H = 458, c = document.createElement('canvas'), k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = W / k, h = H / k; c.width = W; c.height = H;
  c.getContext('2d')!.drawImage(i, (i.naturalWidth - w) / 2, (i.naturalHeight - h) * (alto / 100), w, h, 0, 0, W, H);
  const m = document.createElement('canvas'); m.width = 36; m.height = 15; m.getContext('2d')!.drawImage(c, 0, 0, 36, 15);
  let imagen = ''; for (const q of [.86, .76, .62, .45]) { imagen = c.toDataURL('image/jpeg', q); if (imagen.length < 560_000) break; }
  return { imagen, mini: m.toDataURL('image/jpeg', .7) };
}
export default function CivilAdmin({ enviar }: { enviar: Enviar }) {
  const [d, setD] = useState<any>(null), [precio, setPrecio] = useState<string | null>(null), [nombre, setNombre] = useState(''), [cuesta, setCuesta] = useState('7000'), [foto, setFoto] = useState<HTMLImageElement | null>(null), [alto, setAlto] = useState(50), [lista, setLista] = useState<Lista | null>(null), [malo, setMalo] = useState('');
  const cargar = useCallback(() => pedir<any>('/api/admin/civil').then(setD, (e) => setMalo(e.message)), []);
  useEffect(() => { cargar(); const t = setInterval(() => { if (!document.hidden) cargar(); }, 15000); return () => clearInterval(t); }, [cargar]);
  useEffect(() => { if (!foto) { setLista(null); return; } let vivo = true; preparar(foto, alto).then((x) => { if (vivo) setLista(x); }); return () => { vivo = false; }; }, [foto, alto]);
  const hecho = async (r: Promise<boolean>) => { if (await r) { await cargar(); return true; } return false; };
  if (!d) return <p>{malo || 'Cargando…'}</p>;
  const c = d.civil, de = new Map<number, any>(c.personas.map((p: any) => [p.id, p])), v = precio ?? String(c.precio);
  return <><form className="panel" onSubmit={async (e) => { e.preventDefault(); if (await hecho(enviar('boda', { precio: v }, 'Precio guardado.'))) setPrecio(null); }}><h2>Bodas y divorcios</h2><p>Casarse y divorciarse cuestan lo mismo. Puede pagar una sola persona o repartirlo entre las dos. La boda siempre la acepta la otra persona; el divorcio se hace en el momento si quien lo pide paga todo.</p>
      <div className="fila" style={{ alignItems: 'end', marginTop: 12 }}><label style={{ width: 190 }}>Precio<input type="number" min={0} step={1} value={v} onChange={(e) => setPrecio(e.target.value)} required /></label><button className="btn" disabled={precio === null || precio === String(c.precio)}>Guardar</button></div></form>
    <form className="panel" style={{ display: 'grid', gap: 14 }} onSubmit={async (e) => { e.preventDefault(); if (lista && await hecho(enviar('fondo_tarjeta', { nombre, precio: cuesta, ...lista }, `Fondo ${nombre.trim()} a la venta.`))) { setNombre(''); setFoto(null); setAlto(50); } }}><div><h2>Agregar un fondo para las tarjetas</h2><p>Sube una imagen: se recorta a lo ancho y queda a la venta al momento.</p></div>
      <label className="btn claro subir" style={{ justifySelf: 'start' }}>{foto ? 'Elegir otra imagen' : 'Elegir imagen'}<input type="file" accept="image/*" onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (!a) return; setMalo(''); const i = new Image(); i.onload = () => setFoto(i); i.onerror = () => setMalo('Esa imagen no se pudo leer. Prueba con otra.'); i.src = URL.createObjectURL(a); }} /></label>{malo && <p className="mal">{malo}</p>}
      {lista && foto && <><img src={lista.imagen} alt="Así quedará el fondo" style={{ width: '100%', maxWidth: 560, height: 'auto', borderRadius: 10 }} />{foto.naturalHeight / foto.naturalWidth > .43 && <label>Mover el recorte hacia arriba o hacia abajo<input type="range" min={0} max={100} value={alto} onChange={(e) => setAlto(Number(e.target.value))} /></label>}
        <div className="dos"><label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} required /></label><label>Precio<input type="number" min={0} step={1} value={cuesta} onChange={(e) => setCuesta(e.target.value)} required /></label></div><button className="btn" style={{ justifySelf: 'start' }} disabled={!nombre.trim()}>Poner a la venta</button></>}</form>
    {d.fondos.length > 0 && <section><h2>Fondos que subieron</h2><div className="pz-grid">{d.fondos.map((f: any) => <div key={f.id} className="pz-card" style={f.activo ? undefined : { opacity: .7 }}><img src={urlFondo(f.id)} alt="" loading="lazy" /><h3>{f.nombre ?? 'Fondo'}</h3><p>{f.activo ? `A la venta por ${cifra(f.precio)}` : 'Fuera de venta'}. {f.duenos ? `Lo tienen ${f.duenos}.` : 'Nadie lo ha comprado.'}</p>{(f.activo || !f.duenos) && <button className="btn claro" style={{ justifySelf: 'start' }} onClick={() => { if (confirm(f.duenos ? `¿Quitar ${f.nombre} de la venta? Quienes ya lo compraron lo conservan.` : `¿Borrar el fondo ${f.nombre}?`)) hecho(enviar('fondo_tarjeta', { borrar: f.id }, f.duenos ? 'Ya no se vende.' : 'Fondo borrado.')); }}>{f.duenos ? 'Quitar de la venta' : 'Borrar'}</button>}</div>)}</div></section>}
    <section><h2>Matrimonios</h2>{d.matrimonios.length ? <div className="tabla"><table><thead><tr>{['Pareja', 'Boda', 'Quién pagó', 'Estado'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{d.matrimonios.map((m: any) => <tr key={m.id}><td>{m.a} y {m.b}</td><td>{fecha(m.en)}</td><td>{m.a}: {cifra(m.pago_a)}. {m.b}: {cifra(m.pago_b)}</td><td>{m.fin ? `Divorciados el ${fecha(m.fin)}` : 'Casados'}</td></tr>)}</tbody></table></div> : <p className="nota">Todavía nadie se ha casado.</p>}</section>
    <section><h2>Tarjetas de los jugadores</h2><p className="nota" style={{ marginBottom: 14 }}>Así se ven en la página. Los precios de los marcos y fondos se cambian en la pestaña Tienda, categoría «Tarjetas del registro civil».</p><div className="civil-grid">{c.personas.map((p: any) => { const q = p.pareja ? de.get(p.pareja) : null, a = p.genero === 'mujer' ? 'a' : 'o'; return <Tarjeta key={p.id} nombre={p.nombre} mascara={urlMascara(p.id, p.nombre)} estado={q ? `Casad${a} con` : `Solter${a}`} pareja={q} t={p.tarjeta} minis={c.minis} />; })}</div></section></>;
}
