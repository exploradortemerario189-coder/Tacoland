import { bd } from '@/lib/bd';
import { json, ruta } from '@/lib/http';
import { combinar } from '@/lib/mensajes';
export const dynamic = 'force-dynamic';
export const GET = ruta(async () => {
  const [c] = await bd()`select acceso_habilitado, mensajes from tacoland.configuracion`;
  return json({ version: '4-perfil-completo', acceso: c.acceso_habilitado, mensajes: combinar(c.mensajes) });
});
