import { bd } from '@/lib/bd';
import { Aviso, cuerpo, idSesion, json, ruta } from '@/lib/http';
import { leerDatos, leerDecoracion, leerFoto, leerHistoria, perfilDe, revisarAdornos } from '@/lib/perfil';
export const dynamic = 'force-dynamic';

export const GET = ruta(async () => json(await perfilDe(await idSesion())));

/** El participante solo puede cambiar su nombre, su edad, su historia, su foto y la decoración (fondo, marco y color); cualquier otro dato que envíe se ignora. */
export const POST = ruta(async (req) => {
  const id = await idSesion(), b = await cuerpo(req, 700_000), sql = bd();
  const [c] = await sql`select acceso_habilitado from tacoland.configuracion`;
  if (!c.acceso_habilitado) throw new Aviso('ACCESO_CERRADO', 403);
  const n: Record<string, any> = { ...leerDatos(b), ...leerDecoracion(b) };
  await revisarAdornos(id, n);
  if (typeof b.historia === 'string') n.historia = leerHistoria(b.historia);
  if (b.foto === null) Object.assign(n, { foto: null, foto_mime: null, foto_en: null });
  else if (b.foto !== undefined) { const f = leerFoto(b.foto); Object.assign(n, { foto: f.datos, foto_mime: f.mime, foto_en: new Date() }); }
  if (!Object.keys(n).length) throw new Aviso('INVALIDO', 400, 'Nada que guardar.');
  n.actualizado_en = new Date();
  await sql`insert into tacoland.perfiles ${sql({ participante_id: id, ...n })} on conflict (participante_id) do update set ${sql(n)}`;
  return json(await perfilDe(id));
});
