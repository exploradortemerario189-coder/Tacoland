-- TACOLAND · esquema principal
-- Todo vive en el esquema privado "tacoland", que la API pública de Supabase no expone.
create schema if not exists tacoland;

create table tacoland.participantes (
  id              int generated always as identity primary key,
  codigo          text not null unique check (codigo ~ '^T-O-[ABCD]-[0-3]-[0-9]$'),
  bloque          char(1) not null check (bloque in ('A','B','C','D')),
  pin_salt        text not null,
  pin_hash        text not null,
  etapa           text not null default 'invitacion'
                  check (etapa in ('invitacion','escenario','pieza','significado','identidad','habitacion','final')),
  intentos        int not null default 0,
  bloqueos        int not null default 0,
  bloqueado_hasta timestamptz,
  primer_ingreso  timestamptz,
  ultimo_ingreso  timestamptz,
  finalizado_en   timestamptz,
  check (substr(codigo, 5, 1) = bloque)
);

create table tacoland.sesiones (
  token_hash      text primary key,
  participante_id int not null references tacoland.participantes(id) on delete cascade,
  creada_en       timestamptz not null default now(),
  expira_en       timestamptz not null
);
create index on tacoland.sesiones (participante_id);

create table tacoland.administradores (
  id              int generated always as identity primary key,
  usuario         text not null unique,
  clave_salt      text not null,
  clave_hash      text not null,
  intentos        int not null default 0,
  bloqueado_hasta timestamptz
);
create table tacoland.sesiones_admin (
  token_hash text primary key,
  admin_id   int not null references tacoland.administradores(id) on delete cascade,
  expira_en  timestamptz not null
);
create table tacoland.fallos_ip (
  id      bigint generated always as identity primary key,
  ip_hash text not null,
  en      timestamptz not null default now()
);
create index on tacoland.fallos_ip (ip_hash, en);

-- ---------- Piezas ----------
create table tacoland.tipos_pieza (
  id             text primary key,
  nombre         text not null,
  bando          text not null check (bando in ('rojas','negras')),
  cantidad       int  not null check (cantidad between 0 and 64),
  pagina_pdf     int  not null,
  lema           text not null default '',
  descripcion    text not null default '',
  rasgos         text[] not null default '{}',
  funcion        text,                       -- la define la organización
  simbolo        jsonb not null,
  reservada      boolean not null default false,  -- solo para los códigos reservados
  orden          int not null,
  unique (nombre, bando)
);
-- Participantes que reciben las piezas reservadas (reyes y damas). Nadie más puede obtenerlas.
create table tacoland.codigos_reservados (codigo text primary key);
create function tacoland.es_reservado(p int) returns boolean language sql stable as
$$ select exists (select 1 from tacoland.participantes x join tacoland.codigos_reservados r using (codigo) where x.id = p) $$;

create table tacoland.imagenes_carta (
  tipo_id text primary key references tacoland.tipos_pieza(id),
  mime    text not null,
  ancho   int not null,
  alto    int not null,
  sha256  text not null,
  datos   bytea not null
);
-- El mazo ya barajado: qué pieza hay debajo de cada carta. Nunca sale del servidor.
create table tacoland.mazo (
  carta   int primary key check (carta > 0),
  tipo_id text not null references tacoland.tipos_pieza(id)
);
create table tacoland.piezas_previstas (
  participante_id int primary key references tacoland.participantes(id),
  tipo_id         text not null references tacoland.tipos_pieza(id)
);
create table tacoland.asignacion_pieza (
  participante_id int primary key references tacoland.participantes(id),
  carta           int not null unique references tacoland.mazo(carta),
  tipo_id         text not null references tacoland.tipos_pieza(id),
  modalidad       text not null,
  confirmada_en   timestamptz not null default now()
);

-- ---------- Identidades ----------
create table tacoland.identidades (
  id        int primary key check (id between 1 and 64),
  nombre    text not null unique check (length(trim(nombre)) between 2 and 60),
  categoria char(1) not null check (categoria in ('A','B','C','D'))
);
create table tacoland.asignacion_identidad (
  participante_id int primary key references tacoland.participantes(id),
  identidad_id    int not null unique references tacoland.identidades(id),
  asignada_en     timestamptz not null default now()
);

-- ---------- Habitaciones ----------
create table tacoland.habitaciones (numero int primary key check (numero between 1 and 32));
create table tacoland.asignacion_habitacion (
  participante_id int primary key references tacoland.participantes(id),
  numero          int not null references tacoland.habitaciones(numero),
  exclusiva       boolean not null,
  confirmada_en   timestamptz not null default now()
);
create unique index habitacion_exclusiva on tacoland.asignacion_habitacion (numero) where exclusiva;

