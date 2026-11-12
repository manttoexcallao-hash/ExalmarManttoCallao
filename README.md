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
| **Jefe de planta** (`admin`) | Todo: tablero, flujograma, reportes de todas las áreas, histórico, datos por completar y **Equipo** para asignar roles. |
| **Encargado de área** (`delegado`) | Su área: ve sus máquinas, **atiende y resuelve** los reportes, revisa el histórico y la guía de cuidado. |
| **Trabajador interno** (`trabajador`) | Solo **reporta fallas**: elige el **área** y cuenta qué pasó (nota de voz, marcando, escribiendo o dictando). La **máquina es opcional**. Ve **Mis reportes** y en qué van. |
| Sin acceso | Ve un aviso para pedir acceso al jefe. |

**Cuentas:** cualquiera se registra en **Crear cuenta** (nombre, correo, celular y contraseña) y entra al instante como trabajador interno, sin confirmar nada. Se ingresa con el **correo** y la sesión queda guardada en el equipo (la próxima vez entra directo). El **celular** es para contactar: cada reporte muestra el **nombre y el número** de quien lo hizo, con botones para llamar o escribir por WhatsApp.

| Pantalla | Para qué sirve |
|---|---|
| **Inicio** (jefe) | Tablero de estado, reportes sin resolver y diagrama de las 11 etapas (solo Descarga y Recepción habilitadas; el resto “En desarrollo”). |
| **Flujograma** | Dos vistas: **Toda la planta** (3 caminos con partículas que se mueven por las flechas) y **Detalle: Descarga y Recepción**, el recorrido animado de 15 pasos (chata → desaguadores → malla → tolvas → pozas → colectores → bomba Lamella) con qué hace cada máquina, sus máquinas reales y cómo se cuida. |
| **Reportar falla** | Área → qué pasó: nota de voz (hasta 2 min), síntomas, dictado voz-a-texto y, si se sabe, la máquina (opcional). |
| **Reportes** | Bandeja: **Nuevos / En atención / Resueltos**, con nota de voz, llamada o WhatsApp a quien reportó, botones **Lo atiendo** y **Resolver** (qué se hizo y la causa). Se actualiza cada 30 s. |
| **Histórico** | Filtros por periodo, área y estado; reportes por día/semana, máquinas que más fallan, lo que más se reporta, tiempo promedio de solución, línea de tiempo y **descarga para Excel (CSV)**. |
| **Máquina** | Semáforo (se actualiza solo con los reportes), **Cómo cuidarla** (animación, partes, rutina diaria y periódica, fallas típicas, seguridad), historial y datos técnicos. |
| **Por completar / Buscar / Equipo** | Igual que antes; Equipo ahora asigna los 3 roles y el celular. |

Sin variables de Supabase, la app corre en **modo demo** (jefe, encargados, trabajador y usuario sin acceso de prueba; las notas de voz se guardan en el navegador).

## Correr en local

```bash
npm install
npm run dev          # http://localhost:5173
```

## 1. Supabase (un solo archivo SQL)

Toda la base de datos (tablas, roles, seguridad RLS, notas de voz en Storage, histórico y los 315 activos) está en **`supabase/exalmar_setup.sql`**.

1. Crea el proyecto en https://supabase.com con la cuenta de la empresa.
2. Ve a **SQL Editor › New query**, pega el contenido completo de `supabase/exalmar_setup.sql` y dale a **Run**. Al final debe mostrar `11 etapas · 44 sistemas · 315 activos · bucket_voz 1`. Se puede ejecutar de nuevo sin duplicar ni borrar nada (también actualiza una base ya creada).
3. **Una sola vez:** **Authentication › Sign In / Providers › Email** › desactiva **Confirm email** › Save. Así nadie tiene que confirmar su correo.
4. **Cuentas con rol automático:** `jefe@exalmar.com` (jefe), `recepcion@exalmar.com` y `descarga@exalmar.com` (encargados). Si ya existen reciben su rol al correr el SQL; si se crean después, lo reciben solas. Para más jefes, agrégalos en `privado.roles_iniciales` o desde la pantalla Equipo.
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

## Logo y vista previa del link

- El logo de Pesquera Exalmar está en `public/logo-exalmar.png` (barra superior y pantalla de ingreso); el ícono de la pestaña y del celular, en `public/favicon.png` y `public/apple-touch-icon.png`.
- Al compartir el link por WhatsApp, Teams, Facebook o LinkedIn sale la imagen `public/og-exalmar.png` con el logo. En Vercel la dirección completa se pone sola; si usan un dominio propio, agreguen la variable `VITE_SITE_URL` (ej. `https://mantenimiento.exalmar.com.pe`) y hagan Redeploy.
- WhatsApp guarda la vista previa un tiempo: si ya compartieron el link antes, la imagen nueva puede tardar en aparecer.

## Base de datos: un solo archivo

Todo vive en **`supabase/exalmar_setup.sql`** (tablas, seguridad, notas de voz y los 315 activos). Si hay que cambiar algo de la base de datos o agregar máquinas, se edita **ese mismo archivo** y se vuelve a correr en el SQL Editor: no borra ni duplica nada. Los datos de la versión demo están en `src/data/seed.json`.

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
