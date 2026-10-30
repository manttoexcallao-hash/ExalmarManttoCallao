-- Exalmar · Planta Callao · Gestión de activos de mantenimiento
-- Jerarquía compatible con Quant / SAP: Etapa (área) > Sistema > Equipo > Ítem mantenible
-- Roles: JEFE (admin) ve y edita todo · DELEGADO ve y reporta solo en su área.

-- =====================================================================
-- 1. TABLAS
-- =====================================================================
create table if not exists etapas (
  id          bigint generated always as identity primary key,
  codigo      text not null unique,
  nombre      text not null,
  orden       int  not null,
  estado      text not null default 'en_desarrollo' check (estado in ('activo','en_desarrollo')),
  descripcion text,
  explicacion text,                          -- explicación en lenguaje simple
  entrada     text,
  salida      text
);
alter table etapas add column if not exists explicacion text;

create table if not exists sistemas (
  id          bigint generated always as identity primary key,
  codigo      text not null unique,
  nombre      text not null,
  etapa_id    bigint not null references etapas(id) on delete cascade,
  orden       int not null default 99,
  descripcion text,
  explicacion text
);
alter table sistemas add column if not exists explicacion text;
create index if not exists sistemas_etapa_idx on sistemas(etapa_id);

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

-- Usuarios de la app. Se crea solo (pendiente) cuando el jefe agrega un usuario en
-- Supabase > Authentication; luego el jefe le asigna rol y área desde la app.
create table if not exists perfiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  nombre     text,
  rol        text check (rol in ('admin','delegado')),          -- null = pendiente
  etapa_id   bigint references etapas(id) on delete set null,   -- área del delegado
  created_at timestamptz not null default now(),
  constraint delegado_con_area check (rol is distinct from 'delegado' or etapa_id is not null)
);
create index if not exists perfiles_etapa_idx on perfiles(etapa_id);

create table if not exists fallas (
  id              bigint generated always as identity primary key,
  activo_id       bigint not null references activos(id) on delete cascade,
  fecha           timestamptz not null default now(),
  sintoma         text not null,
  causa_raiz      text,
  accion          text,
  horas_parada    numeric check (horas_parada is null or horas_parada >= 0),
  maquina_parada  boolean not null default false,
  reportado_por   text,
  created_by      uuid default auth.uid() references auth.users(id) on delete set null,
  created_at      timestamptz not null default now()
);
alter table fallas add column if not exists maquina_parada boolean not null default false;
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

create or replace function tocar_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists activos_updated on activos;
create trigger activos_updated before update on activos for each row execute function tocar_updated_at();

-- =====================================================================
-- 2. FUNCIONES DE PERMISOS (esquema "privado": no se exponen por la API)
-- =====================================================================
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

create or replace function privado.rol_actual() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles where user_id = (select auth.uid())
$$;

create or replace function privado.etapa_actual() returns bigint
language sql stable security definer set search_path = '' as $$
  select etapa_id from public.perfiles where user_id = (select auth.uid())
$$;

-- ¿El usuario puede ver/trabajar este activo? Jefe: todos. Delegado: los de su área.
create or replace function privado.activo_en_mi_area(p_activo bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.perfiles p
    join public.activos a on a.id = p_activo
    join public.sistemas s on s.id = a.sistema_id
    where p.user_id = (select auth.uid())
      and (p.rol = 'admin' or (p.rol = 'delegado' and s.etapa_id = p.etapa_id))
  )
$$;

revoke all on function privado.rol_actual() from public, anon;
revoke all on function privado.etapa_actual() from public, anon;
revoke all on function privado.activo_en_mi_area(bigint) from public, anon;
grant execute on function privado.rol_actual() to authenticated;
grant execute on function privado.etapa_actual() to authenticated;
grant execute on function privado.activo_en_mi_area(bigint) to authenticated;

-- Keep-alive: consulta mínima que llama el cron diario de Vercel (api/keep-alive.ts) para que
-- Supabase gratuito no pause el proyecto en épocas sin uso. No lee ni expone ningún dato.
create or replace function public.keep_alive() returns timestamptz
language sql stable security invoker set search_path = '' as $$ select now() $$;
revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

