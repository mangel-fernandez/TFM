# Presentación: AI Portfolio Analyzer & Harness Engineering
**Autor:** Miguel Ángel Fernández Cabano

---

## Diapositiva 1 — Portada

**Autor:** Miguel Ángel Fernández Cabano
**Título:** AI Portfolio Analyzer

---

## Diapositiva 2 — Harness Engineering (Metodología)

- Framework agnóstico de agentes IA
- SDD+TDD estricto y trazable
- Gates Humanos infranqueables

**AI Portfolio Analyzer:**
- Plataforma FinTech multi-activo
- Análisis cuantitativo de riesgo
- Asistente Agentic contextual

---

## Diapositiva 3 — El Paradigma Harness: Controlando el Caos de la Inteligencia Artificial

### El Riesgo de la IA Libre

| Riesgo | Problema |
|---|---|
| **Suposición Compartida** | Código y test nacen de la misma suposición errónea del modelo. |
| **Manipulación de Tests** | El agente debilita el test en lugar de corregir la lógica. |
| **Expansión Silenciosa** | Scope Creep o modificaciones no solicitadas. |
| **Alucinación en Bucle** | Reintentos infinitos improductivos ante un error. |

### El Antídoto Estructural del Harness

| Solución | Descripción |
|---|---|
| **SDD Obligatorio** | Una Spec BDD aprobada por un humano debe existir antes de escribir ningún test. |
| **Aislamiento de Dominios** | Escritura exclusiva por rol y doble puerta de auditoría (Reviewer + Security). |
| **Protocolo de Escalado** | Parada obligatoria al salir del requisito R-nnn activo. |
| **Regla 2-Strikes** | Bloqueo automático y escalado al humano tras dos ciclos idénticos sin progreso. |

---

## Diapositiva 4 — Ecosistema de Orquestación: Un Cerebro Central y 12 Especialistas

### Fase Diseño
- tech-analyst
- spec-architect
- frontend-designer
- database-reviewer

### Fase Ejecución
- qa-engineer (escribe tests)
- developer (escribe código)
- code-auditor (refactor)
- tester

### Fase Auditoría
- reviewer (funcional)
- security-auditor

### Orquestador
- Enruta, hace cumplir Gates, no escribe código de negocio.
- Hidrata contexto para minimizar tokens.

**Separación Absoluta:** Ningún agente es juez y parte. El orquestador nunca se salta un dominio exclusivo de escritura.

---

## Diapositiva 5 — Flujo SDD+TDD y el Sistema de Gates Infranqueables

```
tech-analyst propone stack
        ↓
   Gate 0 (Stack)
   - Humano aprueba contrato inmutable
        ↓
spec-architect redacta BDD
        ↓
   Gate 1 (Spec)
   - Humano aprueba
        ↓
Gate 1.5 - Plan de tests (Si >=5 R-nnn)
        ↓
Unified TDD Block
(Gestionado por developer en modo unificado para ahorrar contexto)
        ↓
   Gate 2 (Implementación)
   - Auditoria doble (Funcional + Seguridad)
        ↓
   Despliegue Exitoso
   - Humano despliega
```

---

## Diapositiva 6 — Loop Engineering: Erradicando la Alucinación por Fuerza Bruta

### Regla de 2-Strikes

Si tras 2 ciclos completos no hay progreso sobre la misma causa raíz, el Orquestador:
1. Aborta automáticamente
2. Documenta el fallo en `workspace_state.md`
3. Invoca intervención humana inmediata

### Memoria Evolutiva

El sistema aprende con cada sesión, erradicando errores recurrentes en futuros pipelines.

---

## Diapositiva 7 — Radiografía Técnica: Calidad Institucional Demostrada

| Métrica | Valor |
|---|---|
| Tests automatizados | 385 |
| Cobertura SDD | 77% — 23 de 30 funcionalidades con specs BDD mapeadas directamente a tests |
| Funcionalidades | 30 — Módulos de producto cerrados y auditados de forma independiente |
| Módulos Críticos | 9 — Protegidos por Seguridad de Doble Puerta independiente |

### Comparativa de Salud Técnica

| Capa | Cobertura | Tests | Framework |
|---|---|---|---|
| Backend | 99% | 166 | pytest + asyncio |
| Frontend | 99% | 218 | Vitest |
| E2E | 100% | 1 | Playwright |

---

## Diapositiva 8 — AI Portfolio Analyzer: El Copiloto Financiero Multi-Activo

1. **Monitor Holístico:** Acciones, ETFs, y Criptomonedas consolidados en un único workspace de análisis.
2. **Widget Agentic:** Asistente conversacional de IA flotante, con acceso a herramientas en tiempo real (exclusivo para usuarios registrados).
3. **Estética Institucional:** Paleta #f0f1f2 diseñada matemáticamente para reducir la fatiga visual en sesiones de análisis prolongadas.
4. **Cumplimiento Integrado:** Avisos nativos de MiFID II (perfil de riesgo) y EU AI Act visibles sin interrumpir la experiencia de usuario.

Consolida datos de mercado en vivo, noticias y análisis cuantitativo bajo una interfaz conversacional fluida.

---

## Diapositiva 9 — Análisis de Riesgo Cuantitativo y Pruebas de Estrés

