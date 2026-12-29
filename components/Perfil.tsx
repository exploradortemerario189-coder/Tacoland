'use client';
import { useEffect, useRef, useState } from 'react';
import type { Estado } from '@/lib/estado';
import { Abanico, Simbolo } from './Arte';
import { Aviso, pedir, useAccion } from './Espectaculo';

type Datos = { nombre: string | null; edad: number | null; historia: string; foto: number | null };
const LIMITE = 2000;

/** Recorta al centro y reduce la foto en el teléfono; así pesa poco y no lleva la ubicación donde se tomó. */
export async function prepararFoto(archivo: File, lado = 720): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const i = new Image();
    await new Promise((ok, mal) => { i.onload = ok; i.onerror = () => mal(new Error('Esa imagen no se pudo leer. Prueba con otra foto.')); i.src = url; });
    const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = c.height = lado;
    const x = c.getContext('2d')!; x.fillStyle = '#f1e4cd'; x.fillRect(0, 0, lado, lado);
    x.drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, lado, lado);
    for (const q of [.86, .7, .5]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 560_000) return d; }
    return c.toDataURL('image/jpeg', .3);
  } finally { URL.revokeObjectURL(url); }
}
export default function Perfil({ e, volver }: { e: Estado; volver: () => void }) {
  const { ocupado, error, hacer } = useAccion();
  const [p, setP] = useState<Datos | null>(null), [texto, setTexto] = useState(''), [listo, setListo] = useState('');
  const archivo = useRef<HTMLInputElement>(null);
  useEffect(() => { hacer(async () => { const x = await pedir<Datos>('/api/perfil'); setP(x); setTexto(x.historia); }); }, [hacer]);
  const guardar = (c: object, ok: string) => { setListo(''); hacer(async () => { const x = await pedir<Datos>('/api/perfil', c); setP(x); if ('historia' in c) setTexto(x.historia); setListo(ok); }); };
  const cambio = !!p && texto.trim() !== p.historia;
  const salir = () => { if (!cambio || confirm('Tu historia tiene cambios sin guardar. ¿Salir de todos modos?')) volver(); };
  return <main className="escena" style={{ paddingTop: 68 }}><div className="telon salon" />
    <article className="credencial perfil sube"><Abanico className="abanico" /><h1 className="marca">Mi perfil</h1>
      <div className="retrato">{p?.foto ? <img src={`/api/perfil/foto?v=${p.foto}`} alt="Tu foto de perfil" /> : e.pieza ? <Simbolo simbolo={e.pieza.simbolo} bando={e.pieza.bando} /> : null}</div>
      <input ref={archivo} type="file" accept="image/*" hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (!f) return; setListo(''); hacer(async () => { setP(await pedir('/api/perfil', { foto: await prepararFoto(f) })); setListo('Foto guardada.'); }); }} />
      <div className="botones"><button className="boton" disabled={!p || ocupado} onClick={() => archivo.current?.click()}>{p?.foto ? 'Cambiar foto' : 'Poner una foto'}</button>{p?.foto && <button className="enlace" disabled={ocupado} onClick={() => guardar({ foto: null }, 'Foto quitada.')}>Quitar foto</button>}</div>
      <dl className="ficha">
        <div className="ancha"><dt>Nombre</dt><dd className="grande">{p ? p.nombre ?? 'Sin registrar' : '…'}</dd></div>
        <div><dt>Edad</dt><dd>{p ? p.edad ?? 'Sin registrar' : '…'}</dd></div><div><dt>ID</dt><dd className="codigo">{e.codigo}</dd></div>
        {e.identidad && <div className="ancha"><dt>Identidad en Tacoland</dt><dd className="grande">{e.identidad.nombre}</dd></div>}
        {e.pieza && <div><dt>Pieza</dt><dd className="pz"><Simbolo simbolo={e.pieza.simbolo} bando={e.pieza.bando} /><span>{e.pieza.nombre}<br /><small>{e.pieza.bando}</small></span></dd></div>}
        {e.habitacion && <div><dt>Habitación</dt><dd className="num">{e.habitacion.numero}</dd></div>}
      </dl>
      <form className="historia" onSubmit={(ev) => { ev.preventDefault(); guardar({ historia: texto }, 'Historia guardada.'); }}>
        <label htmlFor="historia">Mi historia</label><textarea id="historia" value={texto} disabled={!p} maxLength={LIMITE} rows={8} onChange={(ev) => { setTexto(ev.target.value); setListo(''); }} placeholder="Escribe aquí tu historia" aria-describedby="cuenta" />
        <small id="cuenta">{texto.length} de {LIMITE} letras</small><button className="boton" disabled={!cambio || ocupado}>{ocupado ? 'GUARDANDO…' : 'Guardar historia'}</button></form>
      {listo && <p role="status" className="hecho">{listo}</p>}
      <p className="nota-perfil">Solo tú y la administración pueden ver este perfil. Si tu nombre o tu edad no son correctos, avisa a la administración.</p>
    </article>
    <Aviso>{error}</Aviso><button className="boton sec" onClick={salir}>Volver a mi credencial</button>
  </main>;
}
