# Contexto del proyecto — AI Portfolio Analyzer

> Aplicación web de análisis financiero para fondos de inversión, ETFs y criptodivisas.
> **Copiloto de análisis** — no asesor financiero ni sistema de trading.

---

## Qué es este proyecto

Aplicación web que permite consultar datos financieros, analizar carteras de inversión, resumir noticias y responder preguntas en lenguaje natural sobre activos (fondos, ETFs, criptomonedas). Actúa como un copiloto de análisis: explica métricas, tendencias y riesgos sin dar recomendaciones de compra/venta.

## Problema que resuelve

Los inversores individuales y estudiantes de finanzas no tienen acceso fácil a herramientas que consoliden datos de mercado, noticias y análisis de cartera en un solo lugar con interfaz conversacional. Las soluciones existentes son caras, complejas o no permiten análisis en lenguaje natural.

## Usuario objetivo

- Inversores particulares con carteras multi-activo
- Estudiantes de finanzas que necesitan analizar carteras
- Cualquier persona que quiera entender la composición y riesgos de una cartera de inversión

---

## Estructura del código fuente

```
proyecto/
├── src/
│   ├── backend/          # FastAPI (Python)
│   │   ├── api/          # Endpoints REST
│   │   ├── core/         # Lógica de negocio
│   │   ├── models/       # Modelos SQLAlchemy
│   │   ├── services/     # Servicios externos (APIs, LLM)
│   │   └── db/           # Conexión y sesiones BD
│   └── frontend/         # Next.js (React, TypeScript)
│       ├── app/          # Páginas y layouts
│       ├── components/   # Componentes reutilizables
│       └── lib/          # Clientes API, utilidades
├── tests/
│   ├── backend/          # pytest
│   └── frontend/         # Vitest
├── infra/                # Docker, verify scripts
└── docs/
    └── specs/            # Specs BDD
```

---

## Alcance y no-objetivos

- **En alcance:**
  - Dashboard general con resumen de mercado
  - Búsqueda de activos (fondos, ETFs, cripto)
  - Ficha detallada de activo con métricas y gráficos
  - Análisis de cartera simulada o cargada por CSV/JSON
  - Noticias financieras relacionadas
  - Chat asistido por IA con RAG sobre datos recuperados
  - Gráficas de evolución y distribución
  - Generación de informes/resúmenes
  - Comparador de activos (deseable)
  - Detección de concentración y riesgos (deseable)

- **Fuera de alcance:**
  - Recomendaciones de compra/venta
  - Predicción de mercados
  - Trading automatizado
  - Autenticación multi-usuario en MVP
  - Despliegue en producción real (solo Docker local)

---

> Stack, comandos, convenciones, restricciones y glosario: `proyecto/stack-tecnico.md`
> Backlog de features: `proyecto/features.json`

*Última actualización: 2026-06-22*
*Responsable: Humano*
