// Marcos para la foto de perfil. Todos comparten el mismo estilo: aro de dos tonos con filo claro, contorno oscuro grueso
// y adornos tallados en facetas de luz y sombra. Cada marco se pinta con cualquiera de los colores de abajo.
export const MARCOS = ['Clásico', 'Compás', 'Sol', 'Sorpresa', 'Colmillos', 'Lucero', 'Telón', 'Nubes', 'Taco', 'Remolinos', 'Ventana', 'Marea', 'Bosque', 'Sombrero'] as const;
type Paleta = { nombre: string; o: string; a: string; b: string; c: string; d: string; e: string };
// o contorno, a sombra, b color principal, c luz, d filo, e claro
export const COLORES: Paleta[] = [
  { nombre: 'Rojo', o: '#33060d', a: '#7d0c20', b: '#c21f3a', c: '#ee5a63', d: '#ffc94d', e: '#fff0d2' },
  { nombre: 'Dorado', o: '#4a2106', a: '#b05a0c', b: '#eba023', c: '#ffcf57', d: '#fff0ae', e: '#fffbe6' },
  { nombre: 'Negro', o: '#0c0a0d', a: '#1f1c22', b: '#45414b', c: '#7d7885', d: '#f2eee6', e: '#ffffff' },
  { nombre: 'Azul', o: '#07162f', a: '#12386f', b: '#2468b8', c: '#5fa6ea', d: '#ffd873', e: '#eaf5ff' },
  { nombre: 'Morado', o: '#1d0a33', a: '#46217b', b: '#7a3fc0', c: '#b27cf0', d: '#ffd873', e: '#f7edff' },
  { nombre: 'Verde', o: '#04231a', a: '#0d5340', b: '#1b8a63', c: '#58c896', d: '#ffdc70', e: '#effce9' },
  { nombre: 'Rosa', o: '#42091f', a: '#a92a63', b: '#e85b97', c: '#ff9cc2', d: '#ffe6a3', e: '#fff3f7' },
];
const n = (v: number) => +v.toFixed(1), rad = (g: number) => ((g - 90) * Math.PI) / 180;
/** Punto a un radio y un ángulo; 0° es arriba y avanza como el reloj. */
const P = (r: number, g: number, x = 0, y = 0) => `${n(x + r * Math.cos(rad(g)))} ${n(y + r * Math.sin(rad(g)))}`;
const poli = (...p: string[]) => `M${p.join('L')}Z`;
const t = (d: string, relleno: string, extra = '') => `<path d="${d}" fill="${relleno}" ${extra}/>`;
const sector = (r1: number, r2: number, g1: number, g2: number) => { const l = g2 - g1 > 180 ? 1 : 0; return `M${P(r2, g1)}A${r2} ${r2} 0 ${l} 1 ${P(r2, g2)}L${P(r1, g2)}A${r1} ${r1} 0 ${l} 0 ${P(r1, g1)}Z`; };
const en = (r: number, g: number, giro: number, s: string, esc = 1) => { const [x, y] = P(r, g).split(' '); return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})">${s}</g>`; };
const varios = (c: number, f: (g: number, i: number) => string, desde = 0) => Array.from({ length: c }, (_, i) => f(desde + (i * 360) / c, i)).join('');

