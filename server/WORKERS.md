# Deploy the API to Cloudflare Workers

The Worker API uses a private R2 bucket for provider photos and verification documents. MongoDB and the JWT signing key are configured as Worker secrets; they are not stored in this repository.

## 1. Create the private upload bucket

From `server/`, run:

```sh
npx wrangler login
npx wrangler r2 bucket create service-provider-private-uploads
```

The Worker binding is already named `PROVIDER_FILES` in `wrangler.jsonc`. Do not enable public access for this bucket; the API serves files after checking the user's session and role.

## 2. Configure local Worker development

Copy `.dev.vars.example` to `.dev.vars`, then enter a MongoDB Atlas connection URI and a random JWT secret of at least 32 characters. Keep `.dev.vars` private; it is git-ignored.

Run the Worker locally with:

```sh
npm run dev:worker
```

Wrangler prints the local API URL. Confirm its `/api/health` endpoint responds before connecting the frontend.

## 3. Set production values

In `wrangler.jsonc`, replace `CLIENT_ORIGIN` with the exact deployed Vercel frontend origin (scheme and host only, with no trailing slash). Then add secrets:

```sh
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
```

Use a production MongoDB Atlas database. Configure Atlas network access so Cloudflare Workers can reach it; prefer Cloudflare static egress IPs or another narrowly scoped network option available to your account. Do not expose the database to the whole internet just to make deployment work.

The Worker opens and closes a MongoDB connection for each request, as Workers do not provide a dependable persistent TCP connection between invocations. This adds connection setup latency and is intended for low traffic. Cloudflare's MongoDB guidance recommends a Durable Object for persistent connection reuse if traffic grows.

## 4. Deploy

From `server/`, run:

```sh
npm run deploy:worker
```

The deploy output includes a `workers.dev` URL. Check `<worker-url>/api/health` and set the frontend's `VITE_API_BASE_URL` to `<worker-url>/api` in Vercel.

For production cookie authentication across Vercel and Workers, use custom subdomains on the same domain (for example, `www.example.com` and `api.example.com`) and set `CLIENT_ORIGIN` to the Vercel subdomain. Add `api.example.com` as a Worker custom domain in Cloudflare, then set `VITE_API_BASE_URL` to `https://api.example.com/api`.

## Notes

- The Google OAuth callback is not implemented yet. Do not register a production redirect URI until that route is added.
- Email notifications after application review are not implemented yet.
- Existing uploads stored under `server/uploads/private` remain local; move any files that need to be retained into the R2 bucket before switching an existing deployment to R2.