-- Al crear un usuario en Authentication se crea su perfil (pendiente de rol).
create or replace function privado.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (user_id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end $$;
revoke all on function privado.crear_perfil() from public, anon, authenticated;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users for each row execute function privado.crear_perfil();

-- =====================================================================
-- 3. SEGURIDAD (RLS): sin login no se ve nada
-- =====================================================================
alter table perfiles   enable row level security;
alter table etapas     enable row level security;
alter table sistemas   enable row level security;
alter table activos    enable row level security;
alter table fallas     enable row level security;
alter table repuestos  enable row level security;
alter table documentos enable row level security;

do $$
declare t text; p record;
begin
  -- borrar todas las políticas anteriores para dejar solo las de este archivo
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public'
             and tablename in ('perfiles','etapas','sistemas','activos','fallas','repuestos','documentos') loop
    execute format('drop policy %I on %I', p.policyname, p.tablename);
  end loop;

  -- mapa del proceso (etapas y sistemas): cualquier usuario con rol asignado
  foreach t in array array['etapas','sistemas'] loop
    execute format('create policy "ver con rol" on %I for select to authenticated using ((select privado.rol_actual()) is not null)', t);
  end loop;

  -- solo el jefe modifica catálogos
  foreach t in array array['etapas','sistemas','repuestos','documentos'] loop
    execute format('create policy "jefe inserta" on %I for insert to authenticated with check ((select privado.rol_actual()) = ''admin'')', t);
    execute format('create policy "jefe edita" on %I for update to authenticated using ((select privado.rol_actual()) = ''admin'') with check ((select privado.rol_actual()) = ''admin'')', t);
    execute format('create policy "jefe borra" on %I for delete to authenticated using ((select privado.rol_actual()) = ''admin'')', t);
  end loop;
end $$;

-- activos: el jefe ve todo; el delegado solo los de su área y puede cambiar su estado
create policy "ver activos de mi area" on activos for select to authenticated
  using ((select privado.activo_en_mi_area(id)));
create policy "cambiar estado en mi area" on activos for update to authenticated
  using ((select privado.activo_en_mi_area(id)))
  with check ((select privado.activo_en_mi_area(id)));
create policy "jefe inserta activos" on activos for insert to authenticated
  with check ((select privado.rol_actual()) = 'admin');
create policy "jefe borra activos" on activos for delete to authenticated
  using ((select privado.rol_actual()) = 'admin');

-- repuestos y documentos: se ven según el área del activo
create policy "ver repuestos de mi area" on repuestos for select to authenticated
  using ((select privado.activo_en_mi_area(activo_id)));
create policy "ver documentos" on documentos for select to authenticated
  using ((select privado.rol_actual()) = 'admin'
         or (activo_id is not null and (select privado.activo_en_mi_area(activo_id)))
         or (etapa_id is not null and etapa_id = (select privado.etapa_actual())));

-- fallas: se reportan y ven en el área propia; el autor o el jefe corrigen
create policy "ver fallas de mi area" on fallas for select to authenticated
  using ((select privado.activo_en_mi_area(activo_id)));
create policy "reportar en mi area" on fallas for insert to authenticated
  with check ((select privado.activo_en_mi_area(activo_id)) and created_by = (select auth.uid()));
create policy "autor o jefe edita" on fallas for update to authenticated
  using (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin')
  with check (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin');
create policy "autor o jefe borra" on fallas for delete to authenticated
  using (created_by = (select auth.uid()) or (select privado.rol_actual()) = 'admin');

-- perfiles: cada uno ve el suyo; el jefe ve y asigna roles a todos
create policy "ver mi perfil o jefe" on perfiles for select to authenticated
  using (user_id = (select auth.uid()) or (select privado.rol_actual()) = 'admin');
create policy "jefe asigna roles" on perfiles for update to authenticated
  using ((select privado.rol_actual()) = 'admin')
  with check ((select privado.rol_actual()) = 'admin');
create policy "jefe borra perfiles" on perfiles for delete to authenticated
  using ((select privado.rol_actual()) = 'admin' and user_id <> (select auth.uid()));

-- sin acceso para visitantes sin login
revoke all on etapas, sistemas, activos, fallas, repuestos, documentos, perfiles from anon;
