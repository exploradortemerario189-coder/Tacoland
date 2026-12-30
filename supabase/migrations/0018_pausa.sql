-- En pausa se congela también el tiempo de las sanciones.
alter table tacoland.economia add column pausado_en timestamptz;
-- El reloj del espectáculo: en pausa se queda en el momento en que se pausó.
create function tacoland.reloj() returns timestamptz language sql stable as $$ select coalesce((select pausado_en from tacoland.economia where id = 1), now()) $$;
create function tacoland.congelar() returns trigger language plpgsql as $$
begin
  if old.pagos_activos and not new.pagos_activos then new.pausado_en := clock_timestamp();
  elsif new.pagos_activos and not old.pagos_activos and old.pausado_en is not null then
    update tacoland.sanciones set hasta = hasta + (clock_timestamp() - old.pausado_en) where hasta > old.pausado_en;
    new.pausado_en := null;
  end if;
  return new;
end $$;
create trigger congelar before update of pagos_activos on tacoland.economia for each row execute function tacoland.congelar();
create function tacoland.descuento_actual(p int) returns int language sql stable as $$
  select least(100, coalesce(sum(porcentaje), 0))::int from tacoland.sanciones where participante_id = p and efecto = 'descuento' and (hasta is null or hasta > tacoland.reloj()) $$;
create or replace function tacoland.revisar_sancion() returns trigger language plpgsql as $$
begin
  if exists (select 1 from tacoland.sanciones where participante_id = new.participante_id and efecto = 'tienda' and (hasta is null or hasta > tacoland.reloj())) then raise exception 'SANCION_TIENDA'; end if;
  return new;
end $$;
revoke all on function tacoland.reloj(), tacoland.congelar(), tacoland.descuento_actual(int) from public;
