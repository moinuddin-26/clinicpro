# Project notes

freecode reads this file before every change. Add anything it should always remember about this project.

## ClinicPro (clinic management app)
- React 19 + TypeScript + **standard Vite 8** + Tailwind v4, React Router 7 (HashRouter when base is ./), Recharts, lucide-react.
- Package manager is **npm** on purpose: the user runs it in VS Code on Windows with `npm install` / `npm run dev`. Do not reintroduce pnpm-only setup, `devEngines`, `catalog:` deps or vite-plus aliases — they break `npm install` (EBADDEVENGINES / ERESOLVE).
- `vite.config.ts` is plain `vite` config with `base: "./"` and `allowedHosts` from `FREECODE_PREVIEW_HOST`.
- All data is client-side in `src/store/clinic-store.tsx`, persisted to localStorage key `clinicpro-v1`; reset via Doctors -> Data. Seed data in `src/lib/seed.ts` is date-relative to today.
- Scripts: `npm run dev`, `npm run build`, `npm run typecheck`, `npm test` (Vitest). QA flow script: `node scripts/qa.cjs` (needs preview running on port 3000).
- **Theme**: blue professional palette — canvas `#f4f7fc`, navy sidebar `#172033`, blue brand `#2559d0`, teal (`sage` tokens) for success states, Fraunces (serif) for headings via `--font-display`, Inter for body. Tokens live in `src/index.css`; chart colors are hardcoded in `src/pages/Dashboard.tsx`, `src/pages/Analytics.tsx` and `analytics/analyze.py` — keep them in sync when changing the palette.
- Source zip is generated at the repo root and copied to `public/clinic-management-system.zip` for download.

## Data science layer (Python)
- `analytics/generate_dataset.py` builds `data/clinic_appointments.csv` (synthetic, SEED=42, ~2600 rows, 12 months, date-relative-ish fixed range).
- `analytics/analyze.py` does pandas analysis + Random Forest no-show model + seasonal linear revenue forecast, writes `data/analytics.json`, mirrors to `src/data/analytics.json` (imported by the app), saves PNGs to `public/analytics/`, and writes `data/model_card.md`.
- Dashboard greets "Mohammed Moinuddin" (the project author) and the top bar shows his name badge.
- Python env lives in `.venv` (uv). Scripts: `npm run analytics:setup`, `npm run analytics:dataset`, `npm run analytics`.
- Analytics page is `src/pages/Analytics.tsx` (route `/analytics`); typed via `src/lib/analytics.ts`.
- QA: `node scripts/qa-analytics.cjs` (dev server uses BrowserRouter at `/analytics`, hash router only in the published build).
- Do not hand-edit `src/data/analytics.json` — regenerate with `npm run analytics`.
