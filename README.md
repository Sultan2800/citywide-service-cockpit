# Citywide Service Governance Cockpit

An independent operations workspace for governing services across a multi-venue city. It brings service health, supplier performance, critical incidents, release risk and problem management into one view.

> Operational data, providers, incidents and changes are synthetic. Public information about Qiddiya City informs the city context, with sources listed in the Operating Model.

## Modules
| Module | What it demonstrates |
|---|---|
| Overview | Filterable business-service health, KPIs against target, leadership decisions and briefings |
| Service Performance | MSP scorecard, handoff analysis, sample breach risk, citywide desk queue and SLA/OLA definitions |
| Major Incident | P1 exercise with decision gates, alternative outcomes, a reference timeline, technical handover and five-part executive updates |
| Change & Release | Sample risk scores, go/no-go gates, computed schedule and dependency conflicts, release handover and AI second opinion |
| Problem & CAPA | Sample fault families, problem promotion for the browser session, PIR and corrective-action effectiveness checks |
| Signal → Incident | Event-to-P1 funnel, escalation KPIs, incident priority calculator and activation matrix |
| AI Copilot | Q&A grounded only in the cockpit's data |
| Operating Model | Sourced Qiddiya City context, reference architecture, decision rights, control evidence and readiness gates |

## Run locally
Any static server works, for example:
```
python -m http.server 8137
```
Then open http://localhost:8137 or http://localhost:8137/?tour for the guided walkthrough.

## AI proxy (optional)
The site works offline with pre-generated AI samples. Live AI runs through a Cloudflare Worker in `worker/`, which keeps the OpenAI key server-side (see `worker/README.md`). After deploying it, set `AI_ENDPOINT` in `assets/js/config.js`.
