# Vercel Deployment Guide (AYMO DIGITAL)

This project is pre-configured for **Vercel** using **Nitro Build Output API v3** (`preset: "vercel"`).

Every route runs through Vercel automatically — **zero white screen, zero 404s on refresh, and zero broken links**:
- Public pages: `/`, `/services`, `/services/*`, `/work`, `/industries`, `/about`, `/directors`, `/directors/*`, `/team`, `/blog`, `/blog/*`, `/guides`, `/resources`, `/reviews`, `/locations`, `/faq`, `/contact`, `/privacy`, `/terms`, `/cookie-policy`, `/sitemap`
- Portals & dashboards: `/auth`, `/admin`, `/admin/*`, `/clients`, `/clients/*`, `/staff`, `/staff/*`, `/portal`, `/portal/*`, `/manager`, `/manager/*`
- Server & SEO endpoints: `/api/*`, `/sitemap.xml`, `/llms.txt`, `/robots.txt`

## Steps to Go Live on Vercel

1. **Push this repository to GitHub.**
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Vercel will automatically read `vercel.json`:
   - **Framework Preset:** Other (`null`)
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build:vercel`
   - **Output Directory:** auto-detected (`.vercel/output` via Nitro)
4. Add your **Environment Variables** in Vercel (**Settings → Environment Variables**) matching `.env.example`:
   - **Required for Auth / Database / Portals:**
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_PUBLISHABLE_KEY`
     - `VITE_SUPABASE_PROJECT_ID`
     - `SUPABASE_URL`
     - `SUPABASE_PUBLISHABLE_KEY`
     - `SUPABASE_PROJECT_ID`
     - `SUPABASE_SERVICE_ROLE_KEY` (server-only — never prefix with `VITE_`)
   - **Optional (only if you use those features):**
     - `RESEND_API_KEY`, `EMAIL_FROM` (emails)
     - `AI_GATEWAY_API_KEY` / `CHATBOT_API_KEY`, `CHATBOT_API_URL`, `CHATBOT_MODEL` (AI chat)
     - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (Google Workspace / SEO integrations)
     - `BING_WEBMASTER_API_KEY`, `INDEXNOW_KEY` (Bing / IndexNow)
5. Click **Deploy**.

## Important Notes

- Do **not** add a catch-all SPA rewrite like `/(.*) -> /index.html` in Vercel — Nitro generates `.vercel/output/config.json` automatically so static assets (`/assets/*`, `/portfolio/*`, images) serve from Vercel's CDN and all dynamic/SSR/API/admin routes run on Vercel's Node.js 22 serverless function (`__server`).
- In AI Studio and local Node development, `vite.config.ts` keeps `preset: "node-server"`. On Vercel (or when running `npm run build:vercel`), it automatically switches to `preset: "vercel"`.
- After deploying your custom domain (e.g. `https://aymo.digital`), add that URL to your Supabase **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`) so login redirects work smoothly on `/auth`, `/admin`, `/clients`, `/staff`, and `/manager`.
