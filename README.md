# Citywide Service Governance Cockpit

An independent operations workspace for governing services across a multi-venue city. It brings service health, supplier performance, critical incidents, release risk and problem management into one view, and helps a service owner answer five questions: who is affected, what do we know right now, who owns the decision, what happens next, and what evidence shows the service has recovered.

Designed and developed by **Eng. Sultan Albuqami** · [sultan_mutep@hotmail.com](mailto:sultan_mutep@hotmail.com) · 055 311 2800

> Operational data, providers, incidents and changes are synthetic. Public information about Qiddiya City informs the city context, with dated sources listed in the Operating Model.

## Public context and simulation boundary

Official Qiddiya pages were reviewed on **11 December 2026**. The only public facts used are: Six Flags Qiddiya City, Aquarabia, PlayMaker Studios and National Golf Club are listed as now open; Speed Park Track and the Gaming & Esports District are future destinations; QIC announced its Intelligent Command Centre with Deloitte; and QIC announced a Google Transit partnership, with Park and Ride connecting parking to Six Flags Qiddiya City and Aquarabia and real-time transit data rolling out progressively.

The scope is Qiddiya City; the wider QIC group, including SEVEN, is outside the simulated operating remit. No live operational, transit, ticketing or venue integration is claimed. After a command-centre signal, the Service Operations Manager takes ownership of business-service mapping, confirmed impact and urgency, the response lead and the communication cadence. ServiceNow ITSM, CMDB and Performance Analytics are shown as a reference architecture, not connected production systems. The Operating Model traces the synthetic Guest Entry & Access service through configuration items, suppliers, the accountable owner and leadership measures. Security, safety, risk and records controls are proposals for validation, not assertions of QIC policy.

## Modules

| Module | What it demonstrates |
|---|---|
| Overview | Filterable business-service health, KPIs against target, leadership decisions and briefings |
| Service Performance | MSP scorecard, handoff analysis, sample breach risk, citywide desk queue and SLA/OLA definitions |
| Major Incident | P1 exercise with decision gates, alternative outcomes, a reference timeline, technical handover and five-part executive updates drafted only from facts known at the selected time |
| Change & Release | Illustrative risk scores, computed freezes and dependency conflicts, release handover and an explanation of the selected recommendation |
| Problem & CAPA | Fault families, simulated problem creation, post-incident review and corrective actions with age and lateness from dated records |
| Signal → Incident | Alert and user-report intake, incident severity, a priority calculator and a Park and Ride exercise spanning Mobility Ops, Venue Ops and the service desk |
| AI Copilot | Questions answered only from the cockpit's data, with local samples when live AI is unavailable |
| Operating Model | Dated public context, reference architecture, a traceable service example, decision rights and proposed controls |

## Run locally

Any static server works, for example:

```
python -m http.server 8137 --bind 127.0.0.1
```

Then open http://localhost:8137 or http://localhost:8137/?tour for the guided walkthrough.

## Two walkthroughs

1. **Guest-entry disruption (INC-88302).** Open Major Incident and advance to 19:48. Four of ten entry lanes are affected, the P1 is declared, teams are investigating and the next update is due at 20:03. Advance through the two decisions and inspect the recovery evidence accepted by Venue Ops. Step back to 19:48: the executive update and any AI draft request return to what the commander knew then. The technical handover stays separate from the leadership update.
2. **Park and Ride to venue.** Under Signal → Incident, open the mobility exercise. Stale arrival information alone is a P3 for Mobility Ops, not an automatic P1. Add two missed departures to see the P2 escalation to the City Service Operations Manager; confirmed crowd-safety exposure activates P1 command. Coordinate Mobility Ops, Venue Ops and the service desk, choose an information fallback and see its effect. Recovery needs both a fresh feed and Venue Ops field confirmation that visitors receive accurate guidance. The briefing records the lead, visitor impact, next leadership update and recovery evidence. The exercise takes about three minutes and needs no live AI.

The eight-station guided tour gives each station one operational question and an evidence link. Following the evidence keeps the active station; use **Resume tour** or the header's **Return to tour** to come back. **Back**, **Next**, **Finish**, **Exit tour** and Escape provide explicit navigation, and ordinary direct links work without starting a tour.

