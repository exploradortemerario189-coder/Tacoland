import { idSesion, json, ruta } from '@/lib/http';
import { estadoDe } from '@/lib/estado';
export const dynamic = 'force-dynamic';
export const GET = ruta(async () => json(await estadoDe(await idSesion())));
