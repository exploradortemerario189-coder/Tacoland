-- Marcos y fondos del perfil que se compran. El marco 0 y los fondos 0, 1 y 2 son gratis para todos.
create table tacoland.adornos (
  participante_id int not null references tacoland.participantes(id),
  tipo            text not null check (tipo in ('marco', 'fondo')),
  numero          int not null check (numero >= 0),
  en              timestamptz not null default now(),
  primary key (participante_id, tipo, numero)
);
alter table tacoland.adornos enable row level security;
revoke all on tacoland.adornos from public, anon, authenticated;
-- Quien ya usaba uno de los que ahora cuestan, se lo queda
insert into tacoland.adornos (participante_id, tipo, numero) select participante_id, 'marco', marco from tacoland.perfiles where marco > 0 union all select participante_id, 'fondo', fondo from tacoland.perfiles where fondo > 2;

-- Un adorno comprado queda entregado al momento, y nadie lo paga dos veces.
create function tacoland.recibir_adorno() returns trigger language plpgsql as $$
declare p text[];
begin
  p := regexp_match(new.item, '^deco:(marco|fondo)_(\d+)$'); if p is null then return new; end if;
  if new.unidades <> 1 then raise exception 'UNIDADES_INVALIDAS'; end if;
  insert into tacoland.adornos (participante_id, tipo, numero) values (new.participante_id, p[1], p[2]::int) on conflict do nothing;
  if not found then raise exception 'YA_LO_TIENES'; end if;
  new.estado := 'entregada'; new.cerrada_en := now(); return new;
end $$;
create trigger recibir_adorno before insert on tacoland.compras for each row execute function tacoland.recibir_adorno();
revoke all on function tacoland.recibir_adorno() from public;
