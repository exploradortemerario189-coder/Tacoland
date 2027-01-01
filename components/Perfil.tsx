'use client';
import { cuanto, queHace, type Sancion } from '@/lib/sanciones';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';
import type { Adornos } from '@/lib/perfil';
import type { Estado } from '@/lib/estado';
import { Simbolo } from './Arte';
import { FONDOS } from '@/lib/fondos';
import { COLORES, dibujarMarco, MARCOS } from '@/lib/marcos';
import Escena, { Joya, Tropa } from './Escena';
import Tapa, { tieneTapa } from './Tapa';
import { Aviso, Dialogo, pedir, useAccion } from './Espectaculo';

type Datos = { nombre: string | null; edad: number | null; genero: 'hombre' | 'mujer' | null; historia: string; foto: number | null; deuda: number; dinero: number; fondo: number; marco: number; color: number; sanciones: Sancion[]; mascara: boolean; adornos: Adornos };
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
const cifra = (v: number) => v.toLocaleString('es-GT');
const FALTA = 'Sin registrar';
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const Aro = memo(({ marco, color }: { marco: number; color: number }) => <svg className="aro" viewBox="-190 -190 380 380" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dibujarMarco(marco, color) }} />);
Aro.displayName = 'Aro';
/** El mismo marco como imagen fija: en la lista hay muchos a la vez y así el teléfono no los redibuja. */
const AroFijo = memo(({ marco, color }: { marco: number; color: number }) => <img className="aro" alt="" width={190} height={190} src={`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-190 -190 380 380" width="380" height="380">${dibujarMarco(marco, color)}</svg>`)}`} />);
AroFijo.displayName = 'AroFijo';
type Adorno = Partial<Pick<Datos, 'fondo' | 'marco' | 'color'>>;
export const Candado = () => <svg className="candado" viewBox="0 0 48 56" aria-hidden="true"><path d="M13 26V17a11 11 0 0 1 22 0v9" fill="none" stroke="#33060d" strokeWidth="12" strokeLinecap="round" /><path d="M13 26V17a11 11 0 0 1 22 0v9" fill="none" stroke="#ffe48a" strokeWidth="5" strokeLinecap="round" /><rect x="4" y="23" width="40" height="30" rx="8" fill="#e8ab35" stroke="#33060d" strokeWidth="4" /><path d="M8 29a4 4 0 0 1 4-3h24a4 4 0 0 1 4 3" fill="none" stroke="#fff0ae" strokeWidth="2.5" strokeLinecap="round" /><path d="M24 33a4.5 4.5 0 0 0-2.4 8.3L20.500 47h7l-1.100-5.700A4.500 4.500 0 0 0 24 33Z" fill="#33060d" /></svg>;
type Compra = { tipo: 'marco' | 'fondo'; n: number };
function Decorar({ p, elegir, ocupado, comprado }: { p: Datos; elegir: (c: Adorno) => void; ocupado: boolean; comprado: (c: Compra, x: Datos) => void }) {
  const [quiere, setQuiere] = useState<Compra | null>(null), solicitud = useRef(''), { ocupado: pagando, error, setError, hacer } = useAccion();
  const de = (t: string, i: number) => p.adornos.venta[`${t}_${i}`], mio = (t: string, i: number) => t === 'color' || p.adornos.mios[t as 'marco' | 'fondo'].includes(i);
  const o = quiere && de(quiere.tipo, quiere.n), falta = o ? o.precio - p.dinero : 0;
  // Si se corta la red, el mismo número de solicitud evita pagar dos veces
  const comprar = () => hacer(async () => { const c = quiere!; await pedir('/api/tienda', { producto: o!.id, unidades: 1, precio: o!.precio, solicitud: solicitud.current }); const x = await pedir<Datos>('/api/perfil'); setQuiere(null); comprado(c, x); });
  const grupo = (titulo: string, clase: string, k: keyof Adorno, nombres: readonly string[], dibujo: (i: number) => ReactNode) => <fieldset className={clase}><legend>{titulo}</legend><div>
    {nombres.map((x, i) => <label key={x}><input type="radio" name={k} checked={p[k] === i} disabled={ocupado && k === 'fondo'} onChange={() => { if (mio(k, i)) elegir({ [k]: i }); else { solicitud.current = crypto.randomUUID(); setError(''); setQuiere({ tipo: k as Compra['tipo'], n: i }); } }} /><span className={mio(k, i) ? "dib" : "dib cerrado"}>{dibujo(i)}{!mio(k, i) && <Candado />}</span><span>{x}{!mio(k, i) && <span className="oculto"> (sin comprar)</span>}{!mio(k, i) && <em>{de(k, i) ? cifra(de(k, i).precio) : 'No disponible'}</em>}</span></label>)}</div></fieldset>;
  return <section className="pf-c decorar" id="decorar"><h3>Decora tu perfil</h3>
    {grupo('Marco de la foto', 'marcos', 'marco', MARCOS, (i) => <AroFijo marco={i} color={p.color} />)}
    {grupo('Color del marco', 'colores', 'color', COLORES.map((x) => x.nombre), (i) => <i style={{ background: `linear-gradient(135deg,${COLORES[i].c} 50%,${COLORES[i].b} 50%)`, borderColor: COLORES[i].d, outlineColor: COLORES[i].o }} />)}
    {grupo('Fondo', 'fondos', 'fondo', FONDOS.map((x) => x.nombre), (i) => <img src={`/fondos/mini-${i}.webp`} alt="" width={180} height={240} loading="lazy" />)}
    <small>Lo que elijas se guarda solo. Lo que tiene precio se paga una vez con tu Dinero disponible y queda tuyo.</small>
    <Dialogo abierto={!!quiere} cerrar={() => setQuiere(null)} titulo={quiere ? (quiere.tipo === 'marco' ? `Marco ${MARCOS[quiere.n]}` : `Fondo ${FONDOS[quiere.n].nombre}`) : ''}>{quiere && <>
      <div className={`prueba p-${quiere.tipo}`}>{quiere.tipo === 'marco' ? <>{p.foto && <img src={`/api/perfil/foto?v=${p.foto}`} alt="" />}<Aro marco={quiere.n} color={p.color} /></> : <img src={`/fondos/mini-${quiere.n}.webp`} alt="" />}</div>
      <p className="texto">{!o ? 'Este no está a la venta por ahora.' : !p.adornos.abierta ? `Cuesta ${cifra(o.precio)}. La tienda está cerrada por ahora.` : falta > 0 ? `Cuesta ${cifra(o.precio)}. Te faltan ${cifra(falta)}.` : `Pagas ${cifra(o.precio)} y te quedan ${cifra(-falta)}.`}</p><Aviso>{error}</Aviso>
      <div className="botones"><button className="boton" disabled={pagando || !o || !p.adornos.abierta || falta > 0} onClick={comprar}>{pagando ? 'Comprando…' : 'Comprar'}</button><button className="boton sec" disabled={pagando} onClick={() => setQuiere(null)}>Mejor no</button></div></>}</Dialogo></section>;
}
/** Con «ver», la administración mira el perfil de otra persona: se ve igual, pero sin nada que editar. */
export type Vista = { id: number; perfil: Datos; anterior?: () => void; siguiente?: () => void };
export default function Perfil({ e, volver, ver, tienda }: { e: Estado; volver: () => void; ver?: Vista; tienda?: () => void }) {
  const { ocupado, error, hacer } = useAccion();
  const [p, setP] = useState<Datos | null>(ver?.perfil ?? null), [texto, setTexto] = useState(''), [nombre, setNombre] = useState(''), [edad, setEdad] = useState(''), [listo, setListo] = useState('');
  const archivo = useRef<HTMLInputElement>(null), abre = useRef<HTMLButtonElement>(null), cierra = useRef<HTMLButtonElement>(null);
  // Al entrar, el perfil está cubierto (por un telón o, en el cielo de estrellas, por nubes); se descubre solo y luego se cubre y descubre a gusto
  const [cerrado, setCerrado] = useState(true), telon = !!p, nubes = p?.fondo === 2, [cubrir, destapar] = FONDOS[p?.fondo ?? 0].tapa;
  useEffect(() => { if (!telon) return; const t = setTimeout(() => setCerrado(false), 700); return () => clearTimeout(t); }, [telon]);
  const mover = (c: boolean) => { setCerrado(c); if (c) scrollTo({ top: 0 }); setTimeout(() => (c ? abre : cierra).current?.focus({ preventScroll: true }), 60); };
  const datos = (x: Datos) => { setNombre(x.nombre ?? ''); setEdad(String(x.edad ?? '')); };
  const ajeno = !!ver, foto = ver ? `/api/admin/foto?id=${ver.id}&` : '/api/perfil/foto?', masc = ver ? `/api/admin/mascara?id=${ver.id}&` : '/api/perfil/mascara?';
  useEffect(() => { if (!ajeno) hacer(async () => { const x = await pedir<Datos>('/api/perfil'); setP(x); setTexto(x.historia); datos(x); }); }, [hacer, ajeno]);
  const guardar = (c: object, ok: string) => { setListo(''); hacer(async () => { const x = await pedir<Datos>('/api/perfil', c); setP((q) => ({ ...x, ...(q && { fondo: q.fondo, marco: q.marco, color: q.color }) })); if ('historia' in c) setTexto(x.historia); if ('nombre' in c) datos(x); setListo(ok); }); };
  // La decoración se ve al momento y se guarda en orden; si algo falla, vuelve a lo último guardado
  const cola = useRef(Promise.resolve()), [decora, setDecora] = useState(false), [mudando, setMudando] = useState(false), [fallo, setFallo] = useState('');
  const mandar = (c: Adorno) => { const r = cola.current.then(async () => { try { await pedir('/api/perfil', c); setFallo(''); return true; } catch (er) { setFallo((er as Error).message); const x = await pedir<Datos>('/api/perfil').catch(() => null); if (x) setP((q) => q && { ...q, fondo: x.fondo, marco: x.marco, color: x.color }); return false; } }); cola.current = r.then(() => {}); return r; };
  const elegir = async (c: Adorno) => {
    setListo('');
    if (c.fondo === undefined) { setP((q) => q && { ...q, ...c }); mandar(c); return; }
    // El fondo se cambia a escondidas: se cubre la escena, se cambia y se vuelve a descubrir
    setMudando(true); setCerrado(true);
    const [ok] = await Promise.all([mandar(c), espera(2300)]);
    if (ok) setP((q) => q && { ...q, ...c });
    await espera(600); setCerrado(false); setMudando(false);
    setTimeout(() => document.querySelector<HTMLInputElement>('.fondos input:checked')?.focus({ preventScroll: true }), 80);
  };
  const cambio = !ver && !!p && texto.trim() !== p.historia, cambioDatos = !ver && !!p && (nombre.trim() !== (p.nombre ?? '') || edad !== String(p.edad ?? ''));
  const salir = () => { if (!(cambio || cambioDatos) || confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) volver(); };
  const v = (x: string | number | null | undefined) => (p ? x ?? FALTA : '…');
  return <><main className={`pf f${p?.fondo ?? 0}`} inert={telon && cerrado}>{p && <Escena key={p.fondo} fondo={p.fondo} />}
    <header><button className="pf-b" onClick={salir}>Volver</button><h1>{ver ? 'Perfil' : 'Mi perfil'}</h1></header>{ver && <nav className="pf-otros" aria-label="Otros perfiles"><button className="pf-b" disabled={!ver.anterior} onClick={ver.anterior}>Anterior</button><button className="pf-b" disabled={!ver.siguiente} onClick={ver.siguiente}>Siguiente</button></nav>}
    <section className="pf-hero">
      <figure className="retrato"><div>{p?.foto ? <img src={`${foto}v=${p.foto}`} alt={ver ? `Foto de ${e.codigo}` : 'Tu foto de perfil'} /> : <span>Aún sin foto</span>}</div>{p && <Aro marco={p.marco} color={p.color} />}</figure>
      <div className="placa"><p>Identidad</p><h2>{e.identidad?.nombre ?? 'Aún sin identidad'}</h2><p className="id">ID <b className="codigo">{e.codigo}</b></p></div>
      <input ref={archivo} type="file" accept="image/*" hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (!f) return; setListo(''); hacer(async () => { setP(await pedir('/api/perfil', { foto: await prepararFoto(f) })); setListo('Foto guardada.'); }); }} />
      <div className="fila">{!ver && <><button className="pf-b claro" disabled={!p || ocupado} onClick={() => archivo.current?.click()}>{p?.foto ? 'Cambiar foto' : 'Poner una foto'}</button>{p?.foto && <button className="pf-b borde" disabled={ocupado} onClick={() => guardar({ foto: null }, 'Foto quitada.')}>Quitar foto</button>}{p && <button className="pf-b borde" aria-expanded={decora} aria-controls="decorar" onClick={() => setDecora(!decora)}>{decora ? 'Terminar de decorar' : 'Decorar'}</button>}</>}{telon && <button ref={cierra} className="pf-b borde" onClick={() => mover(true)}>{cubrir}</button>}</div>{p && <Tropa fondo={p.fondo} />}</section>
    {(error || fallo || listo) && <div className="pf-aviso">{listo && <p role="status">{listo}</p>}<Aviso>{error || fallo}</Aviso></div>}
    {p && decora && <Decorar p={p} elegir={elegir} ocupado={mudando} comprado={(c, x) => { setP((q) => q && { ...q, dinero: x.dinero, adornos: x.adornos }); elegir({ [c.tipo]: c.n }); }} />}
    <div className="pf-cuerpo">
      <section className="pf-c mascara"><h3>{ver ? 'Máscara' : 'Mi máscara'}</h3>{p && (p.mascara ? <img src={`${masc}v=${encodeURIComponent(e.identidad?.nombre ?? '')}`} alt={`Máscara de ${e.identidad?.nombre}`} /> : <p>{ver ? 'Todavía no recibe su identidad.' : 'Aparecerá cuando recibas tu identidad.'}</p>)}</section>
      {ver ? <div className="pf-datos"><div><b>Nombre real</b><p>{v(p?.nombre)}</p></div><div><b>Edad</b><p>{v(p?.edad)}</p></div><div><b>Género</b><p>{v(p?.genero && (p.genero === 'mujer' ? 'Mujer' : 'Hombre'))}</p></div></div> : <form className="pf-datos" onSubmit={(ev) => { ev.preventDefault(); guardar({ nombre, edad }, 'Datos guardados.'); }}>
        <div><label htmlFor="nombre">Nombre real</label><input id="nombre" value={nombre} disabled={!p} maxLength={80} autoComplete="name" placeholder="Escríbelo aquí" onChange={(ev) => { setNombre(ev.target.value); setListo(''); }} /></div>
        <div><label htmlFor="edad">Edad</label><input id="edad" value={edad} disabled={!p} inputMode="numeric" maxLength={3} autoComplete="off" placeholder="En años" onChange={(ev) => { setEdad(ev.target.value.replace(/\D/g, '')); setListo(''); }} /></div>
        <div><b>Género</b><p>{v(p?.genero && (p.genero === 'mujer' ? 'Mujer' : 'Hombre'))}</p></div>
        {cambioDatos && <button className="pf-b" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar datos'}</button>}</form>}
      <div className="pf-lado">
        <section className="pf-c pieza">{e.pieza ? <Simbolo simbolo={e.pieza.simbolo} bando={e.pieza.bando} /> : null}<div><h3>Pieza</h3><p>{e.pieza ? <><b>{e.pieza.nombre}</b><br />Piezas {e.pieza.bando}</> : FALTA}</p></div></section>
        <section className="pf-c dinero"><h3>Dinero disponible</h3><p>{p ? cifra(p.dinero) : '…'}</p>{tienda && <button className="pf-b" onClick={() => { if (!(cambio || cambioDatos) || confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) tienda(); }}>Ir a la tienda</button>}</section>
        <section className="pf-c deuda"><h3>Deuda</h3><p>{p ? cifra(p.deuda) : '…'}</p></section></div>
      {ver ? <section className="pf-c historia"><h3>Historia</h3><p className="relato">{p?.historia || 'Todavía no escribe su historia.'}</p></section> : <form className="pf-c historia" onSubmit={(ev) => { ev.preventDefault(); guardar({ historia: texto }, 'Historia guardada.'); }}>
        <label htmlFor="historia">Mi historia</label><textarea id="historia" value={texto} disabled={!p} maxLength={LIMITE} rows={8} onChange={(ev) => { setTexto(ev.target.value); setListo(''); }} placeholder="Escribe aquí tu historia" aria-describedby="cuenta" />
        <div className="fila"><button className="pf-b" disabled={!cambio || ocupado}>{ocupado ? 'Guardando…' : 'Guardar historia'}</button><small id="cuenta">{texto.length} de {LIMITE} letras</small></div></form>}
      <section className="pf-c sanciones"><h3>Sanciones</h3>{!p ? <p>…</p> : p.sanciones.length ? <ul>{p.sanciones.map((s) => <li key={s.id} style={s.activa ? undefined : { opacity: .65 }}><b>{s.motivo}</b><small>{s.efecto === 'aviso' ? '' : `${queHace(s)}. `}{cuanto(s)}.</small><small>Puesta el {new Date(s.creada_en).toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric' })}</small></li>)}</ul> : <p>{ver ? 'No tiene sanciones.' : 'No tienes sanciones.'}</p>}</section>
    </div>
    <p className="pf-nota">{ver ? <>Lo ves tal como lo decoró cada participante. Aquí no se cambia nada; para editar, vuelve al panel.{e.habitacion && <> Habitación <b>{e.habitacion.numero}</b>.</>}</> : <>Solo tú y la administración pueden ver este perfil. Puedes cambiar tu foto, tu nombre, tu edad, tu historia y la decoración; si otro dato no es correcto, avisa a la administración.</>}</p>
  </main>
    {telon && <div className={`cortinaje c${p.fondo}${nubes ? ' nublado' : ''}${cerrado ? ' cerrado' : ''}${mudando ? ' mudando' : ''}`} inert={!cerrado || mudando} onClick={() => mover(false)}>{nubes ? <>{[1, 2, 3, 4].map((k) => <s key={k} className={`n${k}`}><b /></s>)}{[[14, 16, 54], [74, 12, 34], [82, 63, 60], [20, 72, 40], [58, 86, 28], [44, 25, 24]].map(([x, y, r], k) => <svg key={k} viewBox="-50 -50 100 100" style={{ left: `${x}%`, top: `${y}%`, width: r * 1.6, animationDelay: `${k * -.7}s` }}><path d="M0-50 5-12 18-18 12-5 50 0 12 5 18 18 5 12 0 50-5 12-18 18-12 5-50 0-12-5-18-18-5-12Z" fill="#ffe7a6" stroke="#9a6418" strokeWidth="1.5" /></svg>)}</> : tieneTapa(p.fondo) ? <Tapa key={p.fondo} fondo={p.fondo} cerrado={cerrado} /> : <><i /><i /></>}<button ref={abre} className="pf-b" onClick={(ev) => { ev.stopPropagation(); mover(false); }}>{destapar}</button><Joya fondo={p.fondo} />{p.fondo === 3 && <Tropa fondo={3} />}</div>}</>;
}
