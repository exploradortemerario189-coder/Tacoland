-- Tienda y pagos por piso. Nada viene decidido: productos, precios, montos y pisos los pone la administración.
create table tacoland.productos (
  id          int generated always as identity primary key,
  nombre      text not null check (length(trim(nombre)) between 1 and 60),
  descripcion text not null default '' check (length(descripcion) <= 200),
  item        text not null check (item ~ '^minecraft:[a-z0-9_]+$'),
  cantidad    int not null default 1 check (cantidad between 1 and 256),
  precio      bigint not null check (precio between 0 and 1000000000),
  existencias int check (existencias between 0 and 1000000),
  activo      boolean not null default true,
  creado_en   timestamptz not null default now()
);
create table tacoland.compras (
  id              bigint generated always as identity primary key,
  solicitud       text not null unique check (length(solicitud) between 8 and 80),
  participante_id int not null references tacoland.participantes(id),
  producto_id     int references tacoland.productos(id) on delete set null,
  nombre          text not null,
  item            text not null,
  cantidad        int not null check (cantidad > 0),
  unidades        int not null check (unidades between 1 and 64),
  total           bigint not null check (total >= 0),
  origen          text not null check (origen in ('juego', 'pagina')),
  estado          text not null default 'pendiente' check (estado in ('pendiente', 'entregada', 'devuelta')),
  en              timestamptz not null default now(),
  cerrada_en      timestamptz
);
create index compras_participante on tacoland.compras (participante_id, id desc);
create index compras_pendientes on tacoland.compras (participante_id) where estado = 'pendiente';
create table tacoland.economia (
  id            int primary key default 1 check (id = 1),
  tienda_abierta boolean not null default false,
  pagos_activos boolean not null default false,
  monto1        bigint check (monto1 between 0 and 1000000000),
  monto2        bigint check (monto2 between 0 and 1000000000),
  minutos       int check (minutos between 1 and 10080),
  a_quien       text check (a_quien in ('todos', 'conectados')),
  revisado_en   timestamptz not null default now(),
  check (not pagos_activos or (monto1 is not null and monto2 is not null and minutos is not null and a_quien is not null))
);
insert into tacoland.economia default values;
alter table tacoland.habitaciones add column piso int check (piso between 1 and 20);
alter table tacoland.perfiles add column segundos double precision not null default 0;
alter table tacoland.juego_vinculos add column visto timestamptz;
create table tacoland.pagos (
  id              bigint generated always as identity primary key,
  participante_id int not null references tacoland.participantes(id),
  piso            int not null,
  veces           int not null,
  monto           bigint not null,
  en              timestamptz not null default now()
);
create index pagos_participante on tacoland.pagos (participante_id, id desc);

-- Regla de Nick: pisos 1 y 2 con monto propio; desde el 3, cada piso gana la suma de los dos de abajo.
create function tacoland.monto_piso(p int) returns bigint language plpgsql stable as $$
declare a bigint; b bigint; c bigint;
begin
  select monto1, monto2 into a, b from tacoland.economia where id = 1;
  if p is null or a is null or b is null then return null; end if;
  if p = 1 then return a; end if;
  for i in 3..p loop c := a + b; a := b; b := c; end loop;
  return b;
end $$;

-- Paga lo que se haya cumplido desde la última revisión. Se llama cada vez que el juego o la página consultan; no hace falta un reloj aparte.
create function tacoland.pagar() returns void language plpgsql as $$
declare e tacoland.economia; dt double precision; f record; n int; m bigint;
begin
  select * into e from tacoland.economia where id = 1 for update;
  dt := extract(epoch from clock_timestamp() - e.revisado_en);
  if dt < 5 then return; end if;
  update tacoland.economia set revisado_en = clock_timestamp() where id = 1;
  if not e.pagos_activos then return; end if;
  -- Conectado = el juego avisó de esa persona en los últimos dos minutos y medio
  update tacoland.perfiles x set segundos = x.segundos + dt
    from tacoland.asignacion_habitacion h join tacoland.habitaciones z on z.numero = h.numero
    where h.participante_id = x.participante_id and z.piso is not null
      and (e.a_quien = 'todos' or exists (select 1 from tacoland.juego_vinculos v where v.participante_id = x.participante_id and v.visto > clock_timestamp() - interval '150 seconds' and dt < 150));
  for f in select x.participante_id, x.segundos, z.piso from tacoland.perfiles x join tacoland.asignacion_habitacion h on h.participante_id = x.participante_id
      join tacoland.habitaciones z on z.numero = h.numero where x.segundos >= e.minutos * 60 and z.piso is not null order by x.participante_id loop
    n := floor(f.segundos / (e.minutos * 60)); m := tacoland.monto_piso(f.piso) * n;
    update tacoland.perfiles set dinero = least(1000000000000, dinero + m), segundos = segundos - n * e.minutos * 60 where participante_id = f.participante_id;
    insert into tacoland.pagos (participante_id, piso, veces, monto) values (f.participante_id, f.piso, n, m);
  end loop;
end $$;

-- Compra completa en un solo paso: o se cobra y queda registrada, o no pasa nada.
create function tacoland.comprar(p int, p_producto int, p_unidades int, p_precio bigint, p_origen text, p_solicitud text) returns bigint language plpgsql as $$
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
  update tacoland.perfiles set dinero = dinero - t where participante_id = p;
  update tacoland.productos set existencias = existencias - p_unidades where id = x.id;
  insert into tacoland.compras (solicitud, participante_id, producto_id, nombre, item, cantidad, unidades, total, origen)
    values (p_solicitud, p, x.id, x.nombre, x.item, x.cantidad, p_unidades, t, p_origen) returning id into c;
  return c;
end $$;

-- Devuelve el dinero y las existencias de una compra que todavía no se entregó.
create function tacoland.devolver(p_compra bigint) returns boolean language plpgsql as $$
declare c tacoland.compras;
begin
  update tacoland.compras set estado = 'devuelta', cerrada_en = now() where id = p_compra and estado = 'pendiente' returning * into c;
  if c.id is null then return false; end if;
  update tacoland.perfiles set dinero = dinero + c.total where participante_id = c.participante_id;
  update tacoland.productos set existencias = existencias + c.unidades where id = c.producto_id;
  return true;
end $$;
alter table tacoland.productos enable row level security;
alter table tacoland.compras   enable row level security;
alter table tacoland.economia  enable row level security;
alter table tacoland.pagos     enable row level security;
revoke all on tacoland.productos, tacoland.compras, tacoland.economia, tacoland.pagos from public, anon, authenticated;
revoke all on function tacoland.monto_piso(int), tacoland.pagar(), tacoland.comprar(int, int, int, bigint, text, text), tacoland.devolver(bigint) from public;
