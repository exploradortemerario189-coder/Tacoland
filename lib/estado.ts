import 'server-only';
import { bd } from './bd';
import { combinar, type Mensajes } from './mensajes';

export type Etapa = 'invitacion' | 'escenario' | 'pieza' | 'significado' | 'identidad' | 'habitacion' | 'final';
export type Pieza = { nombre: string; bando: string; lema: string; descripcion: string; rasgos: string[]; funcion: string | null; simbolo: { cuerpo: string; detalle: string }; confirmada_en: string };
export type Estado = {
  codigo: string; bloque: string; etapa: Etapa; finalizado_en: string | null;
  pieza: Pieza | null; identidad: { nombre: string; asignada_en: string; genero: 'hombre' | 'mujer' | null } | null; habitacion: { numero: number; confirmada_en: string } | null;
  abierto: { acceso: boolean; pieza: boolean; identidad: boolean; habitacion: boolean }; propuestas: number; modalidad: 'oculta' | 'aleatoria' | 'preasignada'; mensajes: Mensajes;
};

/** Solo consulta filas del participante de la sesión; el navegador nunca envía de quién quiere los datos. */
export async function estadoDe(id: number): Promise<Estado> {
  const [f] = await bd()`
    select p.codigo, p.bloque, p.etapa, p.finalizado_en,
      case when ap.participante_id is null then null else jsonb_build_object('nombre', t.nombre, 'bando', t.bando, 'lema', t.lema,
        'descripcion', t.descripcion, 'rasgos', t.rasgos, 'funcion', t.funcion, 'simbolo', t.simbolo, 'confirmada_en', ap.confirmada_en) end as pieza,
      case when ai.participante_id is null then null else jsonb_build_object('nombre', i.nombre, 'asignada_en', ai.asignada_en, 'genero', ai.genero) end as identidad,
      case when ah.participante_id is null then null else jsonb_build_object('numero', ah.numero, 'confirmada_en', ah.confirmada_en) end as habitacion,
      jsonb_build_object('acceso', c.acceso_habilitado, 'pieza', c.etapa_piezas, 'identidad', c.etapa_identidades, 'habitacion', c.etapa_habitaciones) as abierto,
      (select count(*)::int from tacoland.propuestas where para = p.id) as propuestas, c.modalidad_piezas as modalidad, c.mensajes
    from tacoland.participantes p cross join tacoland.configuracion c
    left join tacoland.asignacion_pieza ap on ap.participante_id = p.id left join tacoland.tipos_pieza t on t.id = ap.tipo_id
    left join tacoland.asignacion_identidad ai on ai.participante_id = p.id left join tacoland.identidades i on i.id = ai.identidad_id
    left join tacoland.asignacion_habitacion ah on ah.participante_id = p.id
    where p.id = ${id}`;
  return { ...f, mensajes: combinar(f.mensajes) } as Estado;
}
