# Exalmar · Gestión de activos de mantenimiento (Planta Callao)

Prototipo web del proyecto **Universidad Autónoma del Perú × Exalmar**.

**Datos cargados:** las **12 etapas** de la Planta Callao (315 activos).
- Descarga y Recepción: 126 activos con ficha técnica completa, tomados del inventario de Quant.
- Etapas 3 a 12 (cocción, prensado, separación de aceite de producción, evaporadora, secado, molienda, ensaque, calderos, tratamiento PAMA y separación de aceite PAMA): 189 equipos con su N° SAP, tomados de la hoja "DIAGRAMA DE BLOQUES" de Exalmar.
- Hay **dos estaciones de aceite independientes** con el mismo nombre: *Separación y obtención de aceite (Producción)* recibe el licor de prensa, y *Separación y obtención de aceite (PAMA)* recibe el aceite y la grasa del **Tratamiento PAMA**. Del Tratamiento PAMA salen dos líneas: los sólidos van a los secadores y el aceite va a su separación PAMA. En las dos estaciones, después de las centrífugas el aceite va a sus tanques (TK) de almacenamiento. La ficha técnica de estos equipos está marcada como **pendiente**, para completarla con el inventario de esas áreas.
**Fase 1:** digitalización de las etapas de **Descarga** y **Recepción, pesaje y almacenamiento**.

Stack: **Vite + React + TypeScript** (frontend en Cloudflare Pages) y **Supabase** (Postgres + Auth).

## Qué hace

**Primero se inicia sesión.** Sin login no se ve nada; cada persona ve solo lo que le toca.

| Rol | Qué ve y qué puede hacer |
|---|---|
| **Jefe de planta** (`admin`) | Todo: tablero, flujograma, reportes de todas las áreas, histórico, datos por completar y **Equipo** para asignar roles. |
| **Encargado de área** (`delegado`) | Su área: ve sus máquinas, **atiende y resuelve** los reportes, revisa el histórico y la guía de cuidado. |
| **Trabajador interno** (`trabajador`) | Solo **reporta fallas**: elige el **área** y cuenta qué pasó (nota de voz, marcando, escribiendo o dictando). La **máquina es opcional** (ve el nombre de las máquinas, no su ficha técnica). Ve **Mis reportes** y en qué van. Topes contra abusos: 10 reportes, 15 notas de voz y 30 comentarios por hora. |
| Sin acceso | Ve un aviso para pedir acceso al jefe. |

**Cuentas:** cualquiera se registra en **Crear cuenta** (nombre, correo, celular y contraseña) y entra al instante como trabajador interno, sin confirmar nada. Si alguien no es de la planta, el jefe le quita el acceso en **Equipo** (rol *Sin acceso*). Se ingresa con el **correo** y la sesión queda guardada en el equipo (la próxima vez entra directo). El **celular** es para contactar: cada reporte muestra el **nombre y el número** de quien lo hizo, con botones para llamar o escribir por WhatsApp.

| Pantalla | Para qué sirve |
|---|---|
| **Inicio** (jefe) | Tablero de estado, reportes sin resolver y diagrama de las 12 etapas (solo Descarga y Recepción habilitadas; el resto “En desarrollo”). |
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
2. Ve a **SQL Editor › New query**, pega el contenido completo de `supabase/exalmar_setup.sql` y dale a **Run**. Al final debe mostrar `12 etapas · 46 sistemas · 315 activos · bucket_voz 1`. Se puede ejecutar de nuevo sin duplicar ni borrar nada (también actualiza una base ya creada).
3. **Una sola vez:** **Authentication › Sign In / Providers › Email** › desactiva **Confirm email** › Save. Así nadie tiene que confirmar su correo.
4. **Jefe de planta:** `mantto.ex.callao@gmail.com` entra como jefe al crear su cuenta en la app, **solo si todavía no existe ningún jefe** (como no se confirma el correo, así nadie más puede registrarse con ese correo y quedar como jefe). Para agregar otro jefe, el jefe actual le cambia el rol en **Equipo**. Los encargados de Descarga y Recepción los asigna el jefe desde la pantalla **Equipo**; todo el que se registra entra como trabajador interno.
5. En **Project Settings › API**, copia el `Project URL` y la `anon public key`.

## 2. Variables de entorno

Copia `.env.example` como `.env.local` y completa:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

## 3. Cloudflare Pages

1. En https://dash.cloudflare.com › **Workers & Pages › Create › Pages › Connect to Git**, elige el repositorio `ExalmarManttoCallao`.
2. Configuración de compilación: framework **Vite** (o *None*), comando `npm run build`, carpeta de salida `dist`.
3. En **Environment variables** agrega `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_SITE_URL` (el link oficial, ej. `https://manttoexalmar.pages.dev`). Si faltan las dos de Supabase, **la compilación se detiene con un aviso**: así nunca se publica por error el modo demo (donde se entra como jefe sin contraseña).
4. Guarda y despliega. Las rutas internas (`/reportes`, `/maquina/…`) funcionan solas: Cloudflare sirve `index.html` cuando no existe la página.

