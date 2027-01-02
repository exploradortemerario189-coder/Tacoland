-- Redes sociales: «fotos» (Antifaz) y «textos» (Rumor). Cada quien aparece con su identidad, nunca con su ID.
create table tacoland.redes (
  id            int primary key default 1 check (id = 1),
  abierta       boolean not null default true,
  revisar_fotos boolean not null default true
);
insert into tacoland.redes default values;

create table tacoland.publicaciones (
  id              int generated always as identity primary key,
  participante_id int not null references tacoland.participantes(id),
  red             text not null check (red in ('fotos', 'textos')),
  texto           text not null default '' check (length(texto) <= 500),
  comparte        int references tacoland.publicaciones(id) on delete cascade,
  estado          text not null default 'publica' check (estado in ('revision', 'publica', 'rechazada')),
  revisada        boolean not null default false,
  aviso           text check (length(aviso) <= 200),
  en              timestamptz not null default now(),
  check (red = 'fotos' or length(texto) <= 280),
  check (comparte is null or (red = 'textos' and texto = ''))
);
create index publicaciones_muro on tacoland.publicaciones (red, id desc);
create index publicaciones_de on tacoland.publicaciones (participante_id, id desc);
create unique index compartir_una_vez on tacoland.publicaciones (participante_id, comparte) where comparte is not null;
create index publicaciones_comparte on tacoland.publicaciones (comparte);

create table tacoland.publicaciones_fotos (
  publicacion_id int primary key references tacoland.publicaciones(id) on delete cascade,
  datos bytea not null check (octet_length(datos) <= 600000),
  ancho int not null check (ancho between 1 and 2000),
  alto  int not null check (alto between 1 and 2000)
);

create table tacoland.comentarios (
  id              int generated always as identity primary key,
  publicacion_id  int not null references tacoland.publicaciones(id) on delete cascade,
  participante_id int not null references tacoland.participantes(id),
  texto           text not null check (length(texto) between 1 and 280),
  oculto          boolean not null default false,
  revisado        boolean not null default false,
  en              timestamptz not null default now()
);
create index comentarios_de on tacoland.comentarios (publicacion_id, id);

create table tacoland.gustos (
  publicacion_id  int not null references tacoland.publicaciones(id) on delete cascade,
  participante_id int not null references tacoland.participantes(id),
  primary key (publicacion_id, participante_id)
);

create table tacoland.reportes (
  id              int generated always as identity primary key,
  publicacion_id  int references tacoland.publicaciones(id) on delete cascade,
  comentario_id   int references tacoland.comentarios(id) on delete cascade,
  participante_id int not null references tacoland.participantes(id),
  atendido        boolean not null default false,
  en              timestamptz not null default now(),
  check (num_nonnulls(publicacion_id, comentario_id) = 1),
  unique (publicacion_id, participante_id), unique (comentario_id, participante_id)
);

create table tacoland.silenciados (
  participante_id int primary key references tacoland.participantes(id),
  en timestamptz not null default now()
);

-- Si alguien pierde su identidad, lo que publicó con ella se va también: si no, aparecería bajo la nueva y se sabría que es la misma persona
create function tacoland.borrar_redes() returns trigger language plpgsql as $$
begin
  delete from tacoland.publicaciones where participante_id = old.participante_id;
  delete from tacoland.comentarios where participante_id = old.participante_id;
  delete from tacoland.gustos where participante_id = old.participante_id;
  return old;
end $$;
create trigger borrar_redes after delete on tacoland.asignacion_identidad for each row execute function tacoland.borrar_redes();

do $$ declare t text; begin
  foreach t in array array['redes', 'publicaciones', 'publicaciones_fotos', 'comentarios', 'gustos', 'reportes', 'silenciados'] loop
    execute format('alter table tacoland.%I enable row level security', t);
    execute format('revoke all on tacoland.%I from public, anon, authenticated', t);
  end loop;
end $$;
revoke all on all functions in schema tacoland from public, anon, authenticated;
