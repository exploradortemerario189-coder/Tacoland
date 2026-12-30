-- Cuenta de pruebas T-O-A-0-0: recorre todo como cualquiera, pero no cuenta entre los 32 ni gasta cartas, identidades o habitaciones.
alter table tacoland.participantes add column prueba boolean not null default false, add column pin_provisional boolean not null default false, add constraint provisional_solo_prueba check (prueba or not pin_provisional);
create unique index una_de_prueba on tacoland.participantes (prueba) where prueba;
alter table tacoland.asignacion_pieza alter column carta drop not null;
alter table tacoland.asignacion_pieza add constraint carta_o_prueba check (carta is not null or modalidad = 'prueba');
alter table tacoland.asignacion_identidad add column prueba boolean not null default false;
alter table tacoland.asignacion_identidad drop constraint asignacion_identidad_identidad_id_key;
create unique index identidad_unica on tacoland.asignacion_identidad (identidad_id) where not prueba;
create function tacoland.es_prueba(p int) returns boolean language sql stable as $$ select coalesce((select prueba from tacoland.participantes where id = p), false) $$;
revoke all on function tacoland.es_prueba(int) from public, anon, authenticated;

create or replace function tacoland.tope_participantes() returns trigger language plpgsql as $$
begin
  perform pg_advisory_xact_lock(770);
  if not new.prueba and (select count(*) from tacoland.participantes where not prueba) >= 32 then raise exception 'CUPO_COMPLETO'; end if;
  return new;
end $$;

create or replace function tacoland.validar_reserva() returns trigger language plpgsql as $$
declare v_real boolean := (select reservada from tacoland.tipos_pieza where id = new.tipo_id); v_admin boolean := tacoland.es_reservado(new.participante_id);
begin
  if tacoland.es_prueba(new.participante_id) then return new; end if;
  if v_real and not v_admin then raise exception 'PIEZA_RESERVADA'; end if;
  -- Un administrador solo recibe otra pieza si quedan suficientes administradores para todos los reyes y damas
  if tg_table_name = 'asignacion_pieza' and v_admin and not v_real and to_jsonb(new) ->> 'modalidad' <> 'preasignada' then
    if (select count(*) from tacoland.mazo m join tacoland.tipos_pieza t on t.id = m.tipo_id
         where t.reservada and not exists (select 1 from tacoland.asignacion_pieza x where x.carta = m.carta))
     > (select count(*) from tacoland.participantes p join tacoland.codigos_reservados r using (codigo)
         where p.id <> new.participante_id and not exists (select 1 from tacoland.asignacion_pieza x where x.participante_id = p.id))
    then raise exception 'PIEZA_RESERVADA'; end if;
  end if;
  return new;
end $$;

create or replace function tacoland.bloquear_inventario() returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('tacoland.intercambio', true), '') = 'si' then return new; end if;
  if exists (select 1 from tacoland.asignacion_pieza where carta is not null) then raise exception 'INVENTARIO_BLOQUEADO'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function tacoland.bloquear_catalogo() returns trigger language plpgsql as $$
begin
  if not tacoland.con_excepcion() and exists (select 1 from tacoland.asignacion_identidad where not prueba) then
    raise exception 'CATALOGO_BLOQUEADO';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function tacoland.validar_configuracion() returns trigger language plpgsql as $$
begin
  if new.modalidad_piezas <> old.modalidad_piezas and exists (select 1 from tacoland.asignacion_pieza where carta is not null) then
    raise exception 'REGLA_BLOQUEADA';
  end if;
  if new.habitaciones_exclusivas <> old.habitaciones_exclusivas and exists (select 1 from tacoland.asignacion_habitacion where not tacoland.es_prueba(participante_id)) then
    raise exception 'REGLA_BLOQUEADA';
  end if;
  new.actualizada_en := now();
  return new;
end $$;

create or replace function tacoland.confirmar_pieza(p int, p_carta int) returns tacoland.asignacion_pieza language plpgsql as $$
declare a tacoland.asignacion_pieza; c tacoland.configuracion; e text; v_carta int; v_tipo text; v_otra int; v_nuevo text;
        v_real boolean := false; v_reales int; v_admins int;
