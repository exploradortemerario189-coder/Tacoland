-- Las acciones del personaje (tanim) y las de pareja (tjuntos) se compran una vez, como los marcos y los fondos.
alter table tacoland.adornos drop constraint adornos_tipo_check;
alter table tacoland.adornos add constraint adornos_tipo_check check (tipo in ('marco', 'fondo', 'tmarco', 'tfondo', 'tanim', 'tjuntos'));
create or replace function tacoland.recibir_adorno() returns trigger language plpgsql as $$
declare p text[];
begin
  p := regexp_match(new.item, '^deco:(marco|fondo|tmarco|tfondo|tanim|tjuntos)_(\d+)$'); if p is null then return new; end if;
  if new.unidades <> 1 then raise exception 'UNIDADES_INVALIDAS'; end if;
  insert into tacoland.adornos (participante_id, tipo, numero) values (new.participante_id, p[1], p[2]::int) on conflict do nothing;
  if not found then raise exception 'YA_LO_TIENES'; end if;
  new.estado := 'entregada'; new.cerrada_en := now(); return new;
end $$;
-- Quien tenía puesta una que ahora se compra vuelve a la gratuita
update tacoland.tarjetas set animacion = 1 where animacion > 1;
update tacoland.tarjetas set juntos = 1 where juntos > 1;
