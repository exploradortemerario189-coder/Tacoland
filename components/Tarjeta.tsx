'use client';
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ESCENAS } from '@/lib/parejas';
import '@/lib/acciones';
import { ALTO, ANCHO, ANIM, tira, tiraDos, type Quien } from '@/lib/personaje';
import type { Persona } from '@/lib/civil';
import { Simbolo } from './Arte';
import { EFECTOS, FONDOS_T, type Tarjeta as Datos } from '@/lib/tarjetas';

const sin = (h: string) => h.replace('#', ''), img = (q: string) => `/api/civil/imagen?${q}`;
export const urlMarco = (m: number, a: string, b: string) => img(`marco=${m}&a=${sin(a)}&b=${sin(b)}`);
export const urlFondo = (f: number) => (f < 100 ? `/tarjetas/${f}.webp` : img(`fondo=${f}`));
export const urlMini = (f: number, minis: Record<number, string> = {}) => (f < 100 ? `/tarjetas/mini-${f}.webp` : minis[f] ?? '');
export const urlMascara = (id: number, nombre: string) => img(`mascara=${id}&v=${encodeURIComponent(nombre)}`);

// Cada efecto: dibujo (1 y 2 son los colores de la tarjeta), cómo se mueve, cuántos y de qué tamaño
type Ef = { d: (a: string, b: string, i: number) => string; va: 'sube' | 'cae' | 'titila' | 'vaga' | 'cruza' | 'nada' | 'fugaz'; n: number; t: [number, number]; s: [number, number] };
const p = (d: string, f: string, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, borde = 'stroke="#1a0a14" stroke-opacity=".55" stroke-width="1.2"';
const EF: (Ef | null)[] = [null,
  { va: 'sube', n: 14, t: [7, 20], s: [6, 11], d: (_, b) => `<circle cx="12" cy="12" r="10" fill="${b}" fill-opacity=".22" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/><path d="M6 9a7 7 0 0 1 5-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` },
  { va: 'cae', n: 14, t: [9, 17], s: [7, 12], d: (_, b, i) => p('M12 22C2 17 3 6 10 2l2 3 2-3c7 4 8 15-2 20Z', i % 3 ? '#ffd3e2' : b, borde) + p('M12 20V9', 'none', 'stroke="#d8688f" stroke-width="1"') },
  { va: 'titila', n: 16, t: [7, 20], s: [1.8, 4], d: (_, b, i) => p('M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0Z', i % 2 ? '#fffbe6' : b) },
  { va: 'sube', n: 12, t: [10, 20], s: [6, 10], d: (a, b, i) => p('M12 21C-4 10 4 0 12 7 20 0 28 10 12 21Z', [b, '#ff6d8d', a][i % 3], borde) + p('M7 8q1-3 4-2', 'none', 'stroke="#fff" stroke-width="1.6" stroke-linecap="round"') },
  { va: 'cae', n: 22, t: [4, 13], s: [6, 13], d: (_, _b, i) => (i % 3 ? '<circle cx="12" cy="12" r="9" fill="#fff" fill-opacity=".9"/>' : p('M12 1V23M2.5 6.5 21.5 17.5M21.5 6.5 2.5 17.5M9 3l3 3 3-3M9 21l3-3 3 3', 'none', 'stroke="#fff" stroke-width="1.7" stroke-linecap="round"')) },
  { va: 'vaga', n: 13, t: [9, 18], s: [5, 10], d: (_, b) => `<defs><radialGradient id="g"><stop offset=".12" stop-color="#fffde0"/><stop offset=".3" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs><circle cx="12" cy="12" r="12" fill="url(#g)"/>` },
  { va: 'cae', n: 12, t: [12, 21], s: [7, 12], d: (a, b, i) => p('M12 23C3 18 3 8 12 1 21 8 21 18 12 23Z', [b, '#7fc25a', '#e08a3a', a][i % 4], borde) + p('M12 22V5M12 11 8 8M12 11l4-3M12 16l-4-3M12 16l4-3', 'none', 'stroke="#1a0a14" stroke-opacity=".5" stroke-width="1"') },
  { va: 'cae', n: 9, t: [15, 26], s: [9, 15], d: (_, b, i) => p('M6 23C2 13 6 3 17 1 20 9 15 17 8 19Z', i % 2 ? '#fff8ea' : b, borde) + p('M6 23Q9 11 16 3M9 15l5-1M10 11l5-2', 'none', 'stroke="#1a0a14" stroke-opacity=".45" stroke-width="1"') },
  { va: 'cae', n: 26, t: [9, 16], s: [1.1, 2], d: () => p('M12 2V22', 'none', 'stroke="#dff2ff" stroke-opacity=".75" stroke-width="1.7" stroke-linecap="round"') },
  { va: 'cae', n: 22, t: [7, 12], s: [4, 8], d: (a, b, i) => (i % 2 ? `<rect x="6" y="3" width="11" height="17" rx="1" fill="${[a, b, '#ff6d8d', '#5ad0e6', '#ffe06a'][i % 5]}"/>` : `<circle cx="12" cy="12" r="8" fill="${[b, '#5ad0e6', a, '#ffe06a', '#9fe07a'][i % 5]}"/>`) },
  { va: 'sube', n: 10, t: [13, 23], s: [7, 12], d: (_, b, i) => p(i % 2 ? 'M9 18V4L21 1V15A4 3.4 0 1 1 18 12V6L12 7.5V19A4 3.4 0 1 1 9 16Z' : 'M10 17V2C12 6 19 6 17 13 16 10 14 9 13 9V19A4.5 3.7 0 1 1 10 15.5Z', i % 3 ? b : '#fffbe6', borde) },
  { va: 'vaga', n: 8, t: [14, 24], s: [8, 14], d: (a, b, i) => p('M12 11C6-2-2 3 1 10 3 14 8 14 12 12 16 14 21 14 23 10 26 3 18-2 12 11Z', i % 2 ? b : '#ffd3e2', borde) + p('M12 12C6 12 3 17 6 21 9 23 12 18 12 13 12 18 15 23 18 21 21 17 18 12 12 12Z', i % 2 ? '#fff2c8' : a, borde) + p('M12 8V19', 'none', 'stroke="#1a0a14" stroke-width="1.8" stroke-linecap="round"') },
  { va: 'cruza', n: 8, t: [16, 30], s: [13, 24], d: (a, b, i) => p('M2 12C7 5 15 5 19 12 15 19 7 19 2 12Z', i % 2 ? b : '#ffb35c', borde) + p('M18 12 24 6 23 12 24 18Z', i % 2 ? a : '#ff7a4c', borde) + p('M10 7Q13 12 10 17', 'none', 'stroke="#fff" stroke-opacity=".8" stroke-width="1.5"') + '<circle cx="6" cy="11" r="1.4" fill="#1a0a14"/>' },
  { va: 'fugaz', n: 6, t: [46, 90], s: [5, 10], d: (_, b) => `<defs><linearGradient id="g"><stop stop-color="#fff"/><stop offset=".25" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient></defs>` + p('M0 12 4 10.8 24 12 4 13.2Z', 'url(#g)') + '<circle cx="2.5" cy="12" r="1.8" fill="#fff"/>' },
  // Inspirados en las identidades
  { va: 'cae', n: 9, t: [13, 23], s: [8, 13], d: (a, b, i) => p('M3 19 1 6 7 11 12 2 17 11 23 6 21 19Z', i % 2 ? '#ffd24a' : b, borde) + p('M3 19H21V22H3Z', i % 2 ? '#e0a02a' : a, borde) + '<circle cx="12" cy="15" r="1.9" fill="#e0355a"/><circle cx="6.5" cy="15.5" r="1.3" fill="#5ad0e6"/><circle cx="17.5" cy="15.5" r="1.3" fill="#5ad0e6"/>' },
  { va: 'titila', n: 10, t: [20, 42], s: [1.1, 2.6], d: (_, b, i) => p('M14 0 4 13H11L7 24 20 9H13L17 0Z', i % 3 ? '#e8fbff' : b, 'stroke="#4ab8ff" stroke-width="1.3" stroke-linejoin="round"') },
  { va: 'sube', n: 8, t: [16, 28], s: [8, 13], d: () => p('M4 22V10A8 8.5 0 0 1 20 10V22L17 19.5 14.5 22 12 19.5 9.5 22 7 19.5Z', '#f4f5ff', borde + ' fill-opacity=".9"') + '<ellipse cx="9" cy="11" rx="1.5" ry="2.2" fill="#2a2450"/><ellipse cx="15" cy="11" rx="1.5" ry="2.2" fill="#2a2450"/><ellipse cx="12" cy="15.5" rx="1.5" ry="1" fill="#2a2450"/>' },
  { va: 'cruza', n: 7, t: [18, 32], s: [9, 17], d: (_, b) => p('M1 13 5 10.5C8 10 10 11 12 12 12 7 15 3 21 1 19 5 19 8 18 11L24 15 17 15.5C13 18 7 17 5 14Z', '#17141f', `stroke="${b}" stroke-opacity=".7" stroke-width=".8"`) + `<circle cx="6" cy="12.2" r=".8" fill="${b}"/>` },
  { va: 'cae', n: 12, t: [10, 20], s: [7, 12], d: (a, b, i) => { const c = ['#5ae0e0', '#c87aff', '#ff6d9d', '#8fe36a', b][i % 5]; return p('M6 3H18L23 9 12 23 1 9Z', c, borde) + p('M6 3 9 9 12 3 15 9 18 3ZM1 9H9L12 23Z', '#fff', 'fill-opacity=".45"') + p('M15 9H23L12 23Z', '#000', 'fill-opacity=".18"'); } },
  { va: 'vaga', n: 8, t: [16, 28], s: [9, 15], d: (a, b, i) => i % 2 ? `<circle cx="12" cy="12" r="10.5" fill="#fff8e6" stroke="${b}" stroke-width="2.6"/>` + p('M12 5V12L17 14.5', 'none', 'stroke="#3a1a2a" stroke-width="1.8" stroke-linecap="round"') + p('M12 2.8V4.2M12 19.8V21.2M2.8 12H4.2M19.8 12H21.2', 'none', 'stroke="#3a1a2a" stroke-width="1.4"') : `<circle cx="12" cy="12" r="7" fill="none" stroke="${b}" stroke-width="4"/><circle cx="12" cy="12" r="9.7" fill="none" stroke="${b}" stroke-width="3.6" stroke-dasharray="3.8 3.818"/>` },
  { va: 'cae', n: 11, t: [15, 26], s: [8, 13], d: (_, __, i) => [p('M5 12H19L17 22H7Z', '#c8863a', borde) + p('M3.5 12.5C2 8 6 7 7 6 8 2 16 2 17 6 18 7 22 8 20.5 12.5Z', '#ffb3cb', borde) + '<circle cx="12" cy="3" r="2" fill="#e0355a"/>', '<circle cx="12" cy="12" r="10" fill="#e8a84a" stroke="#8a5222" stroke-width="1.2"/>' + p('M5 5.5V18.5M9.7 2.5V21.5M14.3 2.5V21.5M19 5.5V18.5M5.5 5H18.5M2.5 9.7H21.5M2.5 14.3H21.5M5.5 19H18.5', 'none', 'stroke="#b8742a" stroke-width="1.1"') + p('M9 9H15V14H9Z', '#fff0a8'), p('M1 18 20 4Q24 8 23 18Z', '#ffd24a', borde) + '<circle cx="15" cy="13" r="2" fill="#e0982a"/><circle cx="8.5" cy="15.5" r="1.3" fill="#e0982a"/><circle cx="19.5" cy="9.5" r="1.1" fill="#e0982a"/>', '<ellipse cx="12" cy="14" rx="10" ry="7.5" fill="#b8e08a" stroke="#1a0a14" stroke-opacity=".5"/><ellipse cx="9" cy="11" rx="3.5" ry="1.7" fill="#fff" fill-opacity=".6"/>'][i % 4] },
  { va: 'sube', n: 15, t: [10, 22], s: [3, 6], d: () => p('M12 0C13 6 20 9 20 16A8 8 0 0 1 4 16C4 12 7 11 8 7 10 8 11 5 12 0Z', '#ff7a1c') + p('M12 9C13 13 16 14 16 18A4 4.5 0 0 1 8 18C8 15 11 14 12 9Z', '#ffe27a') },
  { va: 'cae', n: 10, t: [13, 22], s: [6, 11], d: (_, __, i) => '<rect x="4" y="1" width="16" height="22" rx="2.5" fill="#fffaf0" stroke="#1a0a14" stroke-opacity=".6"/>' + [p('M12 18C5 13 7 7 12 10 17 7 19 13 12 18Z', '#d8203c'), p('M12 5 17 12 12 19 7 12Z', '#d8203c'), p('M12 5C19 12 18 17 13 15.5L14.5 19H9.5L11 15.5C6 17 5 12 12 5Z', '#17141f'), '<g fill="#17141f"><circle cx="12" cy="8.5" r="3"/><circle cx="8.5" cy="13" r="3"/><circle cx="15.5" cy="13" r="3"/><path d="M11 12h2l1.5 7h-5Z"/></g>'][i % 4] },
  { va: 'vaga', n: 9, t: [12, 26], s: [9, 16], d: (_, b, i) => i % 3 ? p('M15 2A10.5 10.5 0 1 0 22 16 9 9 0 0 1 15 2Z', i % 2 ? '#fff6d2' : b, borde) : `<circle cx="12" cy="12" r="9" fill="#140f2a" stroke="${b}" stroke-width="2.6"/>` }];
const azar = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const Efecto = memo(({ n, a, b }: { n: number; a: string; b: string }) => { const e = EF[n]; return !e ? null : <div className={`tj-ef ${e.va}`} aria-hidden="true">{Array.from({ length: e.n }, (_, i) => { const t = e.t[0] + (e.t[1] - e.t[0]) * azar(i, 1), s = e.s[0] + (e.s[1] - e.s[0]) * azar(i, 2);
  return <i key={i} style={{ '--x': `${azar(i, 3) * 100}%`, '--y': `${azar(i, 4) * 92}%`, '--t': `${t}px`, '--s': `${s}s`, '--r': `${-s * azar(i, 5)}s`, '--g': `${azar(i, 6) * 360}deg`, '--v': `${(azar(i, 7) - .5) * 90}px`, backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${e.d(a, b, i)}</svg>`)}")` } as CSSProperties} />; })}</div>; });
Efecto.displayName = 'Efecto';

export const nombreEfecto = (n: number) => EFECTOS[n];
export const urlSkin = (id: number, v: number | null) => (v ? img(`skin=${id}&v=${Math.round(v)}`) : null);
/** Un personaje, o una escena de dos. La tira de cuadros se dibuja hasta que la tarjeta va a verse por primera vez. */
export function Personaje({ a, b, num, cerca, lugar = '' }: { a: Quien; b?: Quien; num: number; cerca: boolean; lugar?: '' | 'izq' | 'der' }) {
  const [u, setU] = useState<{ k: string; url: string } | null>(null), E = b ? ESCENAS[num] : ANIM[num], k = `${!!b}${num}`, clave = JSON.stringify([a, b, num, lugar]);
  useEffect(() => { if (!E || !cerca) return; let vivo = true; const t = setTimeout(() => (b ? tiraDos(num, ESCENAS[num]!, a, b) : tira(num, a, lugar === 'izq')).then((url) => { if (vivo) setU({ k, url }); }, () => {}), a.skin && (!b || b.skin) ? 0 : 120); return () => { vivo = false; clearTimeout(t); }; /* eslint-disable-next-line */ }, [clave, cerca]);
  if (!E || !u || u.k !== k) return null;
  const n = E.cuadros;
  return <div key={u.url} className={`tj-per${b ? ' dos' : ANIM[num]?.ancho ? ' ancha' : ''}${lugar && ` ${lugar}`}${E.anda ? ' anda' : ''}`} aria-hidden="true" style={{ '--n': n, '--seg': `${E.seg}s`, '--anda': `${(E.anda ?? 0) * 2}s`, '--prop': (b ? ESCENAS[num]!.ancho : ANIM[num]!.ancho ?? ANCHO) / ALTO } as CSSProperties}><u /><i style={{ backgroundImage: `url("${u.url}")`, backgroundSize: `${n * 100}% ${E.anda ? 200 : 100}%`, animationTimingFunction: `steps(${n}), step-end` }} /></div>;
}
const Argollas = () => <svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" strokeWidth="3.4"><circle cx="12" cy="19" r="7.5" stroke="currentColor" /><circle cx="20.5" cy="19" r="7.5" stroke="currentColor" opacity=".72" /></g><path d="M8.5 8 10.5 5.5h3L15.5 8 12 11.5Z" fill="currentColor" /></svg>;

/** Alguien más en el banner: su skin, su máscara y lo que tiene puesto. */
export type Pareja = { id: number; nombre: string; genero: Quien['genero']; mascara: number; skin: number | null; tarjeta: Datos } | null;
/** Lo que se ve de cada persona en el registro civil. Solo se mueve mientras está en pantalla. */
export default function Tarjeta({ nombre, mascara, numero, skin, genero, habitacion, pieza, estado, pareja, t, minis, grande, children }: { nombre: string; genero: Quien['genero']; habitacion: number; pieza: Persona['pieza']; mascara: string; numero: number; skin: string | null; estado: string; pareja: Pareja; t: Datos; minis?: Record<number, string>; grande?: boolean; children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null), [cerca, setCerca] = useState(false), marco = urlMarco(t.marco, t.color1, t.color2);
  const yo: Quien = { mascara: numero, skin, c1: t.color1, c2: t.color2, genero }, otro: Quien | null = pareja && { mascara: pareja.mascara, skin: urlSkin(pareja.id, pareja.skin), c1: pareja.tarjeta.color1, c2: pareja.tarjeta.color2, genero: pareja.genero };
  useEffect(() => { const o = new IntersectionObserver(([e]) => { ref.current?.classList.toggle('lejos', !e.isIntersecting); if (e.isIntersecting) setCerca(true); }, { rootMargin: '80px' }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return <article ref={ref} className={`tj m${t.movimiento}${grande ? ' grande' : ''}${pareja ? ' casada' : ''}`} style={{ '--c1': t.color1, '--c2': t.color2 } as CSSProperties}>
    {t.fondo > 0 && <img className="tj-atras" src={urlMini(t.fondo, minis)} alt="" />}
    <div className="tj-banner"><div className="tj-fondo">{t.fondo > 0 ? <img src={urlFondo(t.fondo)} alt={t.fondo < 100 ? '' : ''} title={FONDOS_T[t.fondo]} loading="lazy" decoding="async" /> : <b />}{otro && t.juntos > 0 ? <Personaje a={yo} b={otro} num={t.juntos} cerca={cerca} /> : <>{otro && <Personaje a={otro} num={pareja!.tarjeta.animacion} cerca={cerca} lugar="izq" />}<Personaje a={yo} num={t.animacion} cerca={cerca} lugar={otro ? 'der' : ''} /></>}<Efecto n={t.efecto} a={t.color1} b={t.color2} /></div>
      <img className="tj-marco" src={marco} alt="" width={840} height={420} loading="lazy" decoding="async" />{t.movimiento > 0 && <div className="tj-luz" style={{ maskImage: `url("${marco}")`, WebkitMaskImage: `url("${marco}")` }}><i /></div>}</div>
    <div className="tj-pie"><div className="tj-cara"><i /><span><img src={mascara} alt={`Máscara de ${nombre}`} loading="lazy" /></span>{pieza && <em role="img" aria-label={`${pieza.nombre}, piezas ${pieza.bando}`} title={`${pieza.nombre}, piezas ${pieza.bando}`}><Simbolo simbolo={pieza.simbolo} bando={pieza.bando} /></em>}</div>
      <div className="tj-dato"><h3>{nombre}</h3><p className="tj-hab">Habitación {habitacion}</p><p className="tj-estado"><span>{pareja && <Argollas />}{estado}</span>{pareja && <span>{pareja.nombre}</span>}</p></div></div>
    {children && <div className="tj-mas">{children}</div>}</article>;
}
