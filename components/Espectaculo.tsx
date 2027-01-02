'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Estado } from '@/lib/estado';
import { MENSAJES, type Mensajes } from '@/lib/mensajes';
import { Abanico, Calas, Cenefa, Estrella, Lampara, Luna, Marco, Ojo, Simbolo, Sol, Teatro, Tintas, Vela } from './Arte';
import Perfil from './Perfil';
import Tienda from './Tienda';
import Civil from './Civil';
import Mesa, { type Lugar } from './Mesa';
import Redes from './Redes';
import Rueda, { type Habitacion } from './Rueda';

const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;
const NUM = 'N.º';

export class Fallo extends Error { constructor(public codigo: string, m: string) { super(m); } }
export async function pedir<T = any>(url: string, cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, cuerpo === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  } catch { throw new Fallo('RED', 'Se perdió la conexión. Tu progreso está guardado: inténtalo de nuevo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fallo(j.error ?? 'SERVIDOR', j.mensaje ?? 'Algo salió mal. Inténtalo de nuevo.');
  return j;
}
/** Ejecuta una acción una sola vez a la vez y muestra el error si lo hay. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState('');
  const enCurso = useRef(false);
  const hacer = useCallback(async (f: () => Promise<void>, alFallar?: (e: Fallo) => void) => {
    if (enCurso.current) return;
    enCurso.current = true; setOcupado(true); setError('');
    try { await f(); } catch (e) { setError((e as Error).message); alFallar?.(e as Fallo); } finally { enCurso.current = false; setOcupado(false); }
  }, []);
  return { ocupado, error, setError, hacer };
}
export const Aviso = ({ children }: { children?: ReactNode }) => <div role="alert" aria-live="assertive">{children ? <p className="aviso">{children}</p> : null}</div>;

export function Dialogo({ abierto, cerrar, titulo, children }: { abierto: boolean; cerrar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const x = ref.current; if (!x) return; if (abierto && !x.open) x.showModal(); if (!abierto && x.open) x.close(); }, [abierto]);
  return <dialog ref={ref} onClose={cerrar} aria-labelledby="dlg"><Marco><h2 id="dlg" className="titulo chico">{titulo}</h2>{children}</Marco></dialog>;
}
function Nombre({ children, retraso = 0, etiqueta: H = 'h1' }: { children: string; retraso?: number; etiqueta?: 'h1' | 'h2' }) {
  let k = 0;
  return <H className="nombre" style={d(retraso)} aria-label={children}>{children.split(' ').map((p, i) => <span key={i} aria-hidden="true">{[...p].map((c) => <i key={k} style={{ '--k': k++ } as CSSProperties}>{c}</i>)}{'\u00a0'}</span>).flatMap((e, i) => (i ? [' ', e] : [e]))}</H>;
}
const Cielo = () => <>
  <div className="colgante" style={{ left: '4%', width: 'clamp(84px,17vw,180px)', '--h': 'clamp(96px,17vh,170px)' } as CSSProperties}><Luna /></div>
  <div className="colgante" style={{ right: '3%', width: 'clamp(104px,21vw,220px)', '--h': 'clamp(80px,14vh,140px)', animationDelay: '-3s' } as CSSProperties}><Sol /></div>
  {[[30, 21, 26, 0], [62, 27, 18, 1.2], [44, 17, 14, 2], [17, 48, 15, .6], [84, 46, 20, 1.7]].map(([x, y, w, t], i) => <div key={i} className="titila" style={{ position: 'absolute', zIndex: -1, left: `${x}%`, top: `${y}%`, width: w, ...d(t) }}><Estrella /></div>)}
</>;
const Ojos = () => <div className="ojos" aria-hidden="true">
  <div style={d(0)}><Ojo iris="#7A8050" /></div><div style={d(-2.4)}><Ojo iris="#B99A56" /></div><div style={d(-4.1)}><Ojo iris="#B88B92" /></div><div style={d(-1.2)}><Ojo iris="#7d9a86" /></div>
  <style>{`.ojos div:nth-child(1) svg{left:3%;top:9%}.ojos div:nth-child(2) svg{right:2%;top:5%}.ojos div:nth-child(3) svg{left:-5%;bottom:22%}.ojos div:nth-child(4) svg{right:-5%;bottom:26%}`}</style>
</div>;
const Velas = () => <div className="velas" aria-hidden="true"><span><Vela alto={96} /><Vela alto={60} /><Vela alto={34} /></span><span><Vela alto={42} /><Vela alto={78} /><Vela alto={110} /></span></div>;

/* ================= Director ================= */
export default function Espectaculo() {
  const [e, setE] = useState<Estado | null>(null);
  const [vista, setVista] = useState<'cargando' | 'bienvenida' | 'ingreso' | 'dentro'>('cargando');
  const [textos, setTextos] = useState<Mensajes>(MENSAJES);
  const [quieto, setQuieto] = useState(false);
  const [ayuda, setAyuda] = useState(''), [recien, setRecien] = useState(false);

  useEffect(() => {
    let g: string | null = null; try { g = localStorage.getItem('quieto'); } catch {}
    setQuieto(g ? g === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches);
    pedir<Estado>('/api/yo').then((x) => { setE(x); setVista('dentro'); }).catch((x: Fallo) => { if (x.codigo !== 'SIN_SESION') setAyuda(x.message); setVista('bienvenida'); });
    pedir('/api/publico').then((x) => setTextos(x.mensajes)).catch(() => {});
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('quieto', quieto); }, [quieto]);
  // Cada escena nueva empieza arriba
  useLayoutEffect(() => { scrollTo(0, 0); }, [vista, e?.etapa]);
  // Si la etapa está cerrada, vuelve a preguntar cada pocos segundos
  const cerrada = !!e && vista === 'dentro' && (!e.abierto.acceso || (e.etapa === 'pieza' && !e.abierto.pieza) || (e.etapa === 'significado' && !e.abierto.identidad) || (e.etapa === 'habitacion' && !e.abierto.habitacion));
  useEffect(() => {
    if (!cerrada) return;
    const t = setInterval(() => { if (!document.hidden) pedir<Estado>('/api/yo').then(setE).catch(() => {}); }, 5000);
    return () => clearInterval(t);
  }, [cerrada]);
  const salir = async () => { await pedir('/api/salir', {}).catch(() => {}); setE(null); setRecien(false); setVista('bienvenida'); };

  let escena: ReactNode = null, clave: string = vista;
  if (vista === 'cargando') escena = <main className="escena"><div className="telon" /><p className="sub" role="status">Se atenúan las luces…</p></main>;
  else if (vista === 'bienvenida') escena = <Bienvenida m={textos} ayuda={ayuda} seguir={() => setVista('ingreso')} />;
  else if (vista === 'ingreso' || !e) escena = <Ingreso volver={() => setVista('bienvenida')} listo={(x) => { setE(x); setVista('dentro'); }} />;
  else {
    clave = e.etapa;
    // Quien acaba de terminar el recorrido ve primero su credencial; los demás llegan directo a la mesa
    const p = { e, setE: (x: Estado) => { if (x.etapa === 'final') setRecien(true); setE(x); }, salir };
    if (!e.abierto.acceso) { clave = 'cerrado'; escena = <Espera texto={e.mensajes.cerrado} salir={salir} />; }
    else if (e.etapa === 'invitacion') escena = <Invitacion {...p} />;
    else if (e.etapa === 'escenario') escena = <Escenario {...p} quieto={quieto} />;
    else if (e.etapa === 'pieza') { if (!e.abierto.pieza) { clave = 'espera1'; escena = <Espera texto={e.mensajes.espera} salir={salir} />; } else escena = <Piezas {...p} quieto={quieto} />; }
    else if (e.etapa === 'significado') escena = <Significado {...p} />;
    else if (e.etapa === 'identidad') escena = <Identidad {...p} quieto={quieto} />;
    else if (e.etapa === 'habitacion') { if (!e.abierto.habitacion) { clave = 'espera2'; escena = <Espera texto={e.mensajes.espera} salir={salir} />; } else escena = <Habitaciones {...p} />; }
    else escena = <Salon {...p} quieto={quieto} recien={recien} />;
  }
  return <>
    <Tintas />
    <div key={clave}>{escena}</div>
    <button className="quieto-btn" aria-pressed={quieto} onClick={() => { const n = !quieto; setQuieto(n); try { localStorage.setItem('quieto', n ? '1' : '0'); } catch {} }}>{quieto ? 'Activar movimiento' : 'Reducir movimiento'}</button>
  </>;
}
type P = { e: Estado; setE: (e: Estado) => void; salir: () => void };

function Bienvenida({ m, seguir, ayuda }: { m: Mensajes; seguir: () => void; ayuda: string }) {
  return <main className="escena"><div className="telon" /><div className="piso" /><Cenefa /><Cielo />
    <Calas className="calas izq-c" /><Calas className="calas der-c" /><style>{`.izq-c{left:-2%}.der-c{right:-2%;transform:scaleX(-1)}`}</style>
    <Abanico className="abanico sube" /><h1 className="titulo sube" style={{ ...d(.4), maxWidth: '10em' }}>{m.bienvenida_titulo}</h1>
    <p className="sub sube" style={d(1.1)}>{m.bienvenida_frase}</p>
    {ayuda && <Aviso>{ayuda}</Aviso>}
    <button className="boton sube" style={d(1.7)} onClick={seguir}>CONTINUAR</button>
  </main>;
}
function Ingreso({ listo, volver }: { listo: (e: Estado) => void; volver: () => void }) {
  const { ocupado, error, hacer } = useAccion();
  const [id, setId] = useState(''), [pin, setPin] = useState('');
  const formato = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).split('').join('-');
  return <main className="escena"><div className="telon noche" /><Ojos /><Velas />
    <Marco className="sube"><Abanico className="abanico" /><h1 className="titulo medio">Identifícate</h1>
      <form onSubmit={(ev) => { ev.preventDefault(); hacer(async () => listo(await pedir('/api/ingresar', { id, pin }))); }}>
        <div className="campo"><label htmlFor="id">Tu ID</label><input id="id" value={id} onChange={(x) => setId(formato(x.target.value))} autoComplete="username" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="T-O-X-0-0" required aria-describedby="ayuda-id" /><small id="ayuda-id">Los guiones se escriben solos.</small></div>
        <div className="campo"><label htmlFor="pin">Tu PIN</label><input id="pin" value={pin} onChange={(x) => setPin(x.target.value.replace(/\D/g, '').slice(0, 4))} type="password" inputMode="numeric" autoComplete="current-password" required minLength={4} /></div>
        <Aviso>{error}</Aviso>
        <button className="boton" disabled={ocupado}>{ocupado ? 'ABRIENDO LAS PUERTAS…' : 'INGRESAR A TACOLAND'}</button>
      </form>
      <button className="enlace" onClick={volver}>Volver</button>
    </Marco></main>;
}
function Invitacion({ e, setE, salir }: P) {
  const { ocupado, error, hacer } = useAccion();
  return <main className="escena"><div className="telon verde" />
    <Lampara className="lampara" /><Lampara className="lampara der" /><style>{`.lampara{position:absolute;top:0;left:-3%;width:clamp(96px,22vw,230px);z-index:-1}.lampara.der{left:auto;right:-3%;width:clamp(80px,18vw,190px)}`}</style>
    <article className="carta-inv sube" style={{ marginTop: 'clamp(90px,14vh,130px)' }}><Abanico className="abanico" /><p className="sub">Para el participante <span className="codigo">{e.codigo}</span></p><h1 className="titulo medio">{e.mensajes.invitacion_titulo}</h1><p className="texto">{e.mensajes.invitacion_texto}</p><p className="sub">¿Estás listo para continuar?</p></article>
    <Aviso>{error}</Aviso>
    <div className="botones sube" style={d(.8)}><button className="boton" disabled={ocupado} onClick={() => hacer(async () => setE(await pedir('/api/avanzar', { desde: 'invitacion' })))}>CONTINUAR CON EL JUEGO</button><button className="boton sec" onClick={salir}>VOLVER</button></div>
  </main>;
}
function Escenario({ e, setE }: P & { quieto: boolean }) {
  const { ocupado, error, hacer } = useAccion();
  return <main className="escena sala"><div className="camara"><div className="piso" /><Teatro /></div><div className="haces" /><Cenefa />
    <div className="proclama"><Abanico className="abanico sube" /><h1 className="titulo sube" style={{ maxWidth: '11em' }}>{e.mensajes.escenario_titulo}</h1>
      <div className="sube"><Aviso>{error}</Aviso><button className="boton" disabled={ocupado} onClick={() => hacer(async () => setE(await pedir('/api/avanzar', { desde: 'escenario' })))}>SUBIR AL ESCENARIO</button></div></div>
  </main>;
}
function Espera({ texto, salir }: { texto: string; salir: () => void }) {
  return <main className="escena"><div className="telon noche" /><Cenefa /><Ojos /><Velas /><Marco><Abanico className="abanico" /><h1 className="titulo medio">Entreacto</h1><p className="texto" role="status">{texto}</p><p style={{ color: '#d9c7a6' }}>Esta pantalla avanzará sola.</p><button className="enlace" onClick={salir}>Cerrar sesión</button></Marco></main>;
}