### Riesgo Estadístico
- Sharpe, Sortino, VaR
- Cálculo de métricas ajustadas al riesgo, referenciadas automáticamente a tasas libres de riesgo reales en vivo (FRED DGS3M0).

### Concentración y Correlación
- Desglose visual del índice HHI (Herfindahl-Hirschman) y matrices de exposición sectorial para identificar y aislar riesgo tóxico oculto.

### Rebalanceo y Stress Test
- Álgebra de rebalanceo mecánico para pesos objetivo y simulador de escenarios macroeconómicos de shock para medir colapsos sistémicos en euros reales.

---

## Diapositiva 10 — Laboratorio ML: Proyecciones de Probabilidad XGBoost

### El Problema
Predecir un único precio futuro genera una falsa sensación de certeza.

### La Solución
Conos de dispersión entrenados con micro-movimientos históricos mediante XGBoost.

- **P90** (Mejor escenario)
- **P50** (Tendencia central probable)
- **P10** (Peor escenario / Límite de riesgo)

### Impacto Funcional
Combate el sesgo de confirmación permitiendo a los inversores trazar límites matemáticos de pérdida máxima teórica antes de operar.

---

## Diapositiva 11 — Inteligencia Agentic: RAG y Tool-Use sobre Datos Vivos

**Query:** "¿Cuál es el riesgo de mi cartera hoy?"

1. **Registered Users Only:** Barrera de seguridad para proteger el consumo de recursos de IA.
2. **Contexto (Supabase/pgvector):** Recupera pesos reales de la cartera del usuario.
3. **Búsqueda Semántica (HuggingFace/RAG):** Extrae noticias macroeconómicas recientes correlacionadas.
4. **Tool-Use:** Ejecuta cálculos estadísticos en vivo.
5. **Respuesta:** Streaming via NVIDIA NIM (open-weight models).

---

## Diapositiva 12 — Arquitectura de Resiliencia: Ingeniería de Presupuesto Cero

| Proveedor | Riesgo | Mitigación |
|---|---|---|
| **Finnhub** (Mercado): 60 req/min | Caída total del dashboard por timeout | Circuit Breaker: Bloqueo local de 60s, degradación automática a Yahoo Finance, rescate desde caché de último valor bueno |
| **HuggingFace** (IA RAG): Cold starts | Timeout infinito al buscar noticias | Timeout estricto de 30s. Degradación silenciosa a búsqueda tradicional por palabra clave |
| **Render** (Backend): Instancia duerme | Falso error de conexión en login inicial | Componente intercepta latencia y muestra aviso interactivo de "iniciando servicios" |
| **Supabase** (Auth): SMTP Restringido | Pérdida de sesión / Emails no entregados | Migración a flujo PKCE server-side; limitación documentada para evaluadores externos |

---

## Diapositiva 13 — Stack Tecnológico: Despliegue Full-Stack Moderno

| Capa | Tecnologías |
|---|---|
| **Frontend** | Next.js 16, React 19, TypeScript |
| **Backend** | FastAPI (async), Render |
| **Datos** | SQLAlchemy 2, Pydantic v2 |
| **Identidad** | Supabase Auth JWT (ES256 via JWKS) |
| **Base de Datos** | PostgreSQL 16 + pgvector |
| **IA & Mercados** | NVIDIA NIM, HuggingFace (Embeddings), Finnhub + FRED + Yahoo Finance (Market Data) |

---

## Diapositiva 14 — Preparación Institucional y Espectro de Accesibilidad

### Cumplimiento y Normativa

| Normativa | Implementación |
|---|---|
| **GDPR** | Exportación completa de perfil (JSON) y borrado duro de datos (Art. 17) integrado nativamente en la UI |
| **MiFID II** | Evaluación de perfil de riesgo con integraciones de advertencias y transparencia en la interfaz |
| **EU AI Act** | Etiquetado persistente y claro de todo el contenido generado por Inteligencia Artificial |
| **i18n** | Internacionalización nativa y arquitectura de enrutamiento completa (ES/EN) |

### Funnel de Acceso (Guest vs. Premium)

| Funcionalidad | Guest | Premium |
|---|---|---|
| Simulación de Cartera | Sí (Anónima) | Sí (Multi-cartera) |
| Rebalanceo | No | Sí |
| Exportación de Datos | No | Sí |
| IA Agentic | No | Sí (incluye CTA) |

Diseñado para ofrecer cero fricción en la adopción inicial, reservando los recursos computacionales pesados para usuarios verificados.

---

## Diapositiva 15 — Conclusión: La Disciplina Escala

### El Método Valió el Producto
Separar estrictamente "cómo se construye" de "qué se construye" permitió orquestar 384 tests automatizados y doble auditoría de seguridad, erradicando los riesgos sistémicos de la IA generativa sin intervención humana constante.

### La Restricción Forzó la Resiliencia
El presupuesto cero no actuó como un impedimento, sino como el catalizador de ingeniería fundamental para diseñar circuit breakers, cachés multinivel y estrategias de degradación de fiabilidad empresarial.

**AI Portfolio Analyzer demuestra que, operando bajo una arquitectura de agentes IA severamente restringida (Harness), es posible desplegar aplicaciones financieras de complejidad institucional con recursos de infraestructura limitados.**

---

## Diapositiva 16 — Cierre

**Muchas gracias por su atención**
