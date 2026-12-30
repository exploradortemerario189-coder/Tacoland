'use client';
import { useEffect, useRef } from 'react';

/** Fondo vivo del perfil. 0: rombos que se voltean; 1: azulejos con estrellas que giran; 2: cielo de terciopelo con estrellas fugaces.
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
    let W = 0, H = 0, hw = 0, hh = 0, s: Record<string, HTMLCanvasElement> = {}, pide = 0, previo = 0, auto = 2600, fugaz = 1500;
    const dedo = { x: innerWidth / 2, y: innerHeight * .32, vx: innerWidth / 2, vy: innerHeight * .32, t: -9999 };
    let ondas: { x: number; y: number; t: number; f: number }[] = [], chispas: { x: number; y: number; a: number; v: number; t: number; d: number }[] = [], fugaces: { x: number; y: number; a: number; t: number }[] = [];
    const cielo: { x: number; y: number; r: number; k: number; f: number; p: number }[] = [];
    const quieto = () => medio.matches || !!document.querySelector('.quieto');
    const medir = () => {
      W = raiz.clientWidth; H = raiz.clientHeight; const d = Math.min(devicePixelRatio || 1, 2); c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      const alto = H > W; hw = Math.max(34, Math.min(84, W / (alto ? 7.6 : 15))); hh = hw * (alto ? 1.42 : .68); const q = Math.min(2, d), w = hw * q, h = hh * q;
      if (fondo === 0) s = { a: rombo(w, h, '#7e0a14', '#c22b33', '#3f0409', 7), b: rombo(w, h, '#17141a', '#4b4452', '#030203', 11), c: rombo(w, h, '#e6d3ae', '#fdf3da', '#b79a6c', 23), o: rombo(w, h, '#d79f35', '#fff0b8', '#80500e', 31, (y) => { const e = estrella(Math.min(w, h) * .62, 8, .4); y.drawImage(e, w - e.width / 2, h - e.height / 2); }) };
      if (fondo === 1) s = { a: rombo(w, h, '#2f62a8', '#6fa1d8', '#12305f', 7), b: rombo(w, h, '#1f467f', '#4f83bf', '#0c2347', 13), c: rombo(w, h, '#ecdcc0', '#fffaea', '#c3a684', 23), e: estrella(Math.min(w, h) * .62, 8, .42), m: estrella(Math.min(w, h) * .36, 8, .42), h: lienzo(140, 140, (y) => { const g = y.createRadialGradient(70, 70, 0, 70, 70, 70); g.addColorStop(0, 'rgba(255,226,140,.9)'); g.addColorStop(1, 'rgba(255,200,90,0)'); y.fillStyle = g; y.fillRect(0, 0, 140, 140); }) };
      if (fondo === 2) { const r = azar(17); s = { v: lienzo(W, H, (y) => { const g = y.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .4, Math.max(W, H) * .8); g.addColorStop(0, '#7d0b12'); g.addColorStop(.55, '#430307'); g.addColorStop(1, '#170103'); y.fillStyle = g; y.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { y.globalAlpha = .035; y.fillStyle = r() > .5 ? '#d3202a' : '#000'; y.beginPath(); y.ellipse(r() * W, r() * H, 10 + r() * 90, 6 + r() * 40, r() * 3, 0, TAU); y.fill(); } }), g: estrella(90, 8, .1, 2.1), k: estrella(60, 4, .16) };
        cielo.length = 0; const n = Math.round(Math.min(60, 22 + W * H / 26000)); for (let i = 0; i < n; i++) { const k = r(); cielo.push({ x: r(), y: r(), r: i < 6 ? 26 + r() * 30 : 4 + k * 13, k: .2 + k * .8, f: r() * TAU, p: i < 6 ? 1 : 0 }); } }
      pinta(performance.now(), true);
    };
    const tocar = (px: number, py: number, f = 1) => { ondas.push({ x: px, y: py, t: performance.now(), f }); if (ondas.length > 5) ondas.shift(); if (f === 1) for (let i = 0; i < 14; i++) chispas.push({ x: px, y: py, a: i / 14 * TAU + Math.random() * .4, v: 40 + Math.random() * 130, t: performance.now(), d: 700 + Math.random() * 700 }); if (chispas.length > 120) chispas = chispas.slice(-120); if (fondo === 2 && f === 1) fugaces.push({ x: px, y: py, a: Math.PI * (.12 + Math.random() * .25) * (px > W / 2 ? 1 : -1) + (px > W / 2 ? Math.PI * .72 : Math.PI * .28), t: performance.now() }); };
    /** Avance de la vuelta que da una pieza cuando le llega la onda: 0 en reposo, 1 volteada. */
    const vuelta = (px: number, py: number, t: number) => { let v = 0; for (const o of ondas) { const d = Math.hypot(px - o.x, py - o.y), alcance = o.f === 1 ? 330 : 9999; if (d > alcance) continue; const k = t - o.t - d * (o.f === 1 ? 2.2 : 1.5), dura = o.f === 1 ? 2300 : 620; if (k > 0 && k < dura + 1100) v = Math.max(v, k < 550 ? k / 550 : k < dura ? 1 : Math.max(0, 1 - (k - dura) / 550)); } return v; };
    const suave = (v: number) => v * v * (3 - 2 * v);
    const piso = (t: number) => {
      const oy = (scrollY * .1) % (hh * 4), ox = (dedo.vx - W / 2) * -.025, py = (dedo.vy - H / 2) * -.02;
      for (let j = -5; j * hh < H + hh * 6; j++) for (let i = -3; i * hw < W + hw * 4; i++) { if ((i + j) & 1) continue;
        const cx = W / 2 % (hw * 2) + i * hw + ox - hw, cy = j * hh - oy + py + hh * 2; if (cy < -hh || cy > H + hh || cx < -hw || cx > W + hw) continue;
        const claro = (j & 1) !== 0, v = suave(vuelta(cx, cy, t)), cerca = Math.max(0, 1 - Math.hypot(cx - dedo.vx, cy - dedo.vy) / 190), otro = ((((i - j) >> 1) % 2) + 2) % 2;
        const giro = Math.cos(v * Math.PI), e = 1 + cerca * .07;
        const img = fondo === 0 ? (giro < 0 ? s.o : claro ? s.c : otro ? s.a : s.b) : claro ? s.c : otro ? s.a : s.b, k = fondo === 0 ? Math.max(.04, Math.abs(giro)) : 1;
        x.drawImage(img, cx - hw * k * e, cy - hh * e, hw * 2 * k * e, hh * 2 * e);
        if (fondo === 1) { const m = claro ? s.e : s.m, l = Math.min(hw, hh) * (claro ? 1.24 : .72) * (1 + cerca * .22 + v * .25), a = (claro ? 1 : -1) * (t * .00016 + v * Math.PI) + cerca * 1.1; if (cerca > .05 || v > .02) { x.globalAlpha = Math.min(1, cerca * .75 + v * .8); x.drawImage(s.h, cx - l, cy - l, l * 2, l * 2); x.globalAlpha = 1; } x.save(); x.translate(cx, cy); x.rotate(a); x.drawImage(m, -l / 2, -l / 2, l, l); x.restore(); } }
      // Dos focos de teatro: uno recorre la sala y otro sigue al dedo
      const luz = (lx: number, ly: number, r: number, a: number) => { const g = x.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, `rgba(255,226,160,${a})`); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
      const g = x.createRadialGradient(dedo.vx, dedo.vy, 60, dedo.vx, dedo.vy, Math.max(W, H) * .72); g.addColorStop(0, 'rgba(12,3,6,0)'); g.addColorStop(1, 'rgba(12,3,6,.72)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'screen'; luz(dedo.vx, dedo.vy, 230, .2); luz(W * (.5 + .42 * Math.sin(t * .00045)), H * (.45 + .3 * Math.cos(t * .00031)), Math.max(180, W * .32), .3); x.globalCompositeOperation = 'source-over';
    };
    const noche = (t: number, dt: number) => {
      x.drawImage(s.v, 0, 0, W, H); const g = x.createRadialGradient(dedo.vx, dedo.vy, 0, dedo.vx, dedo.vy, 260); g.addColorStop(0, 'rgba(255,120,70,.28)'); g.addColorStop(1, 'rgba(255,90,50,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const e of cielo) { const y0 = (((e.y * H - scrollY * .16 * e.k) % (H + 80)) + H + 80) % (H + 80) - 40, px = e.x * W + (dedo.vx - W / 2) * -.06 * e.k, py = y0 + (dedo.vy - H / 2) * -.05 * e.k, cerca = Math.max(0, 1 - Math.hypot(px - dedo.vx, py - dedo.vy) / 170), v = suave(vuelta(px, py, t)), b = .62 + .38 * Math.sin(t * .0016 * (1.4 - e.k * .7) + e.f), r = e.r * (.72 + .4 * b + cerca * .7 + v * .8); x.save(); x.translate(px, py); x.rotate(v * Math.PI + (e.p ? 0 : cerca * .8)); x.globalAlpha = Math.min(1, .35 + b * .65 + cerca); const m = e.p ? s.g : s.k; x.drawImage(m, -r, -r, r * 2, r * 2); x.restore(); }
      x.globalAlpha = 1; if (dt && (fugaz -= dt) < 0) { fugaz = 2600 + Math.random() * 3200; fugaces.push({ x: W * (.45 + Math.random() * .6), y: H * Math.random() * .3, a: Math.PI * (.7 + Math.random() * .12), t }); }
      fugaces = fugaces.filter((f) => t - f.t < 1100); x.lineCap = 'round'; for (const f of fugaces) { const k = (t - f.t) / 1100, d = k * Math.max(W, 520) * 1.1, fx = f.x + Math.cos(f.a) * d, fy = f.y + Math.sin(f.a) * d, l = 150 * Math.sin(k * Math.PI), q = x.createLinearGradient(fx, fy, fx - Math.cos(f.a) * l, fy - Math.sin(f.a) * l); q.addColorStop(0, `rgba(255,244,205,${1 - k})`); q.addColorStop(1, 'rgba(255,190,90,0)'); x.strokeStyle = q; x.lineWidth = 3; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx - Math.cos(f.a) * l, fy - Math.sin(f.a) * l); x.stroke(); }
    };
    const pinta = (t: number, una = false) => {
      pide = 0; if (!una && document.hidden) return; const dt = Math.min(80, t - previo); if (!una && dt < 28) { pedir(); return; } previo = t;
      const q = quieto(); if (!q && t - dedo.t > 3500) { dedo.x = W * (.5 + .3 * Math.sin(t * .0004)); dedo.y = H * (.33 + .12 * Math.cos(t * .00053)); }
      dedo.vx += (dedo.x - dedo.vx) * .1; dedo.vy += (dedo.y - dedo.vy) * .1; ondas = ondas.filter((o) => t - o.t < 6000);
      if (!q && (auto -= dt) < 0) { auto = 8500; tocar(W * Math.random(), H * Math.random() * .6, .5); }
      if (fondo === 2) noche(t, q ? 0 : dt); else piso(t);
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
  return <div ref={caja} className={`viva ${fondo === 2 ? 'nubes' : 'cortinas'}`} aria-hidden="true"><canvas ref={tela} /><i className="izq" /><i className="der" /></div>;
}