export function dibujarMarco(marco: number, color: number): string {
  const { o, a, b, c, d, e } = COLORES[color] ?? COLORES[0];
  /** Adorno: contorno oscuro, filo claro y relleno. */
  const adorno = (p: string, relleno: string, filo = d, ancho = 3) => t(p, o, `stroke="${o}" stroke-width="${ancho + 7}" stroke-linejoin="round"`) + t(p, relleno, `stroke="${filo}" stroke-width="${ancho}" stroke-linejoin="round"`);
  /** Estrella tallada: cada punta tiene un lado con luz y otro con sombra. */
  const estrella = (pts: number, R: number, r: number, luz = e, sombra = d, filo = d, clase = '') => {
    const paso = 360 / pts, borde = poli(...Array.from({ length: pts }, (_, i) => [P(R, i * paso), P(r, (i + .5) * paso)]).flat());
    return `<g class="${clase}">${adorno(borde, luz, filo, 2.5)}${Array.from({ length: pts }, (_, i) => t(poli('0 0', P(R, i * paso), P(r, (i + .5) * paso)), sombra)).join('')}</g>`; };
  const chispa = (r: number, g: number, tam: number) => en(r, g, 0, estrella(4, tam, tam * .3, e, d, d, 'brilla'));
  const punto = (r: number, g: number, tam: number, col = d) => { const [x, y] = P(r, g).split(' '); return `<circle cx="${x}" cy="${y}" r="${tam}" fill="${col}" stroke="${o}" stroke-width="2"/>`; };
  const gema = (h: number, w: number, luz = c, sombra = b) => adorno(poli(`0 ${-h}`, `${w} 0`, `0 ${h}`, `${-w} 0`), luz) + t(poli(`0 ${-h}`, `${w} 0`, `0 ${h}`), sombra);
  /** Cristal de seis lados con tapa y caras. */
  const cristal = (R: number) => { const v = [0, 1, 2, 3, 4, 5].map((i) => P(R, i * 60)), w = [0, 1, 2, 3, 4, 5].map((i) => P(R * .56, i * 60));
    return adorno(poli(...v), b, d, 2) + [c, b, a, a, b, c].map((k, i) => t(poli(v[i], v[(i + 1) % 6], w[(i + 1) % 6], w[i]), k)).join('') + t(poli(...w), a) + t(poli(w[4], w[5], w[0], '0 0'), b); };
  /** Varias formas que se funden en una sola silueta, con un contorno y un filo comunes. */
  const unido = (p: string, relleno: string, filo = d) => [[o, 9], [filo, 4.5], [relleno, 0]].map(([k, w]) => p.split('Z').filter(Boolean).map((q) => t(`${q}Z`, k as string, w ? `stroke="${k}" stroke-width="${w}" stroke-linejoin="round"` : '')).join('')).join('');
  const bola = (x: number, y: number, q: number) => `M${n(x - q)} ${n(y)}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0Z`;
  const hilo = (p: string, col: string, w = 2.5) => `<path d="${p}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const caracol = (x: number, y: number, q: number, col: string, s = 1, w = 2.5) => hilo(Array.from({ length: 22 }, (_, i) => `${i ? 'L' : 'M'}${n(x + Math.cos(i * .42 * s) * q * (1 - i / 24))} ${n(y + Math.sin(i * .42 * s) * q * (1 - i / 24))}`).join(''), col, w);
  /** Voluta: cola afilada que sigue el aro y termina en una cabeza de nube. */
  const voluta = (R: number, g1: number, g2: number, w: number, relleno: string, sombra: string) => { const k = 16, sentido = Math.sign(g2 - g1), pts = (l: number) => Array.from({ length: k + 1 }, (_, i) => P(R + l * w * (i / k) ** .8, g1 + ((g2 - g1) * i) / k)), [x, y] = P(R, g2).split(' ').map(Number), bolas = [[0, 0, 1.25], [1.1, .5, .9], [1.15, -.6, .85], [.1, 1.05, .85], [.1, -1.05, .8]].map(([u, v, q]) => { const a = rad(g2), tx = -Math.sin(a) * sentido, ty = Math.cos(a) * sentido; return [x + tx * u * w + Math.cos(a) * v * w, y + ty * u * w + Math.sin(a) * v * w, n(q * w)]; });
    return unido(poli(...pts(1), ...pts(-1).reverse()) + bolas.map(([p, q, l]) => bola(p, q, l)).join(''), relleno) + t(poli(...pts(-.15), ...pts(-.95).reverse()), sombra) + caracol(bolas[1][0], bolas[1][1], w * .62, e) + caracol(bolas[2][0], bolas[2][1], w * .55, e, -1); };
  /** Olas de lomos redondos con surcos, para la parte baja del aro. */
  const ola = (g: number, q: number, luz: string, sombra: string, R = 150) => en(R, g, 0, adorno(`M${-q} ${q * .5}A${q} ${q} 0 0 1 ${q} ${q * .5}Z`, luz) + t(`M0 ${n(-q * .5)}A${q} ${q} 0 0 1 ${q} ${q * .5}H${q * .3}Z`, sombra) + [.72, .46].map((k) => hilo(`M${n(-q * k)} ${q * .5}A${n(q * k)} ${n(q * k)} 0 0 1 ${n(q * k)} ${q * .5}`, d, 2)).join(''));
  const cresta = (g: number, s: number, esc: number) => en(148, g, 0, `<g transform="scale(${s * esc} ${esc})">${unido('M-26 34C-34 2-22-34 8-36 28-36 34-16 20-8 10-4 4-14 10-20-6-18-8 4 2 34Z' + bola(-26, -4, 9) + bola(-20, -24, 9) + bola(0, -36, 9) + bola(18, -30, 8), b)}${t('M-14 34C-22 4-10-22 6-27-6-10-6 12 2 34Z', c)}${caracol(16, -19, 9, e)}</g>`);
  const nubeRoja = (esc = 1, luz = e, sombra = d) => `<g transform="scale(${esc})">${unido(bola(0, -10, 17) + bola(-20, -2, 13) + bola(20, -2, 13) + bola(-34, 9, 9) + bola(34, 9, 9) + 'M-38 16H38L30 4H-30Z', luz)}${t('M-40 15C-28 8-16 14 0 10 16 14 28 8 40 15Z', sombra)}${caracol(-9, -5, 8, o, 1, 2.6)}${caracol(9, -5, 8, o, -1, 2.6)}</g>`;
  // El aro es el mismo en todos los marcos
  const aro = `<circle r="136" fill="none" stroke="${o}" stroke-width="29"/><circle r="136" fill="none" stroke="${b}" stroke-width="22"/>`
    + t(sector(125, 147, 45, 225), a) + t(sector(136, 147, -50, 45), c) + t(sector(136, 147, -64, -54), c) + t(sector(136, 147, -72, -68), c) + t(sector(136, 147, 45, 200), b)
    + `<circle r="125" fill="none" stroke="${d}" stroke-width="4"/><circle r="122" fill="none" stroke="${o}" stroke-width="2"/>`;
  const placa = (g1: number, g2: number, r2 = 162) => adorno(sector(144, r2, g1, g2), b) + t(sector(144, 151, g1, g2), a) + t(sector(r2 - 5, r2, g1, (g1 + g2) / 2), c);

  switch (marco) {
    case 1: return placa(62, 112) + placa(242, 292) + placa(-28, 8, 158) + aro
      + varios(24, (g) => t(poli(P(130, g), P(136, g + 1.6), P(142, g), P(136, g - 1.6)), d))
      + en(144, 225, 0, varios(6, (g) => { const [x, y] = P(27, g).split(' '); return `<g transform="translate(${x} ${y})">${cristal(17)}</g>`; }, 30) + estrella(4, 30, 9, c, b))
      + en(140, 45, 0, `<circle r="37" fill="${b}" stroke="${o}" stroke-width="10"/><circle r="37" fill="${a}" stroke="${d}" stroke-width="3.5"/>` + `<g transform="rotate(45)">${estrella(4, 30, 10, c, b)}</g>` + estrella(4, 48, 12)
        + `<g class="aguja"><path d="M0-34 7 0 0 34-7 0Z" fill="${b}" stroke="${o}" stroke-width="3"/><path d="M0-34 7 0H-7Z" fill="${c}"/><circle r="6" fill="${d}" stroke="${o}" stroke-width="3"/></g>`)
      + chispa(166, 318, 17) + chispa(168, 135, 17) + chispa(172, 25, 9) + chispa(172, 262, 9);
    case 2: return varios(8, (g, i) => en(143, g, g, i % 2 ? adorno('M-20 6-9-14 0-34 9-14 20 6Z', c) + t('M0-34 9-14 20 6H0Z', b) : adorno('M-17 8-8-14 0-44 8-14 17 8Z', c) + t('M0-44 8-14 17 8H0Z', b)))
      + varios(16, (g) => en(145, g, g, adorno('M-8 5 0-19 8 5Z', c, d, 2) + t('M0-19 8 5H0Z', b)), 11.25)
      + varios(32, (g, i) => (i % 4 === 0 ? '' : punto(172, g, i % 4 === 2 ? 2.4 : 3.4)), 0) + aro
      + varios(8, (g, i) => en(136, g, g, i % 2 ? gema(11, 7, e, d) : gema(19, 10, e, d)))
      + varios(16, (g) => en(136, g, g, t('M0-6 4 0 0 6-4 0Z', d)), 11.25);
    case 3: { const raya = (x: number, y: number, l: number, w: number) => `<path d="M${x} ${y}l${l} ${-l}" stroke="${o}" stroke-width="${w + 7}" stroke-linecap="square"/><path d="M${x} ${y}l${l} ${-l}" stroke="${d}" stroke-width="${w}" stroke-linecap="square"/>`;
      const trama = Array.from({ length: 11 }, (_, i) => Array.from({ length: 5 }, (_, k) => punto(156 + k * 7.5, 52 + i * 5.6 + (k % 2) * 2.8, 3 - k * .5, d))).flat().join('');
      const signo = (p: string) => `<path d="${p}" fill="none" stroke="${o}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${d}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${b}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
      const luz = (p: string) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" transform="translate(-3 -2)"/>`;
      return trama + raya(66, -112, 46, 9) + raya(92, -112, 58, 3) + raya(-150, 118, 34, 9) + raya(-158, 146, 46, 3) + raya(-122, 150, 20, 5)
        + aro + varios(20, (g, i) => t(sector(130, 142, g + 2, g + 15), i % 2 ? e : o, `stroke="${o}" stroke-width="2"`))
        + `<g class="salta">${en(148, 318, -14, signo('M-32-34V4M-32 31V31.5') + luz('M-32-34V2') + signo('M-4-26C-2-46 32-44 30-20 28-4 12-6 12 10M12 34V34.5') + luz('M-3-27C0-43 28-41 28-22'))}</g>`
        + en(144, 134, 14, adorno('M0-46C5-14 14-6 50-2 15 8 9 14 4 44-4 14-12 8-46 4-12-4-5-14 0-46Z', b) + t('M0-46C5-14 14-6 50-2L0 0ZM4 44C-4 14-12 8-46 4L0 0Z', c))
        + chispa(170, 222, 11) + chispa(172, 20, 11) + chispa(171, 255, 8) + en(172, 285, 20, adorno('M0-10 9 7-9 7Z', c, d, 2)) + en(172, 196, -20, adorno('M0-8 8 6-8 6Z', c, d, 2)); }
    case 4: { const diente = (g: number, l: number, w: number, curva = 0) => en(131, g, g + 180, adorno(`M${-w}-9C${-w - 2} ${-l * .5} ${-w * .5 + curva} ${-l * .8} ${curva}${n(-l)} ${w * .6 + curva} ${n(-l * .75)} ${w + 2} ${n(-l * .5)} ${w}-9Q0-2${-w}-9Z`, e, e, 1) + t(`M${curva}${n(-l)}C${w * .6 + curva} ${n(-l * .75)} ${w + 2} ${n(-l * .5)} ${w}-9L${w * .25}-7Q${w * .4} ${n(-l * .55)} ${curva}${n(-l)}Z`, d));
      const encia = (g1: number, g2: number, k: number) => { const paso = (g2 - g1) / k; let p = `M${P(151, g1)}`; for (let i = 0; i < k; i++) p += `Q${P(172, g1 + (i + .5) * paso)} ${P(151, g1 + (i + 1) * paso)}`; return adorno(`${p}A151 151 0 0 0 ${P(151, g1)}Z`, b); };
      const pua = (g: number, l: number) => en(148, g, g, adorno(`M-10 5 0 ${-l} 10 5Z`, c) + t(`M0 ${-l} 10 5H0Z`, a));
      return encia(-58, 58, 6) + encia(128, 232, 6) + [72, 90, 108, 252, 270, 288].map((g) => pua(g, g % 90 ? 18 : 30)).join('') + aro
        + [[-49, 24, 7], [49, 24, 7], [-9, 31, 10], [9, 31, 10], [-24, 33, 9], [24, 33, 9]].map(([g, l, w]) => diente(g, l, w)).join('') + diente(-37, 62, 10, 5) + diente(37, 62, 10, -5)
        + [[222, 20, 6], [138, 20, 6], [174, 23, 7], [186, 23, 7], [163, 25, 7], [197, 25, 7]].map(([g, l, w]) => diente(g, l, w)).join('') + diente(209, 50, 9, -4) + diente(151, 50, 9, 4)
        + chispa(168, 60, 11) + chispa(168, 300, 11); }
    case 5: return adorno(sector(146, 174, 60, 128), a) + adorno(sector(146, 174, 240, 308), a) + adorno(sector(146, 166, 10, 82), c) + t(sector(146, 154, 10, 82), b) + adorno(sector(146, 166, 190, 262), c) + t(sector(146, 154, 190, 262), b)
      + adorno(sector(146, 162, -48, -8), c) + t(sector(146, 153, -48, -8), b) + aro
      + [100, 106, 112, 280, 286, 292].map((g) => punto(161, g, 3)).join('') + [66, 72, 78, 246, 252, 258].map((g) => en(136, g, g, t('M0-7 4 0 0 7-4 0Z', d))).join('')
      + en(142, 44, 12, estrella(8, 46, 24, c, b) + `<g transform="rotate(22.5)">${estrella(4, 25, 9)}</g>`)
      + en(143, 224, 0, adorno('M-30 14-38 50-22 42-12 52-8 16ZM30 14 38 50 22 42 12 52 8 16Z', b) + adorno('M-40-20Q-20-32 0-20 20-32 40-20L46 20Q22 8 0 20-22 8-46 20Z', e) + t('M0-20Q20-32 40-20L46 20Q22 8 0 20Z', d) + estrella(8, 27, 13, c, b))
      + en(146, 262, 0, estrella(8, 17, 9)) + chispa(173, 20, 11) + chispa(172, 330, 9) + en(146, 128, 0, estrella(8, 15, 8));
    case 6: { const onda = (g: number) => en(143, g, g, adorno('M-27-13H27C27 12 14 24 0 24S-27 12-27-13Z', b) + t('M-27-13H-12C-14 6-8 20 0 24-14 24-27 12-27-13ZM12-13H27C27 12 14 24 0 24 9 18 14 6 12-13Z', a) + t('M-7-13H1C0 4 0 14 0 24-5 12-8 2-7-13Z', c) + `<path d="M-25-2C-19 12-10 17 0 17S19 12 25-2" fill="none" stroke="${d}" stroke-width="3.5"/>`);
      const borla = `<path d="M0-12V4" stroke="${o}" stroke-width="8"/><path d="M0-12V4" stroke="${d}" stroke-width="4"/>` + adorno('M-7 6H7L12 36H-12Z', d, d, 1) + t('M0 6H7L12 36H3Z', c) + `<circle cy="4" r="8" fill="${e}" stroke="${o}" stroke-width="3.5"/>`;
      const paño = (s: number) => `<g transform="scale(${s} 1)">${adorno('M118-96C166-92 176-40 170 0 178 44 166 92 138 116 146 72 138 40 142 4 146-34 140-66 118-96Z', b)}${t('M118-96C158-78 160-34 156 2 158 42 156 82 138 116 146 72 138 40 142 4 146-34 140-66 118-96Z', a)}${t('M140-86C166-70 170-30 165 0 172 36 164 76 152 98 164 60 158 34 159 2 162-34 158-64 140-86Z', c)}${adorno('M136-6H174V9H136Z', d, e, 2)}</g>`;
      return paño(1) + paño(-1) + aro + [-62, 62, -37, 37, -12.4, 12.4].map(onda).join('') + [-49.5, 49.5, -24.7, 24.7].map((g) => en(154, g, 0, estrella(4, 13, 5))).join('')
        + en(154, 0, 0, adorno('M0 0C-14-24-40-26-42-10S-18 12 0 0ZM0 0C14-24 40-26 42-10S18 12 0 0Z', c) + t('M0 0C-12-8-24-10-32-8-26 4-14 6 0 0ZM0 0C12-8 24-10 32-8 26 4 14 6 0 0Z', a) + `<circle r="9" fill="${d}" stroke="${o}" stroke-width="4"/>`)
        + `<g transform="translate(-156 6)">${borla}</g><g transform="translate(156 6)">${borla}</g>` + chispa(150, 134, 12) + chispa(150, 226, 12); }
    case 7: { const nube = (esp = 1) => `<g transform="scale(${esp} 1)">${adorno('M-52 22C-70 20-68-4-50-4-52-24-26-32-16-18-8-40 26-38 26-14 40-24 58-10 50 2 66 4 64 22 50 22Z', e)}${t('M-52 22C-60 21-64 15-62 8-50 16-36 12-32 4-22 14-4 14 4 4 14 14 32 14 38 4 44 10 52 10 58 8 61 16 58 22 50 22Z', c)}<path d="M-40-2C-40-14-28-18-20-10M-6-12C-2-26 14-26 18-16" fill="none" stroke="${d}" stroke-width="3.5" stroke-linecap="round"/></g>`;
      return varios(12, (g) => en(152, g, g, adorno('M-7 6 0-14 7 6Z', c, d, 2)), 15) + aro + varios(24, (g, i) => punto(136, g, i % 2 ? 2 : 3.4, i % 2 ? d : e))
        + `<g class="flota">${en(148, 236, 0, nube(), .92)}</g><g class="flota lento">${en(148, 60, 0, nube(-1), .74)}</g><g class="flota lento">${en(150, 125, 0, nube(), .62)}</g>`
        + en(146, 322, -20, adorno('M14-32A35 35 0 1 0 14 32A32 32 0 0 1 14-32Z', e, d) + t('M14-32A32 32 0 0 0 14 32C-34 27-34-27 14-32Z', d) + `<g transform="translate(14 0)">${estrella(4, 17, 6, e, d, d, 'brilla')}</g>`)
        + chispa(170, 22, 14) + chispa(172, 285, 10) + chispa(170, 92, 12) + chispa(172, 0, 8); }
    case 8: { const lima = `<circle r="27" fill="#4f9a33" stroke="${o}" stroke-width="8"/><circle r="27" fill="#6fbf3f" stroke="${d}" stroke-width="2.5"/><circle r="22" fill="#f4fbd0"/>` + varios(8, (g) => t(poli(P(3, g + 22), P(18, g + 6), P(20, g + 22), P(18, g + 39)), g < 180 ? '#9bd65a' : '#b9e676'));
      const hoja = (esc: number) => `<g transform="scale(${esc})">${adorno('M0 12C-14 8-18-4-9-8-12-20 0-28 0-28S12-20 9-8C18-4 14 8 0 12Z', '#5cb347')}${t('M0-28S12-20 9-8C18-4 14 8 0 12Z', '#38832f')}</g>`;
      const chile = adorno('M-30-8C-22 18 8 26 36 8 14 12-6 4-12-14Z', '#e2352f') + t('M-26 0C-16 18 10 22 36 8 14 16-10 14-22-4Z', '#9f1622') + adorno('M-32-6C-30-18-18-22-10-14-16-8-24-6-32-6Z', '#5cb347', d, 2) + `<path d="M-24-17Q-28-26-37-26" fill="none" stroke="${o}" stroke-width="9" stroke-linecap="round"/><path d="M-24-17Q-28-26-37-26" fill="none" stroke="#5cb347" stroke-width="4.5" stroke-linecap="round"/>`;
      const taco = '<g transform="translate(0 -11)">' + adorno('M-50 12C-56-2-44-8-42-14-36-28-24-24-20-34-10-44 0-34 6-38 20-44 26-30 32-26 46-22 46-8 52 2 58 12 48 20 48 20Z', '#5cb347') + t('M-36-8-26-26-12-20-20-4ZM4-34 20-32 18-18 4-20Z', '#e2352f') + t('M-14-30-4-32 2-16-12-14ZM28-22 40-14 38 0 24-8Z', e) + '</g>'
        + adorno('M-56 26C-54-12-30-28 0-28S54-12 56 26C56 34 48 34 42 34H-42C-48 34-56 34-56 26Z', '#f6bd4e', e) + t('M-56 26C-56 34-48 34-42 34H42C48 34 56 34 56 26 56 14 54 4 48-6 46 14 30 22 0 22S-44 24-56 26Z', '#d98a24') + [[-30, 4], [-12, -14], [6, 6], [26, -6], [-8, 14], [34, 12]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3" fill="#b96a16"/>`).join('');
      return [285, 305, 12, 68, 90, 112].map((g, i) => en(151, g, g, hoja(i % 2 ? .8 : .95))).join('') + aro + varios(16, (g, i) => en(136, g, g, i % 2 ? t('M0-7 7 6-7 6Z', d) : `<circle r="3" fill="${e}"/>`))
        + en(142, 40, 0, lima) + en(146, 332, 8, chile) + en(142, 224, -12, `<g class="salta">${taco}</g>`) + chispa(168, 256, 11) + chispa(166, 130, 14) + chispa(174, 60, 8) + chispa(172, 8, 8); }
    case 9: return voluta(158, -8, -66, 11, c, b) + voluta(158, 172, 114, 11, c, b) + voluta(164, 40, 92, 10, e, d) + voluta(164, 220, 272, 10, e, d) + aro
      + voluta(141, 12, 58, 13, b, a) + voluta(141, 192, 238, 13, b, a) + voluta(134, -62, -22, 10, c, b) + voluta(134, 118, 158, 10, c, b) + [100, 280].map((g) => en(136, g, g, gema(15, 9, e, d))).join('') + chispa(170, 18, 12) + chispa(170, 198, 12) + chispa(172, 335, 8) + chispa(172, 155, 8);
    case 10: { const reja = (w: number, col: string) => hilo('M-84-88V84M84-88V84M-84-84H84M-66-104V-66H-84M66-104V-66H84M-122 0H-84M84 0H122M-104-62H-84M84-62H104M-104 58H-84M84 58H104M0-122V-84M-50-112V-84M50-112V-84M-98-74V74M98-74V74M-72-98H72', col, w);
      return reja(7, o) + reja(3, d) + aro + varios(24, (g, i) => (i > 7 && i < 17 ? '' : punto(136, g, 3, i % 2 ? d : e))) + [[0, 160], [-66, 158], [66, 158]].map(([g]) => en(148, g, g, gema(14, 9, e, d))).join('')
        + cresta(238, 1, .95) + cresta(122, -1, .95) + ola(180, 40, c, b, 118) + ola(212, 38, b, a, 132) + ola(148, 38, b, a, 132) + ola(196, 32, c, b, 152) + ola(164, 32, c, b, 152)
        + `<g class="flota">${en(150, 180, 0, nubeRoja(1.05))}</g><g class="flota lento">${en(154, 217, 0, nubeRoja(.86))}</g><g class="flota lento">${en(154, 143, 0, nubeRoja(.86))}</g>` + chispa(168, 300, 11) + chispa(168, 60, 11); }
    case 11: { const franja = (g1: number, g2: number, luz: string, sombra: string) => { const k = Math.round((g2 - g1) / 14), bs = Array.from({ length: k + 1 }, (_, i) => { const [x, y] = P(140, g1 + ((g2 - g1) * i) / k).split(' ').map(Number); return bola(x, y, [18, 13, 21, 15][i % 4]); }).join(''); return unido(bs + sector(132, 158, g1, g2), luz) + t(sector(143, 157, g1, g2), sombra) + Array.from({ length: k + 1 }, (_, i) => { const [x, y] = P(132, g1 + ((g2 - g1) * i) / k).split(' ').map(Number); return i % 2 ? '' : caracol(x, y, 10, e, i % 4 ? 1 : -1); }).join(''); };
      return aro + franja(20, 92, c, b) + franja(-52, 2, e, d) + franja(-104, -66, b, a) + `<circle r="161" fill="none" stroke="${o}" stroke-width="10"/><circle r="161" fill="none" stroke="${d}" stroke-width="4.5"/>`
        + cresta(236, 1, .9) + cresta(124, -1, .9) + ola(206, 36, b, a, 138) + ola(154, 36, b, a, 138) + ola(180, 44, c, b, 144) + ola(222, 24, c, b, 158) + ola(138, 24, c, b, 158) + `<g class="flota">${en(126, 180, 0, nubeRoja(.92))}</g>` + chispa(172, 316, 13) + chispa(172, 48, 11) + chispa(172, 100, 8) + chispa(172, 256, 8); }
    case 12: { const v = '#3f9a5a', vo = '#1c6440', tq = '#4cc9b4', to = '#1b8a86', oh = '#f2a93b';
      const hojita = (esc: number, s = 1) => `<g transform="scale(${s * esc} ${esc})">${adorno('M0 10C-16 2-14-20 4-34 18-20 16 0 0 10Z', v)}${t('M4-34C18-20 16 0 0 10 4-6 6-18 4-34Z', vo)}</g>`;
      const flor = adorno('M0 14C-16 8-16-10-12-22L-5-12 0-26 5-12 12-22C16-10 16 8 0 14Z', e, d, 2.5) + t('M0 14C16 8 16-10 12-22L5-12 0-26Z', c) + `<circle cy="2" r="4" fill="${d}"/>`;
      const nota = (doble: boolean) => (doble ? `<path d="M-7 8V-13L10-17V4" fill="none" stroke="${o}" stroke-width="3.5"/><path d="M-7-13 10-17V-11L-7-7Z" fill="${o}"/><ellipse cx="6.500" cy="5" rx="5.500" ry="4" fill="${oh}" stroke="${o}" stroke-width="2"/>` : `<path d="M4 7V-15Q12-12 11-4" fill="none" stroke="${o}" stroke-width="3.5"/>`) + `<ellipse cx="${doble ? -11 : 0}" cy="9" rx="5.500" ry="4" fill="${oh}" stroke="${o}" stroke-width="2"/>`;
      const clave = (w: number, col: string) => hilo('M2 22C-8 24-10 14-3 14M2 22C10 18 2-22 4-30 8-42 16-30 6-18-6-6-14 0-10 9-4 18 14 14 11 4 7-5-6-2-3 6', col, w);
      const copa = (esc: number) => `<g transform="scale(${esc})">${unido(bola(0, -12, 20) + bola(-22, 0, 15) + bola(22, 0, 15) + bola(-8, 5, 14) + bola(10, 6, 14), tq)}${t('M-36 6C-24 12-14 4-4 14 8 8 20 14 36 5 34 18 20 20 10 20H-10C-22 20-34 18-36 6Z', to)}${hilo('M-20-6Q-14-16-4-16M10-18Q20-16 24-6', e, 2.5)}</g>`;
      return [70, 84, 98, 112, 126, 140].map((g, i) => en(150, g, g + (i % 2 ? 50 : 20), hojita(i % 2 ? .75 : .95, i % 2 ? 1 : -1))).join('') + aro
        + adorno(sector(130, 164, -62, 34), e) + [136, 141.5, 147, 152.5, 158].map((q) => hilo(`M${P(q, -60)}A${q} ${q} 0 0 1 ${P(q, 32)}`, b, 1.3)).join('') + adorno(poli(P(130, 34), P(164, 34), P(158, 48), P(146, 43), P(134, 50)), c)
        + en(147, -24, -24, nota(true)) + en(147, 0, 0, nota(false)) + en(147, 20, 20, nota(true)) + en(147, -52, 0, `<circle r="24" fill="${e}" stroke="${o}" stroke-width="9"/><circle r="24" fill="${e}" stroke="${d}" stroke-width="3"/>` + clave(8, d) + clave(4, vo))
        + en(146, 236, 0, adorno('M-13 44C-4 16-10 0-12-22H8C6 0 8 14 22 40Z', '#7a4a26') + t('M0 42C4 16 0 0 0-22H8C6 0 8 14 22 40Z', '#4f2d14')) + en(158, 247, 0, copa(.86)) + en(150, 220, 0, copa(.72)) + en(146, 204, 0, copa(.5))
        + en(146, 176, 176, hojita(.8)) + en(146, 156, 100, hojita(.8, -1)) + en(150, 132, 40, flor) + en(152, 92, 20, `<g transform="scale(.8)">${flor}</g>`) + chispa(172, 60, 11) + chispa(172, 285, 9) + chispa(170, 112, 8); }
    case 13: { const cinco = (tam: number, clase = '') => estrella(5, tam, tam * .45, e, d, d, clase);
      const cinta = (R: number, w: number, g1: number, g2: number, luz: string, sombra: string, fase: number, amp = 11) => { const k = Math.round(Math.abs(g2 - g1) / 4), q = (l: number) => Array.from({ length: k + 1 }, (_, i) => P(R + Math.sin(i * .36 + fase) * amp + l, g1 + ((g2 - g1) * i) / k)); return adorno(poli(...q(w), ...q(-w).reverse()), luz) + t(poli(...q(-w * .1), ...q(-w * .9).reverse()), sombra) + hilo('M' + q(w * .55).join('L'), e, 1.6); };
      return cinta(160, 8, -20, 118, e, d, .4) + cinta(160, 8, 172, 290, e, d, 2) + aro + cinta(142, 7, 4, 152, c, b, 1.2) + cinta(142, 7, 178, 300, b, a, 3.4)
        + [[24, 11], [62, 22], [88, 11], [112, 15], [128, 20], [150, 11], [172, 17], [262, 14]].map(([g, l]) => en(g % 4 ? 150 : 156, g, g, cinco(l))).join('') + en(144, 218, -12, cinco(40, 'brilla'))
        + `<g class="salta">${en(146, 318, -24, adorno('M-60 24C-58 12-34 8 0 8S58 12 60 24 34 40 0 40-60 36-60 24Z', a) + t('M-60 24C-58 12-34 8 0 8 24 8 40 10 50 14 30 18 10 18-10 19-34 20-52 22-60 24Z', b) + adorno('M-32 22C-36 4-40-26-38-42-20-50 20-50 38-42 40-26 36 4 32 22 18 30-18 30-32 22Z', a) + t('M10-47.500C22-47 32-45 38-42 40-26 36 4 32 22 26 25 18 27 10 28Z', o) + t('M-35 6C-18 14 18 14 35 6L32 22C18 30-18 30-32 22Z', c) + t('M10 11.500C20 11 28 9 35 6L32 22C26 25 18 27 10 28Z', b) + `<ellipse cy="-42" rx="37" ry="7" fill="${b}" stroke="${d}" stroke-width="2.5"/>` + Array.from({ length: 11 }, (_, i) => `<circle cx="${-35 + i * 7}" cy="${n(24 + 8 * Math.sin((i / 10) * Math.PI))}" r="4" fill="${e}" stroke="${o}" stroke-width="1.500"/>`).join('') + `<g transform="translate(-16 2) rotate(20)">${estrella(6, 15, 6)}</g>`)}</g>` + chispa(172, 42, 9) + chispa(172, 196, 9) + chispa(173, 280, 9); }
    default: return aro + varios(4, (g) => en(136, g, g, gema(15, 9, e, d)), 45);
  }
}
