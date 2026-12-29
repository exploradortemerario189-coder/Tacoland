import 'server-only';
import { Aviso } from './http';

export type Perfil = { nombre: string | null; edad: number | null; historia: string; foto: number | null };
export const LIMITE_HISTORIA = 2000;

/** Acepta solo JPEG, PNG o WebP reales: se revisa el contenido, no lo que diga el navegador. */
export function leerFoto(v: unknown): { datos: Buffer; mime: string } {
  const m = typeof v === 'string' ? /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(v) : null;
  const datos = m ? Buffer.from(m[1], 'base64') : Buffer.alloc(0);
  const mime = datos.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'image/jpeg'
    : datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png'
    : datos.subarray(0, 4).toString('latin1') === 'RIFF' && datos.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : null;
  if (!mime) throw new Aviso('FOTO', 400, 'Esa imagen no se pudo leer. Prueba con otra foto.');
  if (datos.length > 450_000) throw new Aviso('FOTO', 413, 'La imagen pesa demasiado. Prueba con otra foto.');
  return { datos, mime };
}
export function leerHistoria(v: string) {
  const t = v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
  if (t.length > LIMITE_HISTORIA) throw new Aviso('HISTORIA', 400, `La historia puede tener hasta ${LIMITE_HISTORIA} letras.`);
  return t;
}
export const respuestaFoto = (f: any) => {
  if (!f?.foto) throw new Aviso('SIN_FOTO', 404, 'Sin foto.');
  return new Response(new Uint8Array(f.foto), { headers: { 'Content-Type': f.foto_mime, 'Cache-Control': 'private, no-cache' } });
};
