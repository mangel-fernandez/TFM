# F-045 Cinematic Marketing Gateway Integration

Implementar el diseño estático del mock (Cinematic CTA) dentro de la aplicación productiva Next.js, logrando una frontera técnica de conversión limpia.

## R-001: Arquitectura de Renderizado Condicional en la Raíz
- **Componente**: `app/page.tsx`
- **Mecanismo**: El hook `useAuth()` dictará la experiencia servida.
  - Cundo `user = null` -> Retornar dinámicamente `<LandingPage />`. Todo el Dashboard asíncrono actual queda destruido temporalmente para asegurar máximos FPS.
  - Cuando `user` está activo -> Se carga el flujo de `MarketMonitor`, `WatchlistSection` y las `PortfolioCards` como ocurre habitualmente.

## R-002: Componente LandingPage (Glassmorphism & HLS)
- **Componente**: `components/LandingPage.tsx`
- **Streaming**: React no procesará video local si se decide stream m3u8. Habrá que montar `hls.js` con un `useEffect()` para engancharse dinámicamente a la capa de video sin provocar memory leaks en Next.js.
- **Enmienda 2026-12-27 (aprobada por el humano)**: el vídeo HLS de Mux dejó de existir (la URL devuelve `403 Not Authorized`) y el hero se quedaba sin fondo. Se sustituye por `components/LiquidRibbon.tsx`: un `<canvas>` decorativo (`aria-hidden`) con un shader WebGL que dibuja dos cintas brillantes que ondulan y giran (estilo inspirado en la plantilla "Glassribbon" de MotionSites, implementación propia; validado antes como `mockups/liquid-ribbon-backdrop.html`). Fondo transparente sobre el color del tema; el color sale del acento del tema (`--c-accent-terra`, releído al cambiar `data-theme`) y la opacidad por tema vive en `.liquid-ribbon` de `globals.css` (0.38 claro, 0.6 oscuro) para no comprometer la legibilidad del titular. Sin peticiones de red ni dependencias: `hls.js` se desinstala y `*.mux.com` sale de la CSP (`img-src`, `media-src`, `connect-src`). `prefers-reduced-motion: reduce` → un único fotograma; se pausa con la pestaña oculta o el hero fuera de pantalla; sin WebGL, shader que no compila o contexto perdido → `data-fallback` con degradado estático. (Durante unas horas el sustituto fue `MarketBackdrop`, curvas de cotización en canvas 2D; el humano prefirió la cinta y se retiró.) Tests: `tests/frontend/components/liquid-ribbon.test.tsx`.
- **Acciones**: 
    - "Análisis de Mercado": un `<Link>` que redirija pasivamente al sub-dashboard del usuario.
    - "Definir Cartera": Desatará contextualmente el `<RequireAuthModal/>`.

> [!IMPORTANT]
> **GATE 1 - HUMAN REVIEW**
> Confirmar si el pipeline HLS.js debe instalarse como dependencia centralizada `npm install hls.js` para un control más seguro que inyectar el script tag a fuego, y aprobar que el Landing Page reemplace completamente y condicionalmente al Dashboard Frontal (`page.tsx`) solo para invitados.
