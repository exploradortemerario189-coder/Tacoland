import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { leerFoto, leerHistoria, type Perfil } from '@/lib/perfil';
export const dynamic = 'force-dynamic';

const leer = async (id: number) => {
  const [p] = await bd()`select nombre, edad, historia, (extract(epoch from foto_en) * 1000)::float8 as foto from tacoland.perfiles where participante_id = ${id}`;
  return (p ?? { nombre: null, edad: null, historia: '', foto: null }) as Perfil;
};
export const GET = ruta(async () => json(await leer(await idSesion())));

/** El participante solo puede cambiar su historia y su foto; cualquier otro dato que envíe se ignora. */
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req, 700_000), sql = bd();
  const [c] = await sql`select acceso_habilitado from tacoland.configuracion`;
  if (!c.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);
  const n: Record<string, any> = {};
  if (typeof b.historia === 'string') n.historia = leerHistoria(b.historia);
  if (b.foto === null) Object.assign(n, { foto: null, foto_mime: null, foto_en: null });
  else if (b.foto !== undefined) { const f = leerFoto(b.foto); Object.assign(n, { foto: f.datos, foto_mime: f.mime, foto_en: new Date() }); }
  if (!Object.keys(n).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
  n.actualizado_en = new Date();
  await sql`insert into tacoland.perfiles ${sql({ participante_id: id, ...n })} on conflict (participante_id) do update set ${sql(n)}`;
  return json(await leer(id));
});
