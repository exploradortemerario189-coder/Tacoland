-- Perfil privado de cada participante. Nombre y edad los escribe la administración; el participante solo cambia su foto y su historia.
create table tacoland.perfiles (
  participante_id int primary key references tacoland.participantes(id),
  nombre          text check (length(nombre) between 1 and 80),
  edad            int  check (edad between 1 and 120),
  historia        text not null default '' check (length(historia) <= 2000),
  foto            bytea check (octet_length(foto) <= 450000),
  foto_mime       text check (foto_mime in ('image/jpeg','image/png','image/webp')),
  foto_en         timestamptz,
  actualizado_en  timestamptz not null default now(),
  check ((foto is null) = (foto_mime is null))
);
alter table tacoland.perfiles enable row level security;
revoke all on tacoland.perfiles from public, anon, authenticated;
insert into tacoland.perfiles (participante_id) select id from tacoland.participantes on conflict do nothing;
