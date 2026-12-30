-- Corrección de Nick: no hay pisos, cada habitación gana según su número (1 = 1000, 2 = 2000, y desde la 3 la suma de las dos anteriores).
alter table tacoland.habitaciones drop constraint if exists habitaciones_piso_check;
update tacoland.habitaciones set piso = numero;
alter table tacoland.habitaciones alter column piso set not null, add constraint habitaciones_piso_es_numero check (piso = numero);
