'use client';
import { useEffect, useRef, useState } from 'react';
import type { Estado } from '@/lib/estado';
import { Simbolo } from './Arte';
import { Aviso, pedir, useAccion } from './Espectaculo';

type Datos = { nombre: string | null; edad: number | null; genero: 'hombre' | 'mujer' | null; historia: string; foto: number | null; deuda: number; dinero: number; fondo: number; sanciones: { id: number; motivo: string; creada_en: string }[]; mascara: [number, number, string][] | null };
const LIMITE = 2000;

/** Recorta al centro y reduce la foto en el teléfono; así pesa poco y no lleva la ubicación donde se tomó. */
export async function prepararFoto(archivo: File, lado = 720): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const i = new Image();
    await new Promise((ok, mal) => { i.onload = ok; i.onerror = () => mal(new Error('Esa imagen no se pudo leer. Prueba con otra foto.')); i.src = url; });
    const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = c.height = lado;
    const x = c.getContext('2d')!; x.fillStyle = '#f1e4cd'; x.fillRect(0, 0, lado, lado);
    x.drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, lado, lado);
    for (const q of [.86, .7, .5]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 560_000) return d; }
    return c.toDataURL('image/jpeg', .3);
  } finally { URL.revokeObjectURL(url); }
}
/** La máscara sola, en pixel art, sin cabeza. */
function Mascara({ px, nombre }: { px: Datos['mascara']; nombre?: string }) {
  if (!px?.length) return <p>Aparecerá cuando recibas tu identidad.</p>;
  const xs = px.map((q) => q[0]), ys = px.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys);
  return <svg viewBox={`${x} ${y} ${Math.max(...xs) - x + 1} ${Math.max(...ys) - y + 1}`} shapeRendering="crispEdges" role="img" aria-label={`Máscara de ${nombre}`}>{px.map(([a, b, c], i) => <rect key={i} x={a} y={b} width="1.03" height="1.03" fill={c} />)}</svg>;
}
const cifra = (v: number) => v.toLocaleString('es-GT');
const FALTA = 'Sin registrar';
export default function Perfil({ e, volver }: { e: Estado; volver: () => void }) {
  const { ocupado, error, hacer } = useAccion();
  const [p, setP] = useState<Datos | null>(null), [texto, setTexto] = useState(''), [listo, setListo] = useState('');
  const archivo = useRef<HTMLInputElement>(null);
  useEffect(() => { hacer(async () => { const x = await pedir<Datos>('/api/perfil'); setP(x); setTexto(x.historia); }); }, [hacer]);
  const guardar = (c: object, ok: string) => { setListo(''); hacer(async () => { const x = await pedir<Datos>('/api/perfil', c); setP(x); if ('historia' in c) setTexto(x.historia); setListo(ok); }); };
  const cambio = !!p && texto.trim() !== p.historia;
  const salir = () => { if (!cambio || confirm('Tu historia tiene cambios sin guardar. ¿Salir de todos modos?')) volver(); };
  const v = (x: string | number | null | undefined) => (p ? x ?? FALTA : '…');
  return <main className={`pf f${p?.fondo ?? 0}`}><div className="pf-fondo" />
    <header><button className="pf-b" onClick={salir}>Volver</button><h1>Mi perfil</h1></header>
    <section className="pf-hero"><div><p>Identidad</p><h2>{e.identidad?.nombre ?? 'Aún sin identidad'}</h2><p className="id">ID <b className="codigo">{e.codigo}</b></p></div>
      <figure>{p?.foto ? <img src={`/api/perfil/foto?v=${p.foto}`} alt="Tu foto de perfil" /> : <span>Aún sin foto</span>}</figure>
      <input ref={archivo} type="file" accept="image/*" hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (!f) return; setListo(''); hacer(async () => { setP(await pedir('/api/perfil', { foto: await prepararFoto(f) })); setListo('Foto guardada.'); }); }} />
      <div className="fila"><button className="pf-b claro" disabled={!p || ocupado} onClick={() => archivo.current?.click()}>{p?.foto ? 'Cambiar foto' : 'Poner una foto'}</button>{p?.foto && <button className="pf-b borde" disabled={ocupado} onClick={() => guardar({ foto: null }, 'Foto quitada.')}>Quitar foto</button>}</div></section>
    {(error || listo) && <div className="pf-aviso">{listo && <p role="status">{listo}</p>}<Aviso>{error}</Aviso></div>}
    <div className="pf-cuerpo">
      <section className="pf-c mascara"><h3>Mi máscara</h3><div>{p && <Mascara px={p.mascara} nombre={e.identidad?.nombre} />}</div></section>
      <dl className="pf-datos"><div><dt>Nombre real</dt><dd>{v(p?.nombre)}</dd></div><div><dt>Edad</dt><dd>{p?.edad ? `${p.edad} años` : v(null)}</dd></div><div><dt>Género</dt><dd>{v(p?.genero && (p.genero === 'mujer' ? 'Mujer' : 'Hombre'))}</dd></div></dl>
      <div className="pf-lado">
        <section className="pf-c pieza">{e.pieza ? <Simbolo simbolo={e.pieza.simbolo} bando={e.pieza.bando} /> : null}<div><h3>Pieza</h3><p>{e.pieza ? <><b>{e.pieza.nombre}</b><br />Piezas {e.pieza.bando}</> : FALTA}</p></div></section>
        <section className="pf-c dinero"><h3>Dinero disponible</h3><p>{p ? cifra(p.dinero) : '…'}</p></section>
        <section className="pf-c deuda"><h3>Deuda</h3><p>{p ? cifra(p.deuda) : '…'}</p></section></div>
      <form className="pf-c historia" onSubmit={(ev) => { ev.preventDefault(); guardar({ historia: texto }, 'Historia guardada.'); }}>
        <label htmlFor="historia">Mi historia</label><textarea id="historia" value={texto} disabled={!p} maxLength={LIMITE} rows={8} onChange={(ev) => { setTexto(ev.target.value); setListo(''); }} placeholder="Escribe aquí tu historia" aria-describedby="cuenta" />
        <div className="fila"><button className="pf-b" disabled={!cambio || ocupado}>{ocupado ? 'Guardando…' : 'Guardar historia'}</button><small id="cuenta">{texto.length} de {LIMITE} letras</small></div></form>
      <section className="pf-c sanciones"><h3>Sanciones</h3>{!p ? <p>…</p> : p.sanciones.length ? <ul>{p.sanciones.map((s) => <li key={s.id}>{s.motivo}<small>{new Date(s.creada_en).toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric' })}</small></li>)}</ul> : <p>No tienes sanciones.</p>}</section>
    </div>
    <p className="pf-nota">Solo tú y la administración pueden ver este perfil. Puedes cambiar tu foto y tu historia; si otro dato no es correcto, avisa a la administración.</p>
  </main>;
}
