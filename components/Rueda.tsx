'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
export type Habitacion = { numero: number; ocupada: boolean };
type P = { lista: Habitacion[]; sel: number | null; elegir: (n: number) => void };
const PASO = 360 / 32, C = 500;
const pt = (g: number, r: number) => { const a = ((g - 90) * Math.PI) / 180; return `${(C + Math.cos(a) * r).toFixed(1)} ${(C + Math.sin(a) * r).toFixed(1)}`; };
const Candado = () => <svg className="candado" viewBox="0 0 24 28" aria-hidden="true"><path d="M5 12V8a7 7 0 0 1 14 0v4" fill="none" stroke="currentColor" strokeWidth="3" /><rect x="2" y="12" width="20" height="15" rx="2" fill="currentColor" /></svg>;

function Carta({ h, sel, elegir, angulo }: { h: Habitacion; sel: number | null; elegir: (n: number) => void; angulo?: number }) {
  return <button className={`hab c${(h.numero - 1) % 4}`} style={{ '--a': angulo } as CSSProperties} disabled={h.ocupada} aria-pressed={sel === h.numero} aria-label={`Habitación ${h.numero}, ${h.ocupada ? 'ocupada' : 'disponible'}`} onClick={() => elegir(h.numero)}>
    <span><b style={{ fontWeight: 400 }}>{h.numero}</b>{h.ocupada && <Candado />}</span></button>;
}
export default function Rueda({ lista, sel, elegir }: P) {
  const [g, setG] = useState(0), [arrastra, setArrastra] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const t = useRef<{ x: number; g: number; movio: boolean; id: number } | null>(null);
  const movil = () => matchMedia('(max-width:699px)').matches;
  // En el teléfono la carta elegida viaja hasta arriba, por el camino más corto
  const llevar = (n: number) => setG((a) => { const f = -(n - 1) * PASO; return f + 360 * Math.round((a - f) / 360); });
  useEffect(() => { if (sel && movil()) llevar(sel); }, [sel]);
  const girar = (s: number) => setG((a) => (Math.round(a / PASO) + s) * PASO);
  return <>
    <div className="rueda-caja"
      onPointerDown={(e) => { if (movil()) t.current = { x: e.clientX, g, movio: false, id: e.pointerId }; }}
      onPointerMove={(e) => { const v = t.current; if (!v || v.id !== e.pointerId) return; const dx = e.clientX - v.x; if (!v.movio && Math.abs(dx) < 8) return;
        if (!v.movio) { v.movio = true; setArrastra(true); e.currentTarget.setPointerCapture(e.pointerId); }
        setG(v.g + (dx / ((ref.current?.offsetWidth ?? 860) * 0.425)) * (180 / Math.PI)); }}
      onPointerUp={() => { if (t.current?.movio) { setArrastra(false); setG((a) => Math.round(a / PASO) * PASO); } t.current = null; }}
      onPointerCancel={() => { setArrastra(false); t.current = null; }}>
      <div ref={ref} className={`rueda ${arrastra ? 'arrastra' : ''}`} style={{ '--g': g } as CSSProperties}>
        <div className="giro" role="group" aria-label="Rueda de 32 habitaciones">
          <svg viewBox="0 0 1000 1000" aria-hidden="true">
            <circle cx={C} cy={C} r="496" fill="#12201a" stroke="url(#oro)" strokeWidth="7" /><circle cx={C} cy={C} r="482" fill="none" stroke="#b99a56" strokeWidth="1.5" />
            <circle cx={C} cy={C} r="352" fill="#1c3126" stroke="url(#oro)" strokeWidth="6" /><circle cx={C} cy={C} r="340" fill="none" stroke="#b99a56" strokeWidth="1.5" />
            <g stroke="#b99a56" strokeWidth="1.5">{lista.map((_, i) => <path key={i} d={`M${pt((i + .5) * PASO, 354)}L${pt((i + .5) * PASO, 480)}`} opacity=".6" />)}</g>
            <g stroke="#b99a56" strokeWidth="2">{Array.from({ length: 64 }, (_, i) => <path key={i} d={`M${pt(i * 360 / 64, 338)}L${pt(i * 360 / 64, i % 2 ? 300 : i % 4 ? 276 : 254)}`} />)}</g>
            <g fill="#e2c98c">{Array.from({ length: 32 }, (_, i) => { const [x, y] = pt((i + .5) * PASO, 489).split(' '); return <circle key={i} cx={x} cy={y} r="3.4" />; })}{Array.from({ length: 16 }, (_, i) => { const [x, y] = pt(i * 22.5, 246).split(' '); return <circle key={i} cx={x} cy={y} r="4.5" />; })}</g>
          </svg>
          {lista.map((h) => <Carta key={h.numero} h={h} sel={sel} elegir={elegir} angulo={(h.numero - 1) * PASO} />)}
        </div>
        <div className="centro"><b>TACOLAND</b><span className="sub">ELIGE TU HABITACIÓN</span></div>
      </div>
    </div>
    <div className="controles solo-movil"><button className="redondo" aria-label="Girar hacia números menores" onClick={() => girar(1)}>‹</button><span style={{ color: '#d9c7a6', fontSize: 16 }}>Desliza para girar</span><button className="redondo" aria-label="Girar hacia números mayores" onClick={() => girar(-1)}>›</button></div>
    <style>{`@media(min-width:700px){.solo-movil{display:none}}`}</style>
  </>;
}
Rueda.Lista = function Lista({ lista, sel, elegir }: P) {
  return <div className="lista-hab" role="group" aria-label="Lista de 32 habitaciones">{lista.map((h) => <Carta key={h.numero} h={h} sel={sel} elegir={elegir} />)}</div>;
};
