import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { bd } from './bd';
import { huella } from './cripto.mjs';

export class Aviso extends Error {
  constructor(public codigo: string, public estado = 400, mensaje?: string) { super(mensaje ?? TEXTOS[codigo] ?? 'No se pudo completar.'); }
}
const TEXTOS: Record<string, string> = {
  CREDENCIALES: 'El ID o el PIN no coinciden. Revísalos e inténtalo otra vez.',
  SIN_SESION: 'Tu sesión terminó. Vuelve a ingresar.',
  ACCESO_CERRADO: 'Las puertas de Tacoland están cerradas por ahora.',
  ETAPA_CERRADA: 'Esta parte del espectáculo todavía no se abre.',
  PASO_INVALIDO: 'Ese paso no corresponde a tu momento del espectáculo.',
  CARTA_OCUPADA: 'Alguien acaba de tomar esa carta. Elige otra.',
  CARTA_INVALIDA: 'Esa carta no existe.',
  SIN_PIEZAS: 'No quedan piezas disponibles. Avisa a la organización.',
  SIN_PIEZA_PREVISTA: 'Tu pieza aún no está preparada. Avisa a la organización.',
  SIN_IDENTIDADES: 'No quedan identidades disponibles. Avisa a la organización.',
  FALTA_GENERO: 'Indica si eres hombre o mujer para sortear tu identidad.',
  HABITACION_OCUPADA: 'Alguien acaba de confirmar esa habitación. Elige otra.',
  HABITACION_INVALIDA: 'Esa habitación no existe.',
  ORIGEN: 'Solicitud no permitida.',
  // tienda
  TIENDA_CERRADA: 'La tienda está cerrada por ahora.',
  SIN_TERMINAR: 'Primero termina tu recorrido en la página.',
  UNIDADES_INVALIDAS: 'Elige entre 1 y 64.',
  PRODUCTO_NO_DISPONIBLE: 'Ese producto ya no está a la venta.',
  PRECIO_CAMBIO: 'El precio acaba de cambiar. Revísalo antes de comprar.',
  SIN_EXISTENCIAS: 'No quedan suficientes de ese producto.',
  SANCION_TIENDA: 'Tienes una sanción: por ahora no puedes comprar en la tienda.',
  YA_LO_TIENES: 'Ese ya es tuyo.',
  SIN_DINERO: 'No te alcanza el dinero.',
  // registro civil
  PAGO_INVALIDO: 'Elige cuánto pagas tú, sin pasarte del precio.',
  PERSONA_INVALIDA: 'Esa persona no está disponible.',
  YA_CASADO: 'Ya tienes pareja.',
  PERSONA_CASADA: 'Esa persona ya se casó.',
  YA_TE_PROPUSO: 'Esa persona ya te hizo una propuesta: contéstala aquí mismo.',
  NO_SON_PAREJA: 'Ya no están casados.',
  SIN_PROPUESTA: 'Esa propuesta ya no existe.',
  PROPUESTA_VIEJA: 'El precio cambió después de esta propuesta. Pide que te la envíe otra vez.',
  PAREJA_SIN_DINERO: 'A la otra persona no le alcanza el dinero para su parte.',
  // administración
  CATALOGO_BLOQUEADO: 'El catálogo quedó cerrado al asignarse la primera identidad.',
  INVENTARIO_BLOQUEADO: 'El inventario quedó cerrado al confirmarse la primera pieza.',
  REGLA_BLOQUEADA: 'Esa regla ya no puede cambiar: contradice selecciones confirmadas.',
  PIEZA_RESERVADA: 'Reyes y damas están reservados para T-O-A-0-1 a T-O-A-0-5.',
  FALTA_MOTIVO: 'Escribe el motivo de la excepción (mínimo 5 letras).',
};

