// Dibuja el personaje del banner: un cuerpo de Minecraft con su skin y la máscara del paquete, sin librerías.
// Cada animación se dibuja una sola vez en una tira de cuadros; después solo se recorre con CSS, así cuesta muy poco.
type V = [number, number, number];
type Cara = { o: V; u: V; v: V; uv: [number, number, number, number]; tex: Tex; n: number };
type Tex = { w: number; h: number; d: Uint8ClampedArray };
type Giro = { x?: number; y?: number; z?: number };
type Pose = { giro?: number; alto?: number; lado?: number; inclina?: number; ladea?: number; cabeza?: Giro; bd?: Giro; bi?: Giro; pd?: Giro; pi?: Giro };
type Anim = { cuadros: number; seg: number; anda?: number; pose: (k: number) => Pose };
const { sin, cos, PI, abs, max } = Math, T = PI * 2;
/** En el mismo orden que ANIMACIONES de lib/tarjetas.ts. «anda» es cuántos segundos tarda en cruzar el banner. */
export const ANIM: (Anim | null)[] = [null,
  { cuadros: 12, seg: .95, anda: 8, pose: (k) => { const s = sin(k * T); return { alto: abs(cos(k * T)) * .7, pd: { x: s * .75 }, pi: { x: -s * .75 }, bd: { x: -s * .65, z: -.06 }, bi: { x: s * .65, z: .06 }, cabeza: { y: sin(k * T) * .06 } }; } },
  { cuadros: 12, seg: .55, anda: 4, pose: (k) => { const s = sin(k * T); return { inclina: .2, alto: abs(cos(k * T)) * 2, pd: { x: s * 1.15 }, pi: { x: -s * 1.15 }, bd: { x: -s * 1.35, z: -.12 }, bi: { x: s * 1.35, z: .12 }, cabeza: { x: -.15 } }; } },
  { cuadros: 16, seg: 2.2, anda: 7, pose: (k) => { const s = sin(k * T); return { inclina: .16, ladea: s * .12, pd: { x: max(0, s) * .9 + .05, z: -max(0, s) * .28 }, pi: { x: max(0, -s) * .9 + .05, z: max(0, -s) * .28 }, bd: { x: s * .5, z: -.75 - .2 * s }, bi: { x: -s * .5, z: .75 - .2 * s } }; } },
  { cuadros: 14, seg: .8, anda: 6, pose: (k) => { const h = max(0, sin(k * PI)), e = 1 - h; return { alto: h * 8 - e * .8, pd: { x: -.5 * h }, pi: { x: .55 * h }, bd: { x: -.35 * h, z: -.2 - 2.1 * h }, bi: { x: -.35 * h, z: .2 + 2.1 * h }, cabeza: { x: -.15 * h } }; } },
  { cuadros: 16, seg: 1.3, pose: (k) => ({ giro: .35, alto: sin(k * T) * .25, bd: { z: -2.65 + sin(k * T) * .38, x: -.1 }, bi: { z: .08, x: sin(k * T) * .06 }, cabeza: { z: sin(k * T) * .07, y: -.1 } }) },
  { cuadros: 16, seg: 1.15, pose: (k) => { const s = sin(k * T), q = sin(k * T * 2); return { giro: s * .55, lado: s * 1.6, alto: abs(q) * 1.1, ladea: s * .1, bd: { x: -.5 + s * .5, z: -1.35 - s * .95 }, bi: { x: -.5 - s * .5, z: 1.35 - s * .95 }, pd: { x: max(0, s) * -.6, z: -.1 }, pi: { x: max(0, -s) * -.6, z: .1 }, cabeza: { z: -s * .18 } }; } },
  { cuadros: 16, seg: 3.2, pose: (k) => { const s = sin(k * T); return { giro: .45, alto: 5 + s * 2.2, inclina: .1, bd: { z: -.9 - s * .16, x: -.15 }, bi: { z: .9 + s * .16, x: -.15 }, pd: { x: .25 + s * .14 }, pi: { x: .5 - s * .14 }, cabeza: { x: -.1 } }; } },
  { cuadros: 20, seg: 2, pose: (k) => ({ giro: k * T, alto: abs(sin(k * T)) * .8, bd: { z: -1.45 }, bi: { z: 1.45 }, pd: { x: .1 }, pi: { x: -.5 } }) },
  { cuadros: 16, seg: 2.4, pose: (k) => { const s = sin(k * T); return { giro: .6, alto: -9.5, pd: { x: -1.42 + s * .12, z: -.12 }, pi: { x: -1.42 - s * .12, z: .12 }, bd: { x: -.5, z: -.05 }, bi: { x: -.5, z: .05 }, cabeza: { y: s * .3, x: .05 } }; } },
  { cuadros: 20, seg: 2.8, pose: (k) => { const b = sin(Math.min(1, k * 1.35) * PI) ** 1.3; return { giro: .55, inclina: b * .85, bd: { x: -b * 1.1, z: -.1 - b * .2 }, bi: { x: b * .9, z: .15 + b * .5 }, pi: { x: b * .3 }, cabeza: { x: b * .25 } }; } },
  { cuadros: 14, seg: .75, pose: (k) => { const h = abs(sin(k * T)); return { giro: .2 + sin(k * T) * .18, alto: h * 4.5, bd: { z: -2.75 - h * .25 }, bi: { z: 2.75 + h * .25 }, pd: { z: -h * .22 }, pi: { z: h * .22 }, cabeza: { x: -.18 } }; } }];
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
function cuadro(px: Uint8ClampedArray, W: number, x0: number, y0: number, e: number, partes: ReturnType<typeof cuerpo>, m: Mascara | null, p: Pose, yaw: number) {
  const w = ANCHO * e, h = ALTO * e, zb = new Float32Array(w * h).fill(1e9), cy = cos(yaw + (p.giro ?? 0)), sy = sin(yaw + (p.giro ?? 0)), pitch = .16, cp = cos(pitch), sp = sin(pitch);
  const mundo = (q: V, arriba: boolean): V => { let [x, y, z] = q; if (arriba && p.inclina) [, y, z] = ((a: V): V => [a[0], a[1] + 12, a[2]])(girar([x, y - 12, z], { x: p.inclina })); if (p.ladea) { const c = cos(p.ladea), s = sin(p.ladea); [x, y] = [x * c - y * s, x * s + y * c]; } y += p.alto ?? 0; x += p.lado ?? 0; const X = x * cy + z * sy, Z = z * cy - x * sy; return [(X + ANCHO / 2) * e, (ALTO - PISO - (y * cp - Z * sp)) * e, Z * cp + y * sp]; };
  for (const k of ['torso', 'pd', 'pi', 'bd', 'bi', 'cabeza'] as const) { const { eje, caras } = partes[k], g: Giro = (k === 'torso' ? undefined : p[k]) ?? {}, arriba = k !== 'pd' && k !== 'pi';
    const pon = (q: V) => { const r = girar([q[0] - eje[0], q[1] - eje[1], q[2] - eje[2]], g); return mundo([r[0] + eje[0], r[1] + eje[1], r[2] + eje[2]], arriba); };
    for (const c of k === 'cabeza' && m ? [...caras, ...m.caras] : caras) {
      const A = pon(c.o), B = pon([c.o[0] + c.u[0], c.o[1] + c.u[1], c.o[2] + c.u[2]]), C = pon([c.o[0] + c.v[0], c.o[1] + c.v[1], c.o[2] + c.v[2]]), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], det = ux * vy - uy * vx; if (abs(det) < 1e-4) continue;
      const xs = [A[0], B[0], C[0], B[0] + vx], ys = [A[1], B[1], C[1], B[1] + vy], xa = max(0, Math.floor(Math.min(...xs))), xb = Math.min(w - 1, Math.ceil(max(...xs))), ya = max(0, Math.floor(Math.min(...ys))), yb = Math.min(h - 1, Math.ceil(max(...ys))), l = LUZ[c.n], [tu, tv, tw, th] = c.uv, t = c.tex;
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const dx = x + .5 - A[0], dy = y + .5 - A[1], a = (dx * vy - dy * vx) / det, b = (ux * dy - uy * dx) / det; if (a < 0 || a >= 1 || b < 0 || b >= 1) continue;
        const z = A[2] + a * uz + b * vz, q = y * w + x; if (z >= zb[q]) continue;
        const i = ((Math.min(t.h - 1, max(0, Math.floor(tv + b * th))) * t.w) + Math.min(t.w - 1, max(0, Math.floor(tu + a * tw)))) * 4; if (t.d[i + 3] < 128) continue;
        zb[q] = z; const o = ((y0 + y) * W + x0 + x) * 4; px[o] = t.d[i] * l; px[o + 1] = t.d[i + 1] * l; px[o + 2] = t.d[i + 2] * l; px[o + 3] = 255;
      } } }
}
/** Tira de cuadros lista para CSS. Las animaciones que cruzan el banner llevan dos filas: de ida y de regreso. */
const tiras = new Map<string, Promise<string>>(), ESCALA = 5; let turno: Promise<unknown> = Promise.resolve();
export function tira(anim: number, mascara: number, skin: string | null, c1: string, c2: string): Promise<string> {
  const clave = [anim, mascara, skin ?? c1 + c2].join('|'), ya = tiras.get(clave); if (ya) return ya;
  // De una en una: así la página nunca se traba dibujando varias a la vez
  const p = turno.then(async () => {
    const A = ANIM[anim]!, [m, i] = await Promise.all([leerMascara(mascara), skin ? cargar(skin).catch(() => null) : null]), partes = cuerpo(i ? pixeles(i, i.naturalWidth, i.naturalHeight) : trajeBasico(c1, c2)), filas = A.anda ? [-.95, .95] : [0];
    const c = document.createElement('canvas'); c.width = ANCHO * ESCALA * A.cuadros; c.height = ALTO * ESCALA * filas.length; const x = c.getContext('2d')!, d = x.createImageData(c.width, c.height);
    for (let f = 0; f < filas.length; f++) { for (let n = 0; n < A.cuadros; n++) cuadro(d.data, c.width, n * ANCHO * ESCALA, f * ALTO * ESCALA, ESCALA, partes, m, A.pose(n / A.cuadros), filas[f]); await new Promise((ok) => setTimeout(ok)); }
    x.putImageData(d, 0, 0); const u = c.toDataURL('image/png'); c.width = c.height = 0; return u; // toBlob espera a que el teléfono esté desocupado, y con tarjetas animadas eso tarda
  });
  turno = p.catch(() => '');
  tiras.set(clave, p); p.catch(() => tiras.delete(clave));
  if (tiras.size > 60) tiras.delete(tiras.keys().next().value!);
  return p;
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
