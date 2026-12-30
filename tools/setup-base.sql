-- =============================================================
--  Menú digital Panadería Tino · instalación en Supabase
--  Pega TODO este archivo en Supabase > SQL Editor > Run.
--  Se puede ejecutar varias veces sin duplicar nada.
-- =============================================================

-- 1) Correos que pueden editar el menú (cámbialo por el correo real)
create table if not exists public.tino_admins (
  email text primary key
);
alter table public.tino_admins enable row level security;
-- (sin políticas: nadie la lee desde la web; solo la función de abajo)

insert into public.tino_admins (email) values ('CAMBIA-ESTE-CORREO@ejemplo.com')
on conflict do nothing;

create or replace function public.tino_es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tino_admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.tino_es_admin() to anon, authenticated;

-- 2) Categorías y productos
create table if not exists public.tino_categorias (
  id      text primary key,
  nombre  text not null,
  nota    text default '',
  orden   int  default 0,
  visible boolean default true
);

create table if not exists public.tino_productos (
  id          text primary key default gen_random_uuid()::text,
  categoria   text not null references public.tino_categorias(id) on update cascade on delete restrict,
  grupo       text default '',
  nombre      text not null,
  descripcion text default '',
  precio      numeric(10,2),
  foto        text default '',
  destacado   boolean default false,
  disponible  boolean default true,
  visible     boolean default true,
  orden       int default 0,
  actualizado timestamptz default now()
);

alter table public.tino_categorias enable row level security;
alter table public.tino_productos  enable row level security;

grant select on public.tino_categorias, public.tino_productos to anon, authenticated;
grant insert, update, delete on public.tino_categorias, public.tino_productos to authenticated;

drop policy if exists "tino cat leer" on public.tino_categorias;
drop policy if exists "tino cat editar" on public.tino_categorias;
drop policy if exists "tino prod leer" on public.tino_productos;
drop policy if exists "tino prod editar" on public.tino_productos;

create policy "tino cat leer"    on public.tino_categorias for select using (true);
create policy "tino cat editar"  on public.tino_categorias for all to authenticated
  using (public.tino_es_admin()) with check (public.tino_es_admin());
create policy "tino prod leer"   on public.tino_productos  for select using (true);
create policy "tino prod editar" on public.tino_productos  for all to authenticated
  using (public.tino_es_admin()) with check (public.tino_es_admin());

-- 2b) Datos del local: dirección, horarios, Instagram, combo del día y favorito
create table if not exists public.tino_ajustes (
  id          int primary key default 1 check (id = 1),
  datos       jsonb not null default '{}'::jsonb,
  actualizado timestamptz default now()
);
alter table public.tino_ajustes enable row level security;
grant select on public.tino_ajustes to anon, authenticated;
grant insert, update on public.tino_ajustes to authenticated;
drop policy if exists "tino ajustes leer" on public.tino_ajustes;
drop policy if exists "tino ajustes editar" on public.tino_ajustes;
create policy "tino ajustes leer"   on public.tino_ajustes for select using (true);
create policy "tino ajustes editar" on public.tino_ajustes for all to authenticated
  using (public.tino_es_admin()) with check (public.tino_es_admin());

-- 3) Fotos (bucket público para ver, solo admins suben/borran)
insert into storage.buckets (id, name, public)
values ('tino-fotos', 'tino-fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "tino fotos leer"   on storage.objects;
drop policy if exists "tino fotos subir"  on storage.objects;
drop policy if exists "tino fotos cambiar" on storage.objects;
drop policy if exists "tino fotos borrar" on storage.objects;

create policy "tino fotos leer"    on storage.objects for select using (bucket_id = 'tino-fotos');
create policy "tino fotos subir"   on storage.objects for insert to authenticated
  with check (bucket_id = 'tino-fotos' and public.tino_es_admin());
create policy "tino fotos cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'tino-fotos' and public.tino_es_admin());
create policy "tino fotos borrar"  on storage.objects for delete to authenticated
  using (bucket_id = 'tino-fotos' and public.tino_es_admin());

-- 4) Que el menú se actualice solo cuando se edita (tiempo real)
do $$ begin
  begin alter publication supabase_realtime add table public.tino_productos; exception when others then null; end;
  begin alter publication supabase_realtime add table public.tino_categorias; exception when others then null; end;
  begin alter publication supabase_realtime add table public.tino_ajustes; exception when others then null; end;
end $$;
