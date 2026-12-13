# KrishiHaat — Farm-to-Home Harvest Pre-Order (demo)

**Live site:** https://krishihaat.vercel.app

Reference demo for **Programming Hero B14, Assignment 10 (KrishiHaat)**. It is the same site as the live artifact:
buyers pre-order harvest batches in kg, verified farmer groups (operators) post batches, and the admin manages crops,
users and analytics.

This demo has **no backend**. The 5 collections (users, crops, batches, orders, payments) live in the browser's
localStorage, and `src/lib/api.ts` works like the Express API (token check, role checks, server-side totals).
SSLCommerz is a simulated sandbox page.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

Node 18 or newer.

## Deploy on Vercel

This repo is connected to the Vercel project `krishihaat`. Every push to `main` deploys to production automatically
(framework preset Vite, build command `npm run build`, output folder `dist`).

No rewrite rules are needed: the site uses hash routes (`#batches`, `#dashboard-user` …).

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| User (buyer) | user@krishihaat.com | User@123 |
| Operator (verified) | karim@krishihaat.com | Operator@123 |
| Operator (unverified) | motin@krishihaat.com | Operator@123 |
| Admin | admin@krishihaat.com | Admin@123 |

The **Reset demo data** link in the top bar brings back the original sample data.

## AI features

The AI Harvest Assistant and "Write with AI" use a model only when the page runs as a claude.ai artifact.
On Vercel they use the built-in fallback (keyword matching and a description template). In the students' real
project these are `POST /api/ai/...` routes on the Express server that call Gemini with the key from `.env`.

## Folder layout

```
src/
  lib/          types.ts (collections) · db.ts (seed + localStorage) · api.ts (mock API + middlewares)
                app.tsx (router, auth, toasts, useLoad) · ai.ts (assistant + description writer)
  components/   ui.tsx (buttons, fields, badges, crop art, modal) · layout.tsx (navbar, footer, batch card)
  pages/        Home · Batches · BatchDetails · About · Assistant · Auth · Payment · NotFound
  pages/dash/   Layout (sidebar) · shared · charts · User · Operator · Admin · Profile
```