-- ---------- Configuración e historial ----------
create table tacoland.configuracion (
  id                     int primary key default 1 check (id = 1),
  acceso_habilitado      boolean not null default true,
  etapa_piezas           boolean not null default true,
  etapa_identidades      boolean not null default true,
  etapa_habitaciones     boolean not null default true,
  modalidad_piezas       text not null default 'oculta' check (modalidad_piezas in ('oculta','aleatoria','preasignada')),
  habitaciones_exclusivas boolean not null default true,
  mensajes               jsonb not null default '{}',
  actualizada_en         timestamptz not null default now()
);
create table tacoland.historial (
  id              bigint generated always as identity primary key,
  en              timestamptz not null default now(),
  actor           text not null,
  accion          text not null,
  participante_id int references tacoland.participantes(id),
  detalle         jsonb not null default '{}'
);
create index on tacoland.historial (en desc);

-- Única tabla legible desde el navegador: solo dice si un número está libre, nunca quién lo ocupa.
create table public.disponibilidad_habitaciones (
  numero  int primary key check (numero between 1 and 32),
  ocupada boolean not null default false
);

-- ================= Candados =================
create function tacoland.con_excepcion() returns boolean language sql stable as
$$ select coalesce(current_setting('tacoland.excepcion', true), '') = 'si' $$;

create function tacoland.bloquear_cambio() returns trigger language plpgsql as $$
begin
  if tacoland.con_excepcion() then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  raise exception 'ASIGNACION_BLOQUEADA';
end $$;
create trigger candado before update or delete on tacoland.asignacion_pieza      for each row execute function tacoland.bloquear_cambio();
create trigger candado before update or delete on tacoland.asignacion_identidad  for each row execute function tacoland.bloquear_cambio();
create trigger candado before update or delete on tacoland.asignacion_habitacion for each row execute function tacoland.bloquear_cambio();

create function tacoland.bloquear_historial() returns trigger language plpgsql as
$$ begin raise exception 'HISTORIAL_INALTERABLE'; end $$;
create trigger candado before update or delete on tacoland.historial for each row execute function tacoland.bloquear_historial();
create trigger candado_t before truncate on tacoland.historial             execute function tacoland.bloquear_historial();
create trigger candado_t before truncate on tacoland.asignacion_pieza      execute function tacoland.bloquear_historial();
create trigger candado_t before truncate on tacoland.asignacion_identidad  execute function tacoland.bloquear_historial();
create trigger candado_t before truncate on tacoland.asignacion_habitacion execute function tacoland.bloquear_historial();

-- Nunca más de 32 participantes
create function tacoland.tope_participantes() returns trigger language plpgsql as $$
begin
  perform pg_advisory_xact_lock(770);
  if (select count(*) from tacoland.participantes) >= 32 then raise exception 'CUPO_COMPLETO'; end if;
  return new;
end $$;
create trigger tope before insert on tacoland.participantes for each row execute function tacoland.tope_participantes();

-- El catálogo de nombres se cierra con la primera identidad entregada
create function tacoland.bloquear_catalogo() returns trigger language plpgsql as $$
begin
  if not tacoland.con_excepcion() and exists (select 1 from tacoland.asignacion_identidad) then
    raise exception 'CATALOGO_BLOQUEADO';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger candado before update or delete on tacoland.identidades for each row execute function tacoland.bloquear_catalogo();

-- El inventario y el mazo se cierran con la primera pieza entregada
create function tacoland.bloquear_inventario() returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('tacoland.intercambio', true), '') = 'si' then return new; end if;
  if exists (select 1 from tacoland.asignacion_pieza) then raise exception 'INVENTARIO_BLOQUEADO'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger candado before update of cantidad on tacoland.tipos_pieza for each row
  when (old.cantidad is distinct from new.cantidad) execute function tacoland.bloquear_inventario();
create trigger candado before insert or update or delete on tacoland.mazo for each row execute function tacoland.bloquear_inventario();

-- Última barrera: reyes y damas solo para los reservados, y los reservados solo con reyes y damas
create function tacoland.validar_reserva() returns trigger language plpgsql as $$
begin
  if (select reservada from tacoland.tipos_pieza where id = new.tipo_id) <> tacoland.es_reservado(new.participante_id) then
    raise exception 'PIEZA_RESERVADA';
  end if;
  return new;
end $$;
create trigger reserva before insert or update on tacoland.asignacion_pieza for each row execute function tacoland.validar_reserva();
create trigger reserva before insert or update on tacoland.piezas_previstas for each row execute function tacoland.validar_reserva();

create function tacoland.validar_configuracion() returns trigger language plpgsql as $$
begin
  if new.modalidad_piezas <> old.modalidad_piezas and exists (select 1 from tacoland.asignacion_pieza) then
    raise exception 'REGLA_BLOQUEADA';
  end if;
  if new.habitaciones_exclusivas <> old.habitaciones_exclusivas and exists (select 1 from tacoland.asignacion_habitacion) then
    raise exception 'REGLA_BLOQUEADA';
  end if;
  new.actualizada_en := now();
  return new;
