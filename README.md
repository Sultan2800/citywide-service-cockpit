# Citywide Service Governance Cockpit

An interactive concept for a **Senior Manager, Performance, Service Ops & Change** role, by Sultan Albuqami.

It shows how service performance across verticals and MSPs, major incident command, change risk and problem management would be governed and reported, with AI assistance.

> All data, providers, incidents and changes are **synthetic and illustrative**. This is not affiliated with any employer.

## Modules
| Module | What it demonstrates |
|---|---|
| Overview | Business-service health by vertical, KPIs against target, decisions required, AI morning brief, job-description coverage map |
| Service Performance | MSP scorecard (SLA, OLA, ping-pong, XLA), watermelon detector, handoff heatmap, 24-hour breach-risk scoring |
| Major Incident | Step-through P1 simulation with command decisions, dependency path, roles, decision log, 5-part executive updates |
| Change & Release | AI change-risk scoring with drivers, go/no-go gates, freeze-aware change calendar, collision detection |
| Problem & CAPA | AI clustering of recurring fault families, CAPA register with effectiveness checks |
| Signal → Incident | Event-to-P1 funnel, escalation KPIs, priority and activation matrix |
| AI Copilot | Q&A grounded only in the cockpit's data |
| Operating Model | Reference architecture, governance cadence, first 90 days, fit |

## Run locally
Any static server works, for example:
```
python -m http.server 8137
```
Then open http://localhost:8137.

## AI proxy (optional)
The site works offline with pre-generated AI samples. Live AI runs through a Cloudflare Worker in `worker/`, which keeps the OpenAI key server-side (see `worker/README.md`). After deploying it, set `AI_ENDPOINT` in `assets/js/config.js`.
