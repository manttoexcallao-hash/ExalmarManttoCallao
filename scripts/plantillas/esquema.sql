-- Exalmar · Planta Callao · Gestión de activos de mantenimiento
-- Jerarquía compatible con Quant / SAP: Etapa (área) > Sistema > Equipo > Ítem mantenible
-- Roles: JEFE (admin) ve y edita todo · ENCARGADO DE ÁREA (delegado) ve, atiende y reporta en su área
--        · TRABAJADOR INTERNO (trabajador) solo reporta fallas: elige el área y, si quiere, la máquina.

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
  rol        text,                                              -- admin | delegado | trabajador | null = sin acceso
  etapa_id   bigint references etapas(id) on delete set null,   -- área del delegado
  created_at timestamptz not null default now(),
  constraint delegado_con_area check (rol is distinct from 'delegado' or etapa_id is not null)
);
create index if not exists perfiles_etapa_idx on perfiles(etapa_id);
alter table perfiles add column if not exists celular text;
alter table perfiles drop constraint if exists perfiles_rol_check;
alter table perfiles add constraint perfiles_rol_check check (rol in ('admin','delegado','trabajador'));
create unique index if not exists perfiles_celular_uidx on perfiles(celular) where celular is not null;

create table if not exists fallas (
  id              bigint generated always as identity primary key,
  etapa_id        bigint references etapas(id) on delete cascade,   -- área del reporte (obligatoria)
  activo_id       bigint references activos(id) on delete cascade,  -- máquina (opcional)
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
-- Seguimiento del reporte (histórico): abierta -> en_atencion -> resuelta
alter table fallas add column if not exists detalle           text;        -- nota escrita o dictada por voz
alter table fallas add column if not exists estado            text not null default 'abierta';
alter table fallas add column if not exists audio_path        text;        -- nota de voz en Storage (bucket notas-voz)
alter table fallas add column if not exists audio_segundos    int;
alter table fallas add column if not exists reportado_celular text;
alter table fallas add column if not exists reportado_email   text;
alter table fallas add column if not exists atendido_por      text;
alter table fallas add column if not exists atendido_en       timestamptz;
alter table fallas add column if not exists solucion          text;
alter table fallas add column if not exists resuelto_por      text;
alter table fallas add column if not exists resuelto_en       timestamptz;
alter table fallas drop constraint if exists fallas_estado_check;
alter table fallas add constraint fallas_estado_check check (estado in ('abierta','en_atencion','resuelta'));
-- El reporte basta con el área; la máquina es opcional
alter table fallas add column if not exists etapa_id bigint references etapas(id) on delete cascade;
alter table fallas alter column activo_id drop not null;
update fallas f set etapa_id = s.etapa_id
  from activos a join sistemas s on s.id = a.sistema_id
 where a.id = f.activo_id and f.etapa_id is null;
alter table fallas alter column etapa_id set not null;
create index if not exists fallas_etapa_idx on fallas(etapa_id);
create index if not exists fallas_fecha_idx on fallas(fecha desc);
create index if not exists fallas_estado_idx on fallas(estado);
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

-- ¿La máquina está en una etapa habilitada? (el trabajador interno solo reporta en esas)
create or replace function privado.activo_habilitado(p_activo bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.activos a
    join public.sistemas s on s.id = a.sistema_id
    join public.etapas e on e.id = s.etapa_id
    where a.id = p_activo and e.estado = 'activo'
  )
$$;

-- ¿Puedo ver y atender los reportes de esta área? Jefe: todas. Encargado: la suya.
create or replace function privado.area_es_mia(p_etapa bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles p
    where p.user_id = (select auth.uid())
      and (p.rol = 'admin' or (p.rol = 'delegado' and p.etapa_id = p_etapa))
  )
$$;

create or replace function privado.etapa_habilitada(p_etapa bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.etapas where id = p_etapa and estado = 'activo')
$$;

revoke all on function privado.rol_actual() from public, anon;
revoke all on function privado.etapa_actual() from public, anon;
revoke all on function privado.activo_en_mi_area(bigint) from public, anon;
grant execute on function privado.rol_actual() to authenticated;
grant execute on function privado.etapa_actual() to authenticated;
grant execute on function privado.activo_en_mi_area(bigint) to authenticated;
revoke all on function privado.area_es_mia(bigint) from public, anon;
grant execute on function privado.area_es_mia(bigint) to authenticated;
revoke all on function privado.etapa_habilitada(bigint) from public, anon;
grant execute on function privado.etapa_habilitada(bigint) to authenticated;
revoke all on function privado.activo_habilitado(bigint) from public, anon;
grant execute on function privado.activo_habilitado(bigint) to authenticated;

-- Keep-alive: consulta mínima que llama el cron diario de Vercel (api/keep-alive.ts) para que
-- Supabase gratuito no pause el proyecto en épocas sin uso. No lee ni expone ningún dato.
create or replace function public.keep_alive() returns timestamptz
language sql stable security invoker set search_path = '' as $$ select now() $$;
revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

-- Celular normalizado: solo los últimos 9 dígitos (ej. "+51 987 654 321" -> "987654321")
create or replace function privado.normalizar_celular(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g'), 9), '')
$$;

-- Cuentas con rol definido de antemano (se aplica al crearlas o al correr este archivo).
create table if not exists privado.roles_iniciales (
  email         text primary key,
  rol           text not null check (rol in ('admin','delegado','trabajador')),
  etapa_codigo  text,
  nombre        text
);
insert into privado.roles_iniciales (email, rol, etapa_codigo, nombre) values
  ('jefe@exalmar.com',      'admin',    null,    'Jefe de planta'),
  ('recepcion@exalmar.com', 'delegado', 'RECEP', 'Encargado de Recepción'),
  ('descarga@exalmar.com',  'delegado', 'DESCA', 'Encargado de Descarga')
on conflict (email) do nothing;

-- Al crear un usuario (desde "Crear cuenta" en la app o en Authentication) se crea su perfil
-- con nombre y celular. Quien se registra solo queda como TRABAJADOR INTERNO (solo reporta);
-- el jefe puede cambiarlo en la pantalla Equipo.
create or replace function privado.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_cel   text := privado.normalizar_celular(new.raw_user_meta_data->>'celular');
  v_ini   privado.roles_iniciales%rowtype;
  v_etapa bigint;
  v_rol   text;
begin
  if v_cel is not null and exists (select 1 from public.perfiles where celular = v_cel) then
    v_cel := null; -- ese celular ya lo usa otra cuenta
  end if;
  select * into v_ini from privado.roles_iniciales where email = lower(new.email);
  select id into v_etapa from public.etapas where codigo = v_ini.etapa_codigo;
  v_rol := coalesce(v_ini.rol, 'trabajador');
  if v_rol = 'delegado' and v_etapa is null then v_rol := 'trabajador'; end if;
  insert into public.perfiles (user_id, email, nombre, celular, rol, etapa_id)
  values (
    -- quien se registra sin correo recibe uno interno (<celular>@celular.exalmar-mantenimiento.app) que no se muestra
    new.id, case when new.email like '%@celular.exalmar-mantenimiento.app' then null else new.email end,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nombre'), ''), v_ini.nombre, v_cel, split_part(new.email, '@', 1)),
    v_cel, v_rol, case when v_rol = 'delegado' then v_etapa end
  )
  on conflict (user_id) do nothing;
  return new;
end $$;
revoke all on function privado.crear_perfil() from public, anon, authenticated;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users for each row execute function privado.crear_perfil();

-- Ingresar con el celular: la app pide el correo que corresponde a ese número y entra con la
-- contraseña de siempre. Solo devuelve el correo si el número existe (no lista usuarios).
create or replace function public.correo_de_celular(p_celular text) returns text
language sql stable security definer set search_path = '' as $$
  select u.email from public.perfiles p join auth.users u on u.id = p.user_id
   where p.celular = privado.normalizar_celular(p_celular) limit 1
$$;
revoke all on function public.correo_de_celular(text) from public;
grant execute on function public.correo_de_celular(text) to anon, authenticated;

-- Cada reporte guarda solo quién lo hizo (nombre, celular y correo de su cuenta)
create or replace function privado.falla_completar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_p public.perfiles%rowtype;
begin
  -- si eligió máquina, el área sale de la máquina
  if new.activo_id is not null then
    select s.etapa_id into new.etapa_id
      from public.activos a join public.sistemas s on s.id = a.sistema_id
     where a.id = new.activo_id;
  end if;
  if new.etapa_id is null then
    raise exception 'Elige el área del reporte';
  end if;
  select * into v_p from public.perfiles where user_id = (select auth.uid());
  if found then
    new.reportado_por     := coalesce(v_p.nombre, v_p.email);
    new.reportado_celular := v_p.celular;
    new.reportado_email   := v_p.email;
  end if;
  if tg_op = 'INSERT' then
    new.estado := 'abierta';
    new.atendido_por := null; new.atendido_en := null;
    new.resuelto_por := null; new.resuelto_en := null; new.solucion := null;
  end if;
  return new;
end $$;
revoke all on function privado.falla_completar() from public, anon, authenticated;
drop trigger if exists fallas_completar on fallas;
create trigger fallas_completar before insert on fallas for each row execute function privado.falla_completar();

-- Al cambiar el estado de un reporte se pone la fecha y quién lo atendió / resolvió
create or replace function privado.falla_seguimiento() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_quien text;
begin
  if new.estado is distinct from old.estado then
    select coalesce(nombre, email) into v_quien from public.perfiles where user_id = (select auth.uid());
    if new.estado = 'en_atencion' then
      new.atendido_en := coalesce(new.atendido_en, now()); new.atendido_por := coalesce(new.atendido_por, v_quien);
    elsif new.estado = 'resuelta' then
      new.resuelto_en := now(); new.resuelto_por := coalesce(v_quien, new.resuelto_por);
      new.atendido_en := coalesce(new.atendido_en, now()); new.atendido_por := coalesce(new.atendido_por, v_quien);
    else
      new.resuelto_en := null; new.resuelto_por := null;
    end if;
  end if;
  return new;
end $$;
revoke all on function privado.falla_seguimiento() from public, anon, authenticated;
drop trigger if exists fallas_seguimiento on fallas;
create trigger fallas_seguimiento before update on fallas for each row execute function privado.falla_seguimiento();

-- El semáforo de la máquina sigue a sus reportes abiertos:
-- alguno la paró -> malograda · alguno abierto -> en observación · todos resueltos -> funciona bien
create or replace function privado.falla_semaforo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_activo bigint := coalesce(new.activo_id, old.activo_id);
begin
  if v_activo is null then return null; end if;  -- reporte solo con área: no cambia ningún semáforo
  update public.activos set estado = case
      when exists (select 1 from public.fallas where activo_id = v_activo and estado <> 'resuelta' and maquina_parada) then 'fuera_de_servicio'
      when exists (select 1 from public.fallas where activo_id = v_activo and estado <> 'resuelta') then 'observado'
      else 'operativo' end
  where id = v_activo;
  return null;
end $$;
revoke all on function privado.falla_semaforo() from public, anon, authenticated;
drop trigger if exists fallas_semaforo on fallas;
create trigger fallas_semaforo after insert or delete or update of estado, maquina_parada on fallas
  for each row execute function privado.falla_semaforo();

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

-- activos: el jefe ve todo; el encargado solo los de su área y puede cambiar su estado;
-- el trabajador interno ve (para elegir) las máquinas de las etapas habilitadas, sin editarlas
create policy "ver activos de mi area" on activos for select to authenticated
  using ((select privado.activo_en_mi_area(id))
         or ((select privado.rol_actual()) = 'trabajador' and privado.activo_habilitado(id)));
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

-- fallas (se controlan por área): el jefe ve todas; el encargado las de su área; el trabajador
-- las que él reportó. Reportan: jefe y trabajador en cualquier área habilitada, el encargado en
-- la suya. Atienden y resuelven: el jefe y el encargado del área. Solo el jefe borra.
create policy "ver fallas" on fallas for select to authenticated
  using ((select privado.area_es_mia(etapa_id)) or created_by = (select auth.uid()));
create policy "reportar falla" on fallas for insert to authenticated
  with check (created_by = (select auth.uid())
              and privado.etapa_habilitada(etapa_id)
              and ((select privado.rol_actual()) in ('admin', 'trabajador')
                   or ((select privado.rol_actual()) = 'delegado' and etapa_id = (select privado.etapa_actual()))));
create policy "atender o resolver" on fallas for update to authenticated
  using ((select privado.area_es_mia(etapa_id)))
  with check ((select privado.area_es_mia(etapa_id)));
create policy "jefe borra fallas" on fallas for delete to authenticated
  using ((select privado.rol_actual()) = 'admin');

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

-- =====================================================================
-- 4. NOTAS DE VOZ (Supabase Storage, bucket privado "notas-voz")
-- Cada audio se guarda en una carpeta con el id de quien lo grabó: <user_id>/<archivo>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('notas-voz', 'notas-voz', false, 10485760)          -- máx. 10 MB por audio
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "notas de voz: subir" on storage.objects;
drop policy if exists "notas de voz: escuchar" on storage.objects;
drop policy if exists "notas de voz: borrar" on storage.objects;
create policy "notas de voz: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'notas-voz'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and (select privado.rol_actual()) is not null);
-- se escucha si es tuya o si puedes ver el reporte que la usa
create policy "notas de voz: escuchar" on storage.objects for select to authenticated
  using (bucket_id = 'notas-voz'
         and ((storage.foldername(name))[1] = (select auth.uid())::text
              or exists (select 1 from public.fallas f where f.audio_path = objects.name)));
create policy "notas de voz: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'notas-voz'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select privado.rol_actual()) = 'admin'));
