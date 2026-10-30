-- Exalmar · Planta Callao · Gestión de activos de mantenimiento (Fase 1)
-- Jerarquía compatible con Quant / SAP: Etapa (Unidad) > Sistema > Equipo > Ítem mantenible

create table if not exists etapas (
  id          bigint generated always as identity primary key,
  codigo      text not null unique,
  nombre      text not null,
  orden       int  not null,
  estado      text not null default 'en_desarrollo' check (estado in ('activo','en_desarrollo')),
  descripcion text,
  entrada     text,
  salida      text
);

create table if not exists sistemas (
  id          bigint generated always as identity primary key,
  codigo      text not null unique,
  nombre      text not null,
  etapa_id    bigint not null references etapas(id) on delete cascade,
  orden       int not null default 99,
  descripcion text
);

-- Equipos e ítems mantenibles en una sola tabla; el ítem apunta a su equipo por N° SAP.
create table if not exists activos (
  id             bigint generated always as identity primary key,
  inv_id         int unique,                 -- Id del inventario Quant
  sap            bigint,
  sap_padre      bigint,
  clasificacion  text not null check (clasificacion in ('equipo','item')),
  familia        text,
  descripcion    text not null,
  placa          text,
  marca          text,
  modelo         text,
  serie          text,
  linea          text,                       -- Norte / Sur / Norte y Sur
  sistema_id     bigint not null references sistemas(id) on delete restrict,
  dato_tecnico   text,
  valor          numeric,
  unidad_medida  text,
  tipo_dato      text,
  potencia_kw    numeric,
  observacion    text,
  inventariador  text,
  fecha_registro date,
  foto_url       text,
  pendientes     text,                       -- datos por verificar en campo
  estado         text not null default 'operativo' check (estado in ('operativo','observado','fuera_de_servicio')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists activos_sistema_idx on activos(sistema_id);
create index if not exists activos_sap_idx on activos(sap);
create index if not exists activos_sap_padre_idx on activos(sap_padre);

-- Fase 2: registro de fallas desde piso
create table if not exists fallas (
  id              bigint generated always as identity primary key,
  activo_id       bigint not null references activos(id) on delete cascade,
  fecha           timestamptz not null default now(),
  sintoma         text not null,
  causa_raiz      text,
  accion          text,
  horas_parada    numeric check (horas_parada is null or horas_parada >= 0),
  reportado_por   text,
  created_by      uuid default auth.uid() references auth.users(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists fallas_activo_idx on fallas(activo_id);
create index if not exists fallas_created_by_idx on fallas(created_by);

create table if not exists repuestos (
  id                   bigint generated always as identity primary key,
  activo_id            bigint not null references activos(id) on delete cascade,
  descripcion          text not null,
  codigo_material_sap  text,
  tiempo_entrega_dias  int,
  stock_minimo         int
);

create index if not exists repuestos_activo_idx on repuestos(activo_id);

create table if not exists documentos (
  id         bigint generated always as identity primary key,
  activo_id  bigint references activos(id) on delete cascade,
  etapa_id   bigint references etapas(id) on delete cascade,
  tipo       text not null check (tipo in ('manual','plano','video','ficha','foto','otro')),
  titulo     text not null,
  url        text not null
);
create index if not exists documentos_activo_idx on documentos(activo_id);
create index if not exists documentos_etapa_idx on documentos(etapa_id);
create index if not exists sistemas_etapa_idx on sistemas(etapa_id);

-- ---------------------------------------------------------------------
-- Usuarios y roles: lector (solo ve), tecnico (registra fallas y cambia estado),
-- admin (edita todo). Un usuario sin fila en perfiles solo puede leer.
-- ---------------------------------------------------------------------
create table if not exists perfiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nombre     text,
  rol        text not null default 'lector' check (rol in ('lector','tecnico','admin')),
  created_at timestamptz not null default now()
);

-- La función vive en un esquema que NO se expone por la API (no se puede llamar por /rpc).
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;
create or replace function privado.rol_actual() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles where user_id = (select auth.uid())
$$;
revoke all on function privado.rol_actual() from public, anon;
grant execute on function privado.rol_actual() to authenticated;

-- Seguridad (RLS): lectura pública explícita; escritura según rol.
alter table perfiles   enable row level security;
alter table etapas     enable row level security;
alter table sistemas   enable row level security;
alter table activos    enable row level security;
alter table fallas     enable row level security;
alter table repuestos  enable row level security;
alter table documentos enable row level security;

do $$
declare t text;
begin
  -- limpiar políticas de versiones anteriores
  foreach t in array array['etapas','sistemas','activos','fallas','repuestos','documentos'] loop
    execute format('drop policy if exists "escritura autenticados" on %I', t);
    execute format('drop policy if exists "lectura publica" on %I', t);
    execute format('create policy "lectura publica" on %I for select to anon, authenticated using (true)', t);
  end loop;
  -- catálogos: solo admin crea, edita o borra
  foreach t in array array['etapas','sistemas','repuestos','documentos'] loop
    execute format('drop policy if exists "admin inserta" on %I', t);
    execute format('drop policy if exists "admin edita" on %I', t);
    execute format('drop policy if exists "admin borra" on %I', t);
    execute format('create policy "admin inserta" on %I for insert to authenticated with check ((select privado.rol_actual()) = ''admin'')', t);
    execute format('create policy "admin edita" on %I for update to authenticated using ((select privado.rol_actual()) = ''admin'') with check ((select privado.rol_actual()) = ''admin'')', t);
    execute format('create policy "admin borra" on %I for delete to authenticated using ((select privado.rol_actual()) = ''admin'')', t);
  end loop;
end $$;

-- activos: técnico y admin actualizan (estado); solo admin crea o borra
drop policy if exists "tecnico edita activos" on activos;
drop policy if exists "admin inserta activos" on activos;
drop policy if exists "admin borra activos" on activos;
create policy "tecnico edita activos" on activos for update to authenticated
  using ((select privado.rol_actual()) in ('tecnico','admin'))
  with check ((select privado.rol_actual()) in ('tecnico','admin'));
create policy "admin inserta activos" on activos for insert to authenticated
  with check ((select privado.rol_actual()) = 'admin');
create policy "admin borra activos" on activos for delete to authenticated
  using ((select privado.rol_actual()) = 'admin');

-- fallas: técnico o admin registra a su nombre; el autor o un admin corrige o borra
drop policy if exists "tecnico registra fallas" on fallas;
drop policy if exists "autor edita fallas" on fallas;
drop policy if exists "autor borra fallas" on fallas;
create policy "tecnico registra fallas" on fallas for insert to authenticated
  with check ((select privado.rol_actual()) in ('tecnico','admin') and created_by = (select auth.uid()));
create policy "autor edita fallas" on fallas for update to authenticated
  using (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin')
  with check (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin');
create policy "autor borra fallas" on fallas for delete to authenticated
  using (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin');

-- perfiles: cada uno ve el suyo; admin gestiona todos
drop policy if exists "ver mi perfil" on perfiles;
drop policy if exists "admin gestiona perfiles" on perfiles;
create policy "ver mi perfil" on perfiles for select to authenticated
  using (user_id = (select auth.uid()) or (select privado.rol_actual()) = 'admin');
create policy "admin gestiona perfiles" on perfiles for all to authenticated
  using ((select privado.rol_actual()) = 'admin')
  with check ((select privado.rol_actual()) = 'admin');

create or replace function tocar_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists activos_updated on activos;
create trigger activos_updated before update on activos for each row execute function tocar_updated_at();
