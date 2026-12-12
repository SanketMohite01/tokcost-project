# TokenCost (tokcost-project) — project summary

## What it is

**TokenCost** is a local-first web app that estimates **input tokens** and **API cost** for the same prompt and attachments across **ChatGPT (OpenAI), Claude (Anthropic), and Gemini (Google)**. It recommends a platform for your task type, shows compression savings on the prompt, and optionally saves estimates when you sign in with Google.

The product promise: **know cost and tokens before you hit send** — nothing is auto-submitted to model providers.

## Stack

| Layer | Tech |
|--------|------|
| Frontend | React 18, Vite, self-hosted fonts (`@fontsource`: Geist Sans, Geist Mono, Mulish), CSS design tokens |
| Backend | FastAPI, Python |
| Database | Neon Postgres (sessions, users, admin) |
| Auth | Google OAuth, cookie sessions on `127.0.0.1` |
| Icons | Inline Material-style paths in `frontend/src/Icon.jsx` |

## Architecture (high level)

```mermaid
flowchart LR
  UI[React UI] -->|multipart /estimate| API[FastAPI]
  API --> TC[token_counter]
  API --> EST[estimator + file parsers]
  API --> CE[cost_engine]
  API --> PC[prompt_compressor]
  API --> DB[(Postgres)]
  UI -->|OAuth| API
```

1. User enters prompt + files (+ optional conversation context for compression).
2. Backend counts tokens per platform, estimates output tokens (auto or user-set length), applies placeholder pricing from `pricing_config.json`, scores task fit, picks a recommendation.
3. Logged-in users get a saved session; guests get the same estimate without persistence.

## Stage 1 (done)

- Design tokens, light/dark theme, TokenCost branding and logo
- Sidebar: search, history ⋮ menu (rename, pin, delete), collapse
- Top bar: “No Auto-Submit” badge, theme toggle, settings
- Mobile drawer history

## Stage 2 (this release)

- **Layout:** Hero (marketing + sample tasks) → **Calculator card** → **Results** (no chat thread or bottom composer)
- **Calculator:** textarea with rough char÷4 hint, attach/drag-drop, mic (Web Speech API), output length select, Paid/Free **view** toggle (`tokcost_tier`)
- **Backend:** `output_tokens` on `/estimate` (50–8000 clamp); echoed as `output_tokens_requested`
- **Results:** header chips for plan view and output setting; Free mode strips `$` from copy and shows input tokens as the headline metric on platform cards
- **Settings:** conversation context meter moved here only

## Design alignment (Stitch)

Reference export lives under `stitch_tokencost_website_design/` (desktop/mobile HTML + design system doc). Implementation uses your **CSS variables** in `styles.css`, not copied demo numbers or fake stats. Hero stats are limited to: 3 platforms, 4 file type families, 0 auto-sent prompts.

## Honest limitations

- **Pricing** in config is placeholder; UI warns users.
- **Claude** token counts are approximate; **Gemini** may fall back to tiktoken if the API fails.
- **Free/Paid toggle** is display-only; ranking still uses estimated paid API cost (Gemini often wins near-ties).
- **CSV** not supported server-side; UI directs users to `.txt`.
- **Live textarea token hint** is rough (chars/4), not official tokenizer output.
- **Compression intensity modes** are Stage 3, not shipped here.

## Key paths

- `backend/main.py` — `/estimate`, sessions, auth
- `backend/cost_engine.py` — task detection, costs, recommendation
- `frontend/src/App.jsx` — shell and calculate flow
- `frontend/src/Calculator.jsx`, `Hero.jsx`, `ResultView.jsx`
- `frontend/e2e/stage2.spec.js` — Playwright tests with mocked API

## Running locally

See `STAGE2_README.md`. Always use **http://127.0.0.1:5173** and **http://127.0.0.1:8000** for OAuth cookies.