# Career Coach Proxy (Cloudflare Worker)

Holds the Anthropic API key as a secret and enforces a free tier that survives
browser-cache clearing / reinstalls (limits are keyed by a SHA-256 hash of the
caller's IP, stored in Workers KV, per UTC day):

- **3 analyses/day** (`FREE_ANALYSES_PER_DAY`)
- **daily token budget for Interview Prep** (`FREE_TOKENS_PER_DAY`)

Users who enter their own Anthropic key in the app skip the Worker entirely.

## Endpoints

| Method | Path                   | Purpose                                  | Counts against |
|--------|------------------------|------------------------------------------|----------------|
| POST   | `/analyze`             | JD vs resume analysis                    | analyses/day   |
| POST   | `/interview-questions` | Questions to ask the interviewer         | tokens/day     |
| POST   | `/chat`                | Mock-interview chat (streams plain text) | tokens/day     |
| GET    | `/usage`               | Remaining quota for the caller           | —              |
| GET    | `/health`              | Liveness                                 | —              |

On limit, returns **429** with `{ detail, kind: "analyses" | "tokens" }`.

## One-time setup

```bash
cd worker
npx wrangler login                              # interactive (browser OAuth)
npx wrangler kv namespace create USAGE          # prod id  → paste into wrangler.toml
npx wrangler kv namespace create USAGE --preview # preview id → paste into wrangler.toml
npx wrangler secret put ANTHROPIC_API_KEY       # paste the key when prompted
```

Edit `wrangler.toml`: set `kv_namespaces.id` / `preview_id`, and confirm
`ALLOWED_ORIGIN` matches the live site origin (`https://fefoabreu.me` — the
custom domain the `github.io` URL redirects to).

## Run / deploy

```bash
npx wrangler dev      # local test at http://localhost:8787  (uses local KV)
npx wrangler deploy   # publish → https://career-coach-proxy.<account>.workers.dev
```

After deploy, point the frontend at it by building with:

```bash
cd ../app
VITE_PROXY_URL="https://career-coach-proxy.<account>.workers.dev" npm run build
```

(Or add `VITE_PROXY_URL` as a GitHub Actions repo variable so Pages builds pick it up.)

## Tuning limits

Edit `[vars]` in `wrangler.toml` and re-`deploy`. To smoke-test the cap locally,
set `FREE_ANALYSES_PER_DAY = "1"` and confirm the 2nd `/analyze` returns 429.

## Cost note

Your key funds the free tier. KV free plan allows ~1000 writes/day; each analysis
or chat turn is 1–2 writes. If usage outgrows that, migrate the counters to a
Durable Object.
