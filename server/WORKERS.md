# Deploy the API to Cloudflare Workers

This Worker uses MongoDB Atlas for application data and for private provider photos and verification documents. Each uploaded file is stored as a separate MongoDB binary record; current uploads are limited to 5 MB, below MongoDB's 16 MiB BSON document limit. R2 is not required.

## 1. Configure local Worker development

Copy `.dev.vars.example` to `.dev.vars`, then enter a MongoDB Atlas connection URI and a random JWT secret of at least 32 characters. Keep `.dev.vars` private; it is git-ignored.

Run the Worker locally with:

```sh
npm run dev:worker
```

Wrangler prints the local API URL. Confirm its `/api/health` endpoint responds before connecting the frontend.

## 2. Set production values

In `wrangler.jsonc`, replace `CLIENT_ORIGIN` with the exact deployed Vercel frontend origin (scheme and host only, with no trailing slash). Then add the MongoDB and JWT secrets:

```sh
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
```

Use a production MongoDB Atlas database. Configure Atlas network access so Cloudflare Workers can reach it; prefer Cloudflare static egress IPs or another narrowly scoped network option available to your account. Do not expose the database to the whole internet just to make deployment work.

The Worker opens and closes a MongoDB connection for each request, as Workers do not provide a dependable persistent TCP connection between invocations. This adds connection setup latency and is intended for low traffic. Cloudflare's MongoDB guidance recommends a Durable Object for persistent connection reuse if traffic grows.

## 3. Deploy

From `server/`, run:

```sh
npm run deploy:worker
```

The deploy output includes a `workers.dev` URL. Check `<worker-url>/api/health` and set the frontend's `VITE_API_BASE_URL` to `<worker-url>/api` in Vercel.

For production cookie authentication across Vercel and Workers, use custom subdomains on the same domain (for example, `www.example.com` and `api.example.com`) and set `CLIENT_ORIGIN` to the Vercel subdomain. Add `api.example.com` as a Worker custom domain in Cloudflare, then set `VITE_API_BASE_URL` to `https://api.example.com/api`.

## Existing local uploads

If your local MongoDB already has providers whose files are in `uploads/private`, point `server/.env` at that same database and run `npm run migrate:uploads` before deploying. The script copies referenced files to MongoDB without deleting the originals. A Worker cannot read files left on your computer.

## Notes

- The Google OAuth callback is not implemented yet. Do not register a production redirect URI until that route is added.
- Email notifications after application review are not implemented yet.
