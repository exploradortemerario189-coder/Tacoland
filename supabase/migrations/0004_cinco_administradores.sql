-- Cinco códigos de la administración se reparten al azar los 2 reyes, las 2 damas y 1 pieza cualquiera.
insert into tacoland.codigos_reservados values ('T-O-A-0-5') on conflict do nothing;

create or replace function tacoland.validar_reserva() returns trigger language plpgsql as $$
declare v_real boolean := (select reservada from tacoland.tipos_pieza where id = new.tipo_id); v_admin boolean := tacoland.es_reservado(new.participante_id);
begin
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
