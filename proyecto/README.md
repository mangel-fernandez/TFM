# AI Portfolio Analyzer 📈🤖
Plataforma de grado institucional de inteligencia financiera, analítica paramétrica de carteras y módulos Machine Learning aplicados al ecosistema bursátil. Diseñado milimétricamente bajo el paradigma estricto de ingeniería *Harness Engine*.

## 🚀 Arquitectura (Tech Stack)
* **Frontend:** Next.js 14+ (App Router) + React + TailwindCSS + Recharts (Visualización Interactiva Híbrida).
* **Backend:** Python + FastAPI + SQLAlchemy + Base de Datos Supabase (PostgreSQL + pgvector).
* **Inteligencia Artificial (NLP/RAG):** NVIDIA NIM LLMs + HuggingFace Inference API (Embeddings de coste cero).
* **Ingeniería Cuantitativa Avanzada:** Scikit-Learn + XGBoost acoplados a Finnhub para trazar Simulaciones Dinámicas (Conos P10-P90) e historiales de estrés macroeconómico temporal.

## 📌 Capacidades y Módulos
- **Centro de Carteras:** Creación, edición asíncrona de pesos (UX interactiva), simulaciones de estrés guardadas en DB y un motor de rebalanceo.
- **Laboratorio Cuantitativo:** Gráficas Compuestas (Composed Charts) con áreas de proyección probabilística. Matriz de correlaciones.
- **Buscador Semántico Predictivo:** Sistema de importación de acciones universal insertado en todas las ramas analíticas.
- **Comparador:** Interfaz de emparejamiento con sistema de tags avanzados.
- **Radar de Mercado:** Fetching de noticias y análisis táctico de sentimiento.
- **Asistente IA (Co-Piloto Universal):** Asesor inyectado en un *Floating Action Button (FAB)*. Retiene contexto cross-página sin perder memoria gracias al encapsulamiento de React Context en el Layout Principal. Expansible a formato gigante para lectura.

## ⚖️ Conformidad Regulatoria Continua
- **MiFID II Compliant:** Sistema UI de *Disclaimers* formales de riesgos integrados simétricamente.
- **EU AI Act Ready (Art. 50):** Componentes inyectados con metadatos técnicos (`<meta>` tags HTML, `data-ai-generated="true"`) y advertencias visuales (Footer) avalando una legalidad de vanguardia frente al marco jurídico europeo de uso de inteligencias artificiales para el diseño web.

## 🛠 Arranque de Servidores

### 1. Iniciar Capa de Datos e IA (Backend)
```bash
cd src/backend
# Activación del entorno virtual Python
.\.venv\Scripts\activate
# Arrancar Uvicorn server asíncrono
uvicorn main:app --reload --port 8000
```
### 2. Iniciar Capa de Presentación (Frontend)
```bash
cd src/frontend
npm install
npm run build # Emisión a turbopack/producción
npm start
```
