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
- **Acciones**: 
    - "Análisis de Mercado": un `<Link>` que redirija pasivamente al sub-dashboard del usuario.
    - "Definir Cartera": Desatará contextualmente el `<RequireAuthModal/>`.

> [!IMPORTANT]
> **GATE 1 - HUMAN REVIEW**
> Confirmar si el pipeline HLS.js debe instalarse como dependencia centralizada `npm install hls.js` para un control más seguro que inyectar el script tag a fuego, y aprobar que el Landing Page reemplace completamente y condicionalmente al Dashboard Frontal (`page.tsx`) solo para invitados.
