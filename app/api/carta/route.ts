import { bd } from '@/lib/bd';
import { Aviso, idSesion, ruta } from '@/lib/http';
export const dynamic = 'force-dynamic';
/** La única carta que un participante puede descargar es la suya, y solo después de confirmarla. */
export const GET = ruta(async () => {
  const id = await idSesion();
  const [c] = await bd()`select i.mime, i.datos from tacoland.asignacion_pieza a join tacoland.imagenes_carta i on i.tipo_id = a.tipo_id where a.participante_id = ${id}`;
  if (!c) throw new Aviso('PASO_INVALIDO', 404);
  return new Response(new Uint8Array(c.datos), { headers: { 'Content-Type': c.mime, 'Cache-Control': 'private, no-cache' } });
});