type Manejador = (req: NextRequest, ctx: any) => Promise<Response>;
/** sinOrigen: solo para el servidor del juego, que no es un navegador y se identifica con su propia llave. */
export function ruta(fn: Manejador, sinOrigen = false): Manejador {
  return async (req, ctx) => {
    try {
      if (req.method !== 'GET' && !sinOrigen) {
        const origen = req.headers.get('origin');
        const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
        if (!origen || new URL(origen).host !== host) throw new Aviso('ORIGEN', 403);
      }
      const r = await fn(req, ctx);
      if (!r.headers.has('Cache-Control')) r.headers.set('Cache-Control', 'no-store');
      return r;
    } catch (e: any) {
      if (e instanceof Aviso) return NextResponse.json({ error: e.codigo, mensaje: e.message }, { status: e.estado });
      const codigo = e?.code === 'P0001' ? String(e.message) : '';
      if (codigo && TEXTOS[codigo]) return NextResponse.json({ error: codigo, mensaje: TEXTOS[codigo] }, { status: 409 });
      if (e?.code === '23505') return NextResponse.json({ error: 'REPETIDO', mensaje: 'Ese valor ya está en uso.' }, { status: 409 });
      if (e?.code === '23514') return NextResponse.json({ error: 'INVALIDO', mensaje: 'Ese valor no es válido.' }, { status: 400 });
      console.error('[tacoland]', e?.code ?? '', e?.message);
      return NextResponse.json({ error: 'SERVIDOR', mensaje: 'Hubo un contratiempo tras bambalinas. Inténtalo de nuevo.' }, { status: 500 });
    }
  };
}
export async function cuerpo(req: NextRequest, tope = 20_000): Promise<Record<string, any>> {
  const t = await req.text();
  if (t.length > tope) throw new Aviso('INVALIDO', 413, 'Demasiada información.');
  try { const v = JSON.parse(t || '{}'); return v && typeof v === 'object' ? v : {}; } catch { throw new Aviso('INVALIDO', 400, 'Solicitud inválida.'); }
}
export const json = (d: unknown) => NextResponse.json(d);

const segura = process.env.NODE_ENV === 'production';
export const COOKIE = 'tacoland_sesion', COOKIE_ADMIN = 'tacoland_direccion';
export async function ponerCookie(nombre: string, valor: string, segundos: number) {
  (await cookies()).set(nombre, valor, { httpOnly: true, secure: segura, sameSite: 'strict', path: '/', maxAge: segundos });
}
export async function idSesion(): Promise<number> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) throw new Aviso('SIN_SESION', 401);
  const [s] = await bd()`select participante_id from tacoland.sesiones where token_hash = ${huella(t)} and expira_en > now()`;
  if (!s) throw new Aviso('SIN_SESION', 401);
  return s.participante_id;
}
export async function adminSesion(): Promise<{ id: number; usuario: string }> {
  const t = (await cookies()).get(COOKIE_ADMIN)?.value;
  if (!t) throw new Aviso('SIN_SESION', 401);
  const [s] = await bd()`select a.id, a.usuario from tacoland.sesiones_admin s join tacoland.administradores a on a.id = s.admin_id
                         where s.token_hash = ${huella(t)} and s.expira_en > now()`;
  if (!s) throw new Aviso('SIN_SESION', 401);
  return s as any;
}
/** Tope por conexión: holgado, porque los 32 participantes pueden compartir el mismo wifi. */
export function ipDe(req: NextRequest) {
  return huella('ip:' + (req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'));
}
export async function revisarIp(ip: string) {
  const [{ n }] = await bd()`select count(*)::int n from tacoland.fallos_ip where ip_hash = ${ip} and en > now() - interval '15 minutes'`;
  if (n >= 80) throw new Aviso('DEMASIADOS', 429, 'Demasiados intentos desde esta conexión. Espera unos minutos.');
}
export const falloIp = (ip: string) => bd()`insert into tacoland.fallos_ip (ip_hash) values (${ip})`;
