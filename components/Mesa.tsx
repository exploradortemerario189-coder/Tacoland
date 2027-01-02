'use client';
import { memo, useState, type CSSProperties, type ReactNode } from 'react';
import type { Estado } from '@/lib/estado';
import { Simbolo } from './Arte';

export type Lugar = 'credencial' | 'perfil' | 'tienda' | 'civil' | 'redes';
type P2 = [number, number];
const ROJA = '#b3262b', AZUL = '#2c4f8f', VERDE = '#2f7a4c', ORO = '#d9a441';
const n1 = (v: number) => Math.round(v * 10) / 10;
/** Octágono metido «d» hacia adentro. */
const octagono = (w: number, h: number, c: number, d: number): P2[] => { const k = c + d * (Math.SQRT2 - 1); return [[k, d], [w - k, d], [w - d, k], [w - d, h - k], [w - k, h - d], [k, h - d], [d, h - k], [d, k]]; };
const puntos = (l: P2[]) => l.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');
const Ficha = ({ x, y, c, r = 9 }: { x: number; y: number; c: string; r?: number }) => <g transform={`translate(${n1(x)} ${n1(y)})`}><circle r={r} cy={r * .16} fill="#000" opacity=".35" /><circle r={r} fill={c} /><circle r={r * .83} fill="none" stroke="#fff6e4" strokeWidth={r * .34} strokeDasharray={`${n1(r * .5)} ${n1(r * .803)}`} /><circle r={r * .56} fill={c} stroke="#fff6e4" strokeWidth={r * .1} /><circle r={r * .2} fill="#fff6e4" opacity=".85" /></g>;
const Torre = ({ x, y, c, r, n = 4 }: { x: number; y: number; c: string; r: number; n?: number }) => <>{Array.from({ length: n }, (_, i) => <Ficha key={i} x={x - i * r * .09} y={y - i * r * .2} c={c} r={r} />)}</>;

