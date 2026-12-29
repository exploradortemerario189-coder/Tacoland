import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { estadoDe } from '@/lib/estado';
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req);
  const genero = b.genero === 'hombre' || b.genero === 'mujer' ? b.genero : null;
  if (!genero) {
    const [ya] = await bd()`select 1 from tacoland.asignacion_identidad where participante_id = ${id}`;
    if (!ya) throw new Aviso('FALTA_GENERO');
  }
  await bd()`select tacoland.asignar_identidad(${id}, ${genero}::text)`;
  return json(await estadoDe(id));
});
