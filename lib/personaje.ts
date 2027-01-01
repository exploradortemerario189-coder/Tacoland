// Dibuja el personaje del banner: un cuerpo de Minecraft con su skin y la máscara del paquete, sin librerías.
// Cada animación se dibuja una sola vez en una tira de cuadros; después solo se recorre con CSS, así cuesta muy poco.
export type V = [number, number, number];
export type Cara = { o: V; u: V; v: V; uv: [number, number, number, number]; tex: Tex; n: number };
type Tex = { w: number; h: number; d: Uint8ClampedArray };
export type Giro = { x?: number; y?: number; z?: number };
export type Pose = { voltea?: number; rueda?: number; giro?: number; alto?: number; lado?: number; inclina?: number; ladea?: number; cabeza?: Giro; bd?: Giro; bi?: Giro; pd?: Giro; pi?: Giro };
export type Anim = { cuadros: number; seg: number; anda?: number; ancho?: number; pose: (k: number) => Pose;
  /** Cosas que no son del cuerpo: «mano» se mueve con el brazo derecho, «suelo» se queda quieto y «aire» siempre mira de frente. */
  extra?: (k: number) => { mano?: Cara[]; suelo?: Cara[]; aire?: Cara[]; lleva?: Actor['lleva']; /** La misma persona repetida, para los espejismos. */ copias?: Actor[] } };
