import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * WhatsApp y otras apps necesitan la dirección completa de la imagen de vista previa.
 * Pon VITE_SITE_URL con el link oficial (ej. https://manttoexalmar.pages.dev). Si falta, usa la de Cloudflare o Vercel.
 */
function sitio(): Plugin {
  const dominio = process.env.VITE_SITE_URL || process.env.CF_PAGES_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || ''
  const base = dominio ? (dominio.startsWith('http') ? dominio : `https://${dominio}`).replace(/\/$/, '') : ''
  return { name: 'sitio-absoluto', transformIndexHtml: (html) => html.replaceAll('%SITIO%', base) }
}

export default defineConfig(({ command, mode }) => {
  // En Cloudflare Pages (o Vercel) la app NO debe salir en modo demo: ahí cualquiera entra como jefe sin contraseña.
  // Si faltan las variables de Supabase, la compilación se detiene con un aviso claro.
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  const enLaNube = !!(process.env.CF_PAGES || process.env.VERCEL)
  if (command === 'build' && enLaNube && (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY)) {
    throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en las variables de entorno del despliegue (ver README). Sin ellas la app saldría en modo demo.')
  }
  return { plugins: [react(), sitio()] }
})
