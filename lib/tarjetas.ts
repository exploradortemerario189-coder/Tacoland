// Tarjetas del registro civil: banner con marco, colores en degradado, movimiento y efecto. Lo usan la página, la tienda y el panel.
import { dibujarMarco, mezclar, MARCOS, type Paleta } from './marcos';

/** Marcos del banner. «de» es el dibujo de lib/marcos.ts: los de 0 a 27 son los del perfil pasados a rectángulo. El orden no se cambia, porque su número queda guardado. */
const de = (i: number) => ({ nombre: MARCOS[i] as string, de: i });
export const MARCOS_T = [{ nombre: 'Sencillo', de: 101 }, { nombre: 'Doble filo', de: 102 }, { nombre: 'Espíritu', de: 103 }, { nombre: 'Ramas', de: 104 }, { nombre: 'Oriental', de: 105 }, { nombre: 'Encaje', de: 106 }, { nombre: 'Anillos', de: 107 }, { nombre: 'Arrecife', de: 108 },
  ...[21, 18, 22, 23, 24, 25, 26, 27, 7, 8, 15, 16, 17, 19, 20, 5, 6, 10, 11, 13, 4].map(de)];
const luz = (h: string) => [1, 3, 5].reduce((s, i, k) => s + parseInt(h.slice(i, i + 2), 16) * [.299, .587, .114][k], 0);
/** Con dos colores arma la paleta completa; el filo siempre queda más claro que el esmalte para que se vea el detalle. */
export function paleta(c1: string, c2: string): Paleta {
  const [p, q] = luz(c1) <= luz(c2) ? [c1, c2] : [c2, c1], b = luz(p) > 150 ? mezclar(p, '#000000', .3) : p, d = luz(q) < 120 ? mezclar(q, '#ffffff', .45) : q;
  return { nombre: `t${(c1 + c2).replace(/#/g, '')}`, o: mezclar(b, '#000000', .76), a: mezclar(b, '#000000', .4), b, c: mezclar(b, '#ffffff', .36), d, e: mezclar(d, '#ffffff', .74), f: mezclar(d, '#1a0a00', .36) };
}
export const dibujarBanner = (marco: number, c1: string, c2: string) => dibujarMarco((MARCOS_T[marco] ?? MARCOS_T[0]).de, paleta(c1, c2), true);
/** Banners dibujados por la página. El número también es el del archivo public/tarjetas/N.webp; los que sube la administración van del 100 en adelante. */
export const FONDOS_T = ['Degradado', 'Rombos', 'Noche azul', 'Estrellas rojas', 'Nebulosa', 'Lirios y cartas', 'Óleo estelar', 'Noche de oro',
  'Circo', 'Rosas', 'Nubes azules', 'Espirales', 'Naipes', 'Corazón', 'Abanico', 'Peces', 'Estanque', 'Bambú', 'Nubes pastel', 'Nubes rosas', 'Pavo real', 'Mosaico', 'Tapiz', 'Arcos', 'Esmeralda', 'Faroles', 'Luces doradas', 'Dragón', 'Olas doradas', 'Kimono', 'Ajedrez', 'Damasco',
  'Salón del trono', 'Jardín secreto', 'Tormenta', 'Vórtice', 'Eclipse', 'Taller de relojes', 'Dulcería', 'Playa de cocos', 'Noche de cuervos', 'Cueva de gemas'] as const;
/** Igual que en el perfil: el primer marco y los primeros fondos son gratis. De las acciones lo son «Caminata», «Casándose» y no tener ninguna. Los colores, el movimiento y los efectos no se cobran. */
export const GRATIS_T = { tmarco: 1, tfondo: 4, tanim: 2, tjuntos: 2 } as const;
export type Pieza_T = keyof typeof GRATIS_T;
/** Cada parte de la tarjeta que se compra, con su nombre en la tienda. */
export const SE_COMPRA = { marco: 'tmarco', fondo: 'tfondo', animacion: 'tanim', juntos: 'tjuntos' } as const;
export const PRECIO_T = { tmarco: 3000, tfondo: 7000, tanim: 1500, tjuntos: 1500 } as const;
export const MOVIMIENTOS = ['Quieto', 'Corriente', 'Destello', 'Giro', 'Latido', 'Arcoíris'] as const;
export const EFECTOS = ['Ninguno', 'Burbujas', 'Pétalos', 'Estrellas', 'Corazones', 'Nieve', 'Luciérnagas', 'Hojas', 'Plumas', 'Lluvia', 'Confeti', 'Notas', 'Mariposas', 'Peces', 'Fugaces', 'Coronas', 'Rayos', 'Fantasmas', 'Cuervos', 'Gemas', 'Relojes', 'Postres', 'Llamas', 'Naipes', 'Lunas'] as const;
/** Lo que hace el personaje; los dibujos están en lib/personaje.ts, en el mismo orden. */
export const ANIMACIONES = ['Sin personaje', 'Caminata', 'Corriendo', 'Ninja', 'Acrobacias', 'Saludando', 'Lanzando besos', 'Levitando', 'Sentado',
  'Bailando', 'Tocando guitarra', 'Durmiendo', 'En patineta', 'Pescando', 'Truco de magia', 'Malabares', 'Volando con capa', 'Levantando pesas', 'Comiendo tacos', 'Fútbol', 'Minando gemas',
  'Farol de luciérnagas', 'Espíritus', 'Portal', 'Rayos', 'Cuervos', 'Coronación', 'Gran reloj', 'Cactus en flor', 'Danza de fuego', 'Playa de cocos', 'Cocinando waffles', 'Jardín', 'Eclipse', 'Espejismo', 'Noche de lluvia'] as const;
/** Cómo se enseñan en la lista; el número de cada una no cambia porque queda guardado. */
export const ORDEN_ANIM = [1, 3, 7, 8, 2, 5, 4, 6, ...Array.from({ length: 27 }, (_, i) => i + 9), 0];
/** Lo que hacen juntos quienes están casados; los dibujos están en lib/parejas.ts, en el mismo orden. */
export const JUNTOS = ['Cada quien lo suyo', 'Casándose', 'Beso', 'Paseando', 'En una cita', 'Cita en el cine', 'Picnic', 'Bailando vals', 'Paseo en lancha', 'Pidiendo matrimonio', 'Fogata', 'Serenata', 'En la luna', 'Partida de ajedrez'] as const;
export const ORDEN_JUNTOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0];
export const DEGRADADOS: [string, string, string][] = [['Vino y oro', '#8a1a2e', '#e8ab35'], ['Mar y limón', '#134a80', '#dcf963'], ['Hielo', '#1d6fb8', '#a8e6ff'], ['Uva', '#5a1f9c', '#e06ad0'], ['Realeza', '#4a2a9c', '#f0c030'], ['Algodón', '#a8326e', '#ffe0ee'], ['Atardecer', '#b8324e', '#ffb35c'], ['Coral', '#0f6a7a', '#ffb08a'], ['Selva', '#12573c', '#b8e86a'], ['Tinta', '#1c1a22', '#e6e2da'], ['Medianoche', '#10153c', '#8f9cff'], ['Fuego', '#7a1408', '#ff8a1c']];
export type Tarjeta = { fondo: number; marco: number; color1: string; color2: string; movimiento: number; efecto: number; animacion: number; juntos: number };
