-- Dinero, deuda, sanciones y fondo del perfil. Todo esto lo maneja la administración; el participante solo lo ve.
alter table tacoland.perfiles
  add column deuda  bigint not null default 0 check (deuda between 0 and 1000000000000),
  add column dinero bigint not null default 0 check (dinero between 0 and 1000000000000),
  add column fondo  smallint not null default floor(random() * 3)::smallint check (fondo between 0 and 2);
create table tacoland.sanciones (
  id              bigint generated always as identity primary key,
  participante_id int not null references tacoland.participantes(id),
  motivo          text not null check (length(motivo) between 1 and 300),
  creada_en       timestamptz not null default now()
);
create index sanciones_participante on tacoland.sanciones (participante_id);
alter table tacoland.sanciones enable row level security;
revoke all on tacoland.sanciones from public, anon, authenticated;
