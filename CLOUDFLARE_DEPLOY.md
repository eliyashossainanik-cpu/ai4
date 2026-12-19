# Deployment & Code Protection Guide

## 1. Keep Source Code Private (Recommended)
- **Publish** the app instead of sharing an editable **Remix** link. Users open the live web URL and cannot view `server/`, `server/ai/prompts.ts`, model routing, or API keys.
- All Gemini API calls, prompts, JSON schemas, and failover logic execute strictly on the server (`/api/*`).

## 2. Cloudflare Pages Deployment (`restartai.pages.dev`)
1. Push this repo (keep the GitHub repository **Private**).
2. Connect the private repo to Cloudflare Pages:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Functions directory: `functions` (includes `functions/api/[[path]].ts`)
3. Add Secrets in Cloudflare Pages → **Settings → Environment Variables**:
   - `GEMINI_API_KEY`: Your primary Gemini API key.
   - `GEMINI_API_KEYS` *(optional)*: Comma-separated backup keys for automatic pool failover.
   - `GEMINI_PRIMARY_MODEL` *(optional)*: Set to `gemini-4-neon` only if using a billing-enabled key; defaults to free-tier `gemini-helium`.

## 3. Optional User-Supplied Key on External Deployments
`functions/api/[[path]].ts` supports an optional `x-gemini-api-key` request header for power users on your external Cloudflare site who want to run against their own AI Studio quota. The key is used in-memory for that request only and never stored on the server.
