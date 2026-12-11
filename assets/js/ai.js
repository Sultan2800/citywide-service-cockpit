// AI layer. The browser never holds an API key: requests go to a locked-down proxy (Cloudflare Worker)
// that adds the key server-side, fixes the system prompt per task and rate-limits callers.
// If the proxy is unreachable, the cockpit falls back to pre-generated outputs (clearly labelled).
import { AI_ENDPOINT } from "./config.js";
import { snapshot, isPromoted } from "./data.js";

export const aiState = { live: null, status: "unknown", detail: "" };

function setConnection(live, status, detail = "") {
  const changed = aiState.live !== live || aiState.status !== status || aiState.detail !== detail;
  Object.assign(aiState, { live, status, detail });
  if (changed) document.dispatchEvent(new CustomEvent("ai-state"));
}

export async function probe() {
  if (!AI_ENDPOINT) {
    setConnection(false, "sample", "No live proxy is configured. Suggested answers and free-text guidance stay local.");
    return false;
  }
  try {
    const r = await fetch(AI_ENDPOINT + "/health", { signal: AbortSignal.timeout(5000) });
    if (!r.ok || (await r.json()).ok !== true) {
      const quota = r.status === 429;
      setConnection(false, quota ? "quota" : "unavailable", quota
        ? "The AI proxy reports a quota or rate-limit failure (HTTP 429). Local samples remain available."
        : `The proxy health check returned HTTP ${r.status}. Local samples remain available.`);
      return false;
    }
    setConnection(true, "reachable", "The proxy is reachable. Send a draft to verify model inference.");
    return true;
  } catch {
    setConnection(false, "unreachable", "The AI proxy is unreachable. Local samples remain available; use Reconnect to retry.");
    return false;
  }
}