function Piezas({ e, setE, quieto }: P & { quieto: boolean }) {
  const { ocupado, error, setError, hacer } = useAccion();
  const [cartas, setCartas] = useState<{ carta: number; tomada: boolean }[]>([]);
  const [elegida, setElegida] = useState<number | null>(null), [duda, setDuda] = useState(false);
  const [nuevo, setNuevo] = useState<{ e: Estado; img: string } | null>(null), [dado, setDado] = useState(false);
  const oculta = e.modalidad === 'oculta';
  const cargar = useCallback(() => pedir('/api/piezas').then((x) => { setCartas(x); setElegida((n) => (x.find((c: any) => c.carta === n)?.tomada ? null : n)); }).catch(() => {}), []);
  useEffect(() => { if (!oculta || nuevo) return; cargar(); const t = setInterval(() => { if (!document.hidden) cargar(); }, 4000); return () => clearInterval(t); }, [oculta, nuevo, cargar]);
  const confirmar = () => hacer(async () => {
    const x = await pedir<Estado>('/api/piezas', { carta: elegida });
    const blob = await (await fetch('/api/carta')).blob();
    const img = URL.createObjectURL(blob);
    await new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = img; });
    setDuda(false); setNuevo({ e: x, img }); setTimeout(() => setDado(true), quieto ? 0 : 1300);
  }, () => { setDuda(false); cargar(); });

  if (nuevo) return <div className="encima"><h1 className="sub" aria-live="polite">{dado ? `Tu pieza es ${nuevo.e.pieza!.nombre}` : 'La carta se da vuelta…'}</h1>
    <div className={`volteo ${dado ? 'dado' : ''}`}><div><img src="/reverso.webp" alt="" /><img src={nuevo.img} alt={dado ? `Carta de ${nuevo.e.pieza!.nombre}, piezas ${nuevo.e.pieza!.bando}` : ''} /></div></div>
    <button className="boton" style={{ visibility: dado ? 'visible' : 'hidden' }} onClick={() => setE(nuevo.e)}>CONOCER SU SIGNIFICADO</button></div>;
  return <main className="escena" style={{ justifyContent: 'flex-start', paddingTop: 72 }}><div className="telon salon" />
    <Abanico className="abanico" /><h1 className="titulo medio" style={{ maxWidth: '17em' }}>{e.mensajes.pieza_titulo}</h1>
    {oculta ? <>
      <p className="sub">Selecciona tu carta.</p>
      <div className="mesa" role="group" aria-label="Cartas boca abajo">{cartas.map((c) => <button key={c.carta} className="naipe" style={{ '--k': c.carta } as CSSProperties} disabled={c.tomada} aria-pressed={elegida === c.carta} aria-label={c.tomada ? `Carta ${c.carta}, ya tomada` : `Carta ${c.carta}, boca abajo`} onClick={() => { setElegida(c.carta); setError(''); }}><img src="/reverso.webp" alt="" /></button>)}</div>
      <div className="fija"><Aviso>{error}</Aviso><button className="boton" disabled={!elegida || ocupado} onClick={() => setDuda(true)}>{elegida ? 'ELEGIR ESTA CARTA' : 'TOCA UNA CARTA'}</button></div>
      <Dialogo abierto={duda} cerrar={() => setDuda(false)} titulo="¿Estás seguro de tu selección?"><p className="texto">Una vez confirmada, no podrás cambiar tu pieza.</p><div className="botones"><button className="boton" disabled={ocupado} onClick={confirmar}>{ocupado ? 'CONFIRMANDO…' : 'Confirmar selección'}</button><button className="boton sec" disabled={ocupado} onClick={() => setDuda(false)}>Volver a revisar</button></div></Dialogo>
    </> : <>
      <p className="sub">Una sola carta te espera. Tócala para darle vuelta.</p>
      <button className="naipe" style={{ width: 'min(64vw,300px)' }} disabled={ocupado} aria-label="Revelar mi carta" onClick={confirmar}><img src="/reverso.webp" alt="" /></button><Aviso>{error}</Aviso></>}
  </main>;
}
function Significado({ e, setE }: P) {
  const { ocupado, error, hacer } = useAccion();
  const [abierto, setAbierto] = useState(false), [genero, setGenero] = useState<'hombre' | 'mujer' | null>(null);
  const revelar = () => hacer(async () => setE(await pedir('/api/identidad', { genero })), () => setAbierto(false));
  const p = e.pieza!, roja = p.bando === 'rojas', femenina = /^(Torre|Dama)$/.test(p.nombre);
  return <main className="escena" style={{ paddingTop: 68 }}><div className="telon salon" />
    <section className="lamina">
      <div className="emblema"><img className="naipe-real" src="/api/carta" alt={`Carta original de ${p.nombre}, piezas ${p.bando}`} />
        <svg viewBox="0 0 430 440" aria-hidden="true"><defs><path id="arco" d="M290 32A186 186 0 0 1 418 330" /></defs><circle cx="278" cy="228" r="146" fill={roja ? '#F1E4CD' : '#caa75c'} stroke="url(#oro)" strokeWidth="5" /><circle cx="278" cy="228" r="134" fill="none" stroke={roja ? '#831C26' : '#3a240c'} strokeWidth="1.5" />
          <g stroke="url(#oro)" strokeWidth="2.4">{Array.from({ length: 40 }, (_, k) => { const a = (k * Math.PI) / 20, r = k % 2 ? 160 : 168; return <path key={k} d={`M${(278 + Math.cos(a) * 153).toFixed(1)} ${(228 + Math.sin(a) * 153).toFixed(1)}L${(278 + Math.cos(a) * r).toFixed(1)} ${(228 + Math.sin(a) * r).toFixed(1)}`} />; })}</g>
          <text fontSize="46" fill="#ecd9ab" style={{ fontFamily: 'Limelight,serif', letterSpacing: 5 }}><textPath href="#arco" startOffset="0">{p.nombre.toUpperCase()}</textPath></text></svg>
        <Simbolo className="simbolo" simbolo={p.simbolo} bando={p.bando} /></div>
      <div className="datos"><p className="sub sube" style={d(.6)}>¡FELICIDADES!</p><h1 className="titulo sube" style={d(.9)}>{femenina ? 'ERES UNA' : 'ERES UN'} {p.nombre.toUpperCase()}</h1>
        <p className="sub sube" style={d(1.3)}>{p.lema}</p><p className="texto sube" style={d(1.6)}>{p.descripcion}</p>
        <ul className="rasgos sube" style={d(1.9)} aria-label="Características"><li>Piezas {p.bando}</li>{p.rasgos.map((r) => <li key={r}>{r}</li>)}</ul>
        {p.funcion && <p className="texto funcion sube" style={d(2.1)}><b>Tu función en el juego. </b>{p.funcion}</p>}</div>
    </section>
    <Aviso>{error}</Aviso>
    {!e.abierto.identidad && <p role="status" className="sub">{e.mensajes.espera}</p>}
    <button className="boton sube" style={d(2.3)} disabled={ocupado || !e.abierto.identidad} onClick={() => (e.identidad ? revelar() : setAbierto(true))}>DESCUBRIR MI NUEVA IDENTIDAD</button>
    <Dialogo abierto={abierto} cerrar={() => setAbierto(false)} titulo="Antes de tu nueva identidad"><p className="texto">¿Eres hombre o mujer? Tu nombre dentro de Tacoland se sorteará según tu respuesta.</p>
      <div className="genero" role="group" aria-label="Hombre o mujer">{(['hombre', 'mujer'] as const).map((g) => <button key={g} type="button" aria-pressed={genero === g} disabled={ocupado} onClick={() => setGenero(g)}>{g === 'hombre' ? 'Hombre' : 'Mujer'}</button>)}</div>
      <div className="botones"><button className="boton" disabled={!genero || ocupado} onClick={revelar}>{ocupado ? 'SORTEANDO…' : 'REVELAR MI IDENTIDAD'}</button><button className="enlace" disabled={ocupado} onClick={() => setAbierto(false)}>Volver</button></div></Dialogo>
  </main>;
}
function Identidad({ e, setE, quieto }: P & { quieto: boolean }) {
  const { ocupado, error, hacer } = useAccion();
  const [acto, setActo] = useState(0);
  const lineas = ['TU PIEZA HA SIDO REVELADA.', 'Pero en Tacoland, incluso tu identidad puede ser diferente.', `A partir de este momento, serás ${e.identidad!.genero === 'mujer' ? 'conocida' : 'conocido'} por un nuevo nombre.`, 'TU NUEVA IDENTIDAD ES…'];
  useEffect(() => { if (acto >= 4 || quieto) return; const t = setTimeout(() => setActo(acto + 1), acto === 3 ? 2300 : 3300); return () => clearTimeout(t); }, [acto, quieto]);
  const n = e.identidad!.nombre;
  if (acto < 4) return <main className="escena"><div className="telon noche" /><Ojos /><Velas /><div className="susurro" aria-live="polite"><p key={acto} className={`titulo ${acto === 3 ? '' : 'medio'} sube`} style={{ maxWidth: '15em' }}>{lineas[acto]}</p></div><button className="enlace" onClick={() => setActo(acto + 1)}>Continuar</button></main>;
  return <main className="escena"><div className="telon" /><div className="piso" /><Cenefa />
    <Marco><div className="foco-luz" /><Abanico className="abanico" /><p className="sub">TU NUEVA IDENTIDAD ES</p><Nombre retraso={.5}>{n}</Nombre>
      <p className="sub sube" style={d(2.6)}>{e.identidad!.genero === 'mujer' ? 'Bienvenida' : 'Bienvenido'} al espectáculo, {n}.</p><p className="texto sube" style={d(3)}>A partir de este momento, esta será tu identidad dentro de Tacoland.</p></Marco>
    <Aviso>{error}</Aviso><button className="boton sube" style={d(3.5)} disabled={ocupado} onClick={() => hacer(async () => setE(await pedir('/api/avanzar', { desde: 'identidad' })))}>ELEGIR MI HABITACIÓN</button>
  </main>;
}
function Habitaciones({ e, setE }: P) {
  const { ocupado, error, setError, hacer } = useAccion();
  const [lista, setLista] = useState<Habitacion[]>([]), [sel, setSel] = useState<number | null>(null), [duda, setDuda] = useState(false), [cuadro, setCuadro] = useState(false);
  const [hecho, setHecho] = useState<Estado | null>(null);
  const aplicar = useCallback((x: Habitacion[]) => { setLista(x); setSel((n) => { if (n && x.find((h) => h.numero === n)?.ocupada) { setDuda(false); setError(`La habitación ${n} acaba de ser confirmada por alguien más. Elige otra.`); return null; } return n; }); }, [setError]);
  const cargar = useCallback(() => pedir<Habitacion[]>('/api/habitaciones').then(aplicar).catch(() => {}), [aplicar]);
  const enviando = useRef(false); enviando.current = ocupado || !!hecho;
  useEffect(() => {
    cargar();
    const t = setInterval(() => { if (!document.hidden && !enviando.current) cargar(); }, 3000);
    let fin = () => {}, vivo = true;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && k) import('@supabase/supabase-js').then(({ createClient }) => {
      if (!vivo) return;
      const c = createClient(url, k, { auth: { persistSession: false } });
      c.channel('habitaciones').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'disponibilidad_habitaciones' }, () => { if (!enviando.current) cargar(); }).subscribe();
      fin = () => { c.removeAllChannels(); };
    }).catch(() => {});
    return () => { vivo = false; clearInterval(t); fin(); };
  }, [cargar]);
  const elegir = (n: number) => { setSel(n); setError(''); };
  if (hecho) return <div className="encima"><h1 className="titulo chico" role="status">TU HABITACIÓN HA SIDO CONFIRMADA.</h1><div className="carta-hab"><Abanico className="abanico" />{hecho.habitacion!.numero}</div><p className="titulo medio sube" style={d(1.4)}>HABITACIÓN {NUM} {hecho.habitacion!.numero}</p><button className="boton sube" style={d(2)} onClick={() => setE(hecho)}>VER MI CREDENCIAL</button></div>;
  return <main className="escena" style={{ justifyContent: 'flex-start', paddingTop: 62, gap: 14 }}><div className="telon verde" />
    <h1 className="sub" style={{ maxWidth: '26em' }}>{e.identidad!.nombre}, ha llegado el momento de elegir tu habitación.</h1>
    <div className="leyenda"><span><i />Disponible</span><span><i className="sel" />Tu elección</span><span><i className="oc" />Ocupada</span></div>
    <button className="enlace" onClick={() => setCuadro(!cuadro)}>{cuadro ? 'Ver la rueda' : 'Ver como lista'}</button>
    {cuadro ? <Rueda.Lista lista={lista} sel={sel} elegir={elegir} /> : <Rueda lista={lista} sel={sel} elegir={elegir} />}
    <div className="fija"><Aviso>{error}</Aviso><button className="boton" disabled={!sel || ocupado} onClick={() => setDuda(true)}>{sel ? `ELEGIR LA HABITACIÓN ${sel}` : 'TOCA UN NÚMERO'}</button></div>
    <Dialogo abierto={duda} cerrar={() => setDuda(false)} titulo="¿ESTÁS SEGURO DE TU ELECCIÓN?"><p className="texto">Has seleccionado la habitación número {sel}.{'\n'}Una vez confirmada, no podrás cambiarla.</p>
      <div className="botones"><button className="boton" disabled={ocupado} onClick={() => hacer(async () => { const x = await pedir<Estado>('/api/habitaciones', { numero: sel }); setDuda(false); setHecho(x); }, () => { setDuda(false); cargar(); })}>{ocupado ? 'CONFIRMANDO…' : 'Confirmar habitación'}</button><button className="boton sec" disabled={ocupado} onClick={() => setDuda(false)}>Volver a elegir</button></div></Dialogo>
  </main>;
}
function Salon({ e, setE, salir, quieto, recien }: P & { quieto: boolean; recien: boolean }) {
  const [vista, setVista] = useState<'' | Lugar>(recien ? 'credencial' : ''), dentro = useRef(false);
  useLayoutEffect(() => { scrollTo(0, 0); }, [vista]);
  // El botón «atrás» del teléfono regresa a la mesa en vez de salirse de la página
  const ir = useCallback((v: Lugar) => { if (!dentro.current) { history.pushState(null, ''); dentro.current = true; } setVista(v); }, []);
  const volver = useCallback(() => { if (dentro.current) history.back(); else setVista(''); }, []);
  useEffect(() => { const f = () => { dentro.current = false; setVista(''); }; addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  // Al regresar a la mesa se actualiza el aviso de propuestas
  useEffect(() => { if (!vista) pedir<Estado>('/api/yo').then(setE).catch(() => {}); /* eslint-disable-next-line */ }, [vista]);
  if (vista === 'perfil') return <Perfil e={e} volver={volver} tienda={() => ir('tienda')} />;
  if (vista === 'tienda') return <Tienda volver={volver} />;
  if (vista === 'civil') return <Civil volver={volver} />;
  if (vista === 'redes') return <Redes volver={volver} />;
  if (vista === 'credencial') return <Credencial e={e} volver={volver} />;
  return <Mesa e={e} ir={ir} salir={salir} quieto={quieto} />;
}
function Credencial({ e, volver }: { e: Estado; volver: () => void }) {
  const p = e.pieza!, f = (x: string) => new Date(x).toLocaleString('es-GT', { dateStyle: 'long', timeStyle: 'short' });
  return <main className="escena" style={{ paddingTop: 68 }}><div className="telon" />
    <article className="credencial sube"><Abanico className="abanico" /><p className="marca">TACOLAND</p><p className="sub">ESTA ES TU NUEVA IDENTIDAD</p><Nombre retraso={.3}>{e.identidad!.nombre}</Nombre>
      <div className="cred-cuerpo"><img src="/api/carta" alt={`Carta original de ${p.nombre}, piezas ${p.bando}`} />
        <dl className="ficha"><div><dt>Pieza</dt><dd className="pz"><Simbolo simbolo={p.simbolo} bando={p.bando} /><span>{p.nombre}<br /><small>{p.bando}</small></span></dd></div><div><dt>Habitación</dt><dd className="num">{e.habitacion!.numero}</dd></div>
          <div className="ancha"><dt>Sobre tu pieza</dt><dd style={{ fontFamily: 'var(--c)', fontSize: 18, lineHeight: 1.4 }}>{p.lema} {p.descripcion}</dd></div>
          <div><dt>Bloque</dt><dd>{e.bloque}</dd></div><div><dt>Estado</dt><dd>Participación confirmada</dd></div><div><dt>Confirmado</dt><dd style={{ fontSize: 18 }}>{f(e.habitacion!.confirmada_en)}</dd></div><div><dt>ID</dt><dd className="codigo" style={{ fontSize: 18 }}>{e.codigo}</dd></div></dl></div>
    </article>
    <p className="cierre sube" style={d(1.4)}>{'TU PIEZA HA SIDO REVELADA.\nTU IDENTIDAD HA CAMBIADO.\nTU HABITACIÓN HA SIDO ELEGIDA.\n'}{e.mensajes.final_cierre}</p>
    <div className="botones"><button className="boton" onClick={volver}>IR A LA MESA</button></div>
  </main>;
}
