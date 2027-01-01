# Valor Skate & Serve — Clarksville, TN

Website for **Valor Skate & Serve** (Valor Outreach Ministries), relaunching in Clarksville, Tennessee.

## Stack

- **HTML5 + HTMX 2.0** — lightweight, zero-build interactive partials in `public/`
- **Custom CSS** — Valor brand palette (`#FCE600`, `#60C1DC`, `#9F76B7`) + Caviar Dreams typography
- **Cloudflare Workers** (`src/index.js` + `wrangler.jsonc`) — serves static assets and handles `POST /api/connect`
- **Python 3 (`server.py`)** — zero-dependency local dev server

## Local Development

```bash
python3 server.py
```

Then open `http://127.0.0.1:8080`.

## Deployment (Cloudflare Workers)

Every push to `main` can auto-deploy via **Cloudflare Workers Builds** (Git integration in the Cloudflare Dashboard) or the included GitHub Actions workflow (`.github/workflows/deploy.yml`).
