'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Civil as Datos, Persona, Propuesta } from '@/lib/civil';
import { prepararSkin } from '@/lib/personaje';
import { ANIMACIONES, DEGRADADOS, EFECTOS, FONDOS_T, JUNTOS, MARCOS_T, MOVIMIENTOS, ORDEN_ANIM, ORDEN_JUNTOS, SE_COMPRA, type Tarjeta as T } from '@/lib/tarjetas';
import { Aviso, Dialogo, pedir, useAccion } from './Espectaculo';
import { Candado } from './Perfil';
import Tarjeta, { urlFondo, urlMarco, urlMascara, urlSkin } from './Tarjeta';

const cifra = (v: number) => v.toLocaleString('es-GT'), plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const solo = (p: Persona) => (p.genero === 'mujer' ? 'Soltera' : 'Soltero'), casado = (p: Persona) => (p.genero === 'mujer' ? 'Casada con' : 'Casado con');
type Parte = 'todos' | 'boda' | 'mia';
const PARTES: [Parte, string][] = [['todos', 'Participantes'], ['boda', 'Matrimonio'], ['mia', 'Mi tarjeta']];
type Plan = { tipo: 'boda' | 'divorcio'; con: Persona };

export default function Civil({ volver }: { volver: () => void }) {
  const [d, setD] = useState<Datos | null>(null), [bien, setBien] = useState(''), [plan, setPlan] = useState<Plan | null>(null), [parte, setParte] = useState<Parte>('todos'), [q, setQ] = useState(''), [ver, setVer] = useState<'' | 'solteros' | 'casados'>('');
  const { ocupado, error, setError, hacer } = useAccion(), [local, setLocal] = useState<Partial<T>>({}), pendiente = useRef<Partial<T>>({}), reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cargar = useCallback(async () => { try { setD(await pedir<Datos>('/api/civil')); } catch (e) { setError((e as Error).message); } }, [setError]);
  useEffect(() => { cargar(); const r = setInterval(() => { if (!document.hidden) cargar(); }, 12000); return () => clearInterval(r); }, [cargar]);
  const gente = useMemo(() => new Map(d?.personas.map((p) => [p.id, p])), [d]), yo = d?.yo ? gente.get(d.yo) : undefined, pareja = yo?.pareja ? gente.get(yo.pareja) : undefined, mia = { ...yo?.tarjeta, ...local } as T;
  const mandar = (c: object, ok: string, luego?: () => void) => hacer(async () => { setBien(''); setD(await pedir<Datos>('/api/civil', c)); setBien(ok); luego?.(); });
  // Los cambios se ven al momento y se guardan juntos un instante después, para no mandar uno por cada tono del color
  const guardar = async () => { const c = pendiente.current; pendiente.current = {}; if (!Object.keys(c).length) return; try { setD(await pedir<Datos>('/api/civil', { accion: 'decorar', ...c })); setError(''); } catch (e) { setError((e as Error).message); await cargar(); } if (!Object.keys(pendiente.current).length) setLocal({}); };
  const cambiar = (c: Partial<T>) => { setBien(''); setLocal((x) => ({ ...x, ...c })); Object.assign(pendiente.current, c); clearTimeout(reloj.current); reloj.current = setTimeout(guardar, 450); };
  useEffect(() => () => { clearTimeout(reloj.current); guardar(); /* eslint-disable-next-line */ }, []);
  const de = (p: Persona) => { const c = p.pareja ? gente.get(p.pareja) : undefined; return { nombre: p.nombre, mascara: urlMascara(p.id, p.nombre), numero: p.mascara, genero: p.genero, habitacion: p.habitacion, pieza: p.pieza, skin: urlSkin(p.id, p.skin), estado: c ? casado(p) : solo(p), pareja: c ?? null, minis: d!.minis }; };
  const recibidas = d?.propuestas.filter((x) => !x.mia) ?? [], enviadas = d?.propuestas.filter((x) => x.mia) ?? [], pedida = enviadas.find((x) => x.tipo === 'boda');
  const lista = (d?.personas ?? []).filter((p) => (parte === 'boda' ? p.id !== d!.yo && !p.pareja : !ver || (ver === 'casados') === !!p.pareja) && (plano(p.nombre).includes(plano(q.trim())) || String(p.habitacion) === q.trim()));
  const ir = (p: Parte) => { setParte(p); setQ(''); setBien(''); setError(''); scrollTo(0, 0); }, a = yo?.genero === 'mujer' ? 'a' : 'o';
  const buscar = <><label className="oculto" htmlFor="cq">Buscar por identidad o habitación</label><input id="cq" className="busca" type="search" placeholder="Busca una identidad o habitación" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></>;
  return <main className="civil"><header><button className="pf-b" onClick={volver}>Volver</button><h1>Participantes</h1></header>
    <nav className="pasillos civil-partes" aria-label="Apartados">{PARTES.map(([k, n]) => <button key={k} aria-pressed={parte === k} onClick={() => ir(k)}>{n}{k === 'boda' && recibidas.length > 0 && <span className="cuenta" aria-label={`${recibidas.length} sin contestar`}>{recibidas.length}</span>}</button>)}</nav>
    {(error || bien) && !plan && <div className="civil-aviso">{bien && <p role="status">{bien}</p>}<Aviso>{error}</Aviso></div>}
    {!d && !error && <p className="civil-nada">Cargando a los participantes…</p>}
    {d && yo && <>
      {parte === 'todos' && <section className="civil-lista"><div className="civil-busca">{buscar}
        <div className="pasillos">{([['', 'Todos'], ['solteros', 'Solteros'], ['casados', 'Casados']] as const).map(([k, n]) => <button key={k} aria-pressed={ver === k} onClick={() => setVer(k)}>{n}</button>)}</div></div>
        {!lista.length && <p className="civil-nada">Nadie coincide con esa búsqueda.</p>}
        <div className="civil-grid">{lista.map((p) => <Tarjeta key={p.id} {...de(p)} t={p.id === yo.id ? mia : p.tarjeta} />)}</div></section>}
      {parte === 'mia' && <div className="civil-mia decorando"><section className="civil-yo"><Tarjeta {...de(yo)} t={mia} grande /></section>
        <Decorar d={d} t={mia} pareja={pareja?.nombre} probar={(c) => <div className="prueba-t accion"><Tarjeta {...de(yo)} pareja={c.k === 'juntos' ? de(yo).pareja : null} t={{ ...mia, movimiento: 0, efecto: 0, juntos: 1, [c.k]: c.i }} /></div>} cambiar={cambiar} recargar={cargar} skin={!!yo.skin} ponerSkin={async (s) => setD(await pedir<Datos>('/api/civil', { accion: 'skin', skin: s }))} /></div>}
      {parte === 'boda' && <>
        {recibidas.map((x) => <Recibida key={x.id} x={x} de={gente.get(x.persona)!} dinero={d.dinero} ocupado={ocupado} contestar={(acepta) => mandar({ accion: 'responder', propuesta: x.id, acepta }, !acepta ? 'Propuesta rechazada.' : x.tipo === 'boda' ? '¡Felicidades, ya están casados!' : 'El divorcio quedó registrado.')} />)}
        {enviadas.map((x) => <section key={x.id} className="civil-carta"><img src={urlMascara(x.persona, gente.get(x.persona)!.nombre)} alt="" /><div><h2>{x.tipo === 'boda' ? `Le propusiste matrimonio a ${gente.get(x.persona)!.nombre}` : `Le pediste el divorcio a ${gente.get(x.persona)!.nombre}`}</h2><p>Cuando acepte, tú pagas {cifra(x.yo)} y {gente.get(x.persona)!.nombre} paga {cifra(x.otro)}.</p><div className="fila"><button className="pf-b borde" disabled={ocupado} onClick={() => mandar({ accion: 'cancelar', propuesta: x.id }, 'Propuesta cancelada.')}>Cancelar propuesta</button></div></div></section>)}
        {pareja ? <section className="civil-yo"><Tarjeta {...de(yo)} t={mia} grande><p>Estás casad{a} con {pareja.nombre}.</p><div className="fila"><button className="pf-b" onClick={() => ir('mia')}>Elegir qué hacen juntos</button>{!enviadas.some((x) => x.tipo === 'divorcio') && <button className="pf-b borde" onClick={() => { setError(''); setPlan({ tipo: 'divorcio', con: pareja }); }}>Divorciarme</button>}</div></Tarjeta></section>
          : <section className="civil-lista"><div><h2>Proponer matrimonio</h2><p className="civil-nota">Estás solter{a}. Casarse cuesta {cifra(d.precio)}: lo paga uno o lo reparten. Tienes {cifra(d.dinero)}.</p></div>{buscar}
            {!lista.length && <p className="civil-nada">{q ? 'Nadie coincide con esa búsqueda.' : 'Por ahora no hay nadie más disponible.'}</p>}
            <ul className="civil-filas">{lista.map((p) => <li key={p.id}><img src={urlMascara(p.id, p.nombre)} alt="" loading="lazy" /><div><h3>{p.nombre}</h3><p>{solo(p)}, habitación {p.habitacion}</p></div>{pedida?.persona === p.id ? <em>Esperando respuesta</em> : recibidas.some((x) => x.persona === p.id) ? <em>Te propuso matrimonio</em> : <button className="pf-b" aria-label={`Proponer matrimonio a ${p.nombre}`} onClick={() => { setError(''); setPlan({ tipo: 'boda', con: p }); }}>Proponer</button>}</li>)}</ul></section>}</>}
      <Reparto key={plan ? plan.tipo + plan.con.id : ''} plan={plan} d={d} cerrar={() => setPlan(null)} ocupado={ocupado} error={error} reemplaza={plan?.tipo === 'boda' && pedida ? gente.get(pedida.persona)!.nombre : ''} enviar={(pago) => { const p = plan!; mandar({ accion: 'proponer', tipo: p.tipo, persona: p.con.id, pago }, '', () => setPlan(null)).then(() => cargar()); }} /></>}
  </main>;
}
function Recibida({ x, de, dinero, ocupado, contestar }: { x: Propuesta; de: Persona; dinero: number; ocupado: boolean; contestar: (si: boolean) => void }) {
  const falta = x.yo - dinero;
  return <section className="civil-carta nueva"><img src={urlMascara(de.id, de.nombre)} alt="" /><div><h2>{x.tipo === 'boda' ? `${de.nombre} te propone matrimonio` : `${de.nombre} te pide el divorcio`}</h2><p>{x.yo ? `Si aceptas, tú pagas ${cifra(x.yo)} y ${de.nombre} paga ${cifra(x.otro)}.` : `${de.nombre} paga todo: ${cifra(x.otro)}.`}{falta > 0 && ` Te faltan ${cifra(falta)}.`}</p><div className="fila"><button className="pf-b" disabled={ocupado || falta > 0} onClick={() => contestar(true)}>Aceptar</button><button className="pf-b borde" disabled={ocupado} onClick={() => contestar(false)}>Rechazar</button></div></div></section>;
}
/** Quién paga cuánto. La suma siempre es el precio completo. */
function Reparto({ plan, d, cerrar, ocupado, error, enviar, reemplaza }: { plan: Plan | null; d: Datos; cerrar: () => void; ocupado: boolean; error: string; enviar: (pago: number) => void; reemplaza: string }) {
  const [v, setV] = useState(String(d.precio)), n = Number(v), vale = v !== '' && Number.isInteger(n) && n >= 0 && n <= d.precio, otro = d.precio - (vale ? n : 0), falta = vale ? n - d.dinero : 0, mitad = Math.ceil(d.precio / 2);
  return <Dialogo abierto={!!plan} cerrar={cerrar} titulo={plan ? (plan.tipo === 'boda' ? `Casarte con ${plan.con.nombre}` : `Divorciarte de ${plan.con.nombre}`) : ''}>{plan && <div className="reparto">
    <p className="texto">{plan.tipo === 'boda' ? 'La boda' : 'El divorcio'} cuesta {cifra(d.precio)}. Tienes {cifra(d.dinero)}.</p>
    <div className="opciones" role="group" aria-label="Quién paga">{([[d.precio, 'Yo pago todo'], [mitad, 'Mitad y mitad'], [0, `Paga ${plan.con.nombre}`]] as [number, string][]).map(([m, t]) => <button key={t} type="button" aria-pressed={vale && n === m} onClick={() => setV(String(m))}>{t}</button>)}</div>
    <label>Yo pago<input inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 10))} /></label>
    <p className="texto">{!vale ? `Escribe una cantidad entre 0 y ${cifra(d.precio)}.` : falta > 0 ? `Te faltan ${cifra(falta)}.` : <>{otro ? `${plan.con.nombre} paga ${cifra(otro)}. ` : `${plan.con.nombre} no paga nada. `}{plan.tipo === 'divorcio' && !otro ? 'Como tú pagas todo, el divorcio se hace en este momento.' : `No se cobra nada hasta que ${plan.con.nombre} acepte.`}{reemplaza && ` Esta propuesta sustituye la que le hiciste a ${reemplaza}.`}</>}</p><Aviso>{error}</Aviso>
    <div className="botones"><button className="boton" disabled={ocupado || !vale || falta > 0} onClick={() => enviar(n)}>{ocupado ? 'Enviando…' : plan.tipo === 'divorcio' && !otro ? 'Pagar y divorciarme' : 'Enviar propuesta'}</button><button className="boton sec" disabled={ocupado} onClick={cerrar}>Mejor no</button></div></div>}</Dialogo>;
}
type Compra = { k: keyof typeof SE_COMPRA; i: number; nombre: string };
const QUE = { marco: 'Marco', fondo: 'Fondo', animacion: 'Acción', juntos: 'Acción de pareja' };
function Decorar({ d, t, pareja, probar, cambiar, recargar, skin, ponerSkin }: { d: Datos; t: T; pareja?: string; probar: (c: Compra) => ReactNode; cambiar: (c: Partial<T>) => void; recargar: () => Promise<void>; skin: boolean; ponerSkin: (s: string | null) => Promise<void> }) {
  const subida = useAccion(), archivo = useRef<HTMLInputElement>(null);
  const [quiere, setQuiere] = useState<Compra | null>(null), solicitud = useRef(''), { ocupado, error, setError, hacer } = useAccion(), a = d.adornos;
  const mio = (k: Compra['k'], i: number) => a.mios[SE_COMPRA[k]].includes(i), venta = (k: Compra['k'], i: number) => a.venta[`${SE_COMPRA[k]}_${i}`], o = quiere && venta(quiere.k, quiere.i), falta = o ? o.precio - d.dinero : 0;
  const comprar = () => hacer(async () => { const c = quiere!; await pedir('/api/tienda', { producto: o!.id, unidades: 1, precio: o!.precio, solicitud: solicitud.current }); await recargar(); setQuiere(null); cambiar({ [c.k]: c.i }); });
  const grupo = (titulo: string, clase: string, k: keyof T, l: [number, string][], dib: (i: number) => ReactNode) => <fieldset className={clase}><legend>{titulo}</legend><div>{l.map(([i, n]) => { const c = k in SE_COMPRA ? k as Compra['k'] : null, ok = !c || mio(c, i); return <label key={i}><input type="radio" name={`t-${k}`} checked={t[k] === i} onChange={() => { if (ok) cambiar({ [k]: i }); else { solicitud.current = crypto.randomUUID(); setError(''); setQuiere({ k: c!, i, nombre: n }); } }} /><span className={ok ? 'dib' : 'dib cerrado'}>{dib(i)}{!ok && <Candado />}</span><span>{n}{!ok && <><span className="oculto"> (sin comprar)</span><em>{venta(c!, i) ? cifra(venta(c!, i).precio) : 'No disponible'}</em></>}</span></label>; })}</div></fieldset>;
  // Los que subió la administración van primero; los que ya no se venden solo los ve quien los compró
  const suyos = Object.keys(d.minis).map(Number).filter((i) => venta('fondo', i) || mio('fondo', i)).sort((x, y) => y - x), nombre = (i: number) => venta('fondo', i)?.nombre ?? 'Fondo especial';
  const numerar = (l: readonly string[]) => l.map((n, i) => [i, n] as [number, string]);
  const fondoMini = (i: number) => i === 0 ? <i className="tj-liso" style={{ background: `linear-gradient(120deg,${t.color1},${t.color2})` }} /> : <img src={i < 100 ? `/tarjetas/ver-${i}.webp` : urlFondo(i)} alt="" width={300} height={125} loading="lazy" />;
  return <section className="pf-c decorar civil-deco"><h3>Decora tu tarjeta</h3>
    <fieldset className="skin-t"><legend>Tu personaje</legend><p>{skin ? 'Tu skin ya está en el banner, con tu máscara puesta.' : 'Sube tu skin y aparecerá en el banner con tu máscara puesta. Mientras tanto sale con un traje de los colores de tu tarjeta.'}</p>
      <input ref={archivo} type="file" accept="image/png,image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; subida.hacer(async () => { await ponerSkin(await prepararSkin(f)); if (!t.animacion) cambiar({ animacion: 1 }); }); }} />
      <div className="fila"><button type="button" className="pf-b" disabled={subida.ocupado} onClick={() => archivo.current?.click()}>{subida.ocupado ? 'Subiendo…' : skin ? 'Cambiar skin' : 'Subir mi skin'}</button>{skin && <button type="button" className="pf-b suave" disabled={subida.ocupado} onClick={() => subida.hacer(() => ponerSkin(null))}>Quitar skin</button>}</div><Aviso>{subida.error}</Aviso><small>Es el archivo PNG de la skin desplegada (64 × 64), el mismo que se usa para ponérsela en Minecraft.</small></fieldset>
    {pareja && grupo(`Qué hacen tú y ${pareja}`, 'fichas', 'juntos', ORDEN_JUNTOS.map((i) => [i, JUNTOS[i]] as [number, string]), () => null)}
    {pareja && t.juntos > 0 ? <small>Para que cada quien haga su propia acción, elige «Cada quien lo suyo».</small> : grupo('Qué hace tu personaje', 'fichas', 'animacion', ORDEN_ANIM.map((i) => [i, ANIMACIONES[i]] as [number, string]), () => null)}
    <fieldset className="tonos-t"><legend>Colores en degradado</legend><div>{DEGRADADOS.map(([n, x, y]) => <label key={n}><input type="radio" name="t-deg" checked={t.color1 === x && t.color2 === y} onChange={() => cambiar({ color1: x, color2: y })} /><i style={{ background: `linear-gradient(120deg,${x},${y})` }} /><span>{n}</span></label>)}</div>
      <div className="libres"><label>Color 1<input type="color" value={t.color1} onChange={(e) => cambiar({ color1: e.target.value })} /></label><label>Color 2<input type="color" value={t.color2} onChange={(e) => cambiar({ color2: e.target.value })} /></label></div></fieldset>
    {grupo('Movimiento', 'fichas', 'movimiento', numerar(MOVIMIENTOS), () => null)}{grupo('Efecto', 'fichas', 'efecto', numerar(EFECTOS), () => null)}
    {grupo('Fondo', 'anchos', 'fondo', [...suyos.map((i) => [i, nombre(i)] as [number, string]), ...numerar(FONDOS_T)], fondoMini)}
    {grupo('Marco', 'anchos', 'marco', numerar(MARCOS_T.map((m) => m.nombre)), (i) => <img className="mm" src={urlMarco(i, '#8a1a2e', '#e8ab35')} alt="" width={840} height={420} loading="lazy" decoding="async" />)}
    <small>Lo que elijas se guarda solo. Los colores, el movimiento y los efectos son gratis; los marcos, los fondos y las acciones con precio se pagan una vez y quedan tuyos.</small>
    <Dialogo abierto={!!quiere} cerrar={() => setQuiere(null)} titulo={quiere ? `${QUE[quiere.k]}: ${quiere.nombre}` : ''}>{quiere && <>{quiere.k === 'marco' || quiere.k === 'fondo' ? <div className={`prueba-t ${quiere.k}`}><img src={quiere.k === 'marco' ? urlMarco(quiere.i, t.color1, t.color2) : urlFondo(quiere.i)} alt="" /></div> : probar(quiere)}
      <p className="texto">{!o ? 'Este no está a la venta por ahora.' : !a.abierta ? `Cuesta ${cifra(o.precio)}. La tienda está cerrada por ahora.` : falta > 0 ? `Cuesta ${cifra(o.precio)}. Te faltan ${cifra(falta)}.` : `Pagas ${cifra(o.precio)} y te quedan ${cifra(-falta)}.`}</p><Aviso>{error}</Aviso>
      <div className="botones"><button className="boton" disabled={ocupado || !o || !a.abierta || falta > 0} onClick={comprar}>{ocupado ? 'Comprando…' : 'Comprar'}</button><button className="boton sec" disabled={ocupado} onClick={() => setQuiere(null)}>Mejor no</button></div></>}</Dialogo></section>;
}