## Session state

Promoting a problem candidate is an in-memory, page-session simulation. Problem, Overview and Copilot share the same record, owner, outstanding count, samples and AI context; repeated activation is ignored and other candidates remain eligible. Reloading restores the dated 11 December 2026 snapshot.

## Reading the metrics

- **D3** opens the 61% measure of critical services mapped end to end against a 100% Tier-1 target. Guest entry depends on OT access gateways, so mapping that path is the proposed first priority.
- **Signal → Incident** keeps alert and user-report intake separate from the 46 P2 and 3 P1 severity groups within 1,240 incidents over 30 days. 98.6% is the reduction in record count from 1,284,000 events to 18,420 correlated alerts.
- **CAPA** age and current lateness are calculated from dated records at 11 December 2026; closed actions carry no lateness.
- **Supplier performance** keeps Guest Entry's 96.8% supplier SLA beside its 58/100 experience score, and the 79 Alpha/Delta handoffs as 38 + 41 reassignment events across services in 30 days. Neither supports ticket-level attribution without ticket-level evidence.

## Tests

From this directory:

| Command | Result on 12 December 2026 |
|---|---|
| `node --test tests/` | 12 passed, 0 failed |
| `python tests/browser_acceptance.py -v` | 16 tests, OK (Chromium) |
| `COCKPIT_BROWSER=webkit python tests/browser_acceptance.py -v` | 16 tests, OK (Playwright WebKit 26.6) |
| `COCKPIT_BROWSER=firefox python tests/browser_acceptance.py -v` | 16 tests, OK (Playwright Firefox 155) |

The browser suite needs Python Playwright with Chrome or Playwright Chromium. Set `COCKPIT_BROWSER` to `firefox` or `webkit` to run the same suite in another Playwright engine (in PowerShell: `$env:COCKPIT_BROWSER='webkit'`). It starts its own loopback server, supplies AI fixtures and intercepts every non-loopback request, so it needs no API key. Coverage includes stage-scoped incident drafts at 19:48, restoration and after rewinding; problem promotion and reset; AI health, inference, quota, malformed-output and connection states with zero inference requests in sample mode; the metric definitions; the public context; the full mobility recovery path; all eight tour stations at 390 px and 1440 px; record identifiers such as PRB-0142 kept on one line at 360 px; the visit-statistics beacon loading only on the published host; and the change freeze, shared-dependency conflict, exempt ERP change and cross-supplier service request.

## Files

| Files | Responsibility |
|---|---|
| `index.html`, `assets/css/styles.css` | Application shell, responsive modules and guided-tour presentation |
| `assets/img/og-image.jpg` | 1200 × 630 share preview of the Overview, named in the page's Open Graph and Twitter card tags |
| `assets/js/app.js` | Routes, tour stations, evidence navigation, focus, unbroken record identifiers and the visit-statistics beacon |
| `assets/js/data.js` | Dated synthetic snapshot, session state, metric definitions, CAPA arithmetic, change windows and desk records |
| `assets/js/views.js` | The eight modules |
| `assets/js/mobility.js` | Park and Ride exercise |
| `assets/js/ai.js`, `assets/js/charts.js` | Local samples, AI connection states, safe rendering and accessible charts with table views |
| `worker/` | Cloudflare Worker proxy and fixed task prompts |
| `tests/` | Node and browser regressions |

## Limits

Production ServiceNow, CMDB, Performance Analytics, command-centre, transit, ticketing, venue and supplier integrations are reference designs, not connections. Live model wording varies by request. Testing covers Chromium, Firefox and Playwright WebKit, the engine behind Safari, run on Windows. Safari itself, physical devices and assistive technologies have not been tested.

## Visit statistics

The published site at sultan2800.github.io loads Cloudflare Web Analytics, which counts page views without cookies and does not collect visitors' personal data. Local copies and the test suites load nothing. The site token is set in `assets/js/app.js`.

## AI proxy (optional)

The site works offline with pre-generated AI samples. Live AI runs through the Cloudflare Worker in `worker/`, which keeps the OpenAI key server-side (see `worker/README.md`). The endpoint is set in `assets/js/config.js`.
