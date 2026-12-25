# Vercel deployment

## Deploy

1. Import this repository into Vercel and keep the project root as the Root Directory.
2. Leave the build settings on the repository configuration: Bun installs from `bun.lock`, then `bun run build:vercel` creates the Nitro Vercel output.
3. Add the environment variables below in Vercel before the first production deployment.
4. Deploy a Preview first. Check the home page and one nested page directly, then promote the deployment to Production.

TanStack Start and Nitro serve the site's page routes, API routes, and signed-in dashboards through the generated server output. Do not add a separate rewrite for each path; that can bypass the server renderer and break protected routes.

## Environment variables

The app's browser and server need these public backend settings:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Server-side privileged actions also currently use `SUPABASE_SERVICE_ROLE_KEY`. That key is not exportable from this Lovable Cloud project, so those actions cannot be enabled on an external Vercel deployment with the current backend arrangement. Do not copy credentials from the repository or expose a privileged key to browser code. A Vercel deployment must first move those privileged operations to an available server-side backend or use a backend whose owner can provide credentials.

Optional features read these server variables when enabled:

- AI chat: `CHATBOT_API_KEY`; optional `CHATBOT_MODEL` and `CHATBOT_API_URL`.
- Pricing console: `PRICING_ADMIN_PASSCODE` and `PRICING_ADMIN_SESSION_SECRET`.
- Email delivery: `RESEND_API_KEY`; optional `EMAIL_FROM`.
- Search and SEO integrations: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `BING_WEBMASTER_API_KEY`, `INDEXNOW_KEY`, `SERP_PROVIDER_API_KEY`, `BACKLINK_PROVIDER_API_KEY`, `AI_VISIBILITY_API_KEY`.

Only add credentials for services you have connected. Keep them in Vercel's encrypted Environment Variables, not in source files. `.env` files are excluded from the Vercel deployment upload.

## Current limitation

The routing and Vercel build configuration are prepared, but this repository cannot be considered a fully working Vercel deployment until its privileged admin, staff, client, and email operations have a server-side backend credential path. Lovable Cloud remains the configured backend for the Lovable-hosted preview and published app.