end $$;
create trigger validar before update on tacoland.configuracion for each row execute function tacoland.validar_configuracion();

create function tacoland.publicar_disponibilidad() returns trigger language plpgsql as $$
declare n int := coalesce(new.numero, old.numero);
begin
  update public.disponibilidad_habitaciones
     set ocupada = exists (select 1 from tacoland.asignacion_habitacion where numero = n and exclusiva)
   where numero = n;
  return null;
end $$;
create trigger publicar after insert or update or delete on tacoland.asignacion_habitacion
  for each row execute function tacoland.publicar_disponibilidad();

-- ================= Operaciones definitivas =================
-- Baraja el mazo según las cantidades del inventario.
create function tacoland.barajar_mazo() returns int language plpgsql as $$
declare n int;
begin
  perform pg_advisory_xact_lock(771);
  delete from tacoland.mazo;
  insert into tacoland.mazo (carta, tipo_id)
    select row_number() over (order by gen_random_uuid()), t.id
      from tacoland.tipos_pieza t, generate_series(1, t.cantidad);
  get diagnostics n = row_count;
  return n;
end $$;

create function tacoland.exigir_abierto(p_etapa text) returns tacoland.configuracion language plpgsql as $$
declare c tacoland.configuracion;
begin
  select * into c from tacoland.configuracion where id = 1;
  if not c.acceso_habilitado then raise exception 'ACCESO_CERRADO'; end if;
  if (p_etapa = 'pieza' and not c.etapa_piezas) or (p_etapa = 'identidad' and not c.etapa_identidades)
     or (p_etapa = 'habitacion' and not c.etapa_habitaciones) then raise exception 'ETAPA_CERRADA'; end if;
  return c;
end $$;

create function tacoland.avanzar(p int, p_desde text) returns text language plpgsql as $$
declare e text; s text;
begin
  select etapa into e from tacoland.participantes where id = p for update;
  if e is distinct from p_desde then return e; end if;             -- reintento: no hace nada
  perform tacoland.exigir_abierto('');
  s := case e when 'invitacion' then 'escenario' when 'escenario' then 'pieza'
              when 'identidad' then case when exists (select 1 from tacoland.asignacion_habitacion where participante_id = p)
                                         then 'final' else 'habitacion' end end;
  if s is null then raise exception 'PASO_INVALIDO'; end if;
  update tacoland.participantes
     set etapa = s, finalizado_en = case when s = 'final' then coalesce(finalizado_en, now()) else finalizado_en end
   where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('participante', 'avance', p, jsonb_build_object('desde', e, 'hacia', s));
  return s;
end $$;

create function tacoland.confirmar_pieza(p int, p_carta int) returns tacoland.asignacion_pieza language plpgsql as $$
declare a tacoland.asignacion_pieza; c tacoland.configuracion; e text; v_carta int; v_tipo text; v_otra int; v_nuevo text;
        v_res boolean := tacoland.es_reservado(p);
begin
  perform pg_advisory_xact_lock(771);
  select etapa into e from tacoland.participantes where id = p for update;
  select * into a from tacoland.asignacion_pieza where participante_id = p;
  if found then return a; end if;
  c := tacoland.exigir_abierto('pieza');
  if e <> 'pieza' then raise exception 'PASO_INVALIDO'; end if;

  if c.modalidad_piezas = 'oculta' then
    select m.carta, m.tipo_id into v_carta, v_tipo from tacoland.mazo m where m.carta = p_carta;
    if not found then raise exception 'CARTA_INVALIDA'; end if;
    if exists (select 1 from tacoland.asignacion_pieza where carta = v_carta) then raise exception 'CARTA_OCUPADA'; end if;
    -- Si bajo la carta elegida hay una pieza que no le corresponde, se intercambia en secreto con otra
    -- carta libre al azar que sí le corresponda. Nadie, ni el participante, puede notarlo.
    if (select reservada from tacoland.tipos_pieza where id = v_tipo) <> v_res then
      select m.carta, m.tipo_id into v_otra, v_nuevo from tacoland.mazo m join tacoland.tipos_pieza t on t.id = m.tipo_id
       where t.reservada = v_res and not exists (select 1 from tacoland.asignacion_pieza x where x.carta = m.carta)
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
     where t.reservada = v_res and (v_tipo is null or m.tipo_id = v_tipo)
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

