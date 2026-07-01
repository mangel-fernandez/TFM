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
        // ── Superficies ─────────────────────────────────────────
        'surface':                   '#fcf9ef',
        'surface-bright':            '#fcf9ef',
        'surface-warm':              '#F2F0E8',
        'paper-base':                '#E8E6DC',
        'surface-container-lowest':  '#ffffff',
        'surface-container-low':     '#f6f4ea',
        'surface-container':         '#f0eee4',
        'surface-container-high':    '#eae8de',
        'surface-container-highest': '#e5e3d9',
        'surface-variant':           '#e5e3d9',
        'surface-dim':               '#dcdad0',
        // ── Texto ────────────────────────────────────────────────
        'ink-primary':               '#141413',
        'primary':                   '#000000',
        'on-surface':                '#1b1c16',
        'on-background':             '#1b1c16',
        'on-surface-variant':        '#464742',
        'inverse-primary':           '#c9c6c4',
        'inverse-surface':           '#30312a',
        'inverse-on-surface':        '#f3f1e7',
        'outline':                   '#767872',
        'outline-variant':           '#c7c7c0',
        // ── Acento principal ─────────────────────────────────────
        'accent-terra':              '#D97757',
        'secondary':                 '#99462a',
        'secondary-container':       '#fe9572',
        // ── Semánticos financieros ───────────────────────────────
        'positive':                  '#2e7d32',
        'positive-subtle':           '#e8f5e9',
        'negative':                  '#D97757',
        'negative-subtle':           '#fdf0ea',
        'status-gold':               '#EDA100',
        'neutral-warn':              '#EDA100',
        'neutral-warn-subtle':       '#fff8e1',
        // ── Sistema ──────────────────────────────────────────────
        'error':                     '#ba1a1a',
        'error-container':           '#ffdad6',
        'on-error':                  '#ffffff',
        'primary-container':         '#1c1c1a',
        'on-primary':                '#ffffff',
        'divider':                   'rgba(20,20,19,0.1)',
        'surface-tint':              '#5f5e5d',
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
        'display-lg':  ['Hanken Grotesk', 'sans-serif'],
        'headline-md': ['Hanken Grotesk', 'sans-serif'],
        'body-lg':     ['Hanken Grotesk', 'sans-serif'],
        'body-md':     ['Hanken Grotesk', 'sans-serif'],
        'label-caps':  ['Hanken Grotesk', 'sans-serif'],
        'data-lg':     ['JetBrains Mono', 'monospace'],
        'data-sm':     ['JetBrains Mono', 'monospace'],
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
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}

export default config
