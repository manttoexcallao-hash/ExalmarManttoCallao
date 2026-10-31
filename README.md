# Exalmar · Gestión de activos de mantenimiento (Planta Callao)

Prototipo web del proyecto **Universidad Autónoma del Perú × Exalmar**.

**Datos cargados:** las **11 etapas** de la Planta Callao (315 activos).
- Descarga y Recepción: 126 activos con ficha técnica completa, tomados del inventario de Quant.
- Etapas 3 a 11 (cocción, prensado, aceite, evaporadora, secado, molienda, ensaque, calderos y PAMA): 189 equipos con su N° SAP, tomados de la hoja "DIAGRAMA DE BLOQUES" de Exalmar. La ficha técnica de estos equipos está marcada como **pendiente**, para completarla con el inventario de esas áreas.
**Fase 1:** digitalización de las etapas de **Descarga** y **Recepción, pesaje y almacenamiento**.

Stack: **Vite + React + TypeScript** (frontend en Vercel) y **Supabase** (Postgres + Auth).

## Qué hace

**Primero se inicia sesión.** Sin login no se ve nada; cada persona ve solo lo que le toca.

| Rol | Qué ve y qué puede hacer |
|---|---|
| **Jefe de planta** (`admin`) | Todas las áreas, todos los problemas reportados, datos por completar y la pantalla **Equipo** para asignar roles y áreas. |
| **Delegado de área** (`delegado`) | Entra directo a **su área** (p. ej. Recepción). Ve solo esas máquinas, cambia su estado y reporta problemas. |
| Usuario nuevo (sin rol) | Ve un aviso: “el jefe todavía no te asignó un área”. |

| Pantalla | Para qué sirve |
|---|---|
| **Inicio** (jefe) | **Tablero de estado**: % de máquinas que funcionan bien, estado por etapa, horas de parada, máquinas con más reportes. Debajo, el **diagrama de flujo** de las 11 etapas; con **“Explosionar”** cada máquina aparece como un cuadrito de color (verde/amarillo/rojo) que abre su ficha. |
| **Flujograma** | El flujo completo de la planta en 3 caminos (pescado → harina, líquido → aceite, agua → PAMA) más el vapor de los calderos. Cada etapa tiene una ilustración, sus grupos de máquinas con su estado y un modo **“Recorrer paso a paso”**. |
| **Área** | Paso 1: elegir una parte del área. Paso 2: tocar una máquina. |
| **Máquina** | Semáforo (funciona bien / en observación / malograda), botón **Reportar un problema** (3 pasos), sus partes, historial y datos técnicos. |
| **Problemas** | Lista de reportes, lo más nuevo primero. |
| **Por completar** | Datos que faltan en el inventario, para imprimir y llevar a campo. |
| **Buscar** | Buscar por nombre, marca o código SAP. |
| **Equipo** (jefe) | Asignar rol y área a cada persona. |
| **¿Cómo se usa?** | Guía de 4 pasos según el rol. |

Sin variables de Supabase, la app corre en **modo demo**: en la pantalla de ingreso se elige un usuario de prueba (jefe, delegada de Recepción, delegado de Descarga o un usuario sin rol).

## Correr en local

```bash
npm install
npm run dev          # http://localhost:5173
```

## 1. Supabase (un solo archivo SQL)

Toda la base de datos (tablas, roles, seguridad RLS y los 126 activos) está en **`supabase/exalmar_setup.sql`**.

1. Crea el proyecto en https://supabase.com con la cuenta de la empresa.
2. Ve a **SQL Editor › New query**, pega el contenido completo de `supabase/exalmar_setup.sql` y dale a **Run**. Al final debe mostrar `11 etapas · 44 sistemas · 315 activos`. Se puede ejecutar de nuevo sin duplicar nada.
3. **Primer jefe:** en **Authentication › Users › Add user**, crea su usuario (marca *Auto Confirm User*). Luego ejecuta en el SQL Editor la sección 3 que está al final del archivo, cambiando el correo:
   ```sql
   update perfiles set rol = 'admin', nombre = 'Ing. Caro' where email = 'correo@empresa.com';
   ```
4. **Delegados:** créalos igual en Authentication. Aparecen como “Nuevo” en la pantalla **Equipo** de la app, y ahí el jefe les asigna el rol y el área.
5. En **Project Settings › API**, copia el `Project URL` y la `anon public key`.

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

## Que Supabase gratuito no se apague (keep-alive)

Supabase pausa los proyectos gratuitos cuando pasan unos 7 días sin actividad, por ejemplo durante la veda. Para evitarlo:

- `api/keep-alive.ts` es una función de Vercel que hace una consulta mínima (`keep_alive()`) a la base de datos.
- En `vercel.json`, la sección `crons` hace que Vercel la ejecute **todos los días a las 8:00 a. m. (hora de Lima)**. No hay que configurar nada más: usa las mismas variables `VITE_SUPABASE_*`.
- Para comprobarla, abre `https://TU-APP.vercel.app/api/keep-alive`. Debe responder `"ok": true`. En Vercel › Settings › Cron Jobs se ve cada ejecución.
- Opcional: si creas la variable `CRON_SECRET` en Vercel, solo el cron podrá llamar a la función.

Si el proyecto llegara a pausarse igual, se reactiva desde el panel de Supabase con **Restore project**, sin perder datos.

## Actualizar el inventario

Cuando Exalmar o Quant envíen un inventario corregido, primero procésalo con el Excel depurado (hoja `Inventario`) y luego ejecuta:

```bash
python scripts/generar_datos.py ruta/Exalmar_Callao_Fase1_Inventario_Depurado.xlsx
```

El script lee también `docs/Diagrama_de_bloques_Planta_Callao.xlsx` (la clasificación de cada bloque por etapa y sistema está en `scripts/diagrama.py`) y regenera `src/data/seed.json` y `supabase/exalmar_setup.sql`. El esquema base está en `scripts/plantillas/esquema.sql`; si cambias tablas, edítalo ahí y vuelve a correr el script.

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
