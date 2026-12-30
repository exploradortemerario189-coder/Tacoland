// Cómo se mueven los animales de los fondos: cuerpos que se doblan, giros con inercia y nado a ratos.
import type { Trazo } from './dibujos';
const { sin, cos, min, max, hypot, atan2, abs } = Math;
export const corto = (a: number) => atan2(sin(a), cos(a));

/** Dibuja un animal alargado (cabeza a la derecha) doblando su cuerpo: la onda nace suave en la cabeza y crece hacia la cola. */
export function ondular(x: Trazo, img: HTMLCanvasElement, largo: number, alto: number, tramos: number, fase: number, fuerza: number, curva = 0) {
  const dl = largo / tramos, sw = img.width / tramos, p: [number, number, number][] = []; let px = 0, py = 0, ax = 0, ay = 0;
  for (let i = 0; i < tramos; i++) { const s = (i + .5) / tramos, a = fuerza * (.12 + s ** 1.5) * sin(fase - s * 4.4) + curva * s; px -= cos(a) * dl / 2; py -= sin(a) * dl / 2; p.push([px, py, a]); if (s <= .42) { ax = px; ay = py; } px -= cos(a) * dl / 2; py -= sin(a) * dl / 2; }
  // Se pinta de la cola a la cabeza, con los tramos encimados para que no se vean uniones
  for (let i = tramos - 1; i >= 0; i--) { const [u, v, a] = p[i], e = sw * .22, x0 = max(0, img.width - (i + 1) * sw - e), x1 = min(img.width, img.width - i * sw + e), q = dl / sw, c = img.width - (i + .5) * sw; x.save(); x.translate(u - ax, v - ay); x.rotate(a); x.drawImage(img, x0, 0, x1 - x0, img.height, (x0 - c) * q, -alto / 2, (x1 - x0) * q, alto); x.restore(); }
}

export type Nadador = { x: number; y: number; a: number; r: number; m: string; f: number; w: number; v: number; fase: number; z: number; lado: number; susto: number };
/** Un paso de nado: cada quien busca la luz, la rodea, se aparta de los demás, se impulsa y planea; al tocar el agua huyen. */
export function nadarPaso(p: Nadador, banco: Nadador[], luz: { x: number; y: number }, ondas: { x: number; y: number; t: number; f: number }[], W: number, H: number, t: number, dt: number, base: number) {
  const s = min(dt, 50) / 1000, dx = luz.x - p.x, dy = luz.y - p.y, d = hypot(dx, dy) || 1, k = max(0, min(1, (d - 70 - p.r) / 220)); let ux = dx / d * k - dy / d * p.lado * (1 - k * .8), uy = dy / d * k + dx / d * p.lado * (1 - k * .8);
  const g = sin(t * .00031 + p.f * 3) * 2.2 + sin(t * .00057 + p.f * 7) * 1.4; ux += cos(g) * .75; uy += sin(g) * .75;
  for (const o of banco) { if (o === p) continue; const ex = p.x - o.x, ey = p.y - o.y, l = hypot(ex, ey) || 1, m = (p.r + o.r) * 1.35; if (l < m) { ux += ex / l * (1 - l / m) * 2.8; uy += ey / l * (1 - l / m) * 2.8; } else if (l < m * 2.4) { ux += cos(o.a) * .1; uy += sin(o.a) * .1; } }
  const M = 50; if (p.x < M) ux += (M - p.x) / M; if (p.x > W - M) ux -= (p.x - W + M) / M; if (p.y < M) uy += (M - p.y) / M; if (p.y > H - M) uy -= (p.y - H + M) / M;
  for (const o of ondas) if (o.f === 1 && t - o.t < 260 && t >= o.t) { const ex = p.x - o.x, ey = p.y - o.y, l = hypot(ex, ey) || 1; if (l < 300) p.susto = max(p.susto, 1 - l / 380); if (l < 300) { ux += ex / l * 4; uy += ey / l * 4; } }
  p.susto = max(0, p.susto - s * .75); const q = p.susto, falta = corto(atan2(uy, ux) - p.a), fr = 1.55 + q * 4.5; p.w += (falta * fr * fr * .8 - p.w * fr * 1.9) * s; p.w = max(-1.35 - q * 5, min(1.35 + q * 5, p.w)); p.a = corto(p.a + p.w * s);
  const impulso = max(0, sin(t * .0011 + p.f * 5)) ** 2, meta = base * (.62 + impulso * .75 + q * 5 + abs(p.w) * .12); p.v += (meta - p.v) * min(1, s * (meta > p.v ? 2.6 + q * 6 : 1.1)); p.x += cos(p.a) * p.v * s; p.y += sin(p.a) * p.v * s; p.fase += s * (2.4 + p.v / p.r * 2.6);
  const c = cos(p.a); if (abs(c) > .22) p.z += (Math.sign(c) - p.z) * min(1, s * 5);
}
/** Cuánto colea y cuánto se arquea, según su velocidad y su giro. */
export const postura = (p: Nadador) => ({ fuerza: min(.62, .2 + p.v / p.r * .11 + p.susto * .25), curva: max(-.95, min(.95, -p.w * .6)) });

/** Cuerpo de serpiente: la cabeza dibuja un camino y todo lo demás pasa por donde ella pasó. */
export type Huella = { x: number; y: number; a: number; z: number };
export class Serpiente {
  camino: Huella[] = []; x: number; y: number; a = 0; w = 0; v = 0; z = 1; meta = 1;
  constructor(x: number, y: number, private largo: number) { this.x = x; this.y = y; this.camino = Array.from({ length: Math.ceil(largo / 3) }, (_, i) => ({ x: x - i * 3, y, a: 0, z: 1 })); }
  paso(tx: number, ty: number, dt: number, vel: number, t: number) { const s = min(dt, 50) / 1000, falta = corto(atan2(ty - this.y, tx - this.x) + sin(t * .0016) * .55 - this.a); this.w += (falta * 3.4 - this.w * 3.3) * s; this.w = max(-1.5, min(1.5, this.w)); this.a = corto(this.a + this.w * s); this.v += (vel * (.85 + .3 * sin(t * .0007)) - this.v) * min(1, s * 1.5); this.x += cos(this.a) * this.v * s; this.y += sin(this.a) * this.v * s; const c = cos(this.a); if (abs(c) > .3) this.meta = Math.sign(c); this.z += (this.meta - this.z) * min(1, s * 4.5);
    const u = this.camino[0], l = hypot(this.x - u.x, this.y - u.y); for (let d = 3; d <= l; d += 3) this.camino.unshift({ x: u.x + (this.x - u.x) * d / l, y: u.y + (this.y - u.y) * d / l, a: this.a, z: this.z }); const tope = Math.ceil(this.largo / 3) + 4; if (this.camino.length > tope) this.camino.length = tope; }
  /** Punto del cuerpo a cierta distancia de la cabeza, con el ángulo tomado del propio camino. */
  en(d: number): Huella { const c = this.camino, u = c[0], extra = hypot(this.x - u.x, this.y - u.y), k = max(0, (d - extra) / 3), i = min(c.length - 2, Math.floor(k)), f = min(1, k - i), p = d < extra ? { x: this.x, y: this.y, a: this.a, z: this.z } : c[i], q = d < extra ? u : c[i + 1], m = d < extra ? d / (extra || 1) : f; return { x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m, a: p.a + corto(q.a - p.a) * m, z: p.z + (q.z - p.z) * m }; }
}
