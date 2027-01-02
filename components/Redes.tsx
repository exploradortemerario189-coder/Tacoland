'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Comentario, Muro, Publicacion, Quien, Red } from '@/lib/redes';
import { Aviso, pedir } from './Espectaculo';
import { urlMascara } from './Tarjeta';

const APPS: Record<Red, { nombre: string; que: string }> = { fotos: { nombre: 'Antifaz', que: 'Fotos' }, textos: { nombre: 'Rumor', que: 'Mensajes' } };
const TRAZOS: Record<string, string> = {
  inicio: 'M3 11L12 3L21 11V21H14V14H10V21H3Z', buscar: 'M10.5 4A6.5 6.5 0 1 1 10.5 17A6.5 6.5 0 1 1 10.5 4M15.5 15.5L21 21', mas: 'M12 5V19M5 12H19', yo: 'M3 8Q7 5 12 8Q17 5 21 8Q21 16 16 16Q13 16 12 13Q11 16 8 16Q3 16 3 8ZM7 11H9M15 11H17',
  gusto: 'M12 20C-3 11 5 1 12 7C19 1 27 11 12 20Z', comentar: 'M4 4H20V16H12L7 20.500V16H4Z', compartir: 'M4 10V7H17M14 3.500L17.500 7L14 10.500M20 14V17H7M10 13.500L6.500 17L10 20.500', menu: 'M5 12H5.100M12 12H12.100M19 12H19.100', foto: 'M3 7H8L10 4H14L16 7H21V20H3ZM12 9.500A3.600 3.600 0 1 1 12 16.700A3.600 3.600 0 1 1 12 9.500', volver: 'M14 5L7 12L14 19', cerrar: 'M6 6L18 18M18 6L6 18' };
const I = ({ n, lleno }: { n: string; lleno?: boolean }) => <svg className="rs-i" viewBox="0 0 24 24" aria-hidden="true"><path d={TRAZOS[n]} fill={lleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={n === 'menu' ? 3.4 : 1.9} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const IconoApp = ({ red }: { red: Red }) => red === 'fotos'
  ? <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ap1" x2="1" y2="1"><stop offset="0" stopColor="#f0b64a" /><stop offset=".5" stopColor="#c43a3c" /><stop offset="1" stopColor="#5a1238" /></linearGradient></defs><rect width="120" height="120" rx="28" fill="url(#ap1)" /><path d="M14 47Q36 31 60 45Q84 31 106 47Q108 82 84 83Q68 83 60 68Q52 83 36 83Q12 82 14 47Z" fill="#fff4dc" /><path d="M29 57Q40 48 51 59Q41 69 29 57ZM91 57Q80 48 69 59Q79 69 91 57Z" fill="#5a1238" /><path d="M60 42Q48 22 60 12Q72 22 60 42Z" fill="#ffe08a" /></svg>
  : <svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#101a2c" /><path d="M26 24H94Q104 24 104 34V74Q104 84 94 84H60L38 103V84H26Q16 84 16 74V34Q16 24 26 24Z" fill="#e8ab35" /><path d="M36 50Q46 62 56 50M64 50Q74 62 84 50" fill="none" stroke="#101a2c" strokeWidth="6" strokeLinecap="round" /><path d="M53 69H67" stroke="#101a2c" strokeWidth="6" strokeLinecap="round" /></svg>;
const hace = (d: string) => { const s = Math.max(0, (Date.now() - +new Date(d)) / 1000); return s < 60 ? 'ahora' : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : s < 604800 ? `${Math.floor(s / 86400)} d` : new Date(d).toLocaleDateString('es-GT', { day: 'numeric', month: 'short' }); };
const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const Cara = ({ q }: { q: Quien }) => <span className="rs-cara"><img src={urlMascara(q.id, q.nombre)} alt="" loading="lazy" /></span>;
/** Achica la foto antes de mandarla, sin recortarla. */
async function achicar(archivo: File): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const i = new Image(); await new Promise((ok, mal) => { i.onload = ok; i.onerror = () => mal(new Error('Esa imagen no se pudo leer. Prueba con otra foto.')); i.src = url; });
    const k = Math.min(1, 1350 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const x = c.getContext('2d')!; x.fillStyle = '#171417'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    for (const q of [.88, .75, .6]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 1_300_000) return d; } return c.toDataURL('image/jpeg', .4);
  } finally { URL.revokeObjectURL(url); }
}

