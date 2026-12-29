import type { ReactNode } from 'react';
const R = (n: number) => Math.round(n * 100) / 100;
const punto = (a: number, r: number, cx = 0, cy = 0) => `${R(cx + Math.cos(a) * r)} ${R(cy + Math.sin(a) * r)}`;

/** Degradados compartidos: se montan una sola vez. */
export function Tintas() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a6a2e" /><stop offset=".3" stopColor="#d9bd7a" /><stop offset=".45" stopColor="#f6e7bd" /><stop offset=".6" stopColor="#c7a55c" /><stop offset="1" stopColor="#8a6a2e" /></linearGradient>
        <linearGradient id="oroV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1dfae" /><stop offset=".5" stopColor="#b99a56" /><stop offset="1" stopColor="#7d5f28" /></linearGradient>
        <linearGradient id="marfil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c9b691" /><stop offset=".35" stopColor="#f7edd9" /><stop offset=".7" stopColor="#eddcbd" /><stop offset="1" stopColor="#b8a27a" /></linearGradient>
        <linearGradient id="vino" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c2540" /><stop offset="1" stopColor="#47101f" /></linearGradient>
        <linearGradient id="oliva" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4b5230" /><stop offset=".4" stopColor="#8f965f" /><stop offset="1" stopColor="#434a2b" /></linearGradient>
        <linearGradient id="pliegue" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2c0812" /><stop offset=".3" stopColor="#701c30" /><stop offset=".5" stopColor="#99304a" /><stop offset=".72" stopColor="#651C32" /><stop offset="1" stopColor="#2c0812" /></linearGradient>
        <radialGradient id="luz"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".95" /><stop offset=".4" stopColor="#f0c36a" stopOpacity=".4" /><stop offset="1" stopColor="#f0c36a" stopOpacity="0" /></radialGradient>
      </defs>
    </svg>
  );
}

