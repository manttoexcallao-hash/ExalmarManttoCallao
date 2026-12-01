import { defineConfig, type Plugin } from 'vite'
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

export default defineConfig({ plugins: [react(), sitio()] })
