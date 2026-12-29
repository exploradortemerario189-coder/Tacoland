import { bd } from '@/lib/bd';
import { idSesion, ruta } from '@/lib/http';
import { respuestaFoto } from '@/lib/perfil';
export const dynamic = 'force-dynamic';
/** Cada quien descarga únicamente su propia foto. */
export const GET = ruta(async () => respuestaFoto((await bd()`select foto, foto_mime from tacoland.perfiles where participante_id = ${await idSesion()}`)[0]));
