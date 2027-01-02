'use client';
import { FONDOS } from '@/lib/fondos';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { pedir } from './Espectaculo';
import { Tintas } from './Arte';
import Perfil, { prepararFoto } from './Perfil';
import { cuanto, queHace } from '@/lib/sanciones';
import Sanciones from './Sanciones';
import TiendaAdmin from './TiendaAdmin';
import CivilAdmin from './CivilAdmin';
import RedesAdmin from './RedesAdmin';

const hora = (d: string | null) => (d ? new Date(d).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const ETAPAS: Record<string, string> = { invitacion: 'Invitación', escenario: 'Escenario', pieza: 'Eligiendo pieza', significado: 'Pieza revelada', identidad: 'Identidad revelada', habitacion: 'Eligiendo habitación', final: 'Credencial final' };
const TABS = ['Resumen', 'Participantes', 'Perfiles', 'Tienda', 'Registro civil', 'Redes', 'Sanciones', 'Piezas', 'Identidades', 'Habitaciones', 'Configuración', 'Historial'] as const;
export type Enviar = (accion: string, cuerpo: any, ok?: string) => Promise<boolean>;

type Ver = (id: number) => void;
export default function Direccion() {
  const [d, setD] = useState<any>(null), [dentro, setDentro] = useState<boolean | null>(null), [tab, setTab] = useState<(typeof TABS)[number]>('Resumen');
  const [msj, setMsj] = useState<{ t: string; mal?: boolean } | null>(null);
  const cargar = useCallback(async () => {
    try { setD(await pedir('/api/admin/datos')); setDentro(true); } catch (e: any) { if (e.codigo === 'SIN_SESION') { setDentro(false); setD(null); } else setMsj({ t: e.message, mal: true }); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { if (!dentro) return; const t = setInterval(() => { if (!document.hidden) cargar(); }, 5000); return () => clearInterval(t); }, [dentro, cargar]);
  const enviar: Enviar = async (accion, cuerpo, ok = 'Guardado.') => {
    try { await pedir(`/api/admin/${accion}`, cuerpo); setMsj({ t: ok }); await cargar(); return true; } catch (e: any) { setMsj({ t: e.message, mal: true }); if (e.codigo === 'SIN_SESION') setDentro(false); return false; }
  };
  // El panel queda escondido mientras se mira un perfil: así no se pierde lo que estaba a medio escribir ni el lugar de la lista
  const [mirando, setMirando] = useState<any>(null), lugar = useRef(0), abierto = !!mirando;
  useLayoutEffect(() => { scrollTo(0, abierto ? 0 : lugar.current); }, [abierto, mirando?.id]);
  const ver: Ver = async (id) => { if (!mirando) lugar.current = scrollY; try { setMirando({ id, ...(await pedir<any>(`/api/admin/perfil?id=${id}`)) }); setMsj(null); } catch (e: any) { setMirando(null); setMsj({ t: e.message, mal: true }); if (e.codigo === 'SIN_SESION') setDentro(false); } };
  if (dentro === null) return <div className="dir entrada"><p>{msj?.t ?? 'Cargando…'}</p></div>;
  if (!dentro || !d) return <Entrada listo={() => { setMsj(null); cargar(); }} />;
  const lista: number[] = d.participantes.map((p: any) => p.id), i = mirando ? lista.indexOf(mirando.id) : -1;
  return <>{mirando && <><Tintas /><Perfil key={mirando.id} e={mirando.estado} volver={() => setMirando(null)} ver={{ id: mirando.id, perfil: mirando.perfil, anterior: i > 0 ? () => ver(lista[i - 1]) : undefined, siguiente: i < lista.length - 1 ? () => ver(lista[i + 1]) : undefined }} /></>}<div className="dir" style={mirando ? { display: 'none' } : undefined}>
    <header><h1>Dirección de Tacoland</h1><div className="fila"><a className="btn" href="/api/admin/exportar">Exportar CSV</a><button className="btn" onClick={async () => { await enviar('salir', {}); setDentro(false); }}>Salir</button></div></header>
    <nav aria-label="Secciones">{TABS.map((t) => <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => { setTab(t); setMsj(null); }}>{t}{t === 'Redes' && d.redes > 0 && ` (${d.redes})`}</button>)}</nav>
    <main>
      {msj && <p role="status" className={msj.mal ? 'mal' : 'bien'}>{msj.t}</p>}
      {tab === 'Resumen' && <Resumen d={d} />}{tab === 'Participantes' && <Participantes d={d} enviar={enviar} ver={ver} />}{tab === 'Perfiles' && <Perfiles d={d} enviar={enviar} ver={ver} />}{tab === 'Tienda' && <TiendaAdmin d={d} enviar={enviar} />}{tab === 'Registro civil' && <CivilAdmin enviar={enviar} />}{tab === 'Redes' && <RedesAdmin enviar={enviar} />}{tab === 'Sanciones' && <Sanciones d={d} enviar={enviar} />}{tab === 'Piezas' && <Piezas d={d} enviar={enviar} />}{tab === 'Identidades' && <Identidades d={d} enviar={enviar} />}
      {tab === 'Habitaciones' && <Habitaciones d={d} />}{tab === 'Configuración' && <Configuracion d={d} enviar={enviar} />}{tab === 'Historial' && <Historial d={d} />}
    </main></div></>;
}
function Entrada({ listo }: { listo: () => void }) {
  const [u, setU] = useState(''), [k, setK] = useState(''), [err, setErr] = useState('');
  return <div className="dir entrada"><form onSubmit={async (e: FormEvent) => { e.preventDefault(); setErr(''); try { await pedir('/api/admin/ingresar', { usuario: u, clave: k }); listo(); } catch (x: any) { setErr(x.message); } }}>
    <h1>Dirección de Tacoland</h1><label>Usuario<input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" required /></label><label>Contraseña<input type="password" value={k} onChange={(e) => setK(e.target.value)} autoComplete="current-password" required /></label>
    {err && <p role="alert" className="mal">{err}</p>}<button className="btn" style={{ justifyContent: 'center' }}>Entrar al panel</button></form></div>;
}
function Resumen({ d }: { d: any }) {
  const p = d.participantes.filter((x: any) => !x.prueba), n = (f: (x: any) => any) => p.filter(f).length;
  const c: [number, string][] = [[p.length, 'participantes'], [n((x) => x.primer_ingreso), 'han ingresado'], [n((x) => !x.primer_ingreso), 'pendientes de ingresar'], [n((x) => x.pieza), 'piezas confirmadas'], [n((x) => x.identidad), 'identidades asignadas'], [d.identidades.length - n((x) => x.identidad), 'identidades disponibles'], [n((x) => x.habitacion), 'habitaciones elegidas'], [32 - new Set(p.map((x: any) => x.habitacion).filter(Boolean)).size, 'habitaciones disponibles'], [n((x) => x.finalizado_en), 'completaron la experiencia']];
  return <><section className="cifras">{c.map(([v, t]) => <div key={t}><b>{v}</b>{t}</div>)}</section>
    <section><h2>Avance por bloque</h2>{['A', 'B', 'C', 'D'].map((b) => { const x = p.filter((y: any) => y.bloque === b), f = x.filter((y: any) => y.finalizado_en).length; return <div className="barra" key={b}><span>Bloque {b}</span><i><i style={{ width: `${(f / x.length) * 100}%` }} /></i><span>{f} de {x.length} listos</span></div>; })}</section>
    <section><h2>Tabla general</h2><Tabla filas={p} /></section></>;
}
function Tabla({ filas, accion }: { filas: any[]; accion?: (p: any) => React.ReactNode }) {
  return <div className="tabla"><table><thead><tr>{['ID', 'Bloque', 'Identidad ficticia', 'Pieza', 'Habitación', 'Estado', 'Ingreso', 'Finalización', ...(accion ? ['Acciones'] : [])].map((h) => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{filas.map((p) => <tr key={p.id}><td>{p.codigo}{p.prueba && ' (pruebas)'}</td><td>{p.bloque}</td><td>{p.identidad ?? '—'}</td><td>{p.pieza ? `${p.pieza} (${p.bando})` : '—'}</td><td>{p.habitacion ?? '—'}</td><td>{p.estado === 'En proceso' ? `En proceso: ${ETAPAS[p.etapa]}` : p.estado}{p.bloqueado && ' · acceso bloqueado'}</td><td>{hora(p.primer_ingreso)}</td><td>{hora(p.finalizado_en)}</td>{accion && <td>{accion(p)}</td>}</tr>)}</tbody></table></div>;
}
function Participantes({ d, enviar, ver }: { d: any; enviar: Enviar; ver: Ver }) {
  const [b, setB] = useState(''), [e, setE] = useState(''), [quien, setQuien] = useState<any>(null);
  const F: Record<string, (p: any) => boolean> = { '': () => true, sin: (p) => !p.primer_ingreso, dentro: (p) => p.primer_ingreso && !p.finalizado_en, pieza: (p) => !!p.pieza, identidad: (p) => !!p.identidad, habitacion: (p) => !!p.habitacion, final: (p) => !!p.finalizado_en };
  const filas = d.participantes.filter((p: any) => (!b || p.bloque === b) && F[e](p));
  return <><section className="fila"><label style={{ width: 170 }}>Bloque<select value={b} onChange={(x) => setB(x.target.value)}><option value="">Todos</option>{['A', 'B', 'C', 'D'].map((x) => <option key={x}>{x}</option>)}</select></label>
    <label style={{ width: 250 }}>Progreso<select value={e} onChange={(x) => setE(x.target.value)}><option value="">Todos</option><option value="sin">No ha ingresado</option><option value="dentro">En proceso</option><option value="pieza">Ya tiene pieza</option><option value="identidad">Ya tiene identidad</option><option value="habitacion">Ya tiene habitación</option><option value="final">Completó la experiencia</option></select></label><span>{filas.filter((p: any) => !p.prueba).length} de 32</span></section>
    <Pruebas d={d} enviar={enviar} />
    {quien && <Excepcion p={quien} cerrar={() => setQuien(null)} enviar={enviar} />}
    <Tabla filas={filas} accion={(p) => <div className="fila" style={{ flexWrap: 'nowrap' }}><button className="btn claro" onClick={() => ver(p.id)}>Ver perfil</button>{p.bloqueado && <button className="btn claro" onClick={() => enviar('desbloquear', { participante: p.id }, `${p.codigo} puede volver a intentar.`)}>Desbloquear</button>}<button className="btn claro" onClick={() => { setQuien(p); scrollTo({ top: 0 }); }}>Excepción</button></div>} /></>;
}
function Pruebas({ d, enviar }: { d: any; enviar: Enviar }) {
  const p = d.participantes.find((x: any) => x.prueba), [pin, setPin] = useState('');
  if (!p) return null;
  return <form className="panel" onSubmit={async (e) => { e.preventDefault(); if (await enviar('prueba', { pin }, `PIN guardado. Ya puedes entrar a la página con ${p.codigo}.`)) setPin(''); }}>
    <h2>Cuenta de pruebas: {p.codigo}</h2><p>Hace todo el recorrido como cualquiera, pero no cuenta entre los 32 ni le quita a nadie su carta, su identidad o su habitación. {p.con_pin ? 'Ya tiene PIN; si lo olvidaste, pon otro.' : 'Ponle un PIN para poder usarla.'} Ve la tienda abierta aunque esté cerrada para los demás, y lo que compra es de mentira: no llega a Minecraft.</p>
    <div className="fila" style={{ alignItems: 'end' }}><label style={{ width: 170 }}>{p.con_pin ? 'PIN nuevo' : 'PIN'} (4 números)<input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" required /></label><button className="btn" disabled={pin.length !== 4}>Guardar PIN</button>
      <button type="button" className="btn claro" onClick={() => { if (confirm(`¿Empezar de nuevo con ${p.codigo}? Vuelve a la invitación; nadie más cambia.`)) enviar('prueba', { reiniciar: true }, `${p.codigo} empieza de nuevo.`); }}>Empezar de nuevo</button>
      <button type="button" className="btn claro" onClick={() => { if (confirm(`¿Dejar a ${p.codigo} con 10,000,000 y sin compras?`)) enviar('prueba', { recargar: true }, `${p.codigo} tiene 10,000,000 y ninguna compra.`); }}>Recargar dinero</button></div></form>;
}
const plano = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f-]/g, '').toLowerCase();
function Perfiles({ d, enviar, ver }: { d: any; enviar: Enviar; ver: Ver }) {
  const [busca, setBusca] = useState(''), sale = (p: any) => [p.codigo, p.identidad, p.minecraft, d.perfiles.find((y: any) => y.participante_id === p.id)?.nombre].some((t) => plano(t).includes(plano(busca.trim())));
  const hay = d.participantes.filter(sale).length;
  return <><p className="nota">Cada quien ve solo su propio perfil, al terminar el recorrido, y ahí puede cambiar su nombre, su edad, su foto, su historia, su fondo y el marco de la foto. Todo lo demás solo se cambia aquí. El género es el que cada quien indicó al recibir su identidad. Reiniciar el espectáculo no borra los perfiles, el dinero ni las sanciones, y la exportación CSV no los incluye.</p>
    <label>Buscar por ID, identidad, nombre real o nombre de Minecraft<input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Por ejemplo: Titan" autoComplete="off" /></label>{!hay && <p className="nota">Nadie coincide con esa búsqueda.</p>}
    <section className="pz-grid">{d.participantes.map((p: any) => <PerfilAdmin key={p.id} oculto={!sale(p)} ver={ver} p={p} sanciones={d.sanciones.filter((y: any) => y.participante_id === p.id)} x={d.perfiles.find((y: any) => y.participante_id === p.id) ?? { nombre: null, edad: null, historia: '', foto: null, deuda: 0, dinero: 0, fondo: 0 }} enviar={enviar} />)}</section></>;
}
function PerfilAdmin({ p, x, sanciones, enviar, ver, oculto }: { p: any; x: any; sanciones: any[]; enviar: Enviar; ver: Ver; oculto: boolean }) {
  // Solo se guarda lo que se tocó aquí, para no pisar una historia que el participante cambie al mismo tiempo
  const [f, setF] = useState<Record<string, string>>({}), [malo, setMalo] = useState('');
  const v = (k: string) => f[k] ?? String(x[k] ?? ''), s = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return <form className="pz-card" style={oculto ? { display: 'none' } : undefined} onSubmit={async (e) => { e.preventDefault(); if (await enviar('perfil', { participante: p.id, ...f }, `Perfil de ${p.codigo} guardado.`)) setF({}); }}>
    <div className="cab cara">{x.foto ? <img src={`/api/admin/foto?id=${p.id}&v=${x.foto}`} alt={`Foto de ${p.codigo}`} loading="lazy" /> : <div className="sinfoto">Sin foto</div>}<div><h3>{p.codigo}{p.prueba && ' (pruebas)'}</h3><p>{p.identidad ?? 'Sin identidad todavía'}</p><p>{p.pieza ? `${p.pieza} (${p.bando})` : 'Sin pieza todavía'}</p><p>{p.habitacion ? `Habitación ${p.habitacion}` : 'Sin habitación todavía'}</p><p>{p.minecraft ? `Minecraft: ${p.minecraft}` : 'Aún no entra a Minecraft'}</p><p>{p.genero === 'hombre' ? 'Hombre' : p.genero === 'mujer' ? 'Mujer' : 'Sin género todavía'}</p>{p.identidad && <img className="masc" src={`/api/admin/mascara?id=${p.id}&v=${encodeURIComponent(p.identidad)}`} alt={`Máscara de ${p.identidad}`} loading="lazy" />}
      <div className="fila"><button type="button" className="btn" onClick={() => ver(p.id)}>Ver perfil</button><label className="btn claro subir">{x.foto ? 'Cambiar foto' : 'Subir foto'}<input type="file" accept="image/*" onChange={async (e) => { const a = e.target.files?.[0]; e.target.value = ''; if (!a) return; setMalo(''); try { await enviar('perfil', { participante: p.id, foto: await prepararFoto(a) }, `Foto de ${p.codigo} guardada.`); } catch (er: any) { setMalo(er.message); } }} /></label>{x.foto && <button type="button" className="btn claro" onClick={() => { if (confirm(`¿Quitar la foto de ${p.codigo}?`)) enviar('perfil', { participante: p.id, foto: null }, `Foto de ${p.codigo} quitada.`); }}>Quitar</button>}{p.minecraft && <button type="button" className="btn claro" onClick={() => { if (confirm(`¿Desvincular ${p.codigo} de ${p.minecraft}? El juego volverá a pedirle su ID y PIN.`)) enviar('desvincular', { participante: p.id }, `${p.codigo} desvinculado de Minecraft.`); }}>Desvincular de Minecraft</button>}</div></div></div>
    {malo && <p className="mal">{malo}</p>}<label>Nombre real<input value={v('nombre')} onChange={s('nombre')} maxLength={80} autoComplete="off" /></label><label>Edad<input type="number" min={1} max={120} value={v('edad')} onChange={s('edad')} /></label><label>Deuda<input type="number" min={0} step={1} value={v('deuda')} onChange={s('deuda')} /></label><label>Dinero disponible (nadie lo puede cambiar)<output className="fijo">{Number(x.dinero).toLocaleString('es-GT')}</output></label><label>Fondo<select value={v('fondo')} onChange={s('fondo')}>{FONDOS.map((y, i) => <option key={i} value={i}>{y.largo}</option>)}</select></label><label>Historia<textarea value={v('historia')} onChange={s('historia')} maxLength={2000} /></label>
    <button className="btn" style={{ justifySelf: 'start' }} disabled={!Object.keys(f).length}>Guardar</button>
    <div className="sanc"><b>Sanciones</b>{!sanciones.length && <p>No tiene. Se ponen en la pestaña Sanciones.</p>}{sanciones.map((y) => <p key={y.id}>{y.motivo}. {queHace(y)}. {cuanto(y)}. <button type="button" className="btn claro" onClick={() => { if (confirm(`¿Quitar esta sanción de ${p.codigo}?`)) enviar('sancion', { participante: p.id, quitar: y.id }, `Sanción de ${p.codigo} quitada.`); }}>Quitar</button></p>)}</div></form>;
}
function Excepcion({ p, cerrar, enviar }: { p: any | null; cerrar?: () => void; enviar: Enviar }) {
  const [f, setF] = useState({ alcance: p ? 'habitacion' : 'evento', motivo: '', frase: '', clave: '' });
  const s = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return <form className="panel" style={{ borderColor: '#9b1c1c' }} onSubmit={async (e) => { e.preventDefault(); if (await enviar('excepcion', { ...f, participante: p?.id }, 'Excepción aplicada y registrada en el historial.')) { setF({ ...f, motivo: '', frase: '', clave: '' }); cerrar?.(); } }}>
    <h2>{p ? `Excepción para ${p.codigo}` : 'Reiniciar todo el espectáculo'}</h2><p>{p ? 'Libera una asignación ya confirmada. El participante tendrá que repetir ese paso.' : 'Borra todas las piezas, identidades y habitaciones asignadas, cierra las sesiones y vuelve a barajar. Úsalo después de ensayar, nunca durante el evento.'} Queda registrado con tu usuario y el motivo.</p>
    <div className="dos">{p && <label>Qué liberar<select value={f.alcance} onChange={s('alcance')}><option value="habitacion">Habitación</option><option value="identidad">Identidad ficticia</option><option value="pieza">Pieza</option><option value="todo">Todo: empieza de nuevo</option></select></label>}
      <label>Motivo<input value={f.motivo} onChange={s('motivo')} minLength={5} required /></label><label>Escribe AUTORIZO<input value={f.frase} onChange={s('frase')} required /></label><label>Tu contraseña del panel<input type="password" value={f.clave} onChange={s('clave')} autoComplete="current-password" required /></label></div>
    <div className="fila"><button className="btn peligro" disabled={f.frase !== 'AUTORIZO' || !f.clave || f.motivo.trim().length < 5}>{p ? 'Aplicar excepción' : 'Reiniciar todo'}</button>{cerrar && <button type="button" className="btn claro" onClick={cerrar}>Cancelar</button>}</div></form>;
}
function Piezas({ d, enviar }: { d: any; enviar: Enviar }) {
  const cerrado = d.piezas.some((p: any) => p.asignadas > 0), prev = d.configuracion.modalidad_piezas === 'preasignada';
  return <><p className="nota">{d.mazo} cartas en el mazo. {cerrado ? 'El inventario quedó cerrado al confirmarse la primera pieza; los textos sí pueden editarse.' : 'Las cantidades vienen del PDF y pueden cambiar hasta que se confirme la primera pieza. Con cantidad 1, una pieza no se repite.'}{d.mazo < 32 && <b> Atención: hay menos cartas que participantes.</b>} Reyes y damas solo pueden salirles a {d.participantes.filter((p: any) => p.reservado).map((p: any) => p.codigo).join(', ')}.</p>
    {!cerrado && ((n) => n.r < 4 || n.o < 28 ? <p className="mal">Faltan cartas: se necesitan al menos 4 reservadas (hay {n.r}) y 28 de las demás (hay {n.o}).</p> : null)({ r: d.piezas.filter((p: any) => p.reservada).reduce((a: number, p: any) => a + p.cantidad, 0), o: d.piezas.filter((p: any) => !p.reservada).reduce((a: number, p: any) => a + p.cantidad, 0) })}
    <section className="pz-grid">{d.piezas.map((p: any) => <Pieza key={p.id} p={p} cerrado={cerrado} enviar={enviar} />)}</section>
    <section><h2>Piezas previstas por participante</h2><p className="nota" style={{ marginBottom: 12 }}>{prev ? 'La modalidad «Preasignada» está activa: cada participante recibirá la pieza que elijas aquí.' : 'Solo se usan si activas la modalidad «Preasignada» en Configuración.'}</p>
      <div className="id-grid">{d.participantes.filter((x: any) => !x.prueba).map((x: any) => <label key={x.id} className="id-item">{x.codigo}<select value={x.prevista ?? ''} disabled={!!x.pieza} onChange={(e) => enviar('prevista', { participante: x.id, tipo: e.target.value })}><option value="">Sin definir</option>{d.piezas.filter((p: any) => x.reservado || !p.reservada).map((p: any) => <option key={p.id} value={p.id}>{p.nombre} ({p.bando})</option>)}</select></label>)}</div></section></>;
}
function Pieza({ p, cerrado, enviar }: { p: any; cerrado: boolean; enviar: Enviar }) {
  const [f, setF] = useState({ cantidad: p.cantidad, lema: p.lema, descripcion: p.descripcion, rasgos: p.rasgos.join(', '), funcion: p.funcion ?? '' });
  const s = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return <form className="pz-card" onSubmit={(e) => { e.preventDefault(); enviar('pieza', { id: p.id, lema: f.lema, descripcion: f.descripcion, funcion: f.funcion, rasgos: f.rasgos.split(','), ...(Number(f.cantidad) !== p.cantidad ? { cantidad: Number(f.cantidad) } : {}) }, `${p.nombre} (${p.bando}) guardada.`); }}>
    <div className="cab"><img src={`/api/admin/carta?id=${p.id}`} alt={`Carta de ${p.nombre}`} loading="lazy" /><div><h3>{p.nombre}, {p.bando}</h3><p>{p.asignadas} asignadas, {p.cantidad - p.asignadas} disponibles</p><p>Página {p.pagina_pdf} del PDF</p>{p.reservada && <p><b>Reservada para la administración</b></p>}<label>Cantidad<input type="number" min={0} max={64} value={f.cantidad} onChange={s('cantidad')} disabled={cerrado} /></label></div></div>
    <label>Frase<input value={f.lema} onChange={s('lema')} /></label><label>Significado<textarea value={f.descripcion} onChange={s('descripcion')} /></label><label>Características, separadas por comas<input value={f.rasgos} onChange={s('rasgos')} /></label><label>Función en el juego (vacía = no se muestra)<textarea value={f.funcion} onChange={s('funcion')} /></label><button className="btn" style={{ justifySelf: 'start' }}>Guardar</button></form>;
}
function Identidades({ d, enviar }: { d: any; enviar: Enviar }) {
  const cerrado = d.identidades.some((i: any) => i.codigo), N: Record<string, string> = { mujer: 'Para mujeres', hombre: 'Para hombres', ambos: 'Para ambos' };
  return <><p className="nota">{d.identidades.filter((i: any) => i.codigo).length} asignadas de {d.identidades.length}. {cerrado ? 'El catálogo está bloqueado porque ya se entregó al menos una identidad.' : 'Puedes corregir los nombres hasta que se entregue la primera identidad. El cambio se guarda al salir del campo.'}</p>
    {Object.keys(N).map((c) => <section key={c}><h2>{N[c]}</h2><div className="id-grid">{d.identidades.filter((i: any) => i.genero === c).map((i: any) => <div key={i.id} className={`id-item ${i.codigo ? 'dada' : ''}`}>{cerrado ? <b>{i.id}. {i.nombre}</b> : <label>N.º {i.id}<input key={i.nombre} defaultValue={i.nombre} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== i.nombre) enviar('identidad', { id: i.id, nombre: v }); }} /></label>}{!cerrado && <select aria-label={`Quién puede recibir ${i.nombre}`} value={i.genero} onChange={(e) => enviar('identidad', { id: i.id, genero: e.target.value }, `${i.nombre} actualizado.`)}><option value="mujer">Mujeres</option><option value="hombre">Hombres</option><option value="ambos">Ambos</option></select>}<small>{i.codigo ? `${i.codigo}, ${hora(i.asignada_en)}` : 'Disponible'}</small></div>)}</div></section>)}</>;
}
function Habitaciones({ d }: { d: any }) {
  return <section className="hb-grid">{Array.from({ length: 32 }, (_, i) => { const q = d.participantes.filter((p: any) => !p.prueba && p.habitacion === i + 1); return <div key={i} className={`hb-item ${q.length ? 'oc' : ''}`}><b>{i + 1}</b>{q.length ? q.map((p: any) => <div key={p.id}>{p.identidad}<br />{p.pieza} ({p.bando})<br />{p.codigo}<br />{hora(p.habitacion_en)}</div>) : 'Disponible'}</div>; })}</section>;
}
function Configuracion({ d, enviar }: { d: any; enviar: Enviar }) {
  const c = d.configuracion, [m, setM] = useState<Record<string, string>>(c.mensajes);
  const hayP = d.participantes.some((p: any) => p.pieza && !p.prueba), hayH = d.participantes.some((p: any) => p.habitacion && !p.prueba);
  const op = (k: string, t: string) => <label className="op" key={k}><input type="checkbox" checked={c[k]} onChange={(e) => enviar('configuracion', { [k]: e.target.checked })} />{t}</label>;
  const T: Record<string, string> = { bienvenida_titulo: 'Bienvenida: título', bienvenida_frase: 'Bienvenida: frase', invitacion_titulo: 'Invitación: título', invitacion_texto: 'Invitación: texto', escenario_titulo: 'Escenario: proclama', pieza_titulo: 'Piezas: título', espera: 'Aviso de etapa cerrada', cerrado: 'Aviso de acceso cerrado', final_cierre: 'Credencial: cierre' };
  return <><div className="dos"><section className="panel"><h2>Puertas y etapas</h2>{op('acceso_habilitado', 'Acceso de participantes abierto')}{op('etapa_piezas', 'Selección de piezas abierta')}{op('etapa_identidades', 'Asignación de identidades abierta')}{op('etapa_habitaciones', 'Selección de habitaciones abierta')}</section>
    <section className="panel"><h2>Reglas</h2><label>Modalidad de piezas{hayP && ' (bloqueada: ya hay piezas confirmadas)'}<select value={c.modalidad_piezas} disabled={hayP} onChange={(e) => enviar('configuracion', { modalidad_piezas: e.target.value })}><option value="oculta">Oculta: cada quien elige una carta boca abajo</option><option value="aleatoria">Aleatoria: el servidor reparte la carta</option><option value="preasignada">Preasignada: la dirección decide en Piezas</option></select></label>
      <label className="op" style={{ marginTop: 10 }}><input type="checkbox" checked={c.habitaciones_exclusivas} disabled={hayH} onChange={(e) => enviar('configuracion', { habitaciones_exclusivas: e.target.checked })} />Una sola persona por habitación{hayH && ' (bloqueada: ya hay habitaciones confirmadas)'}</label></section></div>
    <form className="panel" onSubmit={(e) => { e.preventDefault(); enviar('configuracion', { mensajes: m }, 'Mensajes guardados.'); }}><h2>Mensajes</h2><div className="dos">{Object.keys(T).map((k) => <label key={k}>{T[k]}{(m[k] ?? '').length > 60 || m[k]?.includes('\n') ? <textarea value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} /> : <input value={m[k] ?? ''} onChange={(e) => setM({ ...m, [k]: e.target.value })} />}</label>)}</div><button className="btn" style={{ justifySelf: 'start' }}>Guardar mensajes</button></form>
    <Excepcion p={null} enviar={enviar} /></>;
}
function Historial({ d }: { d: any }) {
  return <section><h2>Últimas 300 operaciones</h2><div className="tabla"><table><thead><tr><th>Fecha y hora</th><th>Quién</th><th>Operación</th><th>Participante</th><th>Detalle</th></tr></thead><tbody>{d.historial.map((h: any) => <tr key={h.id}><td>{hora(h.en)}</td><td>{h.actor}</td><td>{h.accion}</td><td>{h.codigo ?? '—'}</td><td className="largo">{Object.entries(h.detalle ?? {}).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ')}</td></tr>)}</tbody></table></div></section>;
}
