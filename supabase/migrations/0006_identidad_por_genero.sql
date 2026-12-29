-- La identidad se sortea entre los nombres que corresponden a lo que indicó el participante, más los neutros.
alter table tacoland.identidades add column genero text not null default 'ambos' check (genero in ('hombre','mujer','ambos'));
alter table tacoland.asignacion_identidad add column genero text check (genero in ('hombre','mujer'));

update tacoland.identidades set genero = 'mujer' where nombre in ('Lady Magnolia','Madame Violeta','Condesa Carmesí','Lady Azahar','Condesa de las Rosas',
  'Queen','Princess','Pearl','Madame Rouge','Lady Opal','Contessa','Celestine','Lady Penumbra','La Dama del Reloj','Madame Luciérnaga','Guada');
update tacoland.identidades set genero = 'hombre' where nombre in ('Don Pistacho','Señor Waffle','Capitán Queso','Señor Espejismo','El Mago de Marfil',
  'Lord Sable','Sir Ivory','Monsieur Bleu','Doctor Cactito','Mr. Trance','Dr. Static','Titan');

drop function tacoland.asignar_identidad(int);
create function tacoland.asignar_identidad(p int, p_genero text default null) returns tacoland.asignacion_identidad language plpgsql as $$
declare a tacoland.asignacion_identidad; e text; v int; v_faltan int; v_neutros int; v_otros int; v_neutro_ok boolean;
begin
  perform pg_advisory_xact_lock(772);
  select etapa into e from tacoland.participantes where id = p for update;
  select * into a from tacoland.asignacion_identidad where participante_id = p;
  if found then
    if e = 'significado' then update tacoland.participantes set etapa = 'identidad' where id = p; end if;
    return a;
  end if;
  perform tacoland.exigir_abierto('identidad');
  if e <> 'significado' then raise exception 'PASO_INVALIDO'; end if;
  if p_genero is not null and p_genero not in ('hombre','mujer') then raise exception 'FALTA_GENERO'; end if;

  -- Los neutros se comparten: solo se entrega uno si aún alcanzarían los nombres aunque todos los que faltan fueran del otro grupo
  select count(*) into v_faltan from tacoland.participantes q where not exists (select 1 from tacoland.asignacion_identidad x where x.participante_id = q.id);
  select count(*) filter (where i.genero = 'ambos'), count(*) filter (where i.genero not in ('ambos', coalesce(p_genero, 'ambos')))
    into v_neutros, v_otros from tacoland.identidades i where not exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id);
  v_neutro_ok := v_otros + v_neutros >= v_faltan;

  select i.id into v from tacoland.identidades i
   where not exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id)
   order by case when p_genero is null or i.genero = p_genero or (i.genero = 'ambos' and v_neutro_ok) then 1
                 when i.genero = 'ambos' then 2 else 3 end, gen_random_uuid() limit 1;
  if not found then raise exception 'SIN_IDENTIDADES'; end if;
  insert into tacoland.asignacion_identidad (participante_id, identidad_id, genero) values (p, v, p_genero) returning * into a;
  update tacoland.participantes set etapa = 'identidad' where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('servidor', 'identidad asignada', p, jsonb_build_object('identidad', v));
  return a;
end $$;
revoke all on function tacoland.asignar_identidad(int, text) from public, anon, authenticated;