## Que Supabase gratuito no se apague (keep-alive)

Supabase pausa los proyectos gratuitos cuando pasan unos 7 días sin actividad, por ejemplo durante la veda. Para evitarlo hay un **Worker de Cloudflare** (`keep-alive/worker.js`) que llama a la función `keep_alive()` **cada 6 horas**. Esa función **escribe un latido** en la tabla `privado.latidos` y lee una tabla, porque Supabase solo cuenta actividad real de la base (un `select now()` diario no bastó: el proyecto se pausó el 10/12/2026). No toca ningún dato de la planta.

1. En Cloudflare: **Workers & Pages › Create › Start with Hello World**, nombre `exalmar-keep-alive` › Deploy.
2. **Edit code**: borra lo que trae, pega el contenido de `keep-alive/worker.js` › Deploy.
3. **Settings › Variables and Secrets**: agrega `SUPABASE_URL` (texto) y `SUPABASE_ANON_KEY` (secreto), los mismos valores de la página.
4. **Settings › Trigger events › Cron Triggers**: agrega `0 */6 * * *` (cada 6 horas) y pulsa **Save**.
5. Prueba: abre la dirección del Worker (`https://exalmar-keep-alive.<tu-cuenta>.workers.dev`). Debe responder `"ok": true`. Las ejecuciones se ven en **Observability / Logs** del Worker, y el último latido en Supabase con `select * from privado.latidos;` (columna `ultimo`).

Supabase no garantiza que un keep-alive evite siempre la pausa en el plan gratuito; lo único seguro es el plan **Pro**. Si el proyecto llegara a pausarse igual:

1. Supabase manda antes un **correo de aviso** a la cuenta dueña del proyecto (`mantto.ex.callao@gmail.com`): con entrar a la app ese día basta para evitarlo.
2. Si ya se pausó, la página no carga y el Worker responde `error code: 1016`. Se entra a https://supabase.com/dashboard, se abre el proyecto y se pulsa **Resume project** (tarda unos minutos). **No se pierde ningún dato.**

## Entrega del proyecto (para Exalmar)

Todo está en cuentas de Exalmar (`mantto.ex.callao@gmail.com` / `manttoexcallao-hash`):

| Qué | Dónde |
|---|---|
| Página web | Cloudflare Pages › `exalmarmanttocallao` (se publica sola con cada cambio en GitHub) |
| Base de datos, usuarios y notas de voz | Supabase › proyecto `pikoknajtqhjbkgkohov` (plan gratuito) |
| Keep-alive | Cloudflare Workers › `exalmar-keep-alive` (cron cada 6 horas) |
| Código | GitHub › `manttoexcallao-hash/ExalmarManttoCallao` |

Revisión rápida de que todo está bien: abrir la página y entrar; abrir la dirección del Worker (`"ok": true`).

## Logo y vista previa del link

- El logo de Pesquera Exalmar está en `public/logo-exalmar.png` (barra superior y pantalla de ingreso); el ícono de la pestaña y del celular, en `public/favicon.png` y `public/apple-touch-icon.png`.
- Al compartir el link por WhatsApp, Teams, Facebook o LinkedIn sale la imagen `public/og-exalmar.png` con el logo. Para que salga bien, la variable `VITE_SITE_URL` debe tener el link oficial (ej. `https://manttoexalmar.pages.dev` o un dominio propio); si la cambian, vuelvan a desplegar.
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

## Seguridad (resumen)

- **Sin login no se ve nada** y cada fila está protegida por RLS según el rol y el área.
- **Permisos por columna:** solo se puede cambiar lo que la app necesita (estado y solución de un reporte, semáforo de una máquina, rol y celular en Equipo). Nadie puede reescribir quién reportó, qué se reportó ni a qué área pertenece una máquina.
- Quién reportó, atendió, resolvió o comentó lo pone siempre la base de datos.
- Las notas de voz son privadas: solo audio, máximo 10 MB, y cada reporte solo puede usar audios de quien lo hace.
- Recomendado en Supabase: **Authentication › Attack Protection** › activar *Leaked password protection* y, si llega spam, el CAPTCHA (Cloudflare Turnstile).

## Siguientes pasos (Fase 2+)

- Completar la ficha técnica de las etapas 3 a 12 con el inventario de esas áreas.
- Generar un código QR por equipo que abra su ficha desde el celular en planta.
- Agregar pantallas para repuestos (tiempo de entrega frente a los 45 días de logística) y documentos y videos de capacitación.
- Construir un dashboard de fallas: horas de parada, MTBF, MTTR y costo estimado de parada.
- Calcular el histórico y las estadísticas en la base de datos (vistas) cuando haya miles de reportes.
- Agregar pruebas automáticas de los permisos por rol.
- Empaquetar como app de escritorio (Tauri o Electron) si la empresa lo requiere.
