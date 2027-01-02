import { adminSesion, idSesion, ruta } from '@/lib/http';
import { fotoDe } from '@/lib/redes';
export const dynamic = 'force-dynamic';

/** Solo para quien puede ver la publicación. El navegador la guarda poco tiempo, por si la administración la retira. */
export const GET = ruta(async (req) => {
  const q = req.nextUrl.searchParams, yo = q.has('admin') ? (await adminSesion(), 0) : await idSesion();
  return new Response(new Uint8Array(await fotoDe(yo, q.get('id'))), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=600' } });
});
