# Publicar Tacoland en internet

Necesitas una computadora, unos 30 minutos y dos cuentas: Supabase (base de datos) y Vercel (sitio web). Ambas tienen plan gratuito.

## 1. Instalar Node.js

Descarga la versión LTS desde https://nodejs.org e instálala.

## 2. Crear la base de datos en Supabase

1. Entra a https://supabase.com y pulsa **New project**.
2. Nombre: `tacoland`. Región: **East US (North Virginia)**, que es donde Vercel ejecuta el sitio por defecto.
3. Contraseña de la base: usa solo letras y números, y guárdala.
4. Cuando el proyecto esté listo, pulsa **Connect** y copia la cadena de **Transaction pooler** (termina en `:6543/postgres`).

## 3. Preparar el proyecto

1. Descomprime `tacoland.zip`.
2. Copia el archivo privado `participantes.csv` dentro de la carpeta `private`. No lo abras y guardes en Excel.
3. Abre una terminal dentro de la carpeta `tacoland` y ejecuta:

```
npm install
npm run claves
```

4. Abre el archivo `.env.local` que se acaba de crear. En `DATABASE_URL=` pega la cadena de Supabase y cambia `[YOUR-PASSWORD]` por tu contraseña. Ahí mismo verás tu usuario y contraseña del panel.
5. Instala la base:

```
npm run instalar-bd
```

Debe terminar con «Base de datos lista». Si algo falla, corrige y repite: no duplica nada.

6. Para verla en tu computadora: `npm run dev` y abre http://localhost:3000

## 4. Publicar en Vercel

1. Crea tu cuenta en https://vercel.com
2. En la misma terminal ejecuta `npx vercel` y acepta las opciones sugeridas. Usa un nombre como `tacoland`.
3. En vercel.com abre el proyecto, ve a **Settings > Environment Variables** y agrega, copiando los valores de `.env.local`:
   - `DATABASE_URL`
   - `PIN_PEPPER`
4. Publica:

```
npx vercel --prod
```

5. El enlace que compartirás está en la portada del proyecto, en **Domains**, por ejemplo `https://tacoland.vercel.app`. El panel es ese mismo enlace terminado en `/admin`.

Abre el enlace en una ventana de incógnito antes de compartirlo. Si Vercel pide iniciar sesión, copiaste la dirección de una vista previa: usa la de **Domains**.

## 5. Opcional: rueda instantánea

Sin este paso la rueda se actualiza cada 3 segundos. Para que sea inmediata, copia desde **Settings > API Keys** de Supabase la dirección del proyecto y la clave pública (*publishable* o *anon*, nunca la *secret* ni la *service_role*). Agrégalas en Vercel como `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, y repite `npx vercel --prod`.

## 6. Antes del evento

1. Ensaya con dos o tres IDs desde teléfonos distintos.
2. En el panel, entra a **Configuración > Reiniciar todo el espectáculo**.
3. Revisa que la fecha no caiga después de muchos días sin uso: Supabase puede pausar los proyectos gratuitos inactivos. Se reactivan desde su página.

## Cuidados

- No subas `.env.local` ni `private/participantes.csv` a ningún lado. Ya están excluidos de Git y de Vercel.
- No cambies `PIN_PEPPER` después de instalar: los PIN dejarían de funcionar. Si se pierde, genera otro, actualízalo en Vercel y ejecuta `npm run instalar-bd -- --actualizar-pines --cambiar-clave-admin`.
- Para cambiar la contraseña del panel: edita `ADMIN_CLAVE` y ejecuta `npm run instalar-bd -- --cambiar-clave-admin`.
