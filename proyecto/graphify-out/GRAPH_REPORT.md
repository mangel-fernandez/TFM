# Graph Report - .  (2026-06-27)

## Corpus Check
- Corpus is ~22,649 words - fits in a single context window. You may not need a graph.

## Summary
- 370 nodes · 493 edges · 68 communities (37 shown, 31 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 51 edges (avg confidence: 0.66)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_API Frontend & UI Components (Next.js)|API Frontend & UI Components (Next.js)]]
- [[_COMMUNITY_Frontend Dependencies (package.json)|Frontend Dependencies (package.json)]]
- [[_COMMUNITY_Asset API Endpoints (searchdetailhistory)|Asset API Endpoints (search/detail/history)]]
- [[_COMMUNITY_Portfolio & Risk Analysis API|Portfolio & Risk Analysis API]]
- [[_COMMUNITY_News API (fetchsearchrecent)|News API (fetch/search/recent)]]
- [[_COMMUNITY_Pydantic Schemas (API models)|Pydantic Schemas (API models)]]
- [[_COMMUNITY_TypeScript Compiler Config|TypeScript Compiler Config]]
- [[_COMMUNITY_PDF Report Generation|PDF Report Generation]]
- [[_COMMUNITY_Security Verification & Testing|Security Verification & Testing]]
- [[_COMMUNITY_AI Chat Service|AI Chat Service]]
- [[_COMMUNITY_BDD Specifications (docsspecs)|BDD Specifications (docs/specs/)]]
- [[_COMMUNITY_Asset Search Tests|Asset Search Tests]]
- [[_COMMUNITY_Portfolio Analysis Tests|Portfolio Analysis Tests]]
- [[_COMMUNITY_Asset Detail Tests|Asset Detail Tests]]
- [[_COMMUNITY_Database Session & Models|Database Session & Models]]
- [[_COMMUNITY_Infra Verify Scripts|Infra Verify Scripts]]
- [[_COMMUNITY_Project Progress Reports|Project Progress Reports]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Config & Settings (pydantic-settings)|Config & Settings (pydantic-settings)]]
- [[_COMMUNITY_Bootstrap Smoke Tests|Bootstrap Smoke Tests]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `get_ticker()` - 13 edges
3. `main()` - 12 edges
4. `FastAPI` - 12 edges
5. `handle_chat()` - 12 edges
6. `get_asset_detail()` - 10 edges
7. `ReportPDF` - 10 edges
8. `generate_portfolio_report()` - 9 edges
9. `api` - 9 edges
10. `AssetResult` - 8 edges

## Surprising Connections (you probably didn't know these)
- `asset_batch()` --calls--> `get_asset_detail_batch()`  [INFERRED]
  C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/api/assets.py → C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/asset_service.py
- `asset_detail()` --calls--> `get_asset_detail()`  [INFERRED]
  C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/api/assets.py → C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/asset_service.py
- `asset_history()` --calls--> `get_asset_history()`  [INFERRED]
  C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/api/assets.py → C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/asset_service.py
- `recent_news_endpoint()` --calls--> `RecentResponse`  [INFERRED]
  C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/api/news.py → C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/schemas/news.py
- `yfinance_test()` --calls--> `get_ticker()`  [INFERRED]
  C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/api/portfolio.py → C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/yfinance_setup.py

## Import Cycles
- 1-file cycle: `C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/main.py -> C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/main.py`
- 1-file cycle: `C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/news_service.py -> C:/Users/mange/AppData/Local/Temp/opencode/TFM/proyecto/src/backend/services/news_service.py`

## Communities (68 total, 31 thin omitted)

### Community 0 - "API Frontend & UI Components (Next.js)"
Cohesion: 0.06
Nodes (30): INDEX_ICONS, INDEX_LABELS, MARKET_INDICES, Message, COLORS, api, AssetDetail, AssetNews (+22 more)

### Community 1 - "Frontend Dependencies (package.json)"
Cohesion: 0.06
Nodes (31): dependencies, next, react, react-dom, recharts, devDependencies, autoprefixer, eslint (+23 more)

### Community 2 - "Asset API Endpoints (search/detail/history)"
Cohesion: 0.16
Nodes (22): asset_batch(), asset_detail(), asset_history(), compare_assets(), AssetDetail, AssetResult, HistoryPoint, AssetDetail (+14 more)

### Community 3 - "Portfolio & Risk Analysis API"
Cohesion: 0.11
Nodes (14): portfolio_analyze(), yfinance_test(), risk_analyze(), lifespan(), FastAPI, PortfolioRequest, PortfolioResponse, RiskRequest (+6 more)

### Community 4 - "News API (fetch/search/recent)"
Cohesion: 0.19
Nodes (20): fetch_news(), _format(), recent_news_endpoint(), search_news_endpoint(), AsyncSession, AsyncSession, datetime, FetchRequest (+12 more)

### Community 5 - "Pydantic Schemas (API models)"
Cohesion: 0.15
Nodes (18): BaseModel, ChatMessage, ChatRequest, ChatResponse, FetchRequest, FetchResponse, NewsArticleOut, RecentResponse (+10 more)

### Community 6 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 7 - "PDF Report Generation"
Cohesion: 0.23
Nodes (8): _parse_holdings(), report_asset(), report_portfolio(), BytesIO, FPDF, generate_asset_report(), generate_portfolio_report(), ReportPDF

### Community 8 - "Security Verification & Testing"
Cohesion: 0.34
Nodes (13): active_awaiting_gate2(), baseline_secret_scan(), fail(), is_na(), load_features(), main(), ok(), parse_table_command() (+5 more)

### Community 9 - "AI Chat Service"
Cohesion: 0.27
Nodes (9): chat(), AsyncSession, AsyncSession, ChatMessage, ChatRequest, _find_numbers(), _find_ticker(), handle_chat() (+1 more)

### Community 10 - "BDD Specifications (docs/specs/)"
Cohesion: 0.18
Nodes (11): docs/specs, doc:docs/specs/README.md, doc:docs/specs/ai-chat-assistant.md, doc:docs/specs/asset-comparator.md, doc:docs/specs/asset-detail.md, doc:docs/specs/asset-search.md, doc:docs/specs/dashboard.md, doc:docs/specs/financial-news.md (+3 more)

### Community 11 - "Asset Search Tests"
Cohesion: 0.42
Nodes (7): _mock_search(), _mock_ticker(), test_search_by_name_returns_matches(), test_search_by_ticker_returns_asset(), test_search_multi_type(), test_search_no_results_returns_empty(), test_search_results_have_complete_metadata()

### Community 12 - "Portfolio Analysis Tests"
Cohesion: 0.31
Nodes (7): _make_price_df(), _mock_ticker(), test_portfolio_analyze_returns_metrics(), test_portfolio_concentration_metrics(), test_portfolio_holdings_contributions(), test_portfolio_normalizes_weights(), DataFrame

### Community 13 - "Asset Detail Tests"
Cohesion: 0.39
Nodes (5): _mock_ticker(), test_asset_detail_not_found(), test_asset_detail_returns_full_info(), test_asset_history_not_found(), test_asset_history_returns_data()

### Community 14 - "Database Session & Models"
Cohesion: 0.25
Nodes (5): AsyncSession, Base, get_session(), DeclarativeBase, NewsArticle

### Community 15 - "Infra Verify Scripts"
Cohesion: 0.70
Nodes (4): verify.sh script, fail(), ok(), warn()

### Community 16 - "Project Progress Reports"
Cohesion: 0.40
Nodes (5): progress, doc:progress/README.md, doc:progress/current.md, doc:progress/history.md, doc:progress/security_global-audit.md

### Community 18 - "Config & Settings (pydantic-settings)"
Cohesion: 0.67
Nodes (3): BaseSettings, get_settings(), Settings

### Community 19 - "Bootstrap Smoke Tests"
Cohesion: 0.83
Nodes (3): smoke_bootstrap.sh script, fail(), ok()

## Knowledge Gaps
- **95 isolated node(s):** `AsyncSession`, `ChatMessage`, `AsyncSession`, `PortfolioResponse`, `RiskResponse` (+90 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `datetime` connect `News API (fetch/search/recent)` to `Asset Detail Tests`, `Portfolio Analysis Tests`, `Pydantic Schemas (API models)`, `PDF Report Generation`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `get_ticker()` connect `Portfolio & Risk Analysis API` to `Asset API Endpoints (search/detail/history)`, `News API (fetch/search/recent)`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Why does `FastAPI` connect `Portfolio & Risk Analysis API` to `Asset API Endpoints (search/detail/history)`, `News API (fetch/search/recent)`, `PDF Report Generation`, `AI Chat Service`, `Database Session & Models`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **What connects `AsyncSession`, `ChatMessage`, `AsyncSession` to the rest of the system?**
  _95 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API Frontend & UI Components (Next.js)` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `Frontend Dependencies (package.json)` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Should `Portfolio & Risk Analysis API` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._