begin
  perform pg_advisory_xact_lock(771);
  select etapa into e from tacoland.participantes where id = p for update;
  select * into a from tacoland.asignacion_pieza where participante_id = p;
  if found then return a; end if;
  c := tacoland.exigir_abierto('pieza');
  if e <> 'pieza' then raise exception 'PASO_INVALIDO'; end if;

  -- La cuenta de pruebas recibe cualquier pieza al azar, sin sacar ninguna carta del mazo
  if tacoland.es_prueba(p) then
    select id into v_tipo from tacoland.tipos_pieza order by gen_random_uuid() limit 1;
    insert into tacoland.asignacion_pieza (participante_id, carta, tipo_id, modalidad) values (p, null, v_tipo, 'prueba') returning * into a;
    update tacoland.participantes set etapa = 'significado' where id = p;
    return a;
  end if;

  -- Sorteo entre administradores: probabilidad = reyes y damas libres / administradores sin pieza
  if tacoland.es_reservado(p) then
    select count(*) into v_reales from tacoland.mazo m join tacoland.tipos_pieza t on t.id = m.tipo_id
     where t.reservada and not exists (select 1 from tacoland.asignacion_pieza x where x.carta = m.carta);
    select count(*) into v_admins from tacoland.participantes q join tacoland.codigos_reservados r using (codigo)
     where not exists (select 1 from tacoland.asignacion_pieza x where x.participante_id = q.id);
    v_real := random() * v_admins < v_reales;
  end if;

  if c.modalidad_piezas = 'oculta' then
    select m.carta, m.tipo_id into v_carta, v_tipo from tacoland.mazo m where m.carta = p_carta;
    if not found then raise exception 'CARTA_INVALIDA'; end if;
    if exists (select 1 from tacoland.asignacion_pieza where carta = v_carta) then raise exception 'CARTA_OCUPADA'; end if;
    -- Si bajo la carta elegida no está lo que corresponde, se intercambia en secreto con otra carta libre al azar
    if (select reservada from tacoland.tipos_pieza where id = v_tipo) <> v_real then
      select m.carta, m.tipo_id into v_otra, v_nuevo from tacoland.mazo m join tacoland.tipos_pieza t on t.id = m.tipo_id
       where t.reservada = v_real and not exists (select 1 from tacoland.asignacion_pieza x where x.carta = m.carta)
       order by gen_random_uuid() limit 1;
      if not found then raise exception 'SIN_PIEZAS'; end if;
      perform set_config('tacoland.intercambio', 'si', true);
      update tacoland.mazo set tipo_id = v_tipo where carta = v_otra;
      update tacoland.mazo set tipo_id = v_nuevo where carta = v_carta;
      perform set_config('tacoland.intercambio', '', true);
      v_tipo := v_nuevo;
    end if;
  else
    if c.modalidad_piezas = 'preasignada' then
      select tipo_id into v_tipo from tacoland.piezas_previstas where participante_id = p;
      if not found then raise exception 'SIN_PIEZA_PREVISTA'; end if;
    end if;
    select m.carta, m.tipo_id into v_carta, v_tipo from tacoland.mazo m join tacoland.tipos_pieza t on t.id = m.tipo_id
     where case when v_tipo is null then t.reservada = v_real else m.tipo_id = v_tipo end
       and not exists (select 1 from tacoland.asignacion_pieza x where x.carta = m.carta)
     order by gen_random_uuid() limit 1;
    if not found then raise exception 'SIN_PIEZAS'; end if;
  end if;

  insert into tacoland.asignacion_pieza (participante_id, carta, tipo_id, modalidad)
    values (p, v_carta, v_tipo, c.modalidad_piezas) returning * into a;
  update tacoland.participantes set etapa = 'significado' where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('participante', 'pieza confirmada', p, jsonb_build_object('pieza', v_tipo, 'carta', v_carta));
  return a;
end $$;

