# Deploying TokenCost on Vercel + Render

## OAuth error on `/api/auth/google/callback`

If you see **“OAuth session expired or host mismatch”** and **no `session` cookie** under Application → Cookies on `tokcost-project.vercel.app`, the cause is **not** a wrong Google URI. Vercel’s **external rewrite** (`/api` → Render) does not keep the OAuth **session cookie** on your Vercel hostname.

**Fix:** call the API on **Render directly** from the browser and use **cross-site session cookies** on the API.

---

## 1. Render (backend) environment

| Variable | Value |
|----------|--------|
| `FRONTEND_URL` | `https://tokcost-project.vercel.app` (no trailing slash needed) |
| `OAUTH_REDIRECT_URI` | `https://tokcost-api.onrender.com/auth/google/callback` |
| `SESSION_CROSS_SITE` | `true` |
| `SECRET_KEY` | Long random string; do not change while testing OAuth |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From Google Cloud |
| `DATABASE_URL` | Your Neon Postgres URL |

Then **Manual Deploy** the API.

---

## 2. Google Cloud Console → OAuth client

**Authorized JavaScript origins**

- `https://tokcost-project.vercel.app`

**Authorized redirect URIs**

- `https://tokcost-api.onrender.com/auth/google/callback`

You can remove the old `...vercel.app/api/auth/google/callback` URI unless you still use the `/api` proxy for OAuth (not recommended).

Click **Save** and wait a few minutes.

---

## 3. Vercel (frontend) environment

Project → Settings → Environment Variables:

| Variable | Value |
|----------|--------|
| `VITE_API_URL` | `https://tokcost-api.onrender.com` |

Redeploy the frontend (**Clear build cache**).

---

## 4. Test

1. Incognito → `https://tokcost-project.vercel.app`
2. Sign in with Google
3. After login, DevTools → Application → Cookies → **`https://tokcost-api.onrender.com`** should show a `session` cookie (not on vercel.app — that is expected).

---

## UI deploy checklist

| Setting | Value |
|--------|--------|
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Push GitHub before expecting Vercel to update.

---

## Local dev (unchanged)

- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:8000`
- Do **not** set `SESSION_CROSS_SITE` locally (defaults to `lax`)
- `OAUTH_REDIRECT_URI=http://127.0.0.1:8000/auth/google/callback` in local `.env`
- Add that redirect URI in Google Console for local testing

---

## `frontend/vercel.json` rewrites

The `/api` → Render rewrite is optional for static hosting SPA fallback. **OAuth and authenticated API calls should use `VITE_API_URL`**, not `/api`.