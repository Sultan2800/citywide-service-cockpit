# AI proxy (Cloudflare Worker)

This Worker keeps the OpenAI API key off the public website.

- Browser requests are restricted to the configured origins. Rate limiting also applies to direct clients, which can supply their own Origin header.
- System prompts are fixed per task: `brief`, `copilot`, `exec_update` and `change_risk`.
- Rate limits: 6 calls per minute per IP and 40 per minute across visitors at each Cloudflare location.
- Each request is capped at about 40 KB in and 1,200 tokens out, and sent with `store: false`.
- The model is `gpt-6-luna` (set in `wrangler.toml`).

## Deploy (one time)
```
cd worker
npm install
npx wrangler login                      # opens the browser; sign in to Cloudflare (free plan is fine)
npx wrangler secret put OPENAI_API_KEY  # paste the key when prompted; it is stored encrypted at Cloudflare
npx wrangler deploy                     # prints https://cockpit-ai-proxy.<your-subdomain>.workers.dev
```
Then put that URL in `../assets/js/config.js` as `AI_ENDPOINT` and push.

## Cost guard
Also set a monthly budget limit on the OpenAI project that owns the key (OpenAI dashboard → Limits).