export async function ask(task, { question = "", focus = null } = {}) {
  if (!AI_ENDPOINT || aiState.live !== true) throw new Error("offline");
  // A retrospective snapshot contains answers to the incident exercise.
  const context = task === "exec_update" || task === "change_risk" ? { focus } : snapshot();
  const body = { task, question: String(question).slice(0, 600), context };
  let r;
  let j;
  try {
    r = await fetch(AI_ENDPOINT + "/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
    const raw = await r.text();
    try { j = JSON.parse(raw); } catch { j = null; }
  } catch (e) {
    const detail = e.name === "TimeoutError" ? "The inference request timed out." : "The inference connection was lost.";
    setConnection(false, "unreachable", detail);
    throw new Error(detail);
  }
  if (!r.ok) {
    const code = r.status === 429 ? "quota" : j?.code === "invalid_response" ? "invalid" : "provider_error";
    const message = j?.error || `AI request failed with HTTP ${r.status}.`;
    setConnection(false, code, message);
    throw new Error(message);
  }
  if (typeof j?.text !== "string" || !j.text.trim()) {
    const message = "The proxy returned empty or malformed model output. The local sample has been retained.";
    setConnection(false, "invalid", message);
    throw new Error(message);
  }
  setConnection(true, "inference", "Live model inference succeeded. Review the draft before sharing.");
  return j.text;
}

export function changeExplanation(change, window) {
  const evidence = [];
  if (window.peakFreeze) evidence.push("The scheduled window overlaps the guest-path peak freeze.");
  if (window.eventFreeze) evidence.push("The scheduled window overlaps the event freeze.");
  if (window.collisions.length) evidence.push(`The shared-dependency schedule check finds a conflict with ${window.collisions.join(", ")} within the two-hour recovery buffer.`);
  if (change.gates.backout === "fail") evidence.push("The backout plan has not been tested.");
  return [`**${change.id} · ${change.verdict}.** ${change.rec}`, ...evidence,
    `The ${change.risk}/100 score is illustrative. The change authority owns the decision under the applicable authorisation.`].join("\n\n");
}

// Very small, safe markdown → HTML (bold, bullets, headings, paragraphs).
export function md(s) {
  const esc = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = esc.split(/\r?\n/);
  let out = "", list = null; // "ul" | "ol" | null
  const open = t => { if (list !== t) { if (list) out += `</${list}>`; out += `<${t}>`; list = t; } };
  for (let line of lines) {
    line = line.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    if (/^\s*[-*•]\s+/.test(line)) { open("ul"); out += `<li>${line.replace(/^\s*[-*•]\s+/, "")}</li>`; continue; }
    if (/^\s*\d+[.)]\s+/.test(line)) { open("ol"); out += `<li>${line.replace(/^\s*\d+[.)]\s+/, "")}</li>`; continue; }
    if (list) { out += `</${list}>`; list = null; }
    if (/^#{1,4}\s+/.test(line)) { out += `<h4>${line.replace(/^#{1,4}\s+/, "")}</h4>`; continue; }
    if (line.trim()) out += `<p dir="auto">${line}</p>`;
  }
  if (list) out += `</${list}>`;
  return out;
}

// ---------- Pre-generated outputs (offline mode) ----------
export const FALLBACK = {
  brief: `**Service health: amber.** Availability is on target at 99.93%, but SLA attainment (94.1%) has been below 95% for 6 of the last 7 weeks, and the experience index (71) is under target.

**Three things leadership should know**
- **Guest entry underperforms on experience.** Over 30 days, its supplier SLA is 96.8% while its experience score is 58/100. Review 79 Alpha/Delta cross-provider reassignment events (38 Alpha→Delta plus 41 Delta→Alpha) for handoff and capacity issues; ticket attribution needs ticket histories.
- **Change risk is rising.** Change success fell from 97.8% to 95.9% and change-induced incidents went from 1 to 4 a week. CHG-24817 is scheduled into Saturday-evening peak with an untested backout.
- **Recurrence is concentrated.** Two fault families account for 64% of repeat incidents. Four CAPAs are overdue.

**Decisions required**
1. Defer CHG-24817 to Tue 02:00 (Change Authority, today).
2. Put MSP Delta on a formal service recovery plan (this week).
3. Fund a 4-week OT dependency-mapping sprint (next steering).`,

  copilot: {
    get "What are the top 3 service risks this week?"() { return `**1. Saturday-evening change into the guest-entry path (CHG-24817, risk 86).** It touches the gateway CIs behind 14 repeat incidents, has an untested backout, and collides with CHG-24822. **Action:** defer to Tue 15 Dec 02:00 with a tested backout.

**2. Guest Wi-Fi Zone C (INC-88213, 82% breach probability in 24h).** It has been reassigned 3 times between Alpha and Delta, and 11 similar incidents show it is a problem, not a one-off. ${isPromoted("CAND-07") ? "**Current action:** MSP Alpha owns PRB-0143 with 11 linked incidents. Review the RCA with the service owner." : "**Action:** promote CAND-07 and assign a single problem owner."}

**3. Payment latency after 21:00 (9 incidents in 30 days).** This hits revenue at peak and a third-party provider is in the path. **Action:** ask Gamma to coordinate an evening load test with the payment provider before the New Year's Eve freeze.`; },
    "Which MSP needs a formal recovery plan, and why?": `**MSP Delta (Smart Systems & OT).**
- SLA is 95.8%, 0.8 percentage points above the 95% target.
- The outcome view does not: OLA is **84.1%** (lowest), the ping-pong index is **2.6** (highest; Alpha→Delta 38 plus Delta→Alpha 41 = 79 reassignment events in 30 days), P2 MTTR is **5.2 h** (slowest), and XLA is **61** (lowest). These events do not by themselves attribute individual tickets.
- Delta's CIs sit behind the P1 and PRB-0142.

**Recommended plan:** a joint Alpha/Delta escalation OLA (30 min), named resolver ownership for gateway incidents, the firmware fix by 16 Jan, and a weekly recovery review with exit criteria (OLA ≥ 92%, ping-pong ≤ 1.5, XLA ≥ 70 for 4 consecutive weeks).`,
    "Is CHG-24817 safe to run on Saturday?": `**No. Recommendation: defer.**
- **Business window:** Saturday 18:00 sits inside the standing peak freeze (Fri/Sat 16:00-24:00).
- **History:** the target CIs are linked to PRB-0142 (14 incidents in 60 days), and 3 of 5 similar firmware changes caused incidents.
- **Backout:** not tested. That is a hard gate failure.
- **Collision:** CHG-24822 changes the shared edge firewall the same night.

**Re-plan for Tue 15 Dec 02:00-05:00** with a tested backout, a Delta engineer on site, Venue Ops sign-off and a 30-minute post-change monitoring hold.`,
    "Draft the monthly leadership report": `**City Service Performance: December (to date)**

**Headline:** services are available, but the experience and change-risk signals are trending the wrong way. Three decisions are needed.

**Service health:** availability 99.93% (target ≥ 99.90%) ✓ · SLA attainment 94.1% (≥ 95%) ✗ · experience index 71 (≥ 75) ✗ · P1 median restore 84 min (≤ 120) ✓

**Major incidents:** 3 P1s in the reporting period. In the featured guest-entry scenario, declaration took 3 min, containment 25 min and restoration 48 min. The PIR addresses a firewall change and a known gateway weakness.

**Change:** success rate 95.9% (target 97%). Change-induced incidents rose to 4 a week. New control: an OT-session dependency gate in the change risk assessment.

**Problems:** two fault families drive 64% of repeat incidents. Escalate 4 overdue CAPAs to their accountable leads.

**Decisions requested:** (1) defer CHG-24817 · (2) Delta recovery plan · (3) fund the OT dependency-mapping sprint.`,
  },

  exec_update: null, // simulation uses its own pre-written updates
};

export const SUGGESTED = Object.keys(FALLBACK.copilot);
