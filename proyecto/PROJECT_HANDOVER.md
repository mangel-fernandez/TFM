# 🤖 AI Assistant Handover Context: AI Portfolio Analyzer

> **To any future LLM / AI Assistant reading this:** 
> This document acts as your absolute source of truth for the codebase architecture, DevOps infrastructure traps, and the execution history of this project. Read it carefully before proceeding with new code modifications.

## 1. Project Overview & Tech Stack
**AI Portfolio Analyzer** is an institutional-grade financial platform developed as a Master's Thesis (TFM). 

- **Frontend:** Next.js 14 (App Router) + React(TypeScript) + TailwindCSS + `next-intl` (i18n).
- **Backend:** FastAPI (Python) + SQLAlchemy/SQLModel (asyncpg) + pgvector. Hosted on **Render**.
- **Auth & DB:** **Supabase** (Row Level Security enabled, JWT-based isolation).

## 2. Infrastructure & DevOps Rules (CRITICAL)
The trinity of deployment relies on strict Domain/Origin matching.
- **Frontend (Vercel):** The active domain must match downstream checks.
- **Backend (Render):** FastAPI enforces CORS natively. If the Vercel domain changes, you **must update the `CORS_ORIGINS` Environment Variable** on Render, otherwise all `api.fetch()` calls fail with CORS locks, breaking components like `MarketMonitor.tsx`.
- **Supabase Auth:** Supabase will actively block any login attempts or reset-password redirects if the Vercel Domain is not listed in `Site URL` and `Redirect URLs` (with a `*` wildcard) in the Supabase Dashboard. 

## 3. UI/UX Rules & "Premium Wall" Gating
The project uses a **Premium Neumorphism** visual aesthetic.
- Global Styles (`index.css`): Utilizes `surface-container`, `ink-primary`, `accent-terra`, and `status-gold`. Always use CSS variables over ad-hoc Tailwind colors.
- **Anonymous vs Registered Routing:** Instead of hard-redirecting users, anonymous traffic *can* navigate to `/risk`, `/lab`, or `/portfolio`. However, the React `useAuth()` hook catches `if (!user)` to render high-fidelity static **Premium Marketing/Paywalls** (with gold lock icons) that hide the complex forms and data visualizations. 

## 4. Internationalization (i18n) Architecture
- Handled exclusively via `next-intl`.
- All textual literals are stored in `messages/es.json` and `messages/en.json`.
- **Zero Hardcoded Strings Policy:** No Spanish or English literals exist within `.tsx` components (especially in heavy text structures). 
- To avoid massive UI clutter, long blocks like the **Privacy Policy** and **Terms of Service (MiFID II + EU AI Act)** have been fully extracted into the `"legal"` namespace inside the JSON files. Use `<RichText>` handling or pure key loops if modifying legal structure.

## 5. Summary of Latest Features Deployed
1. **Rebranding:** "AI Portfolio Analyzer". Use of `MifidBadge` globally for regulatory transparency.
2. **Global Feature Gating:** Restricted Quantitative Labs (XGBoost), Dispersion testing, and Predictive correlation to Premium Accounts to demonstrate conversion funnel.
3. **Guest Watchlist:** Restructured `WatchlistSection.tsx` to handle gracefully the absence of user session by showing informative empty states instead of crashing or requesting auth tokens.
4. **Footer Alignment:** The UI bottom-borders (`Sidebar.tsx` and `LayoutShell.tsx`) are pixel-perfect matched at `h-[36px]` global offset. Do not alter their paddings.

## 6. How to proceed as the Assistant
1. Verify the `.env.local` against `/backend/.env`.
2. Do not attempt to bypass Supabase RLS. Do all DB calls via authenticated headers or server-invoked Service Role Keys.
3. Ensure you compile successfully via `npm run build` after touching JSON translation dictionaries, as Next.js will aggressively 500-crash if a comma is missing in `next-intl` parsing.

*(End of Handover Context)*
