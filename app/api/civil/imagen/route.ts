import { bd } from '@/lib/bd';
import { adminSesion, Aviso, idSesion, ruta } from '@/lib/http';
import { imagenDeIdentidad } from '@/lib/perfil';
import { dibujarBanner, MARCOS_T } from '@/lib/tarjetas';
export const dynamic = 'force-dynamic';

/** Máscaras, marcos y fondos de las tarjetas, solo para quien ya ingresó (o para la administración). */
export const GET = ruta(async (req) => {
  await idSesion().catch(() => adminSesion());
  const q = req.nextUrl.searchParams, guarda = { 'Cache-Control': 'private, max-age=604800, immutable' };
  if (q.has('marco')) {
    const m = Number(q.get('marco')), a = `#${q.get('a')}`, b = `#${q.get('b')}`;
    if (!MARCOS_T[m] || ![a, b].every((x) => /^#[0-9a-f]{6}$/.test(x))) throw new Aviso('INVALIDO', 404, 'No existe.');
    return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-420 -210 840 420" width="840" height="420">${dibujarBanner(m, a, b)}</svg>`, { headers: { 'Content-Type': 'image/svg+xml', ...guarda } });
  }
  if (q.has('fondo')) {
    const [f] = await bd()`select datos, mime from tacoland.fondos_tarjeta where id = ${Number(q.get('fondo')) | 0}`;
    if (!f) throw new Aviso('INVALIDO', 404, 'No existe.');
    return new Response(new Uint8Array(f.datos), { headers: { 'Content-Type': f.mime, ...guarda } });
  }
  return imagenDeIdentidad(Number(q.get('mascara')) | 0);
});
