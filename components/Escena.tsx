'use client';
import { useEffect, useRef } from 'react';

/** Fondo vivo del perfil: un cielo de terciopelo con profundidad. 0: rombos de arlequín y focos de teatro; 1: azulejos y estrellas sobre noche azul; 2: estrellas doradas entre nubes.
 *  Responde al dedo, al ratón y al desplazamiento, y se queda quieto si se pidió reducir el movimiento. */
const TAU = Math.PI * 2;
const azar = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const lienzo = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); f(c.getContext('2d')!); return c; };
/** Rombo de piedra pulida, con vetas, filo de luz y sombra. */
const rombo = (hw: number, hh: number, base: string, claro: string, oscuro: string, semilla: number, extra?: (x: CanvasRenderingContext2D) => void) => lienzo(hw * 2, hh * 2, (x) => {
  const r = azar(semilla); x.beginPath(); x.moveTo(hw, 0); x.lineTo(hw * 2, hh); x.lineTo(hw, hh * 2); x.lineTo(0, hh); x.closePath(); x.save(); x.clip();
  const g = x.createLinearGradient(0, 0, hw * 1.4, hh * 2); g.addColorStop(0, claro); g.addColorStop(.45, base); g.addColorStop(1, oscuro); x.fillStyle = g; x.fillRect(0, 0, hw * 2, hh * 2);
  for (let i = 0; i < 90; i++) { x.globalAlpha = .05 + r() * .07; x.fillStyle = r() > .5 ? claro : oscuro; x.beginPath(); x.ellipse(r() * hw * 2, r() * hh * 2, 2 + r() * hw * .22, 1 + r() * hh * .08, r() * 3, 0, TAU); x.fill(); }
  x.globalAlpha = .22; x.lineWidth = 1; for (let i = 0; i < 3; i++) { x.strokeStyle = i % 2 ? claro : oscuro; x.beginPath(); let a = r() * hw * 2, b = 0; x.moveTo(a, b); while (b < hh * 2) { a += (r() - .5) * hw * .5; b += hh * .3; x.lineTo(a, b); } x.stroke(); }
  x.globalAlpha = 1; extra?.(x); x.restore(); x.lineWidth = 3; x.strokeStyle = claro; x.globalAlpha = .55; x.beginPath(); x.moveTo(2, hh); x.lineTo(hw, 2); x.lineTo(hw * 2 - 2, hh); x.stroke(); x.strokeStyle = '#000'; x.globalAlpha = .4; x.beginPath(); x.moveTo(hw * 2 - 2, hh); x.lineTo(hw, hh * 2 - 2); x.lineTo(2, hh); x.stroke();
});
/** Estrella de oro en relieve; largo > 1 alarga las puntas principales. */
const estrella = (r: number, puntas: number, hueco: number, largo = 1) => lienzo(r * 2, r * 2, (x) => {
  x.translate(r, r); const n = puntas * 2, radio = (i: number) => (i % 2 ? r * hueco : i % 4 === 0 || largo === 1 ? r * .97 : r * .97 / largo);
  for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = (i + s) * TAU / n - TAU / 4, b = (i + 1 - s) * TAU / n - TAU / 4; if (s) continue; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * radio(i), Math.sin(a) * radio(i)); x.lineTo(Math.cos(b) * radio(i + 1), Math.sin(b) * radio(i + 1)); x.closePath(); x.fillStyle = i % 2 ? '#8a560f' : '#ffe39a'; x.fill(); x.strokeStyle = x.fillStyle; x.lineWidth = .6; x.stroke(); }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r * hueco); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(1, 'rgba(255,210,110,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2);
});

