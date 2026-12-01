-- =====================================================================
-- DJ SMITH — esquema de base de datos
-- Pegar completo en Supabase → SQL Editor → Run.
-- Lectura publica para el contenido del sitio; las solicitudes de
-- contratacion solo se pueden insertar, nunca leer desde el navegador.
-- =====================================================================

-- ---------------------------------------------------------------- shows
create table if not exists public.shows (
  id            bigint generated always as identity primary key,
  fecha         date         not null,
  venue         text         not null,
  ciudad        text,
  url_entradas  text,
  flyer_url     text,
  publicado     boolean      not null default true,
  creado_en     timestamptz  not null default now()
);
create index if not exists shows_fecha_idx on public.shows (fecha);

-- ---------------------------------------------------------------- mixes
create table if not exists public.mixes (
  id           bigint generated always as identity primary key,
  orden        int          not null default 0,
  titulo       text         not null,
  descripcion  text,
  plays        int,
  url          text,
  portada_url  text,
  publicado    boolean      not null default true,
  creado_en    timestamptz  not null default now()
);
create index if not exists mixes_orden_idx on public.mixes (orden);

-- -------------------------------------------------------------- galeria
create table if not exists public.galeria (
  id         bigint generated always as identity primary key,
  orden      int          not null default 0,
  url        text         not null,
  alt        text,
  ancho      int,
  alto       int,
  publicado  boolean      not null default true,
  creado_en  timestamptz  not null default now()
);

-- ---------------------------------------------------------- solicitudes
create table if not exists public.solicitudes (
  id            bigint generated always as identity primary key,
  nombre        text         not null,
  contacto      text         not null,
  fecha_evento  date,
  tipo_evento   text,
  lugar         text,
  mensaje       text,
  atendida      boolean      not null default false,
  creado_en     timestamptz  not null default now()
);
create index if not exists solicitudes_creado_idx on public.solicitudes (creado_en desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.shows       enable row level security;
alter table public.mixes       enable row level security;
alter table public.galeria     enable row level security;
alter table public.solicitudes enable row level security;

-- Contenido del sitio: cualquiera puede leer lo publicado
drop policy if exists "lectura publica shows"   on public.shows;
create policy "lectura publica shows"   on public.shows
  for select to anon, authenticated using (publicado);

drop policy if exists "lectura publica mixes"   on public.mixes;
create policy "lectura publica mixes"   on public.mixes
  for select to anon, authenticated using (publicado);

drop policy if exists "lectura publica galeria" on public.galeria;
create policy "lectura publica galeria" on public.galeria
  for select to anon, authenticated using (publicado);

-- Contrataciones: el formulario inserta, nadie lee desde el navegador.
-- Los leads se consultan desde el panel de Supabase (service role).
drop policy if exists "insertar solicitud" on public.solicitudes;
create policy "insertar solicitud" on public.solicitudes
  for insert to anon, authenticated with check (true);

-- =====================================================================
-- Datos iniciales: las tres mixtapes publicadas en SoundCloud
-- =====================================================================
insert into public.mixes (orden, titulo, descripcion, plays, url) values
  (1, 'Turn Up',       'Dancehall 2008 / 2012', 204000,
      'https://soundcloud.com/djsmith_cr/dj-smith-turn-up-dancehall-20082012-mixtape'),
  (2, 'Kill The Pitch','90''s Dancehall',          null,
      'https://soundcloud.com/djsmith_cr/kill-the-pitch-90s-dancehall'),
  (3, '4nicate',       'Dancehall · Slow Wine',  10600,
      'https://soundcloud.com/djsmith_cr')
on conflict do nothing;

-- Las fechas se cargan desde el panel. Ejemplo:
-- insert into public.shows (fecha, venue, ciudad, url_entradas)
-- values ('2026-12-19', 'Casa Félix', 'San José', null);