export function Sol({ className }: { className?: string }) {
  const rayos = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8, l = k % 2 ? 78 : 96, w = 0.17;
    return `M${punto(a - w, 46)}Q${punto(a - w * 0.2, l * 0.72)} ${punto(a + 0.05, l)}Q${punto(a + w * 0.9, l * 0.66)} ${punto(a + w, 46)}Z`;
  }).join('');
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      <path d={rayos} fill="url(#oro)" stroke="#6d5120" strokeWidth="1" />
      <circle r="47" fill="url(#oro)" stroke="#6d5120" strokeWidth="1.5" /><circle r="41" fill="none" stroke="#6d5120" strokeWidth=".8" />
      <g fill="none" stroke="#5d4317" strokeWidth="2.2" strokeLinecap="round">
        <path d="M-25 -10Q-16 -17 -7 -10M7 -10Q16 -17 25 -10" /><path d="M-23 -3Q-16 3 -8 -3M8 -3Q16 3 23 -3" /><path d="M0 -9V9Q-1 13 -5 12" /><path d="M-13 21Q0 30 13 21M-9 21Q-4 18 0 20Q4 18 9 21" />
      </g>
      <g fill="#a34a4f" opacity=".35"><circle cx="-24" cy="11" r="6" /><circle cx="24" cy="11" r="6" /></g>
    </svg>
  );
}
export function Luna({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-60 -100 130 200" aria-hidden="true">
      <path d="M40 -88C-20 -96 -54 -52 -54 0C-54 52 -20 96 40 88C8 74 -4 48 -6 30C-10 26 -9 21 -5 19C-10 16 -9 11 -4 10L-15 -2C-9 -8 -6 -14 -6 -22C-4 -52 12 -76 40 -88Z" fill="url(#oro)" stroke="#6d5120" strokeWidth="1.5" />
      <g fill="none" stroke="#5d4317" strokeWidth="2.2" strokeLinecap="round"><path d="M-27 -22Q-18 -28 -10 -23" /><path d="M-26 -14Q-19 -8 -12 -14" /><path d="M-7 20Q-14 22 -19 18" /><path d="M-40 -34Q-46 0 -36 38M20 -80Q-26 -66 -36 -34M-34 44Q-18 72 18 80" strokeWidth="1" opacity=".7" /></g>
      <circle cx="-26" cy="4" r="6" fill="#a34a4f" opacity=".35" />
    </svg>
  );
}
export function Estrella({ className, tono = '#F1E4CD' }: { className?: string; tono?: string }) {
  return <svg className={className} viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 -50L8 -11L32 -24L14 -4L46 2L14 9L26 30L7 14L0 46L-7 14L-26 30L-14 9L-46 2L-14 -4L-32 -24L-8 -11Z" fill={tono} /></svg>;
}
export function Ojo({ className, iris = '#B99A56' }: { className?: string; iris?: string }) {
  return (
    <svg className={`ojo ${className ?? ''}`} viewBox="-100 -60 200 190" aria-hidden="true">
      <g className="flecos">{Array.from({ length: 13 }, (_, k) => <path key={k} d={`M${-60 + k * 10} ${32 - Math.abs(k - 6) * 1.6}V${108 + (k % 3) * 6}`} stroke={k % 2 ? '#831C26' : '#651C32'} strokeWidth="7" strokeLinecap="round" />)}</g>
      <path d="M-92 4Q-44 -46 0 -46Q46 -46 94 0Q48 42 0 42Q-44 42 -92 4Z" fill="#F1E4CD" stroke="#171417" strokeWidth="4" />
      <g className="pupila"><circle r="31" fill={iris} stroke="#171417" strokeWidth="3" /><circle r="22" fill="none" stroke="#171417" strokeOpacity=".4" strokeWidth="6" strokeDasharray="2 4" /><circle r="13" fill="#171417" /><circle cx="-8" cy="-9" r="5" fill="#fff" opacity=".9" /></g>
      <path className="parpado" d="M-92 4Q-44 -46 0 -46Q46 -46 94 0Q48 42 0 42Q-44 42 -92 4Z" fill="#4a1322" />
      <path d="M-96 6Q-44 -52 0 -52Q48 -52 98 -1" fill="none" stroke="#171417" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
export function Vela({ className, alto = 70 }: { className?: string; alto?: number }) {
  return (
    <svg className={className} viewBox={`-40 -60 80 ${alto + 74}`} aria-hidden="true">
      <circle className="halo" cy="-22" r="38" fill="url(#luz)" />
      <path className="llama" d="M0 -44C9 -30 11 -20 0 -12C-11 -20 -8 -30 0 -44Z" fill="#ffd98a" /><path className="llama" d="M0 -30C4 -23 5 -18 0 -14C-5 -18 -4 -23 0 -30Z" fill="#fff6df" />
      <path d="M0 -13V-3" stroke="#3b2a1a" strokeWidth="2" />
      <path d={`M-14 0Q0 -7 14 0V${alto}H-14Z`} fill="url(#marfil)" /><path d="M-14 2Q-13 16 -10 18Q-8 14 -7 4M6 1Q8 26 11 26Q14 22 14 2" fill="#fbf3e2" />
      <path d={`M-24 ${alto}H24L18 ${alto + 9}H-18Z`} fill="url(#oroV)" />
    </svg>
  );
}
export function Lampara({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-90 -150 180 290" aria-hidden="true">
      <path d="M0 -150V-52" stroke="url(#oroV)" strokeWidth="4" strokeDasharray="6 3" />
      <ellipse className="halo" cy="60" rx="88" ry="60" fill="url(#luz)" opacity=".7" />
      <path d="M-14 -52H14L80 -16H-80Z" fill="url(#oliva)" /><path d="M-80 -16H80V4H-80Z" fill="url(#oliva)" /><path d="M-80 -16H80" stroke="#2e3419" strokeWidth="1.5" />
      {Array.from({ length: 33 }, (_, k) => <path key={k} d={`M${-80 + k * 5} 4V${46 + (k % 2) * 3}`} stroke={k % 2 ? '#8a915a' : '#646b3d'} strokeWidth="4" strokeLinecap="round" />)}
      {[-46, 0, 46].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? 62 : 52})`}><path d="M0 -16V6" stroke="#7A8050" strokeWidth="2" /><circle cy="8" r="6" fill="url(#oro)" /><path d="M-6 13H6L9 46H-9Z" fill="url(#oliva)" /></g>)}
    </svg>
  );
}
export function Calas({ className }: { className?: string }) {
  const cala = (x: number, y: number, g: number, s = 1) => (
    <g key={`${x}${y}`}>
      <path d={`M${x} ${y}Q${x * 0.45 + 4} ${y * 0.45} ${x * 0.12} 0`} fill="none" stroke="#6d7446" strokeWidth="5" />
      <g transform={`translate(${x} ${y}) rotate(${g}) scale(${s})`}>
        <path d="M0 10C-16 -2 -25 -26 -14 -44C-6 -57 14 -58 27 -68C26 -46 24 -10 0 10Z" fill="#fbf6ea" /><path d="M0 10C-8 -8 -6 -28 6 -38C16 -34 14 -8 0 10Z" fill="#ddd2b8" /><path d="M2 -4Q5 -20 7 -30" stroke="#d6a93f" strokeWidth="5" strokeLinecap="round" />
      </g>
    </g>
  );
  return (
    <svg className={className} viewBox="-120 -250 240 340" aria-hidden="true">
      {cala(-62, -120, -22)}{cala(54, -138, 18)}{cala(-14, -176, -6, 1.12)}{cala(84, -74, 34, 0.85)}{cala(-88, -62, -40, 0.8)}{cala(22, -92, 8, 0.9)}
      <path d="M-34 -8H34L28 84H-28Z" fill="url(#oliva)" />{[-22, -11, 0, 11, 22].map((x) => <path key={x} d={`M${x} -8L${x * 0.82} 84`} stroke="#2f3519" strokeWidth="1.4" opacity=".6" />)}<path d="M-36 -10H36V-3H-36Z" fill="url(#oroV)" />
    </svg>
  );
}
/** Abanico Art Déco para rematar marcos y títulos. */
export function Abanico({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-100 -66 200 76" aria-hidden="true">
      <g fill="none" stroke="url(#oro)" strokeWidth="2.4">
        {Array.from({ length: 9 }, (_, k) => { const a = Math.PI + (k * Math.PI) / 8; return <path key={k} d={`M${punto(a, 14)}L${punto(a, k % 2 ? 46 : 58)}`} />; })}
        <path d="M-32 0A32 32 0 0 1 32 0M-14 0A14 14 0 0 1 14 0" /><path d="M-100 0H-38M38 0H100" />
      </g>
      <g fill="#d9bd7a">{Array.from({ length: 9 }, (_, k) => { const a = Math.PI + (k * Math.PI) / 8, [x, y] = punto(a, k % 2 ? 50 : 62).split(' '); return <circle key={k} cx={x} cy={y} r="2.6" />; })}</g>
    </svg>
  );
}
export function Marco({ children, className = '' }: { children: ReactNode; className?: string }) {
  const esquina = <svg viewBox="0 0 60 60" aria-hidden="true"><path d="M2 60V22H22V2H60M10 60V30H30V10H60" fill="none" stroke="url(#oro)" strokeWidth="2.4" /><path d="M2 2H14V14H2Z" fill="url(#oro)" /><path d="M36 60A24 24 0 0 1 60 36M46 60A14 14 0 0 1 60 46" fill="none" stroke="url(#oro)" strokeWidth="1.6" /></svg>;
  return <div className={`marco ${className}`}><i>{esquina}</i><i>{esquina}</i><i>{esquina}</i><i>{esquina}</i>{children}</div>;
}
/** Cenefa superior de terciopelo con flecos dorados. */
export function Cenefa() {
  return (
    <svg className="cenefa" viewBox="0 0 800 150" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => { const x = k * 160; return (
        <g key={k}>
          <path d={`M${x} 0H${x + 160}V40Q${x + 80} 152 ${x} 40Z`} fill="url(#vino)" />
          {[18, 40, 62, 84].map((d) => <path key={d} d={`M${x} ${d * 0.32}Q${x + 80} ${d * 1.55} ${x + 160} ${d * 0.32}`} fill="none" stroke="#2a0711" strokeOpacity=".55" strokeWidth="5" />)}
          <path d={`M${x} 40Q${x + 80} 152 ${x + 160} 40`} fill="none" stroke="url(#oroV)" strokeWidth="6" /><path d={`M${x} 47Q${x + 80} 163 ${x + 160} 47`} fill="none" stroke="#b99a56" strokeWidth="13" strokeDasharray="2.4 2" />
        </g>); })}
      {[0, 160, 320, 480, 640, 800].map((x) => <g key={x} transform={`translate(${x} 42)`}><circle r="8" fill="url(#oro)" /><path d="M-7 8H7L10 44H-10Z" fill="url(#oroV)" /></g>)}
    </svg>
  );
}

const flor = (x: number, y: number, r: number, c: string[], k: number) => (
  <g key={k} transform={`translate(${x} ${y})`}>
    {[1, 0.74, 0.46].map((f, i) => <g key={i} fill={c[i]} transform={`rotate(${i * 17})`}>{Array.from({ length: 11 - i * 2 }, (_, j) => <ellipse key={j} cy={R(-r * f * 0.56)} rx={R(r * f * 0.3)} ry={R(r * f * 0.48)} transform={`rotate(${R((j * 360) / (11 - i * 2))})`} />)}</g>)}
    <circle r={r * 0.13} fill={c[0]} />
  </g>
);
const VINO = ['#3f0d1b', '#651C32', '#8c2c44'], ROSA = ['#8a636a', '#B88B92', '#d3adb1'], CREMA = ['#cdb88f', '#F1E4CD', '#fffaf0'];
function Ramo({ espejo }: { espejo?: boolean }) {
  return (
    <g transform={espejo ? 'translate(800 0) scale(-1 1)' : undefined}>
      {[[60, 610, -28], [96, 560, -8], [30, 680, -50], [140, 600, 14], [20, 760, -72]].map(([x, y, g], i) => (
        <g key={i} transform={`translate(120 800) rotate(${g}) scale(${1 + (i % 2) * 0.15})`}><path d="M0 0Q-8 -90 4 -190" fill="none" stroke="#4a2a22" strokeWidth="3" />{Array.from({ length: 9 }, (_, k) => <ellipse key={k} cx={k % 2 ? 13 : -13} cy={-40 - k * 18} rx="13" ry="6" transform={`rotate(${k % 2 ? -32 : 32} ${k % 2 ? 13 : -13} ${-40 - k * 18})`} fill={i % 2 ? '#6d2b34' : '#3c4a35'} />)}</g>
      ))}
      {flor(86, 742, 44, CREMA, 1)}{flor(150, 772, 46, VINO, 2)}{flor(48, 796, 36, ROSA, 3)}{flor(206, 796, 34, CREMA, 4)}{flor(112, 822, 32, ROSA, 5)}{flor(170, 834, 26, VINO, 6)}{flor(72, 846, 24, CREMA, 7)}{flor(28, 846, 26, VINO, 8)}
    </g>
  );
}
/** Teatro de Tacoland: abanico, marquesina con focos, columnas y telón de dos hojas. */
export function Teatro({ children }: { children?: ReactNode }) {
  const focos = (x0: number, x1: number, y0: number, curva: number, n: number, d: number) => Array.from({ length: n }, (_, k) => {
    const t = k / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + curva * 4 * t * (1 - t);
    return <g key={k} className="foco" style={{ animationDelay: `${(d + k) * 45}ms` }}><circle cx={R(x)} cy={R(y)} r="15" fill="url(#luz)" /><circle cx={R(x)} cy={R(y)} r="6.4" fill="#fff3d2" stroke="#c9a65c" /></g>;
  });
  const hoja = (x: number) => Array.from({ length: 7 }, (_, k) => <path key={k} d={`M${x + k * 21} 540H${x + k * 21 + 23}V882Q${x + k * 21 + 11} 892 ${x + k * 21} 882Z`} fill="url(#pliegue)" />);
  const columna = (x: number) => (
    <g key={x}><rect x={x} y="590" width="74" height="296" fill="url(#marfil)" />{[12, 27, 42, 57].map((d) => <rect key={d} x={x + d} y="600" width="6" height="276" rx="3" fill="#651C32" opacity=".82" />)}<path d={`M${x - 10} 566H${x + 84}L${x + 76} 592H${x - 2}Z`} fill="url(#marfil)" stroke="#b99a56" strokeWidth="2" /><rect x={x - 6} y="878" width="86" height="14" fill="url(#marfil)" stroke="#b99a56" /></g>
  );
  const petalos = [-66, -44, -22, 0, 22, 44, 66];
  return (
    <svg className="teatro" viewBox="0 0 800 1000" role="img" aria-label="Escenario de Tacoland con marquesina iluminada y telón borgoña">
      <defs><clipPath id="boca"><path d="M264 890V716A136 136 0 0 1 536 716V890Z" /></clipPath></defs>
      {[98, 560].map((x) => <g key={x}><path d={`M${x} 480V350A71 71 0 0 1 ${x + 142} 350V480Z`} fill="url(#vino)" stroke="#2a0711" strokeWidth="3" /><path d={`M${x + 26} 480V358A45 45 0 0 1 ${x + 116} 358V480Z`} fill="#3b0c1a" stroke="#b99a56" strokeWidth="2" /></g>)}
      <rect x="92" y="500" width="616" height="390" fill="url(#vino)" />
      {[104, 128, 152, 636, 660, 684].map((x) => <rect key={x} x={x} y="560" width="9" height="326" fill="#2f0914" opacity=".55" />)}
      {petalos.map((g, i) => { const l = 172 - Math.abs(g) * 0.9; return <g key={g} transform={`translate(400 412) rotate(${g})`}><path d={`M-10 0L-27 ${-l}A27 27 0 0 1 27 ${-l}L10 0Z`} fill="#651C32" stroke="#2a0711" strokeWidth="2" /><path d={`M-5 -14L-18 ${-l}A18 18 0 0 1 18 ${-l}L5 -14Z`} fill="url(#marfil)" stroke="#b99a56" strokeWidth="1.5" /></g>; })}
      <path d="M196 412Q400 300 604 412V440H196Z" fill="url(#vino)" stroke="#b99a56" strokeWidth="2" />
      <g clipPath="url(#boca)">
        <rect x="260" y="560" width="280" height="340" fill="#1d0a12" /><circle className="resplandor" cx="400" cy="760" r="190" fill="url(#luz)" />
        <g className="cielo" transform="translate(400 700)"><g transform="scale(.62)"><SolInterior /></g>{[[-88, -60], [92, -70], [-100, 60], [104, 50], [-52, -108], [56, -112]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y}) scale(${0.18 + (i % 3) * 0.05})`} d="M0 -50L10 -10L50 0L10 10L0 50L-10 10L-50 0L-10 -10Z" fill="#F1E4CD" />)}</g>
        <g className="hoja izq">{hoja(258)}</g><g className="hoja der">{hoja(398)}</g>
      </g>
      <path d="M250 890V716A150 150 0 0 1 550 716V890H536V716A136 136 0 0 0 264 716V890Z" fill="url(#marfil)" stroke="#b99a56" strokeWidth="2" />
      {[176, 550].map(columna)}
      <path d="M40 448L196 428V556L40 572Z" fill="#651C32" stroke="#2a0711" strokeWidth="2" /><path d="M56 468L184 452V536L56 549Z" fill="url(#marfil)" /><path d="M760 448L604 428V556L760 572Z" fill="#651C32" stroke="#2a0711" strokeWidth="2" /><path d="M744 468L616 452V536L744 549Z" fill="url(#marfil)" />
      <path d="M190 410Q400 366 610 410V556Q400 604 190 556Z" fill="#651C32" stroke="#2a0711" strokeWidth="2" /><path d="M208 432Q400 392 592 432V532Q400 574 208 532Z" fill="url(#marfil)" stroke="#b99a56" strokeWidth="2" />
      <text x="400" y="512" textAnchor="middle" fontSize="70" fill="#651C32" textLength="340" lengthAdjust="spacingAndGlyphs" style={{ fontFamily: 'Limelight, serif' }}>TACOLAND</text>
      <g fill="#831C26">{[[120, 502], [680, 494]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.5)`} d="M0 -50L8 -11L32 -24L14 -4L46 2L14 9L26 30L7 14L0 46L-7 14L-26 30L-14 9L-46 2L-14 -4L-32 -24L-8 -11Z" />)}</g>
      {focos(202, 598, 420, -20, 15, 0)}{focos(202, 598, 545, 21, 15, 4)}{focos(50, 186, 458, 0, 6, 8).slice(0, 5)}{focos(50, 186, 561, 0, 6, 2).slice(0, 5)}{focos(614, 750, 444, 0, 6, 6).slice(1)}{focos(614, 750, 551, 0, 6, 3).slice(1)}
      <path d="M40 884H760Q800 960 640 966Q520 958 400 976Q280 958 160 966Q0 960 40 884Z" fill="#651C32" /><path d="M40 878H760Q796 940 636 946Q520 938 400 956Q280 938 164 946Q4 940 40 878Z" fill="url(#marfil)" stroke="#b99a56" strokeWidth="2" />
      <Ramo /><Ramo espejo />
      {children}
    </svg>
  );
}
function SolInterior() {
  return <><path d={Array.from({ length: 24 }, (_, k) => { const a = (k * Math.PI) / 12; return `M${punto(a - 0.07, 60)}L${punto(a, k % 2 ? 100 : 130)}L${punto(a + 0.07, 60)}Z`; }).join('')} fill="url(#oro)" /><circle r="56" fill="url(#oro)" /><circle r="47" fill="none" stroke="#6d5120" /></>;
}
/** Símbolo de la pieza: los mismos trazos con que se dibujó la carta original. */
export function Simbolo({ simbolo, bando, className }: { simbolo: { cuerpo: string; detalle: string }; bando: string; className?: string }) {
  const roja = bando === 'rojas';
  return (
    <svg className={className} viewBox="-92 -184 184 336" aria-hidden="true">
      <path fillRule="evenodd" d={simbolo.cuerpo} fill={roja ? '#a3242f' : '#171417'} /><path d={simbolo.detalle} fill={roja ? 'url(#oro)' : '#171417'} />
    </svg>
  );
}
