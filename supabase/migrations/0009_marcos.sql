-- Decoración del perfil: el participante elige el marco de su foto y su color. El tope exacto lo revisa el servidor.
alter table tacoland.perfiles
  add column marco smallint not null default 0 check (marco between 0 and 99),
  add column color smallint not null default 0 check (color between 0 and 99);
