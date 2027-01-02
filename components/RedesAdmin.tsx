'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Enviar } from './Direccion';
import { pedir } from './Espectaculo';

const fecha = (d: string) => new Date(d).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' }), APP: Record<string, string> = { fotos: 'Antifaz', textos: 'Rumor' };
export default function RedesAdmin({ enviar }: { enviar: Enviar }) {
  const [d, setD] = useState<any>(null), [malo, setMalo] = useState('');
  const cargar = useCallback(() => pedir<any>('/api/admin/redes').then((x) => { setD(x); setMalo(''); }, (e) => setMalo(e.message)), []);
  useEffect(() => { cargar(); const t = setInterval(() => { if (!document.hidden) cargar(); }, 10000); return () => clearInterval(t); }, [cargar]);
  if (!d) return <p className={malo ? 'mal' : 'nota'}>{malo || 'Cargando…'}</p>;
  const hacer = async (c: object, ok: string) => { await enviar('redes', c, ok); await cargar(); };
  const callar = (x: any) => <button className="btn claro" onClick={() => { if (x.silencio || confirm(`¿Quitarle a ${x.codigo} el permiso de publicar y comentar?`)) hacer({ op: 'silencio', id: x.participante, si: !x.silencio }, x.silencio ? `${x.codigo} ya puede publicar.` : `${x.codigo} ya no puede publicar ni comentar.`); }}>{x.silencio ? 'Dejarle publicar' : 'Quitarle el permiso'}</button>;
  const quien = (x: any) => <><h3>{x.nombre}</h3><p>{x.codigo}{x.prueba && ' (pruebas)'}, {fecha(x.en)}</p></>;
  const ficha = (x: any, pendiente: boolean) => <article className="pz-card red-a" key={x.id}>{x.foto && <a href={`/api/redes/foto?admin&id=${x.id}`} target="_blank" rel="noreferrer"><img src={`/api/redes/foto?admin&id=${x.id}`} alt={`Foto de ${x.nombre}`} loading="lazy" /></a>}
    <div>{quien(x)}<p><b>{APP[x.red]}</b>{x.estado === 'rechazada' && ', no aprobada'}{x.reportes > 0 && `, ${x.reportes} ${x.reportes === 1 ? 'reporte' : 'reportes'}`}</p>{x.texto && <p className="relato">{x.texto}</p>}{x.aviso && <p className="mal">{x.aviso}</p>}</div>
    <div className="fila">{(pendiente || x.estado === 'rechazada') && <button className="btn" onClick={() => hacer({ op: 'aprobar', id: x.id }, 'Ya la ven todos.')}>{x.estado === 'publica' ? 'Está bien' : 'Aprobar'}</button>}{x.estado !== 'rechazada' && <button className="btn claro" onClick={() => hacer({ op: 'rechazar', id: x.id }, 'No aprobada: solo la ve quien la subió.')}>{pendiente ? 'No aprobar' : 'Quitar del muro'}</button>}<button className="btn claro" onClick={() => { if (confirm('¿Borrar esta publicación para siempre?')) hacer({ op: 'borrar', id: x.id }, 'Publicación borrada.'); }}>Borrar</button>{callar(x)}</div></article>;
  return <>{malo && <p className="mal">{malo}</p>}
    <section className="panel"><h2>Ajustes</h2><label className="op"><input type="checkbox" checked={d.revisar_fotos} onChange={(e) => { if (e.target.checked || confirm('Si lo apagas, las fotos salen solas y el filtro automático solo detiene las sexuales. No reconoce sangre ni violencia. ¿Apagarlo?')) hacer({ op: 'ajustes', revisar_fotos: e.target.checked }, 'Guardado.'); }} />Revisar cada foto antes de que salga</label>
      <label className="op"><input type="checkbox" checked={d.abierta} onChange={(e) => hacer({ op: 'ajustes', abierta: e.target.checked }, e.target.checked ? 'Redes abiertas.' : 'Redes cerradas: se puede mirar, pero no publicar.')} />Redes abiertas</label></section>
    <section><h2>Por revisar</h2>{!d.pendientes.length && <p className="nota">No hay nada pendiente.</p>}<div className="red-lista">{d.pendientes.map((x: any) => ficha(x, true))}</div></section>
    <section><h2>Comentarios</h2>{!d.comentarios.length && <p className="nota">Todavía no hay comentarios.</p>}<div className="red-lista">{d.comentarios.map((c: any) => <article className="pz-card red-a" key={c.id}><div>{quien(c)}{(c.reportes > 0 || c.oculto) && <p className="mal">{c.reportes} {c.reportes === 1 ? 'reporte' : 'reportes'}{c.oculto && ', escondido'}</p>}<p className="relato">{c.texto}</p></div><div className="fila">{(c.reportes > 0 || c.oculto) && <button className="btn" onClick={() => hacer({ op: 'comentario_bien', id: c.id }, 'El comentario se queda.')}>Está bien</button>}<button className="btn claro" onClick={() => hacer({ op: 'comentario_borrar', id: c.id }, 'Comentario borrado.')}>Borrar</button>{callar(c)}</div></article>)}</div></section>
    {!!d.silenciados.length && <section><h2>Sin permiso de publicar</h2><div className="red-lista">{d.silenciados.map((x: any) => <article className="pz-card red-a" key={x.participante}><div><h3>{x.nombre ?? 'Sin identidad'}</h3><p>{x.codigo}</p></div><div className="fila">{callar({ ...x, silencio: true })}</div></article>)}</div></section>}
    <section><h2>Lo último publicado</h2>{!d.recientes.length && <p className="nota">Todavía no hay publicaciones.</p>}<div className="red-lista">{d.recientes.map((x: any) => ficha(x, false))}</div></section></>;
}
