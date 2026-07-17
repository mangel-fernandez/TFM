import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Superficies (CSS variables — cambian con el tema) ─────
        'surface':                   'var(--c-surface)',
        'surface-bright':            'var(--c-surface)',
        'surface-warm':              'var(--c-surface)',
        'paper-base':                'var(--c-paper-base)',
        'surface-container-lowest':  'var(--c-surface-container-lowest)',
        'surface-container-low':     'var(--c-surface-container-low)',
        'surface-container':         'var(--c-surface-container)',
        'surface-container-high':    'var(--c-surface-container-high)',
        'surface-container-highest': 'var(--c-surface-container-highest)',
        'surface-variant':           'var(--c-surface-variant)',
        'surface-dim':               'var(--c-surface-dim)',
        // ── Texto ────────────────────────────────────────────────
        'ink-primary':               'var(--c-ink-primary)',
        'primary':                   'var(--c-primary)',
        'on-surface':                'var(--c-on-surface)',
        'on-background':             'var(--c-on-surface)',
        'on-surface-variant':        'var(--c-on-surface-variant)',
        'inverse-primary':           'var(--c-inverse-primary)',
        'inverse-surface':           'var(--c-inverse-surface)',
        'inverse-on-surface':        'var(--c-inverse-on-surface)',
        'outline':                   'var(--c-outline)',
        'outline-variant':           'var(--c-outline-variant)',
        // ── Acento (RGB para soportar modificadores de opacidad) ─
        'accent-terra':              'rgb(var(--c-accent-terra))',
        'secondary':                 'var(--c-secondary)',
        'secondary-container':       'var(--c-secondary-container)',
        // ── Sistema ──────────────────────────────────────────────
        'primary-container':         'var(--c-primary-container)',
        'on-primary':                'var(--c-on-primary)',
        'divider':                   'var(--c-divider)',
        'surface-tint':              'var(--c-outline)',
        // ── Semánticos (constantes en todos los temas) ────────────
        'positive':                  '#2e7d32',
        'positive-subtle':           '#e8f5e9',
        'negative':                  'rgb(var(--c-accent-terra))',
        'negative-subtle':           '#fdf0ea',
        'status-gold':               '#EDA100',
        'neutral-warn':              '#EDA100',
        'neutral-warn-subtle':       '#fff8e1',
        'error':                     'var(--c-error)',
        'error-container':           'var(--c-error-container)',
        'on-error':                  '#ffffff',
      },
      borderRadius: {
        DEFAULT: '0.125rem',
        lg:      '0.25rem',
        xl:      '0.5rem',
        full:    '0.75rem',
      },
      spacing: {
        unit:            '8px',
        'stack-sm':      '12px',
        'stack-md':      '24px',
        'stack-lg':      '48px',
        gutter:          '32px',
        'margin-page':   '64px',
        'container-max': '1440px',
      },
      fontFamily: {
        'display-lg':  ['var(--font-hanken-grotesk)', 'sans-serif'],
        'headline-md': ['var(--font-hanken-grotesk)', 'sans-serif'],
        'body-lg':     ['var(--font-hanken-grotesk)', 'sans-serif'],
        'body-md':     ['var(--font-hanken-grotesk)', 'sans-serif'],
        'label-caps':  ['var(--font-hanken-grotesk)', 'sans-serif'],
        'data-lg':     ['var(--font-jetbrains-mono)', 'monospace'],
        'data-sm':     ['var(--font-jetbrains-mono)', 'monospace'],
      },
      fontSize: {
        'display-lg':  ['48px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-md': ['24px', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '500' }],
        'body-lg':     ['18px', { lineHeight: '1.6', letterSpacing: '0.01em',  fontWeight: '400' }],
        'body-md':     ['16px', { lineHeight: '1.5',                           fontWeight: '400' }],
        'data-lg':     ['18px', { lineHeight: '1.2',                           fontWeight: '500' }],
        'data-sm':     ['13px', { lineHeight: '1.2',                           fontWeight: '400' }],
        'label-caps':  ['12px', { lineHeight: '1',   letterSpacing: '0.1em',   fontWeight: '700' }],
      },
      animation: {
        'fade-in':  'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'ticker-scroll': 'tickerScroll 30s linear infinite',
        'scan-line': 'scanLine 3s ease-in-out infinite',
        'countdown': 'countdown 60s linear',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        tickerScroll: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        scanLine: { '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(100%)' } },
        countdown: { '0%': { strokeDashoffset: '0' }, '100%': { strokeDashoffset: '88' } },
      },
    },
  },
  plugins: [],
}

export default config
