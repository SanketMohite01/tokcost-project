# Deploying TokenCost on Vercel

## Why you might still see the old UI

1. **GitHub does not have your latest code** — Vercel builds from the connected Git repo, not your PC. Push the branch that contains `frontend/src/Hero.jsx` and `Calculator.jsx` (no `Composer.jsx` in `frontend/src`).
2. **Wrong Root Directory** — In Vercel → Project → Settings → General, set **Root Directory** to `frontend` (not `frontend/frontend`). The nested `frontend/frontend/` folder is an old copy; do not deploy it.
3. **Stale build cache** — Redeploy with “Clear cache and redeploy”.
4. **API URL** — Production builds call `/api/*`, which `vercel.json` proxies to Render. You do not need `VITE_API_URL` unless you bypass the proxy.

## Recommended settings

| Setting | Value |
|--------|--------|
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

If the repo root is the Vercel project (monorepo style), use Root Directory `.` and keep the root `vercel.json` that points builds at `frontend` — simplest is still **Root Directory = `frontend`** and `frontend/vercel.json` only.

## After deploy

Open the site → you should see the headline **“Know your token cost before you hit send.”** and the calculator card (not a bottom chat bar).

OAuth on Vercel still requires matching Google redirect URLs for your `*.vercel.app` host and backend `FRONTEND_URL` on Render.