create function tacoland.asignar_identidad(p int) returns tacoland.asignacion_identidad language plpgsql as $$
declare a tacoland.asignacion_identidad; e text; v int;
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
  -- Todas las libres tienen la misma probabilidad
  select i.id into v from tacoland.identidades i
   where not exists (select 1 from tacoland.asignacion_identidad x where x.identidad_id = i.id)
   order by gen_random_uuid() limit 1;
  if not found then raise exception 'SIN_IDENTIDADES'; end if;
  insert into tacoland.asignacion_identidad (participante_id, identidad_id) values (p, v) returning * into a;
  update tacoland.participantes set etapa = 'identidad' where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('servidor', 'identidad asignada', p, jsonb_build_object('identidad', v));
  return a;
end $$;

create function tacoland.confirmar_habitacion(p int, p_numero int) returns tacoland.asignacion_habitacion language plpgsql as $$
declare a tacoland.asignacion_habitacion; c tacoland.configuracion; e text;
begin
  perform pg_advisory_xact_lock(773);
  select etapa into e from tacoland.participantes where id = p for update;
  select * into a from tacoland.asignacion_habitacion where participante_id = p;
  if found then return a; end if;
  c := tacoland.exigir_abierto('habitacion');
  if e <> 'habitacion' then raise exception 'PASO_INVALIDO'; end if;
  if p_numero is null or p_numero not between 1 and 32 then raise exception 'HABITACION_INVALIDA'; end if;
  if c.habitaciones_exclusivas and exists (select 1 from tacoland.asignacion_habitacion where numero = p_numero) then
    raise exception 'HABITACION_OCUPADA';
  end if;
  insert into tacoland.asignacion_habitacion (participante_id, numero, exclusiva)
    values (p, p_numero, c.habitaciones_exclusivas) returning * into a;
  update tacoland.participantes set etapa = 'final', finalizado_en = now() where id = p;
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('participante', 'habitación confirmada', p, jsonb_build_object('habitacion', p_numero));
  return a;
end $$;

-- Excepción administrativa. La aplicación exige contraseña, frase y motivo antes de llamarla.
-- p nulo + alcance 'evento' = reiniciar todo (para ensayos).
create function tacoland.excepcion(p int, p_alcance text, p_admin text, p_motivo text) returns void language plpgsql as $$
declare antes jsonb;
begin
  if length(trim(coalesce(p_motivo, ''))) < 5 then raise exception 'FALTA_MOTIVO'; end if;
  perform pg_advisory_xact_lock(771), pg_advisory_xact_lock(772), pg_advisory_xact_lock(773);
  perform set_config('tacoland.excepcion', 'si', true);
  if p_alcance = 'evento' then
    select jsonb_build_object(
      'piezas', (select count(*) from tacoland.asignacion_pieza),
      'identidades', (select count(*) from tacoland.asignacion_identidad),
      'habitaciones', (select count(*) from tacoland.asignacion_habitacion)) into antes;
    delete from tacoland.asignacion_habitacion;
    delete from tacoland.asignacion_identidad;
    delete from tacoland.asignacion_pieza;
    delete from tacoland.sesiones;
    update tacoland.participantes set etapa = 'invitacion', primer_ingreso = null, ultimo_ingreso = null,
      finalizado_en = null, intentos = 0, bloqueos = 0, bloqueado_hasta = null;
    perform tacoland.barajar_mazo();
  else
    if p is null or not exists (select 1 from tacoland.participantes where id = p) then raise exception 'SIN_PARTICIPANTE'; end if;
    select jsonb_build_object(
      'pieza', (select tipo_id from tacoland.asignacion_pieza where participante_id = p),
      'identidad', (select identidad_id from tacoland.asignacion_identidad where participante_id = p),
      'habitacion', (select numero from tacoland.asignacion_habitacion where participante_id = p)) into antes;
    if p_alcance not in ('pieza','identidad','habitacion','todo') then raise exception 'ALCANCE_INVALIDO'; end if;
    if p_alcance in ('habitacion','todo') then delete from tacoland.asignacion_habitacion where participante_id = p; end if;
    if p_alcance in ('identidad','todo')  then delete from tacoland.asignacion_identidad  where participante_id = p; end if;
    if p_alcance in ('pieza','todo')      then delete from tacoland.asignacion_pieza      where participante_id = p; end if;
    update tacoland.participantes x set finalizado_en = null, etapa = case
        when p_alcance = 'todo' then 'invitacion'
        when x.etapa in ('invitacion','escenario','pieza') then x.etapa
        when not exists (select 1 from tacoland.asignacion_pieza where participante_id = p) then 'pieza'
        when not exists (select 1 from tacoland.asignacion_identidad where participante_id = p) then 'significado'
        else 'habitacion' end
     where x.id = p and (p_alcance = 'todo' or (antes ->> p_alcance) is not null);
  end if;
  perform set_config('tacoland.excepcion', '', true);
  insert into tacoland.historial (actor, accion, participante_id, detalle)
    values ('admin:' || p_admin, 'EXCEPCIÓN: ' || p_alcance, p, jsonb_build_object('motivo', p_motivo, 'antes', antes));
end $$;
