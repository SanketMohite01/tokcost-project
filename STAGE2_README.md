# TokenCost — Stage 2 package

Stage 2 replaces the chat/composer UI with **Hero → Calculator → Results**, adds optional **expected output length** on `/estimate`, and a **Free/Paid display toggle** (no extra API calls).

## Prerequisites

- Node.js 18+
- Python 3.10+
- PostgreSQL (Neon) for saved history when OAuth is configured

## Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env` (never commit):

- `DATABASE_URL` — Postgres connection string  
- `SECRET_KEY` — session signing key  
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — OAuth  
- Optional: `GEMINI_API_KEY`, `GEMINI_MODEL`

```powershell
uvicorn main:app --host 127.0.0.1 --port 8000
```

### Backend tests (output_tokens)

```powershell
cd backend
python run_stage2_tests.py
```

## Frontend

Use **127.0.0.1** (not `localhost`) so the OAuth cookie matches.

```powershell
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5173

Optional `frontend/.env`:

```
VITE_API_URL=http://127.0.0.1:8000
```

### Frontend E2E (mocked API)

```powershell
cd frontend
npm run build
npm run test:e2e
```

Screenshots are written to `screenshots/` at the repo root.

## Stage 2 UI notes

- **localStorage:** `tokcost_theme`, `tokcost_settings`, `tokcost_tier` (Paid/Free view)
- **Output length:** Auto sends no `output_tokens`; Short/Medium/Long send 300 / 800 / 1500
- **CSV** is not supported by the backend; the UI explains saving as `.txt`
- **Free plan view** hides dollar amounts but recommendations still use paid API cost ranking

## Design reference

Stitch export (optional): `stitch_tokencost_website_design/` — HTML reference and `tokencost_design_system.md`. Tokens are implemented in `frontend/src/styles.css`.

## Not in Stage 2

- Prompt compression modes (Light / Balanced / Aggressive) — Stage 3
- Free-plan quota–based recommendations — future work