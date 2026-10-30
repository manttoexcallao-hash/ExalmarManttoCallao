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
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now()
);
create index if not exists fallas_activo_idx on fallas(activo_id);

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

-- Seguridad: lectura pública (prototipo); escritura solo para usuarios autenticados.
alter table etapas     enable row level security;
alter table sistemas   enable row level security;
alter table activos    enable row level security;
alter table fallas     enable row level security;
alter table repuestos  enable row level security;
alter table documentos enable row level security;

do $$
declare t text;
begin
  foreach t in array array['etapas','sistemas','activos','fallas','repuestos','documentos'] loop
    execute format('drop policy if exists "lectura publica" on %I', t);
    execute format('create policy "lectura publica" on %I for select using (true)', t);
    execute format('drop policy if exists "escritura autenticados" on %I', t);
    execute format('create policy "escritura autenticados" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

create or replace function tocar_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists activos_updated on activos;
create trigger activos_updated before update on activos for each row execute function tocar_updated_at();
