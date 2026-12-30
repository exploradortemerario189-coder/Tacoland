import { idSesion, ruta } from '@/lib/http';
import { imagenMascara } from '@/lib/perfil';
export const dynamic = 'force-dynamic';
/** Solo la máscara de quien tiene la sesión. */
export const GET = ruta(async () => imagenMascara(await idSesion()));
