# Dirigir el espectáculo

Entra a tu enlace terminado en `/admin` con el usuario y la contraseña de `.env.local`. El panel se actualiza solo cada 5 segundos.

| Sección | Para qué sirve |
|---|---|
| Resumen | Cifras, avance por bloque y tabla general |
| Participantes | Filtrar por bloque o progreso, desbloquear accesos y aplicar excepciones |
| Piezas | Cartas del PDF, cantidades, textos y función de cada pieza |
| Identidades | Las 47 identidades y a quién se asignó cada una |
| Habitaciones | Quién ocupa cada número |
| Configuración | Abrir o cerrar puertas y etapas, reglas, mensajes y reinicio |
| Historial | Registro de operaciones, imposible de editar |

## Reyes y damas

Solo pueden salirles a **T-O-A-0-1 … T-O-A-0-5**. Entre los cinco se sortean los 2 reyes, las 2 damas y 1 pieza cualquiera. Ellos ven la misma mesa que todos, y nada en su pantalla delata la reserva.

Estos IDs son jugadores: el panel usa una contraseña distinta.

## Identidades por hombre o mujer

Antes de recibir su nombre, cada participante indica si es hombre o mujer. El sorteo usa los nombres de ese grupo más los neutros. En **Identidades** puedes cambiar a quién le puede tocar cada nombre, antes de que se entregue el primero.

## Qué se cierra y cuándo

- Cantidades y modalidad de piezas: con la primera pieza confirmada.
- Nombres del catálogo: con la primera identidad asignada.
- Regla de habitación exclusiva: con la primera habitación confirmada.

Los textos de las piezas y los mensajes se pueden editar siempre.

## Modalidades de piezas

- **Oculta** (inicial): cada quien elige una carta boca abajo.
- **Aleatoria:** hay una sola carta para tocar y el servidor reparte.
- **Preasignada:** defines la pieza de cada ID en **Piezas**.

## Dirigir por actos

En **Configuración** puedes cerrar, por ejemplo, la selección de habitaciones. Quien llegue ahí verá «Entreacto» y avanzará solo cuando la abras.

## Problemas comunes

- **«Demasiados intentos»:** tras 5 errores el ID se bloquea 5 minutos, y más si se repite. Pulsa **Desbloquear** en Participantes.
- **Alguien se equivocó de habitación:** usa **Excepción**. Pide motivo, la palabra AUTORIZO y tu contraseña, y queda en el historial.

## Exportar

**Exportar CSV** descarga los resultados sin PIN y se abre directamente en Excel.

## Perfiles

En **Perfiles** se escriben el nombre real, la edad, la deuda, el dinero disponible y las sanciones de cada participante, y se puede cambiar su fondo. El género, la identidad, la máscara y la pieza salen de lo que cada quien recibió en el recorrido. Cada participante ve solo su perfil, al terminar el recorrido, y ahí puede cambiar su nombre, su edad, su foto y su historia; lo demás solo lo cambia la administración. Reiniciar el espectáculo no borra los perfiles, el dinero ni las sanciones, y la exportación CSV no los incluye.
