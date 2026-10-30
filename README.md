# Exalmar · Gestión de activos de mantenimiento (Planta Callao)

Prototipo web del proyecto **Universidad Autónoma del Perú × Exalmar**.
**Fase 1:** digitalización de las etapas de **Descarga** y **Recepción, pesaje y almacenamiento**.

Stack: **Vite + React + TypeScript** (frontend en Vercel) y **Supabase** (Postgres + Auth).

## Qué hace

| Pantalla | Para qué sirve |
|---|---|
| **Proceso** (`/`) | Las 11 etapas de la planta en orden. Descarga y Recepción se pueden abrir; el resto aparece "en desarrollo". |
| **Etapa** (`/etapa/:codigo`) | Los sistemas de la etapa en orden de proceso. Al hacer clic en uno se ven sus equipos con sus ítems mantenibles. |
| **Ficha de activo** (`/activo/:id`) | Datos técnicos (SAP, marca, modelo, serie, potencia/capacidad), equipo padre o ítems hijos, foto en SharePoint de Quant, estado y **registro de fallas** (síntoma, causa raíz, acción, horas de parada). |
| **Activos** (`/activos`) | Buscador con filtros por sistema, tipo y pendientes. |
| **Calidad de datos** (`/calidad`) | Indicadores de lo que falta en el inventario, por sistema y por tipo de dato. |
| **Pendientes de campo** (`/pendientes`) | Checklist imprimible para verificar datos en planta con el Ing. Caro. |

Sin variables de Supabase, la app corre en **modo demo** con los 126 activos del inventario incluidos en `src/data/seed.json`. En ese modo las fallas se guardan solo en el navegador.

## Correr en local

```bash
npm install
npm run dev          # http://localhost:5173
```

## 1. Supabase (un solo archivo SQL)

Toda la base de datos (tablas, seguridad RLS y los 126 activos) está en **`supabase/exalmar_setup.sql`**.

1. Crea el proyecto en https://supabase.com (con la cuenta o el correo de la empresa).
2. Ve a **SQL Editor › New query**, pega el contenido completo de `supabase/exalmar_setup.sql` y dale a **Run**.
   Al final debe mostrar: `11 etapas · 14 sistemas · 126 activos`. Se puede ejecutar de nuevo sin borrar ni duplicar nada.
3. En **Authentication › Users › Add user** (marca *Auto Confirm User*), crea los usuarios que podrán registrar fallas y cambiar estados.
4. En **Project Settings › API**, copia el `Project URL` y la `anon public key`.

Cualquiera con el enlace puede **leer**, pero solo los usuarios autenticados pueden **escribir**.

## 2. Variables de entorno

Copia `.env.example` como `.env.local` y completa:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

## 3. Vercel

1. Sube el repositorio a GitHub.
2. En https://vercel.com, usa **Add New › Project**, importa el repositorio y deja el framework en **Vite**, que se detecta solo.
3. En **Environment Variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Haz el deploy. `vercel.json` ya redirige las rutas internas a `index.html`.

## Actualizar el inventario

Cuando Exalmar o Quant envíen un inventario corregido, primero procésalo con el Excel depurado (hoja `Inventario`) y luego ejecuta:

```bash
python scripts/generar_datos.py ruta/Exalmar_Callao_Fase1_Inventario_Depurado.xlsx
```

El script regenera `src/data/seed.json` y `supabase/exalmar_setup.sql`. El esquema base está en `scripts/plantillas/esquema.sql`; si cambias tablas, edítalo ahí y vuelve a correr el script.

## Modelo de datos

```
etapas ─< sistemas ─< activos (equipo | item, el ítem apunta a su equipo por sap_padre)
                          ├─< fallas
                          ├─< repuestos
                          └─< documentos (manuales, planos, videos de capacitación)
```

La jerarquía Unidad › Sistema › Equipo › Ítem mantenible y los N° SAP siguen el mismo esquema que usan Quant y SAP, así que más adelante se puede integrar con SAP.

## Siguientes pasos (Fase 2+)

- Cargar las etapas siguientes (cocción, prensado, secado, PAMA…) desde la hoja "DIAGRAMA DE BLOQUES".
- Generar un código QR por equipo que abra su ficha desde el celular en planta.
- Agregar pantallas para repuestos (tiempo de entrega frente a los 45 días de logística) y documentos y videos de capacitación.
- Construir un dashboard de fallas: horas de parada, MTBF, MTTR y costo estimado de parada.
- Restringir la lectura a usuarios autenticados y definir roles (operario, supervisor, administrador).
- Empaquetar como app de escritorio (Tauri o Electron) si la empresa lo requiere.
