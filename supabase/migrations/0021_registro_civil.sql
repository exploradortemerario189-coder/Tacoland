-- Registro civil: bodas, divorcios y una tarjeta decorable por persona.
alter table tacoland.economia add column precio_boda bigint not null default 10000 check (precio_boda between 0 and 1000000000);

create table tacoland.matrimonios (
  id     bigint generated always as identity primary key,
  a      int not null references tacoland.participantes(id),
  b      int not null references tacoland.participantes(id),
  pago_a bigint not null check (pago_a >= 0),
  pago_b bigint not null check (pago_b >= 0),
  en     timestamptz not null default now(),
  fin    timestamptz,
  prueba boolean not null default false,
  check (a <> b)
);
create unique index un_matrimonio_a on tacoland.matrimonios (a) where fin is null;
create unique index un_matrimonio_b on tacoland.matrimonios (b) where fin is null and not prueba;

create table tacoland.propuestas (
  id        bigint generated always as identity primary key,
  tipo      text not null check (tipo in ('boda', 'divorcio')),
  de        int not null references tacoland.participantes(id),
  para      int not null references tacoland.participantes(id),
  paga_de   bigint not null check (paga_de >= 0),
  paga_para bigint not null check (paga_para >= 0),
  en        timestamptz not null default now(),
  unique (de, tipo), check (de <> para)
);
create index propuestas_para on tacoland.propuestas (para);

create table tacoland.tarjetas (
  participante_id int primary key references tacoland.participantes(id),
  fondo      int not null default 0 check (fondo >= 0),
  marco      int not null default 0 check (marco between 0 and 99),
  color1     text not null default '#8a1a2e' check (color1 ~ '^#[0-9a-f]{6}$'),
  color2     text not null default '#e8ab35' check (color2 ~ '^#[0-9a-f]{6}$'),
  movimiento int not null default 1 check (movimiento between 0 and 99),
  efecto     int not null default 0 check (efecto between 0 and 99)
);

-- Los números menores que 100 son los fondos dibujados por la página
create table tacoland.fondos_tarjeta (
  id    int generated always as identity (start with 100) primary key,
  datos bytea not null check (octet_length(datos) <= 450000),
  mime  text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  mini  text not null check (length(mini) <= 4000),
  en    timestamptz not null default now()
);

alter table tacoland.matrimonios enable row level security;
alter table tacoland.propuestas enable row level security;
alter table tacoland.tarjetas enable row level security;
alter table tacoland.fondos_tarjeta enable row level security;
revoke all on tacoland.matrimonios, tacoland.propuestas, tacoland.tarjetas, tacoland.fondos_tarjeta from public, anon, authenticated;

alter table tacoland.adornos drop constraint adornos_tipo_check;
alter table tacoland.adornos add constraint adornos_tipo_check check (tipo in ('marco', 'fondo', 'tmarco', 'tfondo'));
create or replace function tacoland.recibir_adorno() returns trigger language plpgsql as $$
declare p text[];
begin
  p := regexp_match(new.item, '^deco:(marco|fondo|tmarco|tfondo)_(\d+)$'); if p is null then return new; end if;
  if new.unidades <> 1 then raise exception 'UNIDADES_INVALIDAS'; end if;
  insert into tacoland.adornos (participante_id, tipo, numero) values (new.participante_id, p[1], p[2]::int) on conflict do nothing;
  if not found then raise exception 'YA_LO_TIENES'; end if;
  new.estado := 'entregada'; new.cerrada_en := now(); return new;
end $$;

-- Con quién está casada una persona. Los matrimonios de la cuenta de pruebas solo existen para ella.
create function tacoland.pareja_de(p int) returns int language sql stable as $$
  select case when a = p then b else a end from tacoland.matrimonios where fin is null and ((a = p) or (b = p and not prueba)) limit 1 $$;
create function tacoland.termino(p int) returns boolean language sql stable as $$
  select exists (select 1 from tacoland.asignacion_identidad i join tacoland.asignacion_habitacion h using (participante_id) where i.participante_id = p) $$;

create function tacoland.cobrar(p int, m bigint, p_error text) returns void language plpgsql as $$
declare v bigint;
begin
  if m = 0 then return; end if;
  select dinero into v from tacoland.perfiles where participante_id = p for update;
  if coalesce(v, 0) < m then raise exception '%', p_error; end if;
  perform tacoland.mover_dinero(p, -m);
end $$;

