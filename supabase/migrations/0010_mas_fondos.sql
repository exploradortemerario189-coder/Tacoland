-- Hay más fondos para elegir. El tope exacto lo revisa el servidor.
alter table tacoland.perfiles drop constraint if exists perfiles_fondo_check, add constraint perfiles_fondo_check check (fondo between 0 and 99);
