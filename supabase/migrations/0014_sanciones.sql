-- Sanciones con efecto y duración: descuento de lo que se gana, sin tienda, o solo aviso.
alter table tacoland.sanciones
  add column efecto     text not null default 'aviso' check (efecto in ('descuento', 'tienda', 'aviso')),
  add column porcentaje int check (porcentaje between 1 and 100),
  add column hasta      timestamptz,
  add constraint sanciones_porcentaje check ((efecto = 'descuento') = (porcentaje is not null));
alter table tacoland.pagos add column bruto bigint, add column descuento int not null default 0;

-- Si hay varias a la vez se suman, sin pasar de 100 %.
create function tacoland.descuento_de(p int, t timestamptz) returns int language sql stable as $$
  select least(100, coalesce(sum(porcentaje), 0))::int from tacoland.sanciones where participante_id = p and efecto = 'descuento' and creada_en <= t and (hasta is null or hasta > t) $$;

create or replace function tacoland.pagar() returns void language plpgsql as $$
declare e tacoland.economia; f record; n int; m bigint; d int; t double precision; momento timestamptz;
begin
  select * into e from tacoland.economia where id = 1;
  if not e.pagos_activos or extract(epoch from clock_timestamp() - e.revisado_en) < 5 then return; end if;
  select * into e from tacoland.economia where id = 1 for update;
  if not e.pagos_activos then return; end if;
  t := e.transcurrido + greatest(0, extract(epoch from clock_timestamp() - e.revisado_en));
  n := floor(t / (e.minutos * 60)) - e.repartidos;
  update tacoland.economia set transcurrido = t, revisado_en = clock_timestamp(), repartidos = e.repartidos + n where id = 1;
  -- Cada pago se calcula con las sanciones que había en su momento exacto, aunque se revise después
  for c in e.repartidos + 1 .. e.repartidos + n loop
    momento := e.revisado_en + make_interval(secs => c * e.minutos * 60.0 - e.transcurrido);
    for f in select h.participante_id, z.piso from tacoland.asignacion_habitacion h join tacoland.habitaciones z on z.numero = h.numero where z.piso is not null order by 1 loop
      m := tacoland.monto_piso(f.piso); d := tacoland.descuento_de(f.participante_id, momento);
      perform tacoland.mover_dinero(f.participante_id, m - m * d / 100);
      insert into tacoland.pagos (participante_id, piso, veces, monto, bruto, descuento, en) values (f.participante_id, f.piso, 1, m - m * d / 100, m, d, momento);
    end loop;
  end loop;
end $$;

create function tacoland.revisar_sancion() returns trigger language plpgsql as $$
begin
  if exists (select 1 from tacoland.sanciones where participante_id = new.participante_id and efecto = 'tienda' and (hasta is null or hasta > now())) then raise exception 'SANCION_TIENDA'; end if;
  return new;
end $$;
create trigger revisar_sancion before insert on tacoland.compras for each row execute function tacoland.revisar_sancion();
revoke all on function tacoland.descuento_de(int, timestamptz), tacoland.revisar_sancion() from public;