export default function Redes({ volver }: { volver: () => void }) {
  const [app, setApp] = useState<Red | ''>('');
  useEffect(() => { scrollTo(0, 0); }, [app]);
  if (app) return <Aplicacion key={app} red={app} salir={() => setApp('')} />;
  return <main className="rs-inicio"><div className="rs-tel"><h1>Redes sociales</h1><p>Aquí nadie sabe tu nombre ni tu ID: todos te ven con tu identidad y tu máscara.</p>
    <div className="rs-apps">{(['fotos', 'textos'] as const).map((r) => <button key={r} onClick={() => setApp(r)}><IconoApp red={r} /><b>{APPS[r].nombre}</b><span>{APPS[r].que}</span></button>)}</div>
    <button className="pf-b claro" onClick={volver}>Volver a la mesa</button></div></main>;
}

type Parte = 'muro' | 'buscar' | 'publicar' | 'persona';
function Aplicacion({ red, salir }: { red: Red; salir: () => void }) {
  const [parte, setParte] = useState<Parte>('muro'), [m, setM] = useState<Muro | null>(null), [busca, setBusca] = useState(''), [de, setDe] = useState<number | null>(null), [una, setUna] = useState<number | null>(null);
  const [error, setError] = useState(''), [bien, setBien] = useState(''), [hablando, setHablando] = useState<Publicacion | null>(null), [nuevas, setNuevas] = useState<Muro | null>(null), [cargando, setCargando] = useState(false);
  const turno = useRef(0), fotos = red === 'fotos', persona = parte === 'persona' ? de : null, termino = parte === 'buscar' ? busca.trim() : '';
  const url = useCallback((antes?: number) => `/api/redes?red=${red}${persona ? `&de=${persona}` : ''}${termino ? `&busca=${encodeURIComponent(termino)}` : ''}${antes ? `&antes=${antes}` : ''}`, [red, persona, termino]);
  const cargar = useCallback(async () => { const t = ++turno.current; try { const x = await pedir<Muro>(url()); if (t === turno.current) { setM(x); setNuevas(null); setError(''); } } catch (e) { if (t === turno.current) setError((e as Error).message); } }, [url]);
  useEffect(() => { const t = setTimeout(cargar, termino ? 350 : 0); return () => clearTimeout(t); }, [cargar, termino, parte]);
  // Cada rato pregunta si hay algo nuevo; si la persona ya bajó, le avisa en vez de moverle la pantalla
  const ultima = m?.publicaciones[0]?.id ?? 0;
  useEffect(() => {
    if (parte !== 'muro') return;
    const r = setInterval(async () => { if (document.hidden) return; const t = turno.current; try { const x = await pedir<Muro>(url()); if (t !== turno.current) return;
      if ((x.publicaciones[0]?.id ?? 0) > ultima && scrollY > 200) setNuevas(x);
      else setM((v) => v && { ...x, publicaciones: [...x.publicaciones, ...v.publicaciones.filter((p) => p.id < (x.publicaciones.at(-1)?.id ?? 0))], hayMas: v.publicaciones.length > x.publicaciones.length ? v.hayMas : x.hayMas }); } catch {} }, 20000);
    return () => clearInterval(r);
  }, [parte, url, ultima]);
  const ir = (p: Parte, quien?: number) => { if (p !== parte || quien !== de) { setM((v) => v && { ...v, publicaciones: [], hayMas: false }); turno.current++; } setParte(p); setDe(quien ?? null); setUna(null); setError(''); setBien(''); if (p !== 'buscar') setBusca(''); scrollTo(0, 0); if (p === parte && quien === de) cargar(); };
  const cambiar = (id: number, f: (p: Publicacion) => Publicacion) => setM((v) => v && { ...v, publicaciones: v.publicaciones.map((p) => (p.id === id ? f(p) : p.comparte?.id === id ? { ...p, comparte: f(p.comparte) } : p)) });
  const mandar = async (c: object) => { try { await pedir('/api/redes', c); setError(''); return true; } catch (e) { setBien(''); setError((e as Error).message); return false; } };
  const gusto = async (p: Publicacion, si = !p.gusto) => { if (si === p.gusto || p.estado !== 'publica') return; const poner = (v: boolean) => cambiar(p.id, (x) => (x.gusto === v ? x : { ...x, gusto: v, gustos: x.gustos + (v ? 1 : -1) })); poner(si); if (!(await mandar({ accion: 'gusto', id: p.id, si }))) poner(!si); };
  const compartir = async (p: Publicacion) => { if (await mandar({ accion: 'compartir', id: p.id, si: !p.comparti })) { setBien(p.comparti ? 'Ya no lo compartes.' : 'Compartido.'); cargar(); } };
  const borrar = async (p: Publicacion) => { if (confirm('¿Borrar esta publicación? No se puede recuperar.') && await mandar({ accion: 'borrar', id: p.id })) { setBien('Publicación borrada.'); setUna(null); cargar(); } };
  const reportar = async (p: Publicacion) => { if (confirm('¿Reportar esta publicación a la dirección?') && await mandar({ accion: 'reportar', id: p.id })) setBien('Gracias, la dirección lo va a revisar.'); };
  const mas = async () => { const u = m?.publicaciones.at(-1); if (!u || cargando) return; setCargando(true); const t = turno.current; try { const x = await pedir<Muro>(url(u.id)); if (t === turno.current) setM((v) => v && { ...v, publicaciones: [...v.publicaciones, ...x.publicaciones], hayMas: x.hayMas }); } catch (e) { setError((e as Error).message); } setCargando(false); };
  const acc = { gusto, compartir, borrar, reportar, comentar: setHablando, persona: (q: Quien) => ir('persona', q.id), etiqueta: (t: string) => { ir('buscar'); setBusca(t); } };
  const lista = m?.publicaciones ?? [], dueno = persona ? m?.personas.find((q) => q.id === persona) ?? null : null, cuadros = fotos && (parte === 'persona' || parte === 'buscar') && !una, puede = !!m?.abierta && !m.silencio;
  const gente = parte === 'buscar' && m ? m.personas.filter((q) => !termino || plano(q.nombre).includes(plano(termino))) : [];
  return <main className={`rs ${fotos ? 'rs-fotos' : 'rs-textos'}`}>
    <header><button className="rs-b" onClick={una ? () => setUna(null) : parte === 'muro' ? salir : () => ir('muro')} aria-label={parte === 'muro' ? 'Salir de la aplicación' : 'Atrás'}><I n="volver" /></button><h1>{APPS[red].nombre}</h1>{m && <button className="rs-b rs-yo" onClick={() => ir('persona', m.yo.id)} aria-label="Mi muro"><Cara q={m.yo} /></button>}</header>
    <div className="rs-cuerpo">
      {(error || bien) && <div className="rs-aviso">{bien && <p role="status">{bien}</p>}<Aviso>{error}</Aviso></div>}
      {m && !m.abierta && <p className="rs-nota">Las redes están cerradas por ahora. Puedes mirar, pero no publicar.</p>}{m?.silencio && <p className="rs-nota">La dirección te quitó el permiso de publicar y comentar.</p>}
      {!m && !error && <p className="rs-nada">Cargando…</p>}
      {parte === 'publicar' && m && (puede ? <Publicar red={red} m={m} listo={(estado) => { ir('muro'); setBien(estado === 'revision' ? 'Lista. Saldrá cuando la dirección la apruebe; mientras, solo la ves tú.' : 'Publicado.'); cargar(); }} /> : null)}
      {parte === 'buscar' && m && <div className="rs-busca"><label className="sr" htmlFor="rq">Buscar</label><input id="rq" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busca una identidad o una palabra" autoComplete="off" />
        {!!gente.length && <div className="rs-gente">{gente.map((q) => <button key={q.id} onClick={() => ir('persona', q.id)}><Cara q={q} /><span>{q.nombre}</span></button>)}</div>}</div>}
      {dueno && <section className="rs-dueno"><Cara q={dueno} /><div><h2>{dueno.nombre}</h2><p>{dueno.id === m!.yo.id ? 'Este es tu muro. Así te ven los demás.' : 'Participante de Tacoland'}</p></div></section>}
      {parte !== 'publicar' && m && <>
        {nuevas && <button className="rs-nuevas" onClick={() => { turno.current++; setM(nuevas); setNuevas(null); scrollTo({ top: 0, behavior: 'smooth' }); }}>Hay publicaciones nuevas</button>}
        {cuadros ? <div className="rs-cuadros">{lista.map((p) => <button key={p.id} onClick={() => { setUna(p.id); scrollTo(0, 0); }} aria-label={`Foto de ${p.de.nombre}`}><img src={`/api/redes/foto?id=${p.id}`} alt="" loading="lazy" />{p.estado !== 'publica' && <i>{p.estado === 'revision' ? 'En revisión' : 'No aprobada'}</i>}</button>)}</div>
          : <div className="rs-lista">{(una ? lista.filter((p) => p.id === una) : lista).map((p) => <Entrada key={p.id} p={p} {...acc} />)}</div>}
        {!lista.length && !error && <p className="rs-nada">{termino ? 'No hay publicaciones con eso.' : dueno ? 'Todavía no publica nada.' : fotos ? 'Todavía no hay fotos. Sube la primera.' : 'Todavía nadie dice nada. Empieza tú.'}</p>}
        {m.hayMas && !una && <button className="rs-mas" disabled={cargando} onClick={mas}>{cargando ? 'Cargando…' : 'Ver más'}</button>}</>}
    </div>
    <nav aria-label="Secciones">{([['muro', 'inicio', 'Inicio'], ['buscar', 'buscar', 'Buscar'], ['publicar', fotos ? 'foto' : 'mas', 'Publicar'], ['persona', 'yo', 'Mi muro']] as const).map(([k, ic, t]) => <button key={k} className={k === 'publicar' ? 'rs-pub' : undefined} disabled={!m || (k === 'publicar' && !puede)} aria-current={parte === k && (k !== 'persona' || de === m?.yo.id) ? 'page' : undefined} onClick={() => ir(k, k === 'persona' ? m!.yo.id : undefined)}><I n={ic} /><span>{t}</span></button>)}</nav>
    {hablando && m && <Comentarios p={hablando} yo={m.yo} puede={puede} cerrar={() => setHablando(null)} cuenta={(n) => cambiar(hablando.id, (x) => ({ ...x, comentarios: n }))} persona={(q) => { setHablando(null); acc.persona(q); }} />}
  </main>;
}
type Acciones = { gusto: (p: Publicacion, si?: boolean) => void; compartir: (p: Publicacion) => void; borrar: (p: Publicacion) => void; reportar: (p: Publicacion) => void; comentar: (p: Publicacion) => void; persona: (q: Quien) => void; etiqueta: (t: string) => void };
const Texto = ({ t, etiqueta }: { t: string; etiqueta: (t: string) => void }) => <>{t.split(/(#[\p{L}\p{N}_]+)/gu).map((x, i) => (i % 2 ? <button key={i} className="rs-eti" onClick={() => etiqueta(x)}>{x}</button> : x))}</>;
function Entrada({ p: fila, ...a }: { p: Publicacion } & Acciones) {
  const [menu, setMenu] = useState(false), [late, setLate] = useState(0), toque = useRef(0), p = fila.comparte ?? fila, fotos = p.red === 'fotos';
  // Dos toques seguidos sobre la foto: me gusta
  const tocar = () => { const t = Date.now(); if (t - toque.current < 320 && p.estado === 'publica') { a.gusto(p, true); setLate((x) => x + 1); toque.current = 0; } else toque.current = t; };
  const foto = p.foto && <button className="rs-foto" style={{ aspectRatio: `${p.foto.ancho}/${p.foto.alto}` }} onClick={tocar} aria-label="Foto. Toca dos veces para decir que te gusta"><img src={`/api/redes/foto?id=${p.id}`} alt={`Foto que publicó ${p.de.nombre}`} loading="lazy" />{late > 0 && <span key={late} className="rs-late"><I n="gusto" lleno /></span>}</button>;
  const nombre = <button className="rs-nombre" onClick={() => a.persona(p.de)}>{p.de.nombre}</button>;
  const pie = p.estado === 'publica' ? <div className="rs-pie"><button aria-pressed={p.gusto} className="me-gusta" aria-label={`Me gusta, ${p.gustos}`} onClick={() => a.gusto(p)}><I n="gusto" lleno={p.gusto} />{p.gustos || ''}</button><button aria-label={`Comentarios, ${p.comentarios}`} onClick={() => a.comentar(p)}><I n="comentar" />{p.comentarios || ''}</button>{!fotos && <button aria-pressed={p.comparti} className="compartir" aria-label={`Compartir, ${p.compartidos}`} onClick={() => a.compartir(p)}><I n="compartir" />{p.compartidos || ''}</button>}</div>
    : <p className="rs-estado">{p.estado === 'revision' ? 'En revisión: por ahora solo la ves tú.' : 'La dirección no la aprobó: solo la ves tú.'}</p>;
  const opciones = <div className="rs-menu"><button className="rs-b" aria-expanded={menu} aria-label="Opciones" onClick={() => setMenu(!menu)}><I n="menu" /></button>{menu && <div>{p.mia ? <button onClick={() => { setMenu(false); a.borrar(p); }}>Borrar</button> : <button onClick={() => { setMenu(false); a.reportar(p); }}>Reportar</button>}<button onClick={() => setMenu(false)}>Cancelar</button></div>}</div>;
  const quien = <button className="rs-quien" onClick={() => a.persona(p.de)} tabIndex={-1} aria-hidden="true"><Cara q={p.de} /></button>;
  if (fotos) return <article className="rs-p"><div className="rs-cab">{quien}<div>{nombre}<small>{hace(p.en)}</small></div>{opciones}</div>{foto}{pie}{p.texto && <p className="rs-t"><b>{p.de.nombre}</b> <Texto t={p.texto} etiqueta={a.etiqueta} /></p>}{p.comentarios > 0 && <button className="rs-ver" onClick={() => a.comentar(p)}>{p.comentarios === 1 ? 'Ver 1 comentario' : `Ver los ${p.comentarios} comentarios`}</button>}</article>;
  return <article className="rs-p">{fila.comparte && <p className="rs-comp"><I n="compartir" />{fila.mia ? 'Lo compartiste' : `${fila.de.nombre} lo compartió`}</p>}<div className="rs-dos">{quien}<div><div className="rs-cab"><div>{nombre}<small>{hace(p.en)}</small></div>{opciones}</div>{p.texto && <p className="rs-t"><Texto t={p.texto} etiqueta={a.etiqueta} /></p>}{foto}{pie}</div></div></article>;
}
function Publicar({ red, m, listo }: { red: Red; m: Muro; listo: (estado: string) => void }) {
  const [texto, setTexto] = useState(''), [foto, setFoto] = useState(''), [error, setError] = useState(''), [va, setVa] = useState(false), archivo = useRef<HTMLInputElement>(null), fotos = red === 'fotos', tope = fotos ? 500 : 280;
  const enviar = async (e: FormEvent) => { e.preventDefault(); if (va) return; setVa(true); setError(''); try { listo((await pedir<any>('/api/redes', { accion: 'publicar', red, texto, ...(foto && { foto }) })).estado); } catch (x) { setError((x as Error).message); setVa(false); } };
  return <form className="rs-nueva" onSubmit={enviar}><div className="rs-cab"><Cara q={m.yo} /><div><b>{m.yo.nombre}</b><small>Así va a salir tu nombre</small></div></div>
    <input ref={archivo} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setError(''); try { setFoto(await achicar(f)); } catch (x) { setError((x as Error).message); } }} />
    {fotos && !foto && <button type="button" className="rs-elige" onClick={() => archivo.current?.click()}><I n="foto" /><b>Elegir una foto</b></button>}
    {foto && <div className="rs-previa"><img src={foto} alt="Foto elegida" /><div className="fila"><button type="button" className="rs-s" onClick={() => archivo.current?.click()}>Cambiar foto</button>{!fotos && <button type="button" className="rs-s" onClick={() => setFoto('')}>Quitar foto</button>}</div></div>}
    <label htmlFor="rt">{fotos ? 'Descripción (si quieres)' : '¿Qué se rumora?'}</label><textarea id="rt" rows={fotos ? 3 : 5} maxLength={tope} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={fotos ? 'Escribe algo sobre la foto' : 'Cuéntalo en pocas palabras. Puedes usar #etiquetas'} />
    <div className="fila">{!fotos && !foto && <button type="button" className="rs-s" onClick={() => archivo.current?.click()}><I n="foto" />Agregar foto</button>}<small className="rs-cuenta">{texto.length} de {tope}</small></div>
    <Aviso>{error}</Aviso>
    <p className="rs-regla"><b>Nada explícito, sangriento ni violento.</b> {m.revisan ? 'La dirección revisa cada foto antes de que salga. ' : ''}Tampoco subas fotos donde te reconozcan.</p>
    <button className="rs-g" disabled={va || (fotos ? !foto : !foto && !texto.trim())}>{va ? 'Subiendo…' : 'Publicar'}</button></form>;
}
function Comentarios({ p, yo, puede, cerrar, cuenta, persona }: { p: Publicacion; yo: Quien; puede: boolean; cerrar: () => void; cuenta: (n: number) => void; persona: (q: Quien) => void }) {
  const ref = useRef<HTMLDialogElement>(null), fin = useRef<HTMLLIElement>(null), [l, setL] = useState<Comentario[] | null>(null), [t, setT] = useState(''), [error, setError] = useState(''), [va, setVa] = useState(false);
  const cargar = async (baja = false) => { try { const x = await pedir<Comentario[]>(`/api/redes?comentarios=${p.id}`); setL(x); cuenta(x.length); if (baja) setTimeout(() => fin.current?.scrollIntoView({ block: 'end' }), 30); } catch (e) { setError((e as Error).message); } };
  useEffect(() => { ref.current?.showModal(); cargar(); const r = setInterval(() => { if (!document.hidden) cargar(); }, 15000); return () => clearInterval(r); /* eslint-disable-next-line */ }, []);
  const hacer = async (c: object, baja = false) => { if (va) return; setVa(true); setError(''); try { await pedir('/api/redes', c); if (baja) setT(''); await cargar(baja); } catch (e) { setError((e as Error).message); } setVa(false); };
  return <dialog ref={ref} className="rs-com" onClose={cerrar} onClick={(e) => { if (e.target === ref.current) ref.current!.close(); }} aria-labelledby="rc"><div><header><h2 id="rc">Comentarios</h2><button className="rs-b" aria-label="Cerrar" onClick={() => ref.current?.close()}><I n="cerrar" /></button></header>
    <ul>{l && !l.length && <li className="rs-nada">Todavía no hay comentarios.</li>}{!l && !error && <li className="rs-nada">Cargando…</li>}{l?.map((c) => <li key={c.id}><Cara q={c.de} /><div><p><button className="rs-nombre" onClick={() => persona(c.de)}>{c.de.nombre}</button> <small>{hace(c.en)}</small></p><p className="rs-t">{c.texto}</p>
      <div className="rs-mini">{(c.mio || p.mia) && <button onClick={() => { if (confirm('¿Borrar este comentario?')) hacer({ accion: 'borrar_comentario', id: c.id }); }}>Borrar</button>}{!c.mio && <button onClick={async () => { if (confirm('¿Reportar este comentario a la dirección?')) { await hacer({ accion: 'reportar_comentario', id: c.id }); alert('Gracias, la dirección lo va a revisar.'); } }}>Reportar</button>}</div></div></li>)}<li ref={fin} aria-hidden="true" className="rs-fin" /></ul>
    <Aviso>{error}</Aviso>{puede && <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) hacer({ accion: 'comentar', id: p.id, texto: t }, true); }}><Cara q={yo} /><label className="sr" htmlFor="rcx">Tu comentario</label><input id="rcx" value={t} onChange={(e) => setT(e.target.value)} maxLength={280} placeholder="Escribe un comentario" autoComplete="off" enterKeyHint="send" /><button className="rs-g" disabled={va || !t.trim()}>Enviar</button></form>}</div></dialog>;
}
