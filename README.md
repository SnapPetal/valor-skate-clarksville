# Valor Skate & Serve — Clarksville, TN

Official website for **Valor Skate & Serve** (Valor Outreach Ministries) in Clarksville, Tennessee: **[https://valorskate.org](https://valorskate.org)**.

## Stack

- **HTML5 + HTMX 2.0** — lightweight, zero-build interactive partials in `public/`
- **Custom CSS** — Valor brand palette (`#FCE600`, `#60C1DC`, `#9F76B7`) + Caviar Dreams typography
- **Cloudflare Workers** (`src/index.js` + `wrangler.jsonc`) — serves static assets, redirects `www` to apex, saves `POST /api/connect` signups to **Cloudflare D1** (`valor-clarksville-db`), and sends email notifications via **Cloudflare Email Service** (`connect@valorskate.org`)
- **GitHub Actions** (`.github/workflows/pr.yml` & `.github/workflows/deploy.yml`) — PR validation + Cloudflare Workers previews on PRs, automatic production deploys on push to `main`
- **Python 3 (`server.py`)** — zero-dependency local dev server

## Local Development

```bash
python3 server.py
```

Then open `http://127.0.0.1:8080`.
