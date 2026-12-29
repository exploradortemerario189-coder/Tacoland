# Tacoland: el espectáculo

Aplicación web para 32 participantes: ingreso con ID y PIN, pieza, identidad ficticia, habitación y credencial final, con panel de dirección en `/admin`.

**Tecnología:** Next.js 16, React 19, TypeScript y PostgreSQL (Supabase).

| Carpeta | Contenido |
|---|---|
| `app/`, `components/` | Pantallas del espectáculo, panel y rutas del servidor (`app/api`) |
| `lib/` | Conexión, sesiones, cifrado de PIN, textos |
| `supabase/migrations/` | Esquema, funciones transaccionales, RLS y catálogos |
| `scripts/` | Generación de claves e instalación privada de la base |
| `assets/originales/` | Las 12 cartas y el reverso, extraídos del PDF sin recomprimir (1500 × 2100) |
| `assets/cartas/` | Las mismas cartas en WebP, que se guardan en la base |
| `private/` | Aquí va `participantes.csv`. Excluida de Git y de Vercel |

- Para publicarla: [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)
- Para dirigir el evento: [docs/ADMINISTRACION.md](docs/ADMINISTRACION.md)

## Garantías en la base de datos

- Cada confirmación es una transacción con candado: si dos personas eligen lo mismo a la vez, solo una lo obtiene.
- Pieza, identidad y habitación no se pueden modificar ni borrar; un disparador lo impide incluso con acceso directo a las tablas.
- Repetir una solicitud devuelve la asignación existente.
- **Reyes y damas** solo pueden salirles a T-O-A-0-1 … T-O-A-0-5: entre esos cinco se sortean los 2 reyes, las 2 damas y 1 pieza cualquiera. Si alguien toca una carta que no le corresponde, el servidor la intercambia en secreto por otra libre. La lista está en `tacoland.codigos_reservados`.
- Lo que hay bajo las cartas ocultas nunca sale del servidor.
- Los PIN se guardan con scrypt, salt individual y una clave secreta (`PIN_PEPPER`) que no está en la base.
- Las tablas viven en un esquema privado con RLS y sin permisos públicos. El navegador solo puede leer si un número de habitación está libre.

## Pruebas

Con PostgreSQL local, `private/participantes.csv` en su lugar y la base instalada:

```
npm run build
npm start          # en otra ventana
npm run pruebas
```

Las pruebas reinician el evento. Por eso se niegan a correr contra una base remota, salvo con `-- --borrar-datos`.