export default function Escena({ fondo }: { fondo: number }) {
  const caja = useRef<HTMLDivElement>(null), tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = tela.current!, x = c.getContext('2d')!, raiz = caja.current!, medio = matchMedia('(prefers-reduced-motion:reduce)');
    let W = 0, H = 0, s: Record<string, HTMLCanvasElement> = {}, pide = 0, previo = 0, auto = 2600, fugaz = 1500;
    const dedo = { x: innerWidth / 2, y: innerHeight * .32, vx: innerWidth / 2, vy: innerHeight * .32, t: -9999 };
    let ondas: { x: number; y: number; t: number; f: number }[] = [], chispas: { x: number; y: number; a: number; v: number; t: number; d: number }[] = [], fugaces: { x: number; y: number; a: number; t: number }[] = [];
    const cielo: { x: number; y: number; r: number; k: number; f: number; p: number; m: string; g: number }[] = [];
    const quieto = () => medio.matches || !!document.querySelector('.quieto');
    const medir = () => {
      W = raiz.clientWidth; H = raiz.clientHeight; const d = Math.min(devicePixelRatio || 1, 2); c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      const r = azar(17 + fondo), tono = [['#6b0a14', '#26070d', '#050203'], ['#1d57a6', '#0b2456', '#030818'], ['#7d0b12', '#430307', '#170103']][fondo], mancha = ['#a5141f', '#3f86d6', '#d3202a'][fondo], z = 40;
      s = { v: lienzo(W + z * 2, H + z * 2, (y) => { const g = y.createRadialGradient(W / 2 + z, H * .35, 0, W / 2 + z, H * .4, Math.max(W, H) * .8); g.addColorStop(0, tono[0]); g.addColorStop(.55, tono[1]); g.addColorStop(1, tono[2]); y.fillStyle = g; y.fillRect(0, 0, W + z * 2, H + z * 2);
        // El dibujo de los rombos queda apenas insinuado, como bordado en la tela
        if (fondo !== 2) { const a = 44, b = 63; for (let j = -1; j * b < H + z * 3; j++) for (let i = -1; i * a < W + z * 3; i++) if (!((i + j) & 1)) { y.beginPath(); y.moveTo(i * a, (j - 1) * b); y.lineTo((i + 1) * a, j * b); y.lineTo(i * a, (j + 1) * b); y.lineTo((i - 1) * a, j * b); y.closePath(); if (j & 1) { y.fillStyle = fondo ? 'rgba(150,200,255,.075)' : 'rgba(255,120,100,.075)'; y.fill(); } y.strokeStyle = 'rgba(240,200,120,.10)'; y.lineWidth = 1; y.stroke(); } }
        for (let i = 0; i < 260; i++) { y.globalAlpha = .035; y.fillStyle = r() > .5 ? mancha : '#000'; y.beginPath(); y.ellipse(r() * W, r() * H, 10 + r() * 90, 6 + r() * 40, r() * 3, 0, TAU); y.fill(); } }), g: estrella(90, 8, .1, 2.1), k: estrella(60, 4, .16), e: estrella(70, 8, .42) };
      const cantos = (x: CanvasRenderingContext2D, color: string) => { x.lineJoin = 'round'; x.strokeStyle = color; x.lineWidth = 9; x.beginPath(); x.moveTo(60, 3); x.lineTo(117, 85); x.lineTo(60, 167); x.lineTo(3, 85); x.closePath(); x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(70,35,5,.8)'; x.beginPath(); x.moveTo(60, 15); x.lineTo(109, 85); x.lineTo(60, 155); x.lineTo(11, 85); x.closePath(); x.stroke(); }, sello = (m: number) => (x: CanvasRenderingContext2D) => { const e = estrella(m, 8, .42); x.drawImage(e, 60 - m, 85 - m); cantos(x, '#dba53c'); };
      if (fondo === 0) Object.assign(s, { a: rombo(60, 85, '#a5111f', '#ee4a4e', '#4c040b', 7, (x) => cantos(x, '#dba53c')), b: rombo(60, 85, '#1b171e', '#5c5364', '#040304', 11, (x) => cantos(x, '#dba53c')), c: rombo(60, 85, '#ecd9b4', '#fffaea', '#b99b6b', 23, (x) => cantos(x, '#dba53c')) });
      if (fondo === 1) Object.assign(s, { a: rombo(60, 85, '#2f6fc0', '#8fc0f2', '#12315f', 7, sello(26)), b: rombo(60, 85, '#163a78', '#4c82c8', '#08193a', 13, sello(26)), c: rombo(60, 85, '#efe0c4', '#fffdf2', '#c3a684', 23, sello(42)) });
      if (fondo !== 2) s.o = rombo(60, 85, '#dfa73a', '#fff3c0', '#87550f', 31, sello(44));
      cielo.length = 0; const n = Math.round(Math.min(60, 22 + W * H / 26000)), piezas = fondo === 2 ? 0 : Math.round(Math.min(30, 15 + W * H / 60000));
      for (let i = 0; i < n; i++) { const k = r(), grande = i < (fondo === 0 ? 3 : 6); cielo.push({ x: r(), y: r(), r: grande ? 26 + r() * 30 : (4 + k * 13) * (fondo === 1 && k > .6 ? 1.15 : 1), k: .2 + k * .8, f: r() * TAU, p: grande ? 1 : 0, m: grande ? 'g' : fondo === 1 && k > .6 ? 'e' : 'k', g: 0 }); }
      for (let i = 0; i < piezas; i++) { const k = (i + .5) / piezas, x0 = (i * .7549 + .08) % 1; cielo.push({ x: x0, y: (i * .5698 + .1 + r() * .06) % 1, r: 13 + k * k * 34, k: .25 + k, f: r() * TAU, p: 2, m: 'abc'[i % 3], g: (r() > .5 ? 1 : -1) * (.25 + r() * .35) }); }
      cielo.sort((a, b) => a.k - b.k);
      pinta(performance.now(), true);
    };
    const tocar = (px: number, py: number, f = 1) => { ondas.push({ x: px, y: py, t: performance.now(), f }); if (ondas.length > 5) ondas.shift(); if (f === 1) for (let i = 0; i < 14; i++) chispas.push({ x: px, y: py, a: i / 14 * TAU + Math.random() * .4, v: 40 + Math.random() * 130, t: performance.now(), d: 700 + Math.random() * 700 }); if (chispas.length > 120) chispas = chispas.slice(-120); if (f === 1) fugaces.push({ x: px, y: py, a: Math.PI * (.12 + Math.random() * .25) * (px > W / 2 ? 1 : -1) + (px > W / 2 ? Math.PI * .72 : Math.PI * .28), t: performance.now() }); };
    /** Avance de la vuelta que da una pieza cuando le llega la onda: 0 en reposo, 1 volteada. */
    const vuelta = (px: number, py: number, t: number) => { let v = 0; for (const o of ondas) { const d = Math.hypot(px - o.x, py - o.y), alcance = o.f === 1 ? 330 : 9999; if (d > alcance) continue; const k = t - o.t - d * (o.f === 1 ? 2.2 : 1.5), dura = o.f === 1 ? 2300 : 620; if (k > 0 && k < dura + 1100) v = Math.max(v, k < 550 ? k / 550 : k < dura ? 1 : Math.max(0, 1 - (k - dura) / 550)); } return v; };
    const suave = (v: number) => v * v * (3 - 2 * v);
    /** Dos haces de foco que barren el escenario desde arriba. */
    const focos = (t: number) => { x.save(); x.globalCompositeOperation = 'screen'; for (const l of [0, 1]) { const ox = W * (l ? .82 : .18), a = Math.sin(t * .00042 + l * 2.4) * .38 + (l ? .22 : -.22), L = H * 1.05; x.save(); x.translate(ox, -20); x.rotate(a); const g = x.createLinearGradient(0, 0, 0, L); g.addColorStop(0, 'rgba(255,226,160,.36)'); g.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = g; for (const e of [.13, .2, .27]) { x.globalAlpha = .4; x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.lineTo(L * e, L); x.lineTo(-L * e, L); x.fill(); } x.restore(); } x.restore(); };
    const noche = (t: number, dt: number) => {
      x.drawImage(s.v, -40 + (dedo.vx / W - .5) * -26, -40 + (dedo.vy / H - .5) * -26); const c0 = ['255,130,90', '110,185,255', '255,120,70'][fondo], g = x.createRadialGradient(dedo.vx, dedo.vy, 0, dedo.vx, dedo.vy, 260); g.addColorStop(0, `rgba(${c0},.28)`); g.addColorStop(1, `rgba(${c0},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); if (fondo === 0) focos(t);
      for (const e of cielo) { const M = e.p === 2 ? 200 : 80, y0 = (((e.y * H - scrollY * .16 * e.k - (e.p === 2 ? t * .006 * e.k : 0)) % (H + M)) + H + M) % (H + M) - M / 2, px = e.x * W + (dedo.vx - W / 2) * -.06 * e.k, py = y0 + (dedo.vy - H / 2) * -.05 * e.k, cerca = Math.max(0, 1 - Math.hypot(px - dedo.vx, py - dedo.vy) / 170), v = suave(vuelta(px, py, t)), b = .62 + .38 * Math.sin(t * .0016 * (1.4 - e.k * .7) + e.f), r = e.r * (.72 + .4 * b + cerca * .7 + v * .8); 
        if (e.p === 2) { // Rombo que flota y gira sobre su eje; la onda lo voltea a su cara dorada
          const w = t * .001 * e.g + e.f + v * Math.PI + cerca * 1.2, giro = Math.cos(w), R = e.r * (1 + cerca * .28 + v * .15), an = Math.max(.05, Math.abs(giro)); x.save(); x.translate(px + Math.sin(t * .0005 + e.f) * 9 * e.k, py); x.rotate(Math.sin(t * .0004 + e.f * 2) * .3); x.globalAlpha = Math.min(1, .5 + e.k * .5); x.drawImage(v > .5 ? s.o : s[giro < 0 ? 'abc'['bca'.indexOf(e.m)] : e.m], -R * an, -R * 1.42, R * 2 * an, R * 2.84); if (an > .93) { x.globalAlpha = (an - .93) * 9; x.drawImage(s.k, R * .1, -R * 1.1, R, R); } x.restore(); continue; }
        x.save(); x.translate(px, py); x.rotate((e.m === 'e' ? t * .0003 * (e.f > 3 ? 1 : -1) : 0) + v * Math.PI + (e.p ? 0 : cerca * .8)); x.globalAlpha = Math.min(1, .35 + b * .65 + cerca); x.drawImage(s[e.m], -r, -r, r * 2, r * 2); x.restore(); }
      x.globalAlpha = 1; if (dt && (fugaz -= dt) < 0) { fugaz = 2600 + Math.random() * 3200; fugaces.push({ x: W * (.45 + Math.random() * .6), y: H * Math.random() * .3, a: Math.PI * (.7 + Math.random() * .12), t }); }
      fugaces = fugaces.filter((f) => t - f.t < 1100); x.lineCap = 'round'; for (const f of fugaces) { const k = (t - f.t) / 1100, d = k * Math.max(W, 520) * 1.1, fx = f.x + Math.cos(f.a) * d, fy = f.y + Math.sin(f.a) * d, l = 150 * Math.sin(k * Math.PI), q = x.createLinearGradient(fx, fy, fx - Math.cos(f.a) * l, fy - Math.sin(f.a) * l); q.addColorStop(0, `rgba(255,244,205,${1 - k})`); q.addColorStop(1, 'rgba(255,190,90,0)'); x.strokeStyle = q; x.lineWidth = 3; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx - Math.cos(f.a) * l, fy - Math.sin(f.a) * l); x.stroke(); if (fondo !== 2) { const q = 17 * Math.sin(k * Math.PI); x.save(); x.translate(fx, fy); x.rotate(k * 9); x.globalAlpha = 1 - k * k; if (fondo) x.drawImage(s.e, -q, -q, q * 2, q * 2); else x.drawImage(s.o, -q * .7, -q, q * 1.4, q * 2); x.restore(); } }
    };
    const pinta = (t: number, una = false) => {
      pide = 0; if (!una && document.hidden) return; const dt = Math.min(80, t - previo); if (!una && dt < 28) { pedir(); return; } previo = t;
      const q = quieto(); if (!q && t - dedo.t > 3500) { dedo.x = W * (.5 + .3 * Math.sin(t * .0004)); dedo.y = H * (.33 + .12 * Math.cos(t * .00053)); }
      dedo.vx += (dedo.x - dedo.vx) * .1; dedo.vy += (dedo.y - dedo.vy) * .1; ondas = ondas.filter((o) => t - o.t < 6000);
      if (!q && (auto -= dt) < 0) { auto = 8500; tocar(W * Math.random(), H * Math.random() * .6, .5); }
      noche(t, q ? 0 : dt);
      chispas = chispas.filter((k) => t - k.t < k.d); for (const k of chispas) { const u = (t - k.t) / k.d, d = k.v * (1 - (1 - u) ** 2); x.globalAlpha = 1 - u; x.fillStyle = '#ffe7a3'; x.beginPath(); x.arc(k.x + Math.cos(k.a) * d, k.y + Math.sin(k.a) * d + u * u * 60, 2.6 * (1 - u * .6), 0, TAU); x.fill(); } x.globalAlpha = 1;
      raiz.style.setProperty('--mx', ((dedo.vx / W - .5) * 2).toFixed(3)); raiz.style.setProperty('--my', ((dedo.vy / H - .5) * 2).toFixed(3));
      if (!q) pedir();
    };
    const pedir = () => { pide ||= requestAnimationFrame((t) => pinta(t)); };
    const mover = (e: PointerEvent) => { dedo.x = e.clientX; dedo.y = e.clientY; dedo.t = performance.now(); if (!quieto()) pedir(); };
    const bajar = (e: PointerEvent) => { mover(e); if (!quieto() && !(e.target as Element).closest?.('input,textarea')) tocar(e.clientX, e.clientY); };
    const otra = () => { previo = 0; pedir(); }, ver = new MutationObserver(otra); let ancho = 0;
    const talla = () => { if (innerWidth === ancho && raiz.clientHeight === H) return; ancho = innerWidth; medir(); pedir(); };
    ancho = innerWidth; medir(); pedir();
    addEventListener('pointermove', mover, { passive: true }); addEventListener('pointerdown', bajar, { passive: true }); addEventListener('resize', talla); document.addEventListener('visibilitychange', otra); medio.addEventListener('change', otra); ver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => { cancelAnimationFrame(pide); ver.disconnect(); removeEventListener('pointermove', mover); removeEventListener('pointerdown', bajar); removeEventListener('resize', talla); document.removeEventListener('visibilitychange', otra); medio.removeEventListener('change', otra); };
  }, [fondo]);
  return <div ref={caja} className={`viva ${fondo === 2 ? 'nubes' : 'telones'}`} aria-hidden="true"><canvas ref={tela} /><i className="izq" /><i className="der" /></div>;
}
