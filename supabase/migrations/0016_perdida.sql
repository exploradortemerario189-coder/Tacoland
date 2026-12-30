-- Sanción permanente: quita al momento una parte del dinero que la persona tiene, y no se devuelve aunque se borre la sanción.
alter table tacoland.sanciones drop constraint sanciones_efecto_check, drop constraint sanciones_porcentaje;
alter table tacoland.sanciones
  add column monto bigint check (monto >= 0),
  add column solicitud text,
  add constraint sanciones_efecto_check check (efecto in ('descuento', 'tienda', 'aviso', 'perdida')),
  add constraint sanciones_porcentaje check ((efecto in ('descuento', 'perdida')) = (porcentaje is not null)),
  add constraint sanciones_monto check ((efecto = 'perdida') = (monto is not null));
create unique index sanciones_solicitud on tacoland.sanciones (participante_id, solicitud) where solicitud is not null;
create function tacoland.quitar_dinero(p int, p_porcentaje int, p_motivo text, p_solicitud text) returns bigint language plpgsql as $$
declare v bigint; m bigint;
begin
  select dinero into v from tacoland.perfiles where participante_id = p for update;
  select monto into m from tacoland.sanciones where participante_id = p and solicitud = p_solicitud; if found then return m; end if;
  m := coalesce(v, 0) * p_porcentaje / 100;
  insert into tacoland.sanciones (participante_id, motivo, efecto, porcentaje, monto, solicitud) values (p, p_motivo, 'perdida', p_porcentaje, m, p_solicitud);
  perform tacoland.mover_dinero(p, -m);
  return m;
end $$;
revoke all on function tacoland.quitar_dinero(int, int, text, text) from public;
