/**
 * Keep-alive de Supabase (plan gratuito).
 * Supabase pausa los proyectos gratis tras ~7 días sin actividad. Vercel llama a esta
 * función todos los días (ver "crons" en vercel.json) y hace una consulta mínima a la
 * base de datos para que cuente como actividad, aunque la planta esté en veda y nadie use la app.
 *
 * Variables usadas (las mismas del frontend, ya configuradas en Vercel):
 *   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
 * Opcional: CRON_SECRET (si existe, Vercel la envía y solo el cron puede llamar la función).
 */
declare const process: { env: Record<string, string | undefined> }

export async function GET(request: Request): Promise<Response> {
  const secreto = process.env.CRON_SECRET
  if (secreto && request.headers.get('authorization') !== `Bearer ${secreto}`) {
    return new Response('No autorizado', { status: 401 })
  }

  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    return Response.json({ ok: false, error: 'Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY' }, { status: 500 })
  }

  const inicio = Date.now()
  const r = await fetch(`${url}/rest/v1/rpc/keep_alive`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  const datos = { estado: r.status, ms: Date.now() - inicio, fecha: new Date().toISOString() }
  if (!r.ok) {
    return Response.json({ ok: false, ...datos, error: `Supabase respondió ${r.status} ${r.statusText}` }, { status: 502 })
  }
  return Response.json({ ok: true, ...datos, respuesta: await r.text() })
}
