const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin('./i18n.ts');

const isDev = process.env.NODE_ENV !== 'production';

// Orígenes externos reales de la app (inventariados 2026-07-16):
//  - Google Fonts: Material Symbols Outlined (layout.tsx) — Hanken Grotesk y
//    JetBrains Mono se auto-hostean vía next/font/google (sin request runtime)
//  - (Mux retirado 2026-12-27: el vídeo HLS de la Landing devolvía 403 y se
//    sustituyó por MarketBackdrop, un canvas generado en el navegador)
//  - companiesmarketcap.com: logos de activos (AssetLogo.tsx)
//  - Backend (NEXT_PUBLIC_API_URL) y Supabase (NEXT_PUBLIC_SUPABASE_URL): fetch/auth
// script-src lleva 'unsafe-inline' porque el App Router de Next inyecta scripts
// inline de hidratación sin nonce; 'unsafe-eval' solo en dev (react-refresh).
const apiOrigin = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').origin } catch { return 'http://localhost:8000' }
})();
const supabaseOrigin = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').origin } catch { return 'https://*.supabase.co' }
})();

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://companiesmarketcap.com",
  "media-src 'self'",
  `connect-src 'self' ${apiOrigin} ${supabaseOrigin}${isDev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

// Nota: sin `output: "standalone"` — era para self-hosting Docker, pero el
// deploy real es Vercel (lo ignora) y el Docker local usa `npm run dev`.
/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
}

module.exports = withNextIntl(nextConfig)
