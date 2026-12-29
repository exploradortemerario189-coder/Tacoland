-- TACOLAND · permisos, RLS y tiempo real
-- El navegador nunca habla con las tablas privadas: solo el servidor (dueño de las tablas) las toca.
do $$
declare t record;
begin
  -- En Supabase estos roles ya existen; en un PostgreSQL común se crean para poder probar las políticas.
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;

  for t in select tablename from pg_tables where schemaname = 'tacoland' loop
    execute format('alter table tacoland.%I enable row level security', t.tablename);   -- sin políticas = todo denegado
  end loop;
end $$;

revoke all on schema tacoland from public, anon, authenticated;
revoke all on all tables in schema tacoland from public, anon, authenticated;
revoke all on all functions in schema tacoland from public, anon, authenticated;
alter default privileges in schema tacoland revoke all on tables from public, anon, authenticated;
alter default privileges in schema tacoland revoke all on functions from public, anon, authenticated;

alter table public.disponibilidad_habitaciones enable row level security;
revoke all on public.disponibilidad_habitaciones from public, anon, authenticated;
grant select on public.disponibilidad_habitaciones to anon, authenticated;
create policy "cualquiera ve si un número está libre" on public.disponibilidad_habitaciones
  for select to anon, authenticated using (true);

-- Supabase Realtime: avisa a todos los teléfonos cuando una habitación cambia
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.disponibilidad_habitaciones;
  end if;
end $$;
