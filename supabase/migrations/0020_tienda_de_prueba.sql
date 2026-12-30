-- La cuenta de pruebas ve la tienda siempre abierta para grabar tutoriales. Sus compras son de mentira: no gastan existencias ni llegan a Minecraft.

create or replace function tacoland.comprar(p int, p_producto int, p_unidades int, p_precio bigint, p_origen text, p_solicitud text) returns bigint language plpgsql as $$
declare x tacoland.productos; v bigint; t bigint; c bigint;
begin
  select id into c from tacoland.compras where solicitud = p_solicitud and participante_id = p;
  if c is not null then return c; end if;
  if not (select tienda_abierta from tacoland.economia where id = 1) and not tacoland.es_prueba(p) then raise exception 'TIENDA_CERRADA'; end if;
  if not exists (select 1 from tacoland.asignacion_identidad i join tacoland.asignacion_habitacion h using (participante_id) where i.participante_id = p) then raise exception 'SIN_TERMINAR'; end if;
  if p_unidades is null or p_unidades not between 1 and 64 then raise exception 'UNIDADES_INVALIDAS'; end if;
  select dinero into v from tacoland.perfiles where participante_id = p for update;
  select id into c from tacoland.compras where solicitud = p_solicitud and participante_id = p;
  if c is not null then return c; end if;
  select * into x from tacoland.productos where id = p_producto and activo for update;
  if x.id is null then raise exception 'PRODUCTO_NO_DISPONIBLE'; end if;
  if x.precio <> p_precio then raise exception 'PRECIO_CAMBIO'; end if;
  if x.existencias is not null and x.existencias < p_unidades then raise exception 'SIN_EXISTENCIAS'; end if;
  t := x.precio * p_unidades;
  if coalesce(v, 0) < t then raise exception 'SIN_DINERO'; end if;
  perform tacoland.mover_dinero(p, -t);
  update tacoland.productos set existencias = existencias - p_unidades where id = x.id and existencias is not null and not tacoland.es_prueba(p);
  insert into tacoland.compras (solicitud, participante_id, producto_id, nombre, item, cantidad, unidades, total, origen)
    values (p_solicitud, p, x.id, x.nombre, x.item, x.cantidad, p_unidades, t, p_origen) returning id into c;
  return c;
end $$;

create or replace function tacoland.devolver(p_compra bigint) returns boolean language plpgsql as $$
declare c tacoland.compras;
begin
  update tacoland.compras set estado = 'devuelta', cerrada_en = now() where id = p_compra and estado = 'pendiente' returning * into c;
  if c.id is null then return false; end if;
  perform tacoland.mover_dinero(c.participante_id, c.total);
  update tacoland.productos set existencias = existencias + c.unidades where id = c.producto_id and existencias is not null and not tacoland.es_prueba(c.participante_id);
  return true;
end $$;

create function tacoland.recargar_prueba() returns void language plpgsql as $$
declare p int; v bigint;
begin
  select f.participante_id, f.dinero into p, v from tacoland.perfiles f join tacoland.participantes q on q.id = f.participante_id where q.prueba for update of f;
  if p is null then return; end if;
  delete from tacoland.compras where participante_id = p;
  perform tacoland.mover_dinero(p, 10000000 - v);
end $$;
revoke all on function tacoland.recargar_prueba() from public, anon, authenticated;
select tacoland.recargar_prueba();
