# AI proxy (Cloudflare Worker)

This Worker keeps the OpenAI API key off the public website. The static site (GitHub Pages) and this Worker (Cloudflare) deploy separately: publishing the site does not update the Worker.

## Behaviour

- Browser requests are restricted to the configured origins. Rate limiting also applies to direct clients, which can supply their own Origin header.
- System prompts are fixed per task: `brief`, `copilot`, `exec_update` and `change_risk`.
- Incident drafts use only the selected simulation stage and its available evidence. The choice trail keeps reference and alternative selections without their later outcomes, and rewinding removes later choices from the request. Change drafts explain the selected record's recommendation and the checks behind it. Both tasks forward only their focused evidence to the model.
- A successful health check confirms that the proxy is reachable and configured. The site marks a live draft only after successful inference. Quota failures return HTTP 429 and empty or invalid model output returns a distinct `invalid_response` code, so the site can tell them apart and fall back to local samples.
- Rate limits: 6 calls per minute per IP and 40 per minute across visitors at each Cloudflare location.
- Each request is capped at about 40 KB in and 1,200 tokens out, and sent with `store: false`.
- The model is `gpt-6-luna` (set in `wrangler.toml`).

## Tests

`../tests/ai.test.mjs` mocks both the browser-to-proxy and Worker-to-provider calls. `../tests/browser_acceptance.py` supplies health and AI fixtures and intercepts every non-loopback request. Quota, empty or malformed output and connection loss are fixtures, not real provider events.

## Deploy

```
cd worker
npm install
npx wrangler login                      # opens the browser; sign in to Cloudflare (free plan is fine)
npx wrangler secret put OPENAI_API_KEY  # paste the key when prompted; it is stored encrypted at Cloudflare
npx wrangler deploy                     # prints https://cockpit-ai-proxy.<your-subdomain>.workers.dev
```

Then put that URL in `../assets/js/config.js` as `AI_ENDPOINT` and push. Redeploying code keeps the existing secret.

## Cost guard

Set a monthly budget limit on the OpenAI project that owns the key (OpenAI dashboard → Limits).
