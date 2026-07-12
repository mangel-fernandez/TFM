# AI Portfolio Analyzer 📈🤖

## a. Descripción General del Proyecto

Plataforma de grado institucional de inteligencia financiera, analítica paramétrica de carteras y módulos Machine Learning (IA) aplicados al ecosistema bursátil. Creado como un Trabajo de Fin de Máster (TFM), este repositorio encapsula el código de un entorno diseñado milimétricamente bajo el paradigma de ingeniería **Harness Engine**. Su objetivo principal es la democratización de la ingeniería cuantitativa y la asistencia personal financiera mediante un Agente Asesor conversacional acoplado.

**Metodología Científica de Software (Harness + SDD + TDD)**  
El ciclo de ingeniería de esta plataforma se enmarca bajo herramientas de desarrollo súper disciplinadas, esenciales para cumplir con el rigor de un TFM:
- **Harness Engine (Pipeline Orchestration):** Entorno colaborativo semi-autónomo con inteligencia artificial regido por *Checkpoints* de revisión técnica estricta (`Gates`).
- **SDD (Spec-Driven Development):** Arquitectura regida por especificaciones previas en `/docs/specs`. Ninguna línea de código de producto se concibe sin un boceto de ingeniería previo aprobado.
- **TDD (Test-Driven Development):** Construcción del código partiendo invariablemente y de modo asíncrono desde el fracaso seguro, evolucionando en bucle hacia el verde (`Vitest`, `pytest`, `Playwright E2E`).

## b. Stack Tecnológico Utilizado

El proyecto obedece al patrón arquitectónico estructurado de microservicios o repositorios divididos (Backend/Frontend):

* **Frontend:** Next.js 14+ (App Router), React 19, TailwindCSS para estilos utilitarios y Recharts para la Visualización Interactiva Híbrida.
* **Backend:** Python 3.11+, enrutamiento asíncrono con FastAPI, modelos Pydantic y SQLAlchemy. 
* **Base de Datos & Identidad:** Entorno en Supabase incorporando PostgreSQL (con el dialecto `pgvector`) y Autenticación JWT.
* **Inteligencia Artificial (NLP/RAG):** NVIDIA NIM LLMs para inferencia semántica y HuggingFace Inference API para los vectores de incrustación a coste cero.
* **Modelos Cuantitativos y Estadísticos:** Scikit-Learn y XGBoost, alimentados mediante la asimilación de datos del tesoro norteamericano (FRED) y Finnhub (Mercados).

## c. Información sobre su Instalación y Ejecución

### Prerrequisitos de Entorno
1. Instalar [Node.js](https://nodejs.org/en) (v18 o superior).
2. Instalar [Python](https://www.python.org/downloads/) (v3.10 o superior).
3. Obtener credenciales de API (Finnhub, FRED, HuggingFace, Supabase).

### Configuración de Seguridad (`.env`)
Crear un archivo `.env` en la raíz de `src/backend` con los ecosistemas expuestos. Ejemplo:
```env
# /src/backend/.env
HUGGINGFACE_API_KEY="your_api_key_here"
FRED_API_KEY="your_api_key_here"
SUPABASE_URL="your_supabase_project_url"
```

### 1. Despliegue de la Capa Python (Backend)
```bash
cd src/backend
python -m venv .venv
# En Windows:
.\.venv\Scripts\activate
# En Mac/Linux: source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Despliegue de la Capa de Visualización (Frontend)
```bash
cd src/frontend
npm install
npm run dev # Entorno de desarrollo local (Puerto 3000)

# Opcional (Modo Producción con Smoke Tests):
# npm run build && npm run start
```

## d. Estructura del Proyecto

La estructura del código obedece al aislamiento de contextos bajo un **Monorepo**:

```text
/
├── docs/                # Documentación en Markdown y Specs técnicos del TFM.
├── progress/            # Tracker Log de iteraciones y avances del Sistema Harness.
├── src/
│   ├── backend/         # [FastAPI] Dominio de la lógica de negocio.
│   │   ├── api/         # Enrutamiento de endpoints (REST API).
│   │   ├── core/        # Seguridad middleware y configuración general `.env`.
│   │   └── services/    # Inyección de dependencias IA, Stress Tests, Scrapers.
│   └── frontend/        # [Next.js] Dominio de visualización y UX/UI.
│       ├── app/         # Jerarquía de Páginas y Enrutamiento (React Server Components).
│       ├── components/  # UI Interactiva: Layouts, Gráficos Recharts, Dashboard Cards.
│       └── lib/         # Utilidades de Autenticación, cliente API y helpers.
├── tests/               # Suites pytest (backend) y Vitest + Playwright (frontend).
├── infra/               # Scripts verify (estructura + suites + Tanda B) y migraciones.
└── features.json        # Repositorio de seguimiento histórico de Features.
```

## e. Funcionalidades Principales

1. **Simulación y Gestión de Carteras:** Espacio de trabajo (Workspace) interactivo para añadir simulaciones de pesos y balances matemáticos en tiempo real.
2. **Stress Testing Cuantitativo:** Análisis macroeconómico aplicando Machine Learning (Conos XGBoost) y simulación del Ratio de Sharpe referenciado sobre la T-Bill (FRED).
3. **Escáner y Comparativa Visual:** Búsqueda rápida universal de activos con comparativas financieras estocásticas e históricas cruzadas.
4. **Subsistema Notificador de Alertas (Precio):** Configuración *Lazy Execution* de topes monetarios superiores mínimos para el seguimiento individual.
5. **Asesor Financiero IA Global:** Chatbot contextual flotante con trazabilidad de memoria conectando información macro y personal (RAG).
6. **Diseño Multi-Lingüe e Internacionalización:** Modificación léxica inmediata e integral en Inglés y Español.
7. **Defensas de Cumplimiento Normativo CEE:** Integración algorítmica y visual de directrices de riesgos EU MiFID II y avisos de IA Generativa de acuerdo a la EU AI Act de la Unión Europea.
