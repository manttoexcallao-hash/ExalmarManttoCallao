/**
 * Keep-alive de Supabase (plan gratuito) en Cloudflare Workers.
 *
 * Supabase pausa los proyectos gratis tras ~7 días sin actividad (por ejemplo, durante la veda).
 * Este Worker llama a la función keep_alive de la base de datos cada 6 horas, gracias a un
 * "Cron Trigger" de Cloudflare (Settings › Trigger events: "0 */6 * * *"). La función escribe un latido
 * en privado.latidos (Supabase solo cuenta actividad real de la base). No toca ningún dato de la planta.
 *
 * Variables del Worker (Settings › Variables and Secrets):
 *   SUPABASE_URL       https://xxxx.supabase.co
 *   SUPABASE_ANON_KEY  la clave pública (anon) del proyecto
 *
 * Para probarlo, abre la dirección del Worker en el navegador: debe responder "ok": true.
 */
async function despertar(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return { ok: false, error: 'Faltan las variables SUPABASE_URL y SUPABASE_ANON_KEY' }
  }
  let ultimo = null
  for (let intento = 1; intento <= 3; intento++) {
    const inicio = Date.now()
    try {
      const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/keep_alive`, {
        method: 'POST',
        headers: {
          apikey: env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
      })
      ultimo = { ok: r.ok, estado: r.status, ms: Date.now() - inicio, intento, respuesta: (await r.text()).slice(0, 200) }
      if (r.ok) break
    } catch (e) {
      ultimo = { ok: false, error: String(e), intento }
    }
    await new Promise((listo) => setTimeout(listo, 5000 * intento))
  }
  return { ...ultimo, fecha: new Date().toISOString() }
}

export default {
  // Lo llama Cloudflare según el Cron Trigger (todos los días)
  async scheduled(_evento, env, ctx) {
    ctx.waitUntil(
      despertar(env).then((r) => {
        if (!r.ok) throw new Error(`Keep-alive falló: ${JSON.stringify(r)}`) // queda marcado en los registros del Worker
        console.log('Keep-alive ok', JSON.stringify(r))
      }),
    )
  },
  // Abrir la dirección del Worker en el navegador para probarlo a mano
  async fetch(_peticion, env) {
    const r = await despertar(env)
    return Response.json(r, { status: r.ok ? 200 : 502 })
  },
}
