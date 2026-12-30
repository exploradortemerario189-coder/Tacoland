-- Catálogo completo con variantes, muebles del complemento del servidor, pagos con un solo reloj y dinero que nadie puede cambiar a mano.
alter table tacoland.productos drop constraint productos_item_check;
alter table tacoland.productos add constraint productos_item_check check (item ~ '^[A-Za-z0-9_.-]+:[A-Za-z0-9_./-]+$' and length(item) <= 150);
alter table tacoland.productos drop constraint productos_nombre_check;
alter table tacoland.productos add constraint productos_nombre_check check (length(trim(nombre)) between 1 and 120);
alter table tacoland.productos
  add column grupo     text not null default '',
  add column variante  text not null default '',
  add column tono      text not null default '#a87b4a' check (tono ~ '^#[0-9a-f]{6}$'),
  add column categoria text not null default 'otros',
  add column origen    text not null default 'manual' check (origen in ('manual', 'catalogo', 'mod')),
  add column tocado    timestamptz not null default now();
create unique index productos_unicos on tacoland.productos (item) where origen <> 'manual';
create function tacoland.marcar_producto() returns trigger language plpgsql as $$
begin if new is distinct from old then new.tocado := clock_timestamp(); end if; return new; end $$;
create trigger marcar_producto before update on tacoland.productos for each row execute function tacoland.marcar_producto();

-- Reglas de Nick: piso 1 = 1000, piso 2 = 2000, cada 6 horas desde que se pulsa Empezar.
alter table tacoland.economia
  add column catalogo    int not null default 0,
  add column empezado_en timestamptz,
  add column transcurrido double precision not null default 0,
  add column repartidos  int not null default 0;
update tacoland.economia set monto1 = 1000, monto2 = 2000, minutos = 360, a_quien = 'todos', pagos_activos = false;

-- El dinero solo se mueve con pagos, compras y devoluciones. Ni el panel ni nadie más puede cambiarlo.
create function tacoland.cuidar_dinero() returns trigger language plpgsql as $$
begin
  if (case when tg_op = 'INSERT' then new.dinero <> 0 else new.dinero is distinct from old.dinero end) and coalesce(current_setting('tacoland.mueve', true), '') <> 'si' then raise exception 'DINERO_PROTEGIDO'; end if;
  return new;
end $$;
create trigger cuidar_dinero before insert or update on tacoland.perfiles for each row execute function tacoland.cuidar_dinero();
create function tacoland.mover_dinero(p int, m bigint) returns void language plpgsql as $$
begin
  perform set_config('tacoland.mueve', 'si', true);
  update tacoland.perfiles set dinero = least(1000000000000, dinero + m) where participante_id = p;
  perform set_config('tacoland.mueve', '', true);
end $$;

-- Un solo reloj para todos: cuenta desde Empezar, se detiene en pausa y paga una vez por cada vuelta completa.
create or replace function tacoland.pagar() returns void language plpgsql as $$
declare e tacoland.economia; f record; n int; m bigint; t double precision;
begin
  select * into e from tacoland.economia where id = 1;
  if not e.pagos_activos or extract(epoch from clock_timestamp() - e.revisado_en) < 5 then return; end if;
  select * into e from tacoland.economia where id = 1 for update;
  if not e.pagos_activos then return; end if;
  t := e.transcurrido + greatest(0, extract(epoch from clock_timestamp() - e.revisado_en));
  n := floor(t / (e.minutos * 60)) - e.repartidos;
  update tacoland.economia set transcurrido = t, revisado_en = clock_timestamp(), repartidos = e.repartidos + n where id = 1;
  if n < 1 then return; end if;
  for f in select h.participante_id, z.piso from tacoland.asignacion_habitacion h join tacoland.habitaciones z on z.numero = h.numero where z.piso is not null order by 1 loop
    m := tacoland.monto_piso(f.piso) * n;
    perform tacoland.mover_dinero(f.participante_id, m);
    insert into tacoland.pagos (participante_id, piso, veces, monto) values (f.participante_id, f.piso, n, m);
  end loop;
end $$;
alter table tacoland.perfiles drop column segundos;

create or replace function tacoland.comprar(p int, p_producto int, p_unidades int, p_precio bigint, p_origen text, p_solicitud text) returns bigint language plpgsql as $$
declare x tacoland.productos; v bigint; t bigint; c bigint;
begin
  select id into c from tacoland.compras where solicitud = p_solicitud and participante_id = p;
  if c is not null then return c; end if;
  if not (select tienda_abierta from tacoland.economia where id = 1) then raise exception 'TIENDA_CERRADA'; end if;
  if not exists (select 1 from tacoland.asignacion_identidad i join tacoland.asignacion_habitacion h using (participante_id) where i.participante_id = p) then raise exception 'SIN_TERMINAR'; end if;
  if p_unidades is null or p_unidades not between 1 and 64 then raise exception 'UNIDADES_INVALIDAS'; end if;
  select dinero into v from tacoland.perfiles where participante_id = p for update;
  select id into c from tacoland.compras where solicitud = p_solicitud and participante_id = p;
  if c is not null then return c; end if;
  select * into x from tacoland.productos where id = p_producto and activo for update;
  if x.id is null then raise exception 'PRODUCTO_NO_DISPONIBLE'; end if;
  if x.precio <> p_precio then raise exception 'PRECIO_CAMBIO'; end if;
  if x.existencias is not null and x.existencias < p_unidades then raise exception 'SIN_EXISTENCIAS'; end if;
  t := x.precio * p_unidades;
  if coalesce(v, 0) < t then raise exception 'SIN_DINERO'; end if;
  perform tacoland.mover_dinero(p, -t);
  update tacoland.productos set existencias = existencias - p_unidades where id = x.id and existencias is not null;
  insert into tacoland.compras (solicitud, participante_id, producto_id, nombre, item, cantidad, unidades, total, origen)
    values (p_solicitud, p, x.id, x.nombre, x.item, x.cantidad, p_unidades, t, p_origen) returning id into c;
  return c;
end $$;
create or replace function tacoland.devolver(p_compra bigint) returns boolean language plpgsql as $$
declare c tacoland.compras;
begin
  update tacoland.compras set estado = 'devuelta', cerrada_en = now() where id = p_compra and estado = 'pendiente' returning * into c;
  if c.id is null then return false; end if;
  perform tacoland.mover_dinero(c.participante_id, c.total);
  update tacoland.productos set existencias = existencias + c.unidades where id = c.producto_id and existencias is not null;
  return true;
end $$;
revoke all on function tacoland.mover_dinero(int, bigint), tacoland.cuidar_dinero(), tacoland.marcar_producto() from public;
