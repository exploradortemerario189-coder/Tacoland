-- Lo que hace cada persona casada con su pareja en su propio banner. 0 es «Cada quien lo suyo».
alter table tacoland.tarjetas add column juntos int not null default 1 check (juntos between 0 and 99);