create or replace function tacoland.asignar_identidad(p int, p_genero text default null) returns tacoland.asignacion_identidad language plpgsql as $$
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

  -- La cuenta de pruebas usa una identidad libre sin quitársela a nadie
  if tacoland.es_prueba(p) then
    select i.id into v from tacoland.identidades i order by exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id),
      case when p_genero is null or i.genero in (p_genero, 'ambos') then 1 else 2 end, gen_random_uuid() limit 1;
    insert into tacoland.asignacion_identidad (participante_id, identidad_id, genero, prueba) values (p, v, p_genero, true) returning * into a;
    update tacoland.participantes set etapa = 'identidad' where id = p;
    return a;
  end if;

  -- Los neutros se comparten: solo se entrega uno si aún alcanzarían los nombres aunque todos los que faltan fueran del otro grupo
  select count(*) into v_faltan from tacoland.participantes q where not q.prueba and not exists (select 1 from tacoland.asignacion_identidad x where x.participante_id = q.id);
  select count(*) filter (where i.genero = 'ambos'), count(*) filter (where i.genero not in ('ambos', coalesce(p_genero, 'ambos')))
    into v_neutros, v_otros from tacoland.identidades i where not exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id and not x.prueba);
  v_neutro_ok := v_otros + v_neutros >= v_faltan;

  select i.id into v from tacoland.identidades i
   where not exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id and not x.prueba)
   order by case when p_genero is null or i.genero = p_genero or (i.genero = 'ambos' and v_neutro_ok) then 1
                 when i.genero = 'ambos' then 2 else 3 end, gen_random_uuid() limit 1;
  if not found then raise exception 'SIN_IDENTIDADES'; end if;
  insert into tacoland.asignacion_identidad (participante_id, identidad_id, genero) values (p, v, p_genero) returning * into a;
  update tacoland.participantes set etapa = 'identidad' where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('servidor', 'identidad asignada', p, jsonb_build_object('identidad', v));
  return a;
end $$;

create or replace function tacoland.confirmar_habitacion(p int, p_numero int) returns tacoland.asignacion_habitacion language plpgsql as $$
declare a tacoland.asignacion_habitacion; c tacoland.configuracion; e text;
begin
  perform pg_advisory_xact_lock(773);
  select etapa into e from tacoland.participantes where id = p for update;
  select * into a from tacoland.asignacion_habitacion where participante_id = p;
  if found then return a; end if;
  c := tacoland.exigir_abierto('habitacion');
  if e <> 'habitacion' then raise exception 'PASO_INVALIDO'; end if;
  if p_numero is null or p_numero not between 1 and 32 then raise exception 'HABITACION_INVALIDA'; end if;
  if c.habitaciones_exclusivas and not tacoland.es_prueba(p) and exists (select 1 from tacoland.asignacion_habitacion where numero = p_numero and exclusiva) then
    raise exception 'HABITACION_OCUPADA';
  end if;
  insert into tacoland.asignacion_habitacion (participante_id, numero, exclusiva)
    values (p, p_numero, c.habitaciones_exclusivas and not tacoland.es_prueba(p)) returning * into a;
  update tacoland.participantes set etapa = 'final', finalizado_en = now() where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('participante', 'habitación confirmada', p, jsonb_build_object('habitacion', p_numero));
  return a;
end $$;

-- Sin PIN utilizable hasta que la administración le ponga uno desde el panel
insert into tacoland.participantes (codigo, bloque, pin_salt, pin_hash, prueba) values ('T-O-A-0-0', 'A', repeat('0', 32), repeat('0', 64), true);
insert into tacoland.perfiles (participante_id, deuda) select id, 1500000000 + floor(random() * 3000000000)::bigint from tacoland.participantes where prueba on conflict do nothing;
insert into tacoland.adornos (participante_id, tipo, numero) select p.id, 'marco', g from tacoland.participantes p, generate_series(1, 27) g where p.prueba;
insert into tacoland.adornos (participante_id, tipo, numero) select p.id, 'fondo', g from tacoland.participantes p, generate_series(3, 26) g where p.prueba;
