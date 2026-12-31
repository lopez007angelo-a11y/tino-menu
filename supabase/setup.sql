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

-- Productos iniciales (de la lista de productos)
insert into public.tino_categorias (id, nombre, nota, orden, visible) values
('pan-de-jamon', 'Temporada navideña', 'Pan de jamón · solo por estas fiestas', 10, true),
('venezolanos', 'Productos venezolanos', 'El sabor de Venezuela en Quito', 15, true),
('panaderia', 'Panadería', 'Recién horneado', 20, true),
('pasteleria', 'Pastelería', null, 30, true),
('cafeteria', 'Cafetería', null, 40, true),
('comida-rapida', 'Comida rápida', 'Menú nocturno · de jueves a domingo', 50, true),
('bebidas', 'Bebidas', null, 60, true),
('snacks', 'Snacks y golosinas', null, 70, true),
('despensa', 'Despensa', 'Para llevar a casa', 80, true)
on conflict (id) do nothing;

insert into public.tino_productos (id, categoria, grupo, nombre, descripcion, precio, foto, destacado, disponible, visible, orden) values
('p001', 'pan-de-jamon', null, 'Pan de jamón tradicional', null, null, 'img/pan-jamon-tradicional.jpg', false, true, true, 10),
('p002', 'pan-de-jamon', null, 'Pan de jamón especial', null, null, 'img/pan-jamon-especial.jpg', false, true, true, 20),
('p003', 'pan-de-jamon', null, 'Pan de jamón mediano', null, null, 'img/pan-jamon-mediano.jpg', false, true, true, 30),
('p004', 'pan-de-jamon', null, 'Pan de jamón pequeño', null, null, 'img/pan-jamon-pequeno.jpg', false, true, true, 40),
('p005', 'pan-de-jamon', null, 'Rollitos de pan de jamón', null, null, 'img/rollitos.jpg', false, true, true, 50),
('p006', 'panaderia', 'Panes de sal', 'Pan francés', null, null, 'img/pan-frances.jpg', true, true, true, 10),
('p007', 'panaderia', 'Panes de sal', 'Pan andino', null, null, 'img/pan-andino.jpg', true, true, true, 20),
('p008', 'panaderia', 'Panes de sal', 'Francés x6', null, null, null, false, true, true, 30),
('p009', 'panaderia', 'Panes de sal', 'Andino x2', null, null, null, false, true, true, 40),
('p010', 'venezolanos', 'Panes', 'Acema', null, null, null, false, true, true, 50),
('p011', 'panaderia', 'Panes de sal', 'Campesino', null, null, 'img/campesino.jpg', true, true, true, 60),
('p012', 'venezolanos', 'Panes', 'Canilla', null, null, 'img/canilla.jpg', true, true, true, 40),
('p013', 'panaderia', 'Panes de sal', 'Sobado', null, null, null, false, true, true, 80),
('p014', 'panaderia', 'Panes de sal', 'Pan x3', null, null, null, false, true, true, 90),
('p015', 'panaderia', 'Panes de sal', 'Pan oferta x10', null, null, null, false, true, true, 100),
('p016', 'panaderia', 'Panes de sal', 'Pan surtido', null, null, null, false, true, true, 110),
('p017', 'panaderia', 'Panes de sal', 'Surtido x6', null, null, null, false, true, true, 120),
('p018', 'panaderia', 'Panes de sal', 'Pan de hamburguesa', null, null, null, false, true, true, 130),
('p019', 'panaderia', 'Panes de sal', 'Pan de hot dog', null, null, null, false, true, true, 140),
('p020', 'panaderia', 'Panes dulces', 'Donas', null, null, 'img/donas.jpg', false, true, true, 150),
('p021', 'panaderia', 'Panes dulces', 'Pan de guayaba', null, null, null, false, true, true, 160),
('p022', 'panaderia', 'Panes dulces', 'Andino de guayaba', null, null, null, false, true, true, 170),
('p023', 'panaderia', 'Panes dulces', 'Pan de coco', null, null, null, false, true, true, 180),
('p024', 'panaderia', 'Panes dulces', 'Pan de frutas', null, null, null, false, true, true, 190),
('p025', 'panaderia', 'Panes dulces', 'Pan de arequipe', null, null, null, false, true, true, 200),
('p026', 'panaderia', 'Panes dulces', 'Pan de chocolate (masa)', null, null, null, false, true, true, 210),
('p027', 'panaderia', 'Panes dulces', 'Pan de chocolate relleno', null, null, 'img/pan-chocolate.jpg', false, true, true, 220),
('p028', 'panaderia', 'Panes dulces', 'Pan piñita', null, null, null, false, true, true, 230),
('p029', 'panaderia', 'Panes dulces', 'Trenza dulce', null, null, null, false, true, true, 240),
('p030', 'venezolanos', 'Panes', 'Golfeados', null, null, 'img/golfeados.jpg', true, true, true, 30),
('p031', 'panaderia', 'Panes dulces', 'Bombas', null, null, null, false, true, true, 260),
('p032', 'panaderia', 'Panes dulces', 'Empanada dulce de mermelada', null, null, null, false, true, true, 270),
('p033', 'panaderia', 'Panes dulces', 'Palmeritas', null, null, null, false, true, true, 280),
('p034', 'panaderia', 'Panes dulces', 'Fagot de manzana', null, null, null, false, true, true, 290),
('p035', 'panaderia', 'Panes dulces', 'Fagot de guayaba', null, null, null, false, true, true, 300),
('p036', 'panaderia', 'Panes dulces', 'Canolo de hojaldre', null, null, null, false, true, true, 310),
('p037', 'panaderia', 'Panes dulces', 'Cacho de chocolate (hojaldre)', null, null, 'img/cacho-chocolate.jpg', true, true, true, 320),
('p038', 'panaderia', 'Panes dulces', 'Hojaldre', null, null, 'img/hojaldre.jpg', false, true, true, 330),
('p039', 'venezolanos', 'Salados', 'Cachitos de jamón y queso', null, null, 'img/cachitos.jpg', true, true, true, 20),
('p040', 'panaderia', 'Salados', 'Enrollado de jamón y queso', null, null, 'img/enrollado.jpg', false, true, true, 350),
('p041', 'panaderia', 'Salados', 'Enrollados / cachitos', null, null, null, false, true, true, 360),
('p042', 'panaderia', 'Salados', 'Pan de queso', null, null, 'img/pan-queso.jpg', true, true, true, 370),
('p043', 'venezolanos', 'Salados', 'Tequeños x25', null, null, 'img/tequenos.jpg', false, true, true, 10),
('p044', 'pasteleria', null, 'Porción de torta', null, null, 'img/torta.jpg', false, true, true, 10),
('p045', 'pasteleria', null, 'Galleta surtida', null, null, 'img/galletas.jpg', false, true, true, 20),
('p046', 'pasteleria', null, 'Milhojas individual', null, null, 'img/milhojas.jpg', false, true, true, 30),
('p047', 'pasteleria', null, 'Torta de piña individual', null, null, null, false, true, true, 40),
('p048', 'venezolanos', 'Dulces', 'Torta de quesillo individual', null, null, 'img/quesillo.jpg', false, true, true, 60),
('p049', 'pasteleria', null, 'Natilla', null, null, null, false, true, true, 60),
('p050', 'cafeteria', null, 'Americano', null, null, 'img/americano.jpg', false, true, true, 10),
('p051', 'cafeteria', null, 'Espresso', null, null, 'img/espresso.jpg', false, true, true, 20),
('p052', 'cafeteria', null, 'Capuccino', null, null, 'img/capuccino.jpg', false, true, true, 30),
('p053', 'cafeteria', null, 'Mocaccino', null, null, 'img/mocaccino.jpg', false, true, true, 40),
('p054', 'cafeteria', null, 'Latte de vainilla', null, null, 'img/latte.jpg', false, true, true, 50),
('p055', 'cafeteria', null, 'Marrón', null, null, 'img/marron.jpg', false, true, true, 60),
('p056', 'cafeteria', null, 'Café con leche', null, null, 'img/cafe-leche.jpg', false, true, true, 70),
('p057', 'comida-rapida', null, 'Hamburguesa sencilla', 'Una carne, tomate, cebolla, lechuga, jamón, queso, huevo y salsas.', 4, 'img/hamburguesa.jpg', false, true, true, 10),
('p058', 'comida-rapida', null, 'Hamburguesa doble', 'Dos carnes, tomate, cebolla, lechuga, jamón, queso, huevo, salsas y papas fritas.', 6, 'img/hamburguesa-doble.jpg', false, true, true, 20),
('p059', 'comida-rapida', null, 'Hamburguesa triple', 'Tres carnes, tomate, cebolla, lechuga, jamón, queso, huevo, salsas y papas fritas.', 8, null, false, true, true, 30),
('p060', 'comida-rapida', null, 'Club house', 'Tres pisos: jamón y queso; pollo a la plancha y huevo; tomate, lechuga, jamón y queso. Con papas fritas.', 8, 'img/clubhouse.jpg', false, true, true, 40),
('p061', 'comida-rapida', null, 'Hot dog sencillo', 'Salchicha, salsas, ensalada, papas de perro y queso rallado.', 1.5, 'img/hotdog.jpg', false, true, true, 50),
('p062', 'comida-rapida', null, 'Hot dog doble', 'Doble salchicha, salsas, ensalada, papas de perro y queso rallado.', 2, 'img/hotdog-doble.jpg', false, true, true, 60),
('p063', 'comida-rapida', null, 'Ingrediente adicional', null, 1, null, false, true, true, 70),
('p064', 'bebidas', 'Gaseosas', 'Coca-Cola 300 ml', null, null, null, false, true, true, 10),
('p065', 'bebidas', 'Gaseosas', 'Coca-Cola desechable 300 ml', null, null, null, false, true, true, 20),
('p066', 'bebidas', 'Gaseosas', 'Coca-Cola Zero 250 ml', null, null, null, false, true, true, 30),
('p067', 'bebidas', 'Gaseosas', 'Coca-Cola 1 L', null, null, null, false, true, true, 40),
('p068', 'bebidas', 'Gaseosas', 'Coca-Cola 1,35 L', null, null, null, false, true, true, 50),
('p069', 'bebidas', 'Gaseosas', 'Coca-Cola retornable 2 L', null, null, null, false, true, true, 60),
('p070', 'bebidas', 'Gaseosas', 'Fanta 300 ml', null, null, null, false, true, true, 70),
('p071', 'bebidas', 'Gaseosas', 'Fanta 1,35 L', null, null, null, false, true, true, 80),
('p072', 'bebidas', 'Gaseosas', 'Big Cola 300 ml', null, null, null, false, true, true, 90),
('p073', 'bebidas', 'Gaseosas', 'Big Cola 1,2 L', null, null, null, false, true, true, 100),
('p074', 'bebidas', 'Gaseosas', 'Fox caramel 400 ml', null, null, null, false, true, true, 110),
('p075', 'bebidas', 'Gaseosas', 'Fox caramel 2 L', null, null, null, false, true, true, 120),
('p076', 'bebidas', 'Gaseosas', 'Cifrut 1 L', null, null, null, false, true, true, 130),
('p077', 'bebidas', 'Aguas, jugos y maltas', 'Agua Cielo 625 ml', null, null, null, false, true, true, 140),
('p078', 'bebidas', 'Aguas, jugos y maltas', 'Agua Cielo 1,2 L', null, null, null, false, true, true, 150),
('p079', 'bebidas', 'Aguas, jugos y maltas', 'Agua Dasani', null, null, null, false, true, true, 160),
('p080', 'bebidas', 'Aguas, jugos y maltas', 'Jugo de naranja Del Valle 1 L', null, null, null, false, true, true, 170),
('p081', 'bebidas', 'Aguas, jugos y maltas', 'Jugo de durazno Del Valle 1 L', null, null, null, false, true, true, 180),
('p082', 'bebidas', 'Aguas, jugos y maltas', 'Nutri Malta 330 ml', null, null, null, false, true, true, 190),
('p083', 'bebidas', 'Aguas, jugos y maltas', 'Nutri Malta 550 ml', null, null, null, false, true, true, 200),
('p084', 'bebidas', 'Lácteos', 'Leche Toni chocolate 135 ml', null, null, null, false, true, true, 210),
('p085', 'bebidas', 'Lácteos', 'Leche Toni chocolate 200 ml', null, null, null, false, true, true, 220),
('p086', 'bebidas', 'Lácteos', 'Leche Toni frutilla 135 ml', null, null, null, false, true, true, 230),
('p087', 'bebidas', 'Lácteos', 'Leche Toni frutilla 200 ml', null, null, null, false, true, true, 240),
('p088', 'bebidas', 'Lácteos', 'Cafelato capuchino 250 ml', null, null, null, false, true, true, 250),
('p089', 'bebidas', 'Lácteos', 'Cafelato moca 250 ml', null, null, null, false, true, true, 260),
('p090', 'bebidas', 'Cervezas y licores', 'Cerveza Budweiser 269 ml', null, null, null, false, true, true, 270),
('p091', 'bebidas', 'Cervezas y licores', 'Cerveza Club lata 269 ml', null, null, null, false, true, true, 280),
('p092', 'bebidas', 'Cervezas y licores', 'Cerveza Corona 269 ml', null, null, null, false, true, true, 290),
('p093', 'bebidas', 'Cervezas y licores', 'Anís Cartujo 1 L', null, null, null, false, true, true, 300),
('p094', 'snacks', null, 'Doritos 43 g', null, null, null, false, true, true, 10),
('p095', 'snacks', null, 'Doritos 77 g', null, null, null, false, true, true, 20),
('p096', 'snacks', null, 'De Todito natural 55 g', null, null, null, false, true, true, 30),
('p097', 'snacks', null, 'De Todito queso 55 g', null, null, null, false, true, true, 40),
('p098', 'snacks', null, 'Cheese Tris 47 g', null, null, null, false, true, true, 50),
('p099', 'snacks', null, 'Cheese Tris 107 g', null, null, null, false, true, true, 60),
('p100', 'snacks', null, 'Cheddar Kiosco 75 g', null, null, null, false, true, true, 70),
('p101', 'snacks', null, 'Crokitos 10 g', null, null, null, false, true, true, 80),
('p102', 'snacks', null, 'Kachitos natural', null, null, null, false, true, true, 90),
('p103', 'snacks', null, 'Kachitos picantes 60 g', null, null, null, false, true, true, 100),
('p104', 'snacks', null, 'Ducales 120 g', null, null, null, false, true, true, 110),
('p105', 'snacks', null, 'Gansito surtido 27 g', null, null, null, false, true, true, 120),
('p106', 'snacks', null, 'Gelatoni 120 g', null, null, null, false, true, true, 130),
('p107', 'snacks', null, 'Gelatoni 190 g', null, null, null, false, true, true, 140),
('p108', 'despensa', 'Básicos', 'Huevos x unidad', null, null, null, false, true, true, 10),
('p109', 'despensa', 'Básicos', 'Huevos x6', null, null, null, false, true, true, 20),
('p110', 'despensa', 'Básicos', 'Huevos cubeta', null, null, null, false, true, true, 30),
('p111', 'venezolanos', 'Para llevar a casa', 'Harina P.A.N.', null, null, null, false, true, true, 70),
('p112', 'despensa', 'Básicos', 'Almidón de yuca', null, null, null, false, true, true, 50),
('p113', 'despensa', 'Básicos', 'Fósforos El Sol x40', null, null, null, false, true, true, 60),
('p114', 'despensa', 'Básicos', 'Caroreña', null, null, null, false, true, true, 70),
('p115', 'despensa', 'Lácteos y embutidos', 'Leche Vita entera 450 ml', null, null, null, false, true, true, 80),
('p116', 'despensa', 'Lácteos y embutidos', 'Leche Vita entera 1 L', null, null, null, false, true, true, 90),
('p117', 'despensa', 'Lácteos y embutidos', 'Leche Vita semidescremada 1 L', null, null, null, false, true, true, 100),
('p118', 'despensa', 'Lácteos y embutidos', 'Leche Vita descremada 1 L', null, null, null, false, true, true, 110),
('p119', 'despensa', 'Lácteos y embutidos', 'Leche Vita chocolatada 900 ml', null, null, null, false, true, true, 120),
('p120', 'despensa', 'Lácteos y embutidos', 'Mantequilla Bonella 190 g', null, null, null, false, true, true, 130),
('p121', 'despensa', 'Lácteos y embutidos', 'Mantequilla Regia 125 g', null, null, null, false, true, true, 140),
('p122', 'despensa', 'Lácteos y embutidos', 'Mantequilla Regia 220 g', null, null, null, false, true, true, 150),
('p123', 'despensa', 'Lácteos y embutidos', 'Jamonada 160 g', null, null, null, false, true, true, 160),
('p124', 'despensa', 'Lácteos y embutidos', 'Mortadela tradicional 160 g', null, null, null, false, true, true, 170),
('p125', 'despensa', 'Lácteos y embutidos', 'Mozzarella laminada', null, null, null, false, true, true, 180),
('p126', 'despensa', 'Lácteos y embutidos', 'Mix sanduchero', null, null, null, false, true, true, 190),
('p127', 'despensa', 'Lácteos y embutidos', 'Atún De Gusto 140 g', null, null, null, false, true, true, 200),
('p128', 'despensa', 'Café y chocolate', 'Café Buen Día 8 g', null, null, null, false, true, true, 210),
('p129', 'despensa', 'Café y chocolate', 'Café Buen Día 20 g', null, null, null, false, true, true, 220),
('p130', 'despensa', 'Café y chocolate', 'Café Minerva 7 g', null, null, null, false, true, true, 230),
('p131', 'despensa', 'Café y chocolate', 'Café Minerva 20 g', null, null, null, false, true, true, 240),
('p132', 'despensa', 'Café y chocolate', 'Café Minerva 70 g', null, null, null, false, true, true, 250),
('p133', 'despensa', 'Café y chocolate', 'Nescafé 10 g', null, null, null, false, true, true, 260),
('p134', 'despensa', 'Café y chocolate', 'Nescafé 20 g', null, null, null, false, true, true, 270),
('p135', 'despensa', 'Café y chocolate', 'Café Oro 8 g', null, null, null, false, true, true, 280),
('p136', 'despensa', 'Café y chocolate', 'Café Oro 15 g', null, null, null, false, true, true, 290),
('p137', 'despensa', 'Café y chocolate', 'Café Sello Rojo 50 g', null, null, null, false, true, true, 300),
('p138', 'despensa', 'Café y chocolate', 'Café Sello Rojo 125 g', null, null, null, false, true, true, 310),
('p139', 'despensa', 'Café y chocolate', 'Colcafé 8 g', null, null, null, false, true, true, 320),
('p140', 'despensa', 'Café y chocolate', 'Café D''Gusto', null, null, null, false, true, true, 330),
('p141', 'despensa', 'Café y chocolate', 'Cocoa La Universal 115 g', null, null, null, false, true, true, 340),
('p142', 'despensa', 'Café y chocolate', 'Chocolisto 15 g', null, null, null, false, true, true, 350),
('p143', 'despensa', 'Café y chocolate', 'Chocolisto 90 g', null, null, null, false, true, true, 360),
('p144', 'despensa', 'Condimentos', 'Ajo en polvo Condimensa 23 g', null, null, null, false, true, true, 370),
('p145', 'despensa', 'Condimentos', 'Anís español Condimensa 12 g', null, null, null, false, true, true, 380),
('p146', 'despensa', 'Condimentos', 'Bicarbonato Condimensa 10 g', null, null, null, false, true, true, 390),
('p147', 'despensa', 'Condimentos', 'Canela molida Condimensa 12 g', null, null, null, false, true, true, 400),
('p148', 'despensa', 'Condimentos', 'Canela en rama 4 g', null, null, null, false, true, true, 410),
('p149', 'despensa', 'Condimentos', 'Clavo de olor Condimensa 6 g', null, null, null, false, true, true, 420),
('p150', 'despensa', 'Condimentos', 'Orégano Condimensa 8 g', null, null, null, false, true, true, 430)
on conflict (id) do nothing;

insert into public.tino_ajustes (id, datos) values (1, '{"direccion":"Av. de los Nogales y Los Robles, Quito","mapa":"https://www.google.com/maps/search/?api=1&query=Panader%C3%ADa%20Tino%2C%20Av.%20de%20los%20Nogales%20y%20Los%20Robles%2C%20Quito","instagram":"panaderia_tino_","horarios":[{"dias":"Jueves a domingo","horas":"Menú nocturno"}],"combo":{"visible":true,"titulo":"Desayuno Tino","items":["2 cachitos de jamón y queso","Café con leche"],"precio":null},"temporada":{"visible":true,"titulo":"Temporada navideña","nota":"El pan de jamón de estas fiestas","ids":["p001","p002","p003","p004","p005"]},"favorito":"p039"}'::jsonb)
on conflict (id) do nothing;