/** El tapete con sus ocho puestos, uno en cada esquina: bandeja, fichas, vaso y dos cartas boca abajo. */
const Tapete = memo(({ w, h, c, z, clase }: { w: number; h: number; c: number; z: number; clase: string }) => {
  const v = octagono(w, h, c, 21), centro: P2 = [w / 2, h / 2], id = clase;
  return <svg className={`tapete ${clase}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
    <defs><radialGradient id={`fieltro-${id}`}><stop offset="0" stopColor="#2f8055" /><stop offset=".6" stopColor="#1d6040" /><stop offset="1" stopColor="#0f3d28" /></radialGradient><linearGradient id={`madera-${id}`} x2="1" y2="1"><stop offset="0" stopColor="#6d3424" /><stop offset=".5" stopColor="#3b1512" /><stop offset="1" stopColor="#210a0b" /></linearGradient><clipPath id={`dentro-${id}`}><polygon points={puntos(v)} /></clipPath></defs>
    <polygon points={puntos(octagono(w, h, c, 0))} fill={`url(#madera-${id})`} /><polygon points={puntos(octagono(w, h, c, 4))} fill="none" stroke="#a56a48" strokeWidth="1" opacity=".6" />
    <polygon points={puntos(octagono(w, h, c, 16))} fill="#1a0808" stroke="url(#oro)" strokeWidth="3" /><polygon points={puntos(v)} fill={`url(#fieltro-${id})`} />
    <g clipPath={`url(#dentro-${id})`}><path d={`M${w / 2} 0V${h}M0 ${h / 2}H${w}`} stroke="#0b2f1e" strokeWidth="1.4" opacity=".55" /><polygon points={puntos(octagono(w, h, c, 21 + z * 62))} fill="none" stroke="#e2c98c" strokeWidth="1.2" opacity=".32" />
      {v.map((p, i) => {
        const hacia = (q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, a = hacia(v[(i + 7) % 8]), b = hacia(v[(i + 1) % 8]);
        const m: P2 = [a[0] + b[0], a[1] + b[1]], lm = Math.hypot(...m), d: P2 = [m[0] / lm, m[1] / lm], L = 62 * z, T = 27 * z, g = 5 * z, na: P2 = [-a[1], a[0]], nb: P2 = [b[1], -b[0]];
        const s = (n: P2): P2 => (n[0] * d[0] + n[1] * d[1] > 0 ? n : [-n[0], -n[1]]), A = s(na), B = s(nb), en = (k: number, q: P2, j: number, r: P2): P2 => [p[0] + q[0] * k + r[0] * j, p[1] + q[1] * k + r[1] * j], esq = (k: number): P2 => [p[0] + d[0] * k / Math.sin(Math.PI * .375), p[1] + d[1] * k / Math.sin(Math.PI * .375)];
        const r = 9 * z, col = [[ROJA, ORO], [AZUL, VERDE]], vaso = esq(T * .78), lc = Math.hypot(centro[0] - p[0], centro[1] - p[1]), rumbo = Math.atan2((centro[1] - p[1]) / lc + d[1] * .6, (centro[0] - p[0]) / lc + d[0] * .6), ang = rumbo * 180 / Math.PI - 90, q: P2 = [p[0] + Math.cos(rumbo) * 74 * z, p[1] + Math.sin(rumbo) * 74 * z], W = 27 * z, H = 38 * z;
        return <g key={i}><polygon points={puntos([en(L, a, g, A), esq(g), en(L, b, g, B), en(L, b, g + T, B), esq(g + T), en(L, a, g + T, A)])} fill="#150b0e" stroke="#3a2128" strokeWidth="1.2" strokeLinejoin="round" />
          {[0, 1].map((k) => { const x = en(L - 13 * z - k * 20 * z, a, g + T / 2, A), y = en(L - 13 * z - k * 20 * z, b, g + T / 2, B); return <g key={k}><Torre x={x[0]} y={x[1]} c={col[0][k]} r={r} n={3 + (i + k) % 3} /><Torre x={y[0]} y={y[1]} c={col[1][k]} r={r} n={3 + (i * 2 + k) % 3} /></g>; })}
          <circle cx={vaso[0]} cy={vaso[1]} r={12 * z} fill="#08040a" />{i % 2 === 0 && <g transform={`translate(${n1(vaso[0])} ${n1(vaso[1])})`}><circle r={12 * z} fill="#d9cfc0" opacity=".28" /><circle r={9.6 * z} fill={i % 4 ? '#7a3b12' : '#4a0b16'} /><path d={`M${-6 * z} ${-4 * z}A${8 * z} ${8 * z} 0 0 1 ${3 * z} ${-7 * z}`} fill="none" stroke="#fff" strokeWidth={1.6 * z} strokeLinecap="round" opacity=".6" /></g>}
          <g transform={`translate(${n1(q[0])} ${n1(q[1])}) rotate(${n1(ang + 180)})`}>{[[-.56, -5], [.56, 7]].map(([k, t]) => <g key={k} transform={`translate(${n1(k * W)} 0) rotate(${t})`}><rect x={-W / 2 + 1} y={-H / 2 + 2} width={W} height={H} rx={3 * z} fill="#000" opacity=".35" /><image href="/reverso.webp" x={-W / 2} y={-H / 2} width={W} height={H} preserveAspectRatio="xMidYMid slice" /></g>)}</g></g>;
      })}</g></svg>;
});
Tapete.displayName = 'Tapete';

const Tienda = () => <svg viewBox="0 0 100 100"><path d="M20 36H80L86 90Q50 97 14 90Z" fill="#8a1a2e" stroke="#3a0c16" strokeWidth="3" strokeLinejoin="round" /><path d="M34 44V30Q34 12 50 12Q66 12 66 30V44" fill="none" stroke="#3a0c16" strokeWidth="5" strokeLinecap="round" /><circle cx="50" cy="66" r="17" fill="url(#oro)" stroke="#6d5120" strokeWidth="2" /><path d="M38 70A12 12 0 0 1 62 70Z" fill="#8a1a2e" /><path d="M41 62Q44 56 47 60Q50 53 53 60Q57 55 60 62" fill="none" stroke="#3f6b3a" strokeWidth="3" strokeLinecap="round" /></svg>;
const Telefono = () => <svg viewBox="0 0 100 100"><g transform="rotate(-9 50 50)"><rect x="25" y="8" width="44" height="82" rx="8" fill="#2a1016" stroke="url(#oro)" strokeWidth="3" /><rect x="30" y="17" width="34" height="62" rx="2" fill="#f1dcae" /><path d="M33 72L44 52L52 62L57 56L62 72Z" fill="#8a1a2e" /><circle cx="54" cy="32" r="6" fill="#d9a441" /></g><path d="M56 18H92Q97 18 97 23V41Q97 46 92 46H76L67 55V46H56Q51 46 51 41V23Q51 18 56 18Z" fill="#fff8e8" stroke="#2a1016" strokeWidth="3" strokeLinejoin="round" /><path d="M74 41C58 31 65 22 74 28C83 22 90 31 74 41Z" fill="#a3231d" /></svg>;
const Cara = ({ c, o }: { c: string; o: string }) => <><path d="M-26 -14Q-13 -22 0 -15Q13 -22 26 -14Q28 14 12 24Q0 31 -12 24Q-28 14 -26 -14Z" fill={c} stroke="#3a0c16" strokeWidth="2.6" strokeLinejoin="round" /><path d="M-19 -4Q-11 -11 -4 -3Q-11 4 -19 -4ZM19 -4Q11 -11 4 -3Q11 4 19 -4Z" fill={o} /><path d="M-9 14Q0 21 9 14" fill="none" stroke={o} strokeWidth="3" strokeLinecap="round" /></>;
const Mascaras = () => <svg viewBox="0 0 100 100"><path d="M14 66Q4 80 12 94M88 50Q98 66 90 82" fill="none" stroke="#a3231d" strokeWidth="3.4" strokeLinecap="round" /><g transform="translate(64 38) rotate(13)"><Cara c="#8a1a2e" o="#f6dfa8" /></g><g transform="translate(37 62) rotate(-10)"><Cara c="url(#oro)" o="#3a0c16" /></g></svg>;
const Puerta = () => <svg viewBox="0 0 100 100"><rect x="24" y="8" width="52" height="84" rx="3" fill="#1a0a10" stroke="url(#oro)" strokeWidth="4" /><path d="M28 12H72V90H28Z" fill="#f4d489" /><path d="M28 12L58 21V98L28 90Z" fill="#651c32" stroke="#3a0c16" strokeWidth="2" strokeLinejoin="round" /><circle cx="52" cy="58" r="3.4" fill="#e2c98c" /><path d="M34 24L52 29V48L34 45ZM34 54L46 56V82L34 79Z" fill="none" stroke="#b99a56" strokeWidth="2" /></svg>;
type C = { k: Lugar | 'salir'; n: string; i: string; palo: string; rojo?: boolean; dibujo: ReactNode; aviso?: number };

export default function Mesa({ e, ir, salir, quieto }: { e: Estado; ir: (l: Lugar) => void; salir: () => void; quieto: boolean }) {
  const [va, setVa] = useState(''), nombre = e.identidad!.nombre, p = e.pieza!;
  const cartas: C[] = [
    { k: 'credencial', n: 'Mi carta', i: 'A', palo: '♠', dibujo: <Simbolo simbolo={p.simbolo} bando={p.bando} /> },
    { k: 'perfil', n: 'Mi perfil', i: 'K', palo: '♥', rojo: true, dibujo: <img src={`/api/perfil/mascara?v=${encodeURIComponent(nombre)}`} alt="" /> },
    { k: 'tienda', n: 'Tienda', i: 'Q', palo: '♦', rojo: true, dibujo: <Tienda /> },
    { k: 'civil', n: 'Participantes', i: 'J', palo: '♣', dibujo: <Mascaras />, aviso: e.propuestas },
    { k: 'redes', n: 'Redes', i: '10', palo: '♥', rojo: true, dibujo: <Telefono /> },
    { k: 'salir', n: 'Salir', i: '★', palo: '', dibujo: <Puerta /> }];
  const tocar = (k: C['k']) => { if (va) return; setVa(k); setTimeout(() => (k === 'salir' ? salir() : ir(k)), quieto ? 0 : 480); };
  return <main className="salon"><h1 className="sr">Mesa de Tacoland</h1>
    <div className="mesa-p"><Tapete clase="alto" w={390} h={740} c={92} z={1} /><Tapete clase="ancho" w={1200} h={720} c={205} z={1.75} />
      <div className="rotulo"><p>TACOLAND</p><strong>{nombre}</strong></div>
      <nav className={`reparto${va ? ' yendo' : ''}`} aria-label="Apartados">{cartas.map((c, k) => <button key={c.k} className={`cm${c.rojo ? ' roja' : ''}${va === c.k ? ' va' : ''}`} style={{ '--k': k, '--r': `${[-2.4, 1.2, 2.6, 1.8, -1.4, -2.8][k]}deg`, '--x': `${[1, 0, -1][k % 3]}`, '--y': k < 3 ? .6 : -.5 } as CSSProperties} onClick={() => tocar(c.k)}>
        <span className="cm-in"><span className="cm-a"><i className="indice" aria-hidden="true">{c.i}<small>{c.palo}</small></i><span className="dibujo" aria-hidden="true">{c.dibujo}</span><b>{c.n}</b><i className="indice abajo" aria-hidden="true">{c.i}<small>{c.palo}</small></i></span><img className="cm-b" src="/reverso.webp" alt="" /></span>
        {!!c.aviso && <span className="cuenta" aria-label={`${c.aviso} sin contestar`}>{c.aviso}</span>}</button>)}</nav>
      <p className="apuesta">Toca una carta</p></div>
  </main>;
}
