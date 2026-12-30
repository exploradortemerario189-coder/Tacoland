// Los fondos vivos del perfil, en orden. «tapa» son los botones para cubrir y descubrir la escena; cada fondo lo hace a su manera (components/Tapa.tsx).
export const FONDOS: { nombre: string; largo: string; tapa: [cubrir: string, descubrir: string] }[] = [
  { nombre: 'Rombos', largo: 'Rombos rojos y negros', tapa: ['Cerrar cortinas', 'Abrir cortinas'] },
  { nombre: 'Noche azul', largo: 'Noche azul con azulejos', tapa: ['Cubrir con azulejos', 'Quitar azulejos'] },
  { nombre: 'Estrellas rojas', largo: 'Cielo rojo con estrellas', tapa: ['Cubrir con nubes', 'Despejar nubes'] },
  { nombre: 'Circo', largo: 'Circo con ratones músicos', tapa: ['Bajar la carpa', 'Subir la carpa'] },
  { nombre: 'Rosas', largo: 'Rosas oscuras y telón rojo', tapa: ['Cubrir con rosas', 'Apartar rosas'] },
  { nombre: 'Nubes azules', largo: 'Nubes azules con oro', tapa: ['Cerrar el cielo', 'Abrir el cielo'] },
  { nombre: 'Espirales', largo: 'Espirales naranjas', tapa: ['Girar la espiral', 'Deshacer espiral'] },
  { nombre: 'Naipes', largo: 'Naipes morados y dorados', tapa: ['Repartir naipes', 'Recoger naipes'] },
  { nombre: 'Corazón', largo: 'Corazón con ojo y rombos verdes', tapa: ['Cerrar el corazón', 'Abrir el corazón'] },
  { nombre: 'Abanico', largo: 'Abanico y estrellas colgantes', tapa: ['Desplegar abanico', 'Cerrar abanico'] },
  { nombre: 'Peces', largo: 'Peces que siguen la luz', tapa: ['Llamar a los peces', 'Soltar a los peces'] },
  { nombre: 'Estanque', largo: 'Remolinos de agua y peces dorados', tapa: ['Subir el agua', 'Bajar el agua'] },
  { nombre: 'Bambú', largo: 'Bosque de bambú pintado', tapa: ['Crecer el bambú', 'Apartar el bambú'] },
  { nombre: 'Nubes pastel', largo: 'Nubes crema, rosa y turquesa', tapa: ['Juntar nubes', 'Separar nubes'] },
  { nombre: 'Nubes rosas', largo: 'Nubes rosas con rizos', tapa: ['Hacer remolino', 'Deshacer remolino'] },
];
