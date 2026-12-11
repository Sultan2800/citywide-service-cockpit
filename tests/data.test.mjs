import assert from "node:assert/strict";
import test from "node:test";
import { CAPAS, CLUSTERS, DECISIONS, DESK, HANDOFFS, SIGNAL_COUNTS, WATERMELON, capaMetrics, currentClusters, currentDecisions, promoteProblem, snapshot } from "../assets/js/data.js";
import { FALLBACK, SUGGESTED } from "../assets/js/ai.js";
import { overview, problem, monitoring, performance } from "../assets/js/views.js";

test("a promoted candidate updates the decision, owner, counts, Copilot sample and AI records for this page", () => {
  const question = SUGGESTED[0];
  assert.match(FALLBACK.copilot[question], /promote CAND-07/i);
  assert.equal(snapshot().decisionsRequired.length, 4);
  assert.equal(promoteProblem("CAND-07").problemId, "PRB-0143");
  assert.equal(promoteProblem("CAND-07"), null);
  assert.equal(currentClusters().filter(c => !c.recordExists).length, 2);
  const data = snapshot();
  const record = data.problemClusters.find(c => c.id === "CAND-07");
  assert.deepEqual([record.problemId, record.owner, record.incidents], ["PRB-0143", "MSP Alpha", 11]);
  assert.ok(data.problemClusters.filter(c => !c.recordExists).every(c => !c.owner && !c.problemId));
  assert.deepEqual(data.decisionsRequired.map(d => d.id), ["D1", "D2", "D3"]);
  assert.equal(data.sessionDecisions.find(d => d.id === "D4").owner, "MSP Alpha");
  assert.match(overview().html, /PRB-0143 created/);
  assert.match(problem().html, /PRB-0143 · MSP Alpha · 11 linked incidents/);
  assert.match(FALLBACK.copilot[question], /MSP Alpha owns PRB-0143/);
  assert.equal(CLUSTERS.find(c => c.id === "CAND-07").recordExists, false);
  assert.equal(DECISIONS.find(d => d.id === "D4").resolved, undefined);
});

test("current lateness is measured against the dated snapshot and applies to open actions", () => {
  const oldest = CAPAS.find(c => c.id === "CAPA-277");
  assert.equal(oldest.age, 66);
  assert.equal(oldest.overdueDays, 34);
  assert.match(overview().html, /34 days past due · open 66 days/);
  const register = problem().html;
  assert.ok(register.includes("Dated records at 11 December 2026"));
  assert.ok(register.includes("Since opening"));
  assert.ok(register.includes("Days past due"));
  assert.ok(register.includes("closed actions have no current lateness"));
  const january = CAPAS.find(c => c.id === "CAPA-312");
  assert.equal(january.dueDate, "2027-01-16");
  assert.equal(january.overdueDays, 0);
  assert.equal(capaMetrics(january, "2027-01-17").overdueDays, 1);
  for (const c of CAPAS.filter(c => c.status === "Closed")) assert.equal(c.overdueDays, 0);
});

test("D3 links its measurement and monitoring keeps severity categories apart from intake", () => {
  const mapping = currentDecisions().find(d => d.id === "D3");
  assert.equal(mapping.link, "#monitoring/c-mapping");
  const html = monitoring().html;
  assert.match(html, /id="c-mapping" tabindex="-1".*?Critical services mapped end-to-end.*?61%.*?100% Tier-1/);
  assert.ok(html.includes("not coverage of every OT asset"));
  assert.ok(html.includes("Guest entry depends on OT access gateways"));
  const [events, alerts] = SIGNAL_COUNTS;
  assert.equal(((events.n - alerts.n) / events.n * 100).toFixed(1), "98.6");
  assert.ok(alerts.note.includes("98.6% fewer records after correlation"));
  const signal = snapshot().signal;
  assert.deepEqual(signal.intake.map(c => c.n), [1284000, 18420, 1240]);
  assert.match(signal.intake[2].note, /user reports/);
  assert.deepEqual(signal.severityGroupsWithinIncidents.map(c => [c.stage, c.n]), [["P2 (High)", 46], ["P1 (Critical)", 3]]);
});

test("supplier evidence preserves service scope, units, period and attribution limits", () => {
  const guest = WATERMELON.find(w => w.service === "Guest Entry & Access");
  assert.deepEqual([guest.sla, guest.xla], [96.8, 58]);
  const h = HANDOFFS, alpha = h.order.indexOf("alpha"), delta = h.order.indexOf("delta");
  assert.deepEqual([h.m[alpha][delta], h.m[delta][alpha]], [38, 41]);
  assert.equal(h.m[alpha][delta] + h.m[delta][alpha], 79);
  const html = performance().html;
  assert.ok(html.includes("Last 30 days · per business service"));
  assert.ok(html.includes("96.8% supplier SLA versus 58/100 experience"));
  assert.ok(html.includes("79 = 38 + 41"));
  assert.ok(html.includes("across business services in the last 30 days"));
  assert.ok(html.includes("not a Guest Entry-only total"));
  assert.ok(html.includes("Ticket-level attribution requires ticket-level evidence"));
  const data = snapshot();
  assert.ok(data.watermelonDefinition.includes("Business-service scope, last 30 days"));
  assert.ok(data.topHandoffs.includes("38 plus Delta→Alpha 41 = 79"));
  assert.ok(data.handoffDefinition.includes("not unique tickets or a Guest Entry-only total"));
  assert.ok(data.handoffDefinition.includes("Ticket-level attribution requires ticket-level evidence"));
  const request = DESK.queues.find(row => row[1].startsWith("RITM-55104"));
  assert.match(request[1], /24 POS terminals/);
  assert.match(request[2], /Gamma fulfils; Delta accepts the network task/);
  assert.match(request[3], /8 business-hour fulfilment target · 6h 10m left/);
  assert.match(request[3], /Desk escalates when the dependent task misses its OLA/);
  const desk = performance().html;
  assert.ok(desk.includes("RITM-55104 · 24 POS terminals for a new F&B outlet"));
  assert.ok(desk.includes("Gamma fulfils; Delta accepts the network task"));
  assert.ok(desk.includes("Desk escalates when the dependent task misses its OLA"));
});