const { sin, cos, PI, abs, max } = Math, T = PI * 2;
export const suave = (k: number, a: number, b: number) => { const t = Math.min(1, max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Dibujito de pocos colores escrito con letras, para los objetos. */
export const pinta = (filas: string[], col: Record<string, [number, number, number]>): Tex => { const w = filas[0].length, h = filas.length, d = new Uint8ClampedArray(w * h * 4); filas.forEach((f, y) => [...f].forEach((c, x) => { if (col[c]) d.set([...col[c], 255], (y * w + x) * 4); })); return { w, h, d }; };
const KATANA = pinta(['n', 'r', 'n', 'r', 'o', 'p', 'p', 'b', 'p', 'p', 'p', 'b', 'p', 'p', 'p', 'p', 'b'], { o: [244, 190, 70], n: [30, 26, 38], r: [190, 34, 52], p: [214, 224, 238], b: [255, 255, 255] });
const COFRE = pinta(['ooooooooooo', 'orrrrorrrro', 'orrrorrrrro', 'orrorrrrrro', 'ororrrrrrro', 'orrrrrrrorr', 'orrrrrrorro', 'orrrrrorrro', 'ooooooooooo'], { o: [232, 176, 64], r: [142, 24, 44] });
export const CORAZON = pinta(['.oo.oo.', 'orrorro', 'orwrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'], { o: [122, 12, 40], r: [255, 72, 110], w: [255, 214, 224] });
/** Caja de un solo dibujo en sus seis caras, que se puede girar sobre su centro. */
export const bulto = (tex: Tex, cx: number, cy: number, cz: number, w: number, h: number, d: number, g: Giro = {}): Cara[] => { const V_ = (x: number, y: number, z: number) => girar([x, y, z], g), o = (x: number, y: number, z: number): V => { const q = V_(x, y, z); return [q[0] + cx, q[1] + cy, q[2] + cz]; }, a = w / 2, b = h / 2, c = d / 2, uv: [number, number, number, number] = [0, 0, tex.w, tex.h];
  return [{ o: o(-a, b, -c), u: V_(w, 0, 0), v: V_(0, -h, 0), uv, tex, n: 0 }, { o: o(a, b, c), u: V_(-w, 0, 0), v: V_(0, -h, 0), uv, tex, n: 1 }, { o: o(-a, b, c), u: V_(0, 0, -d), v: V_(0, -h, 0), uv, tex, n: 2 }, { o: o(a, b, -c), u: V_(0, 0, d), v: V_(0, -h, 0), uv, tex, n: 3 }, { o: o(-a, b, c), u: V_(w, 0, 0), v: V_(0, 0, -d), uv, tex, n: 4 }, { o: o(-a, -b, c), u: V_(w, 0, 0), v: V_(0, 0, -d), uv, tex, n: 5 }]; };
/** En el mismo orden que ANIMACIONES de lib/tarjetas.ts. «anda» es cuántos segundos tarda en cruzar el banner. */
export const ANIM: (Anim | null)[] = [null,
  // Caminata
  { cuadros: 12, seg: .95, anda: 8, pose: (k) => { const s = sin(k * T); return { alto: abs(cos(k * T)) * .7, pd: { x: s * .75 }, pi: { x: -s * .75 }, bd: { x: -s * .65, z: -.06 }, bi: { x: s * .65, z: .06 }, cabeza: { y: sin(k * T) * .06 } }; } },
  // Corriendo
  { cuadros: 12, seg: .55, anda: 4, pose: (k) => { const s = sin(k * T); return { inclina: .2, alto: abs(cos(k * T)) * 2, pd: { x: s * 1.15 }, pi: { x: -s * 1.15 }, bd: { x: -s * 1.35, z: -.12 }, bi: { x: s * 1.35, z: .12 }, cabeza: { x: -.15 } }; } },
  // Ninja: muy agachado, brazos hacia atrás y katana en la mano
  { cuadros: 12, seg: .42, anda: 2.8, pose: (k) => { const s = sin(k * T); return { inclina: .78, alto: -1.6 + abs(cos(k * T)) * 1.3, pd: { x: s * 1.3 - .15 }, pi: { x: -s * 1.3 - .15 }, bd: { x: 1.25 + s * .07, z: -.2 }, bi: { x: 1.25 - s * .07, z: .2 }, cabeza: { x: -.55 } }; }, extra: () => ({ mano: bulto(KATANA, -6, 8.2, -3.2, 1, 14, 1.6, { x: -.72 }) }) },
  // Acrobacias: voltereta en el aire y luego una rueda de lado
  { cuadros: 30, seg: 2.5, anda: 7.5, pose: (k) => { const f = suave(k, .1, .42), r = suave(k, .55, .92), v = sin(Math.min(1, max(0, (k - .08) / .36)) * PI), c = sin(Math.min(1, max(0, (k - .53) / .41)) * PI), paso = k < .1 || (k > .44 && k < .55) ? sin(k * 50) * .5 : 0;
    return { voltea: f * T, rueda: r * T, alto: v * 5 + c * .6, pd: { x: paso - v * 1.9, z: -c * .55 }, pi: { x: -paso - v * 1.7, z: c * .55 }, bd: { x: -paso - v * 1.5, z: -.1 - c * 2.7 }, bi: { x: paso - v * 1.5, z: .1 + c * 2.7 }, cabeza: { x: v * .5 } }; } },
  // Saludando
  { cuadros: 16, seg: 1.3, pose: (k) => ({ giro: .35, alto: sin(k * T) * .25, bd: { z: -2.65 + sin(k * T) * .38, x: -.1 }, bi: { z: .08, x: sin(k * T) * .06 }, cabeza: { z: sin(k * T) * .07, y: -.1 } }) },
  // Lanzando besos: la mano a la boca, el beso al aire y los corazones
  { cuadros: 28, seg: 2.6, pose: (k) => { const boca = suave(k, .02, .2) * (1 - suave(k, .34, .46)), lanza = suave(k, .34, .46) * (1 - suave(k, .78, .96)); return { giro: .62, bd: { x: -boca * 2.1 - lanza * 1.75, y: -boca * .85 + lanza * .2, z: -.06 }, bi: { x: -.1, z: .14 + lanza * .12 }, pi: { x: lanza * .22 }, inclina: lanza * .12, cabeza: { x: boca * .14 - lanza * .1, z: lanza * .12 } }; },
    extra: (k) => ({ aire: [0, 1, 2].flatMap((i) => { const t = (k - .42 - i * .09) / .42; if (t <= 0 || t >= 1) return []; const z = (2.6 + 3.4 * sin(Math.min(1, t * 1.5) * PI / 2)) * (t > .85 ? (1 - t) / .15 : 1) * (i === 1 ? 1.15 : .9), x = -7 - t * 11 + sin(t * 7 + i * 2) * 1.2, y = 23 + t * (9 + i * 3) - i * 2; return [{ o: [x - z / 2, y + z / 2, -20] as V, u: [z, 0, 0] as V, v: [0, -z, 0] as V, uv: [0, 0, 7, 7] as [number, number, number, number], tex: CORAZON, n: 0 }]; }) }) },
  // Levitando: piernas cruzadas, manos en las rodillas
  { cuadros: 20, seg: 3.4, pose: (k) => { const s = sin(k * T); return { giro: .4 + sin(k * T + 1) * .08, alto: -2.5 + s * 2, pd: { x: -1.38, y: -.62 }, pi: { x: -1.5, y: .62 }, bd: { x: -.62 - s * .05, z: -.34 }, bi: { x: -.62 - s * .05, z: .34 }, cabeza: { x: .1 + s * .05 } }; } },
  // Sentado en un banquito, moviendo los pies
  { cuadros: 16, seg: 1.9, pose: (k) => { const s = sin(k * T); return { giro: .6, alto: -3, pd: { x: -1.12 + s * .28, z: -.05 }, pi: { x: -1.12 - s * .28, z: .05 }, bd: { x: -.42, z: -.05 }, bi: { x: -.42, z: .05 }, cabeza: { y: sin(k * T) * .22, z: cos(k * T) * .05 } }; }, extra: () => ({ suelo: bulto(COFRE, 0, 3.9, 2.4, 11, 7.8, 9) }) }];
export const ANCHO = 40, ALTO = 50, PISO = 5; // medidas del cuadro, en píxeles de skin

const girar = ([x, y, z]: V, g: Giro): V => { let c = cos(g.x ?? 0), s = -sin(g.x ?? 0); /* x positivo: cabeza y torso hacia adelante, brazos y piernas hacia atrás */ [y, z] = [y * c - z * s, y * s + z * c]; c = cos(g.y ?? 0); s = sin(g.y ?? 0); [x, z] = [x * c + z * s, z * c - x * s]; c = cos(g.z ?? 0); s = sin(g.z ?? 0); [x, y] = [x * c - y * s, x * s + y * c]; return [x, y, z]; };
/** Una caja con su dibujo desplegado como en las skins. La cara mira hacia -z y +x queda a la derecha de quien mira. */
function caja(tex: Tex, x: number, y: number, z: number, w: number, h: number, d: number, tu: number, tv: number, infla = 0, espejo = false): Cara[] {
  const k = tex.w / 64, i = infla, X = x - i, Y = y - i, Z = z - i, W = w + 2 * i, H = h + 2 * i, D = d + 2 * i, r = (a: number, b: number, c: number, e: number): [number, number, number, number] => (espejo ? [(a + c) * k, b * k, -c * k, e * k] : [a * k, b * k, c * k, e * k]);
  const der = r(tu, tv + d, d, h), izq = r(tu + d + w, tv + d, d, h);
  return [{ o: [X, Y + H, Z], u: [W, 0, 0], v: [0, -H, 0], uv: r(tu + d, tv + d, w, h), tex, n: 0 }, { o: [X + W, Y + H, Z + D], u: [-W, 0, 0], v: [0, -H, 0], uv: r(tu + 2 * d + w, tv + d, w, h), tex, n: 1 },
    { o: [X, Y + H, Z + D], u: [0, 0, -D], v: [0, -H, 0], uv: espejo ? izq : der, tex, n: 2 }, { o: [X + W, Y + H, Z], u: [0, 0, D], v: [0, -H, 0], uv: espejo ? der : izq, tex, n: 3 },
    { o: [X, Y + H, Z + D], u: [W, 0, 0], v: [0, 0, -D], uv: r(tu + d, tv, w, d), tex, n: 4 }, { o: [X, Y, Z + D], u: [W, 0, 0], v: [0, 0, -D], uv: r(tu + d + w, tv, w, d), tex, n: 5 }];
}
type Parte = { eje: V; caras: Cara[] };
function cuerpo(s: Tex): Record<'cabeza' | 'torso' | 'bd' | 'bi' | 'pd' | 'pi', Parte> {
  const k = s.w / 64, viejo = s.h * 2 === s.w, alfa = (x: number, y: number) => s.d[(Math.floor(y * k) * s.w + Math.floor(x * k)) * 4 + 3], fino = !viejo && alfa(54.5, 20.5) < 10 && alfa(54.5, 28.5) < 10, a = fino ? 3 : 4;
  // En las skins viejas el sombrero sin pintar viene relleno de un solo color: entonces no se dibuja
  let gorro = false; for (let y = 8; y < 16 && !gorro; y++) for (let x = 32; x < 64; x++) if (alfa(x + .5, y + .5) < 128) { gorro = true; break; } if (!viejo) gorro = true;
  const miembro = (x: number, y: number, w: number, u: number, v: number, u2: number, v2: number, espejo = false) => [...caja(s, x, y, -2, w, 12, 4, u, v, y ? .03 : .01, espejo), ...(viejo ? [] : caja(s, x, y, -2, w, 12, 4, u2, v2, .28))];
  return { cabeza: { eje: [0, 24, 0], caras: [...caja(s, -4, 24, -4, 8, 8, 8, 0, 0), ...(gorro ? caja(s, -4, 24, -4, 8, 8, 8, 32, 0, .45) : [])] }, torso: { eje: [0, 12, 0], caras: [...caja(s, -4, 12, -2, 8, 12, 4, 16, 16), ...(viejo ? [] : caja(s, -4, 12, -2, 8, 12, 4, 16, 32, .26))] },
    bd: { eje: [-5, 22, 0], caras: miembro(-4 - a, 12, a, 40, 16, 40, 32) }, bi: { eje: [5, 22, 0], caras: viejo ? miembro(4, 12, a, 40, 16, 0, 0, true) : miembro(4, 12, a, 32, 48, 48, 48) },
    pd: { eje: [-1.9, 12, 0], caras: miembro(-4, 0, 4, 0, 16, 0, 32) }, pi: { eje: [1.9, 12, 0], caras: viejo ? miembro(0, 0, 4, 0, 16, 0, 0, true) : miembro(0, 0, 4, 16, 48, 0, 48) } };
}
function pixeles(f: CanvasImageSource, w: number, h: number): Tex { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(f, 0, 0); return { w, h, d: x.getImageData(0, 0, w, h).data }; }
const cargar = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagen')); i.src = src; });
type Mascara = { caras: Cara[] };
const mascaras = new Map<number, Promise<Mascara | null>>();
const leerMascara = (n: number) => { let p = mascaras.get(n); if (!p) { p = (async () => { if (n < 0) return null; const r = await fetch(`/mascaras/${n}.json`); if (!r.ok) return null; const d = await r.json(), i = await cargar(d.t), tex = pixeles(i, i.naturalWidth, i.naturalHeight), caras: Cara[] = [];
  for (const [x, y, z, w, h, q, f] of d.c as [number, number, number, number, number, number, ([number, number, number, number] | 0)[]][]) { const g: [V, V, V][] = [[[x, y + h, z], [w, 0, 0], [0, -h, 0]], [[x + w, y + h, z + q], [-w, 0, 0], [0, -h, 0]], [[x + w, y + h, z], [0, 0, q], [0, -h, 0]], [[x, y + h, z + q], [0, 0, -q], [0, -h, 0]], [[x, y + h, z + q], [w, 0, 0], [0, 0, -q]], [[x, y, z + q], [w, 0, 0], [0, 0, -q]]]; f.forEach((uv, i2) => { if (uv) caras.push({ o: g[i2][0], u: g[i2][1], v: g[i2][2], uv, tex, n: [0, 1, 3, 2, 4, 5][i2] }); }); }
  return { caras }; })().catch(() => { mascaras.delete(n); return null; }); mascaras.set(n, p); } return p; };
/** Ropa sencilla, en los colores de la tarjeta, para quien todavía no sube su skin. */
function trajeBasico(c1: string, c2: string): Tex {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true })!, r = (f: string, a: number, b: number, w: number, h: number) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, piel = '#c98f68', pelo = '#3a2419';
  r(piel, 0, 0, 32, 16); r(pelo, 8, 0, 8, 8); r(pelo, 0, 8, 32, 3); r(pelo, 24, 8, 8, 7); r(pelo, 0, 8, 3, 6); r(pelo, 21, 8, 3, 6); r('#fff', 9, 12, 2, 1); r('#fff', 13, 12, 2, 1); r('#22150f', 10, 12, 1, 1); r('#22150f', 13, 12, 1, 1); r('#9c6244', 11, 14, 2, 1);
  for (const [a, b] of [[40, 16], [32, 48]]) { r(c1, a, b, 16, 16); r(c2, a, b + 12, 16, 1); r(piel, a, b + 13, 16, 3); r(piel, a + 8, b, 4, 4); }
  r(c1, 16, 16, 24, 16); r('#f6efe0', 23, 20, 2, 9); r(c2, 22, 20, 1, 3); r(c2, 25, 20, 1, 3); r(c2, 23, 23, 2, 1); r('#1c1520', 16, 30, 24, 2); r(c2, 23, 30, 2, 2); for (const y of [24, 27]) r(c2, 26, y, 1, 1);
  for (const [a, b] of [[0, 16], [16, 48]]) { r('#2b2733', a, b, 16, 16); r('#15121a', a, b + 12, 16, 4); r(c2, a, b + 11, 16, 1); }
  return { w: 64, h: 64, d: x.getImageData(0, 0, 64, 64).data };
}
const LUZ = [1, .72, .8, .86, 1.08, .55];
/** Alguien en la escena: dónde está parado, hacia dónde mira, su postura y lo que lleva puesto o en las manos. */
export type Actor = { pose: Pose; x?: number; z?: number; mira?: number; lleva?: Partial<Record<'cabeza' | 'torso' | 'bd' | 'bi', Cara[]>> };
type Gente = { partes: ReturnType<typeof cuerpo>; m: Mascara | null };
/** Dibuja un cuadro con una o dos personas. «cosas» están en el suelo de la escena y «aire» siempre mira de frente; todo se tapa según su distancia. */
function cuadro(px: Uint8ClampedArray, W: number, x0: number, y0: number, e: number, ancho: number, gente: [Gente, Actor][], cosas: Cara[] = [], aires: Cara[] = []) {
  const w = ancho * e, h = ALTO * e, zb = new Float32Array(w * h).fill(1e9), cp = cos(.17), sp = -sin(.17);
  const ver = (x: number, y: number, z: number): V => [(x + ancho / 2) * e, (ALTO - PISO - (y * cp - z * sp)) * e, z * cp + y * sp], aire = (q: V): V => [(q[0] + ancho / 2) * e, (ALTO - PISO - q[1]) * e, q[2]], recto = (q: V): V => ver(q[0], q[1], q[2]);
  const lista: [(q: V) => V, Cara[]][] = [];
  for (const [{ partes, m }, a] of gente) {
    const p = a.pose, yaw = (a.mira ?? 0) + (p.giro ?? 0), cy = cos(yaw), sy = sin(yaw);
    const mundo = (q: V, arriba: boolean): V => { let [x, y, z] = q; const en = (alto: number, g: Giro) => { [x, y, z] = girar([x, y - alto, z], g); y += alto; }; if (arriba && p.inclina) en(12, { x: p.inclina }); if (p.voltea) en(16, { x: p.voltea }); if (p.rueda) en(16, { z: -p.rueda }); if (p.ladea) { const c = cos(p.ladea), s = sin(p.ladea); [x, y] = [x * c - y * s, x * s + y * c]; } y += p.alto ?? 0; x += p.lado ?? 0; return ver(x * cy + z * sy + (a.x ?? 0), y, z * cy - x * sy + (a.z ?? 0)); };
    for (const k of ['torso', 'pd', 'pi', 'bd', 'bi', 'cabeza'] as const) { const { eje, caras } = partes[k], g: Giro = (k === 'torso' ? undefined : p[k]) ?? {}, arriba = k !== 'pd' && k !== 'pi', mas = k === 'pd' || k === 'pi' ? undefined : a.lleva?.[k];
      const pon = (q: V) => { const r = girar([q[0] - eje[0], q[1] - eje[1], q[2] - eje[2]], g); return mundo([r[0] + eje[0], r[1] + eje[1], r[2] + eje[2]], arriba); };
      lista.push([pon, caras]); if (k === 'cabeza' && m) lista.push([pon, m.caras]); if (mas) lista.push([pon, mas]); }
  }
  lista.push([recto, cosas], [aire, aires]);
  for (const [pon, caras] of lista) { for (const c of caras) {
      const A = pon(c.o), B = pon([c.o[0] + c.u[0], c.o[1] + c.u[1], c.o[2] + c.u[2]]), C = pon([c.o[0] + c.v[0], c.o[1] + c.v[1], c.o[2] + c.v[2]]), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], det = ux * vy - uy * vx; if (abs(det) < 1e-4) continue;
      const xs = [A[0], B[0], C[0], B[0] + vx], ys = [A[1], B[1], C[1], B[1] + vy], xa = max(0, Math.floor(Math.min(...xs))), xb = Math.min(w - 1, Math.ceil(max(...xs))), ya = max(0, Math.floor(Math.min(...ys))), yb = Math.min(h - 1, Math.ceil(max(...ys))), l = LUZ[c.n], [tu, tv, tw, th] = c.uv, t = c.tex;
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const dx = x + .5 - A[0], dy = y + .5 - A[1], a = (dx * vy - dy * vx) / det, b = (ux * dy - uy * dx) / det; if (a < 0 || a >= 1 || b < 0 || b >= 1) continue;
        const z = A[2] + a * uz + b * vz, q = y * w + x; if (z >= zb[q]) continue;
        const i = ((Math.min(t.h - 1, max(0, Math.floor(tv + b * th))) * t.w) + Math.min(t.w - 1, max(0, Math.floor(tu + a * tw)))) * 4; if (t.d[i + 3] < 128) continue;
        zb[q] = z; const o = ((y0 + y) * W + x0 + x) * 4; px[o] = t.d[i] * l; px[o + 1] = t.d[i + 1] * l; px[o + 2] = t.d[i + 2] * l; px[o + 3] = 255;
      } } }
}
/** La misma postura vista en un espejo, para quien está del otro lado. */
export function espejar(p: Pose): Pose { const g = (q?: Giro): Giro | undefined => q && { x: q.x, y: -(q.y ?? 0), z: -(q.z ?? 0) }, no = (v?: number) => (v === undefined ? v : -v); return { ...p, giro: no(p.giro), lado: no(p.lado), ladea: no(p.ladea), rueda: no(p.rueda), cabeza: g(p.cabeza), bd: g(p.bi), bi: g(p.bd), pd: g(p.pi), pi: g(p.pd) }; }
const voltearCaras = (l: Cara[] = []): Cara[] => l.map((c) => ({ ...c, o: [-c.o[0], c.o[1], c.o[2]], u: [-c.u[0], c.u[1], c.u[2]], v: [-c.v[0], c.v[1], c.v[2]] }));
export const espejarActor = (a: Actor): Actor => ({ pose: espejar(a.pose), x: -(a.x ?? 0), z: a.z, mira: -(a.mira ?? 0), lleva: a.lleva && { cabeza: a.lleva.cabeza && voltearCaras(a.lleva.cabeza), torso: a.lleva.torso && voltearCaras(a.lleva.torso), bd: a.lleva.bi && voltearCaras(a.lleva.bi), bi: a.lleva.bd && voltearCaras(a.lleva.bd) } });
export type Quien = { mascara: number; skin: string | null; c1: string; c2: string; genero: 'hombre' | 'mujer' | null };
/** Una escena de dos: «a» es quien tiene la tarjeta (a la derecha) y «b», su pareja. Si anda, se dibuja de ida y el regreso es su espejo. */
export type Escena2 = { ancho: number; cuadros: number; seg: number; anda?: number; en: (k: number, a: Quien, b: Quien) => { a: Actor; b: Actor; cosas: Cara[]; aire: Cara[] } };
const vestir = async (q: Quien): Promise<Gente> => { const [m, i] = await Promise.all([leerMascara(q.mascara), q.skin ? cargar(q.skin).catch(() => null) : null]); return { m, partes: cuerpo(i ? pixeles(i, i.naturalWidth, i.naturalHeight) : trajeBasico(q.c1, q.c2)) }; };
// Tiras de cuadros listas para CSS. Las que cruzan el banner llevan dos filas: de ida y de regreso
const tiras = new Map<string, Promise<string>>(); let turno: Promise<unknown> = Promise.resolve();
const llave = (q: Quien) => [q.mascara, q.skin ?? q.c1 + q.c2].join('|');
function guardada(clave: string, ancho: number, e: number, cuadros: number, filas: number, pinta_: () => Promise<(px: Uint8ClampedArray, W: number, n: number, f: number) => void>): Promise<string> {
  const ya = tiras.get(clave); if (ya) return ya;
  // De una en una, y soltando la página cada pocos cuadros, para que nunca se trabe
  const p = turno.then(async () => {
    const dibuja = await pinta_(), c = document.createElement('canvas'); c.width = ancho * e * cuadros; c.height = ALTO * e * filas; const x = c.getContext('2d')!, d = x.createImageData(c.width, c.height);
    for (let f = 0; f < filas; f++) for (let n = 0; n < cuadros; n++) { dibuja(d.data, c.width, n, f); if (n % 5 === 4) await new Promise((ok) => setTimeout(ok)); }
    x.putImageData(d, 0, 0); const u = c.toDataURL('image/png'); c.width = c.height = 0; return u; // toBlob espera a que el teléfono esté desocupado, y con tarjetas animadas eso tarda
  });
  turno = p.catch(() => ''); tiras.set(clave, p); p.catch(() => tiras.delete(clave));
  if (tiras.size > 60) tiras.delete(tiras.keys().next().value!);
  return p;
}
export function tira(anim: number, q: Quien, espejo = false): Promise<string> {
  const A = ANIM[anim]!, e = A.ancho ? 4 : 5, an = A.ancho ?? ANCHO;
  return guardada(`1|${anim}|${espejo}|${llave(q)}`, an, e, A.cuadros, A.anda ? 2 : 1, async () => { const g = await vestir(q); return (px, W, n, f) => { const k = n / A.cuadros, ex = A.extra?.(k) ?? {}, mira = A.anda ? [-.95, .95][f] : 0, a: Actor = { pose: A.pose(k), mira, lleva: { ...ex.lleva, ...(ex.mano && { bd: ex.mano }) } }, suelo = (ex.suelo ?? []).map((c): Cara => { const t = (v: V) => girar(v, { y: mira + (a.pose.giro ?? 0) }); return { ...c, o: t(c.o), u: t(c.u), v: t(c.v) }; }), otro = espejo && !A.anda, todos = [a, ...(ex.copias ?? [])];
    cuadro(px, W, n * an * e, f * ALTO * e, e, an, todos.map((x) => [g, otro ? espejarActor(x) : x]), otro ? voltearCaras(suelo) : suelo, otro ? voltearCaras(ex.aire) : ex.aire); }; });
}
export function tiraDos(num: number, E: Escena2, a: Quien, b: Quien): Promise<string> {
  const e = 4;
  return guardada(`2|${num}|${llave(a)}${a.genero}|${llave(b)}${b.genero}`, E.ancho, e, E.cuadros, E.anda ? 2 : 1, async () => { const [ga, gb] = await Promise.all([vestir(a), vestir(b)]); return (px, W, n, f) => { const s = E.en(n / E.cuadros, a, b), l: [Gente, Actor][] = f ? [[ga, espejarActor(s.a)], [gb, espejarActor(s.b)]] : [[ga, s.a], [gb, s.b]]; cuadro(px, W, n * E.ancho * e, f * ALTO * e, e, E.ancho, l, f ? voltearCaras(s.cosas) : s.cosas, f ? voltearCaras(s.aire) : s.aire); }; });
}
/** Revisa que sea una skin y la deja en un tamaño conocido. */
export async function prepararSkin(a: File): Promise<string> {
  const url = URL.createObjectURL(a);
  try {
    const i = await cargar(url).catch(() => { throw new Error('Esa imagen no se pudo leer. Prueba con otra.'); }), w = i.naturalWidth, h = i.naturalHeight;
    if (![64, 128].includes(w) || !(h === w || (w === 64 && h === 32))) throw new Error('Eso no parece una skin. Tiene que ser el archivo de la skin desplegada, de 64 × 64, no una foto ni una captura del personaje.');
    const t = pixeles(i, w, h), k = w / 64; let caras = 0; for (let y = 8 * k; y < 16 * k; y++) for (let x = 8 * k; x < 16 * k; x++) if (t.d[(y * w + x) * 4 + 3] > 127) caras++;
    if (caras < 32 * k * k) throw new Error('Esa skin no tiene cara dibujada. Revisa que sea el archivo correcto.');
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(i, 0, 0); return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