-- Boda: siempre la acepta la otra persona. Divorcio: quien paga todo lo hace en el momento; si se reparte, la otra persona acepta su parte.
create function tacoland.proponer(p int, q int, p_tipo text, p_pago bigint) returns text language plpgsql as $$
declare precio bigint; prueba boolean := tacoland.es_prueba(p); v bigint;
begin
  perform pg_advisory_xact_lock(774);
  select precio_boda into precio from tacoland.economia where id = 1;
  if p_tipo is null or p_tipo not in ('boda', 'divorcio') or p_pago is null or p_pago < 0 or p_pago > precio then raise exception 'PAGO_INVALIDO'; end if;
  if not tacoland.termino(p) then raise exception 'SIN_TERMINAR'; end if;
  if q is null or p = q or not tacoland.termino(q) or (not prueba and tacoland.es_prueba(q)) then raise exception 'PERSONA_INVALIDA'; end if;
  if p_tipo = 'boda' then
    if tacoland.pareja_de(p) is not null then raise exception 'YA_CASADO'; end if;
    if not prueba and tacoland.pareja_de(q) is not null then raise exception 'PERSONA_CASADA'; end if;
    if exists (select 1 from tacoland.propuestas where de = q and para = p and tipo = 'boda') then raise exception 'YA_TE_PROPUSO'; end if;
  elsif tacoland.pareja_de(p) is distinct from q then raise exception 'NO_SON_PAREJA'; end if;

  if prueba or (p_tipo = 'divorcio' and p_pago = precio) then
    perform tacoland.cobrar(p, p_pago, 'SIN_DINERO');
    if p_tipo = 'boda' then insert into tacoland.matrimonios (a, b, pago_a, pago_b, prueba) values (p, q, p_pago, precio - p_pago, true);
    else
      update tacoland.matrimonios set fin = now() where fin is null and ((a = p and b = q) or (a = q and b = p and not tacoland.matrimonios.prueba)) and tacoland.matrimonios.prueba = tacoland.es_prueba(p);
      if not prueba then delete from tacoland.propuestas where tipo = 'divorcio' and (de in (p, q) or para in (p, q)); end if;
    end if;
    if not prueba then insert into tacoland.historial (actor, accion, participante_id, detalle) values ('participante', 'divorcio', p, jsonb_build_object('con', (select codigo from tacoland.participantes where id = q), 'paga', p_pago)); end if;
    return 'hecho';
  end if;

  select dinero into v from tacoland.perfiles where participante_id = p;
  if coalesce(v, 0) < p_pago then raise exception 'SIN_DINERO'; end if;
  delete from tacoland.propuestas where de = p and tipo = p_tipo;
  insert into tacoland.propuestas (tipo, de, para, paga_de, paga_para) values (p_tipo, p, q, p_pago, precio - p_pago);
  return 'enviada';
end $$;

create function tacoland.responder(p int, p_propuesta bigint, p_acepta boolean) returns text language plpgsql as $$
declare x tacoland.propuestas; precio bigint;
begin
  perform pg_advisory_xact_lock(774);
  select * into x from tacoland.propuestas where id = p_propuesta and para = p;
  if x.id is null then raise exception 'SIN_PROPUESTA'; end if;
  if not p_acepta then delete from tacoland.propuestas where id = x.id; return 'rechazada'; end if;
  select precio_boda into precio from tacoland.economia where id = 1;
  if x.paga_de + x.paga_para <> precio then raise exception 'PROPUESTA_VIEJA'; end if;
  if x.tipo = 'boda' then
    if tacoland.pareja_de(p) is not null then raise exception 'YA_CASADO'; end if;
    if tacoland.pareja_de(x.de) is not null then raise exception 'PERSONA_CASADA'; end if;
    if not tacoland.termino(x.de) or not tacoland.termino(p) then raise exception 'PERSONA_INVALIDA'; end if;
  elsif tacoland.pareja_de(p) is distinct from x.de then raise exception 'NO_SON_PAREJA'; end if;
  -- Siempre en el mismo orden, para que dos cobros a la vez no se estorben
  perform 1 from tacoland.perfiles where participante_id in (p, x.de) order by participante_id for update;
  perform tacoland.cobrar(p, x.paga_para, 'SIN_DINERO'); perform tacoland.cobrar(x.de, x.paga_de, 'PAREJA_SIN_DINERO');
  if x.tipo = 'boda' then
    insert into tacoland.matrimonios (a, b, pago_a, pago_b) values (x.de, p, x.paga_de, x.paga_para);
    delete from tacoland.propuestas where de in (p, x.de) or para in (p, x.de);
  else
    update tacoland.matrimonios set fin = now() where fin is null and not prueba and ((a = p and b = x.de) or (a = x.de and b = p));
    delete from tacoland.propuestas where id = x.id or (tipo = 'divorcio' and (de in (p, x.de) or para in (p, x.de)));
  end if;
  insert into tacoland.historial (actor, accion, participante_id, detalle) values ('participante', case x.tipo when 'boda' then 'boda' else 'divorcio' end, x.de, jsonb_build_object('con', (select codigo from tacoland.participantes where id = p), 'paga', x.paga_de, 'paga_pareja', x.paga_para));
  return 'hecho';
end $$;

-- Reiniciar el evento (o la cuenta de pruebas) también borra lo del registro civil que dependía de las identidades
create function tacoland.limpiar_civil() returns trigger language plpgsql as $$
begin
  if tacoland.es_prueba(old.participante_id) then delete from tacoland.matrimonios where a = old.participante_id;
  elsif not exists (select 1 from tacoland.asignacion_identidad where not prueba) then
    delete from tacoland.matrimonios where not prueba; delete from tacoland.propuestas;
  end if;
  return null;
end $$;
create trigger limpiar_civil after delete on tacoland.asignacion_identidad for each row execute function tacoland.limpiar_civil();
revoke all on all functions in schema tacoland from public, anon, authenticated;
