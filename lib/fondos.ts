// Los fondos vivos del perfil, en orden. «tapa» es lo que cubre la escena: un telón, nubes o espirales.
export const FONDOS: { nombre: string; largo: string; tapa: keyof typeof TAPAS }[] = [
  { nombre: 'Rombos', largo: 'Rombos rojos y negros', tapa: 'telon' },
  { nombre: 'Noche azul', largo: 'Noche azul con azulejos', tapa: 'telon' },
  { nombre: 'Estrellas rojas', largo: 'Cielo rojo con estrellas', tapa: 'nubes' },
  { nombre: 'Circo', largo: 'Circo con ratones músicos', tapa: 'telon' },
  { nombre: 'Rosas', largo: 'Rosas oscuras y telón rojo', tapa: 'telon' },
  { nombre: 'Nubes azules', largo: 'Nubes azules con oro', tapa: 'nubes' },
  { nombre: 'Espirales', largo: 'Espirales naranjas', tapa: 'espirales' },
  { nombre: 'Naipes', largo: 'Naipes morados y dorados', tapa: 'telon' },
  { nombre: 'Corazón', largo: 'Corazón con ojo y rombos verdes', tapa: 'telon' },
  { nombre: 'Abanico', largo: 'Abanico y estrellas colgantes', tapa: 'telon' },
  { nombre: 'Peces', largo: 'Peces que siguen la luz', tapa: 'peces' },
  { nombre: 'Estanque', largo: 'Remolinos de agua y peces dorados', tapa: 'agua' },
  { nombre: 'Bambú', largo: 'Bosque de bambú pintado', tapa: 'bambu' },
  { nombre: 'Nubes pastel', largo: 'Nubes crema, rosa y turquesa', tapa: 'nubes' },
  { nombre: 'Nubes rosas', largo: 'Nubes rosas con rizos', tapa: 'nubes' },
];
export const TAPAS = { telon: ['Cerrar cortinas', 'Abrir cortinas'], nubes: ['Cubrir con nubes', 'Despejar nubes'], espirales: ['Cubrir con espirales', 'Quitar espirales'], peces: ['Cubrir con peces', 'Apartar peces'], agua: ['Cubrir con agua', 'Calmar el agua'], bambu: ['Cubrir con bambú', 'Apartar bambú'] } as const;
