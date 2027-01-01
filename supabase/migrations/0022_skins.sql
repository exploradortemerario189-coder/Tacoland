-- Personaje del banner: la skin de cada quien y lo que hace.
alter table tacoland.tarjetas add column animacion int not null default 1 check (animacion between 0 and 99);
alter table tacoland.tarjetas add column skin bytea check (octet_length(skin) <= 70000);
alter table tacoland.tarjetas add column skin_en timestamptz;
alter table tacoland.tarjetas add constraint skin_completa check ((skin is null) = (skin_en is null));
