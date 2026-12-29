/** Textos que la dirección puede cambiar desde el panel. */
export const MENSAJES = {
  bienvenida_titulo: 'BIENVENIDO A TACOLAND',
  bienvenida_frase: 'El espectáculo está por comenzar.',
  invitacion_titulo: 'HAS SIDO INVITADO A FORMAR PARTE DE TACOLAND.',
  invitacion_texto: '32 participantes. Diferentes piezas. Nuevas identidades. Un mismo espectáculo.\n\nCada decisión marcará tu experiencia dentro del juego.\n\nA partir de este momento, las cosas podrían no ser lo que parecen.',
  escenario_titulo: 'QUE COMIENCE EL ESPECTÁCULO',
  pieza_titulo: 'TU PAPEL EN ESTE ESPECTÁCULO ESTÁ POR REVELARSE.',
  espera: 'El telón sigue abajo. La dirección abrirá esta parte del espectáculo en cualquier momento.',
  cerrado: 'Las puertas de Tacoland están cerradas por ahora.',
  final_cierre: 'EL RESTO DE LA HISTORIA ESTÁ POR ESCRIBIRSE.\nNOS VEMOS EN TACOLAND.',
} as const;
export type Mensajes = Record<keyof typeof MENSAJES, string>;
export const combinar = (m: Partial<Mensajes> | null | undefined): Mensajes => ({ ...MENSAJES, ...(m ?? {}) }) as Mensajes;
