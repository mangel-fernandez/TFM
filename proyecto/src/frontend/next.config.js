const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin('./i18n.ts');

// Nota: sin `output: "standalone"` — era para self-hosting Docker, pero el
// deploy real es Vercel (lo ignora) y el Docker local usa `npm run dev`.
/** @type {import('next').NextConfig} */
const nextConfig = {}

module.exports = withNextIntl(nextConfig)
