import { mountMobility } from "./mobility.js";
import * as D from "./data.js";
import { sparkline, lineChart, barChart, hBars, watermelon, heatmap, tableHTML } from "./charts.js";
import { ask, md, FALLBACK, SUGGESTED, aiState, probe, changeExplanation } from "./ai.js";

const STATUS = {
  good: { icon: "✓", label: "Healthy" },
  warning: { icon: "!", label: "At risk" },
  serious: { icon: "▲", label: "Degraded" },
  critical: { icon: "✕", label: "Critical" },
};
export const pill = (s, label) => {
  const l = label ?? STATUS[s].label;
  return `<span class="pill ${s}"${l ? "" : ` title="${STATUS[s].label}" aria-label="${STATUS[s].label}"`}><i aria-hidden="true">${STATUS[s].icon}</i>${l}</span>`;
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const MAX_HEALTH_SEVERITY = { good: 0, warning: 1, serious: 2, critical: 3 };

// Page header. Optional key signals: [{ v: "2", t: "what it means", href }]
function head(kicker, title, lede, signals = []) {
  const sig = signals.length ? `<ul class="signals" aria-label="Key signals">${signals.map(s => {
    const body = `<b class="sv">${s.v}</b><span class="st">${s.t}</span>`;
    return `<li>${s.href ? `<a class="signal" href="${s.href}">${body}<span class="sgo" aria-hidden="true">→</span></a>` : `<div class="signal">${body}</div>`}</li>`;
  }).join("")}</ul>` : "";
  return `<section class="phead"><div class="kicker">${kicker}</div><h1>${title}</h1><p class="lede">${lede}</p>${sig}</section>`;
}
const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
function card(id, title, sub, body, { table = false, cls = "" } = {}) {
  return `<article class="card ${cls}" id="${id}">
    <header class="chead"><div><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}</div>
    ${table ? `<button class="ghost small" data-toggle-table="${id}" aria-pressed="false">Table view</button>` : ""}</header>
    <div class="cbody">${body}</div></article>`;
}
function bindTableToggles(root, tables) {
  root.querySelectorAll("[data-toggle-table]").forEach(b => {
    const id = b.dataset.toggleTable; const c = root.querySelector(`#${id}`);
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on);
      b.textContent = on ? "Chart view" : "Table view";
      const chart = c.querySelector(".viz"), tb = c.querySelector(".tblwrap");
      if (on) { chart.hidden = true; tb.hidden = false; tb.innerHTML = tables[id](); } else { chart.hidden = false; tb.hidden = true; }
    });
  });
}

// AI output block: shows pre-generated text, offers a live regenerate.
function aiBlock(id, task, fallbackText, { question = "", focus = null, cta = "Generate live with AI" } = {}) {
  return `<div class="ai" id="${id}" data-task="${task}" data-q="${esc(question)}" ${focus ? `data-focus='${esc(JSON.stringify(focus))}'` : ""}>
    <div class="aihead"><span class="aitag">✦ AI</span><span class="aisrc" role="status">Pre-generated sample</span>
    <button class="ghost small" data-ai-run>${cta}</button></div>
    <div class="aitext">${md(fallbackText)}</div></div>`;
}
function bindAI(root) {
  root.querySelectorAll(".ai [data-ai-run]").forEach(btn => {
    const box = btn.closest(".ai");
    const src = box.querySelector(".aisrc"), txt = box.querySelector(".aitext");
    const sample = txt.innerHTML;
    btn.addEventListener("click", async () => {
      if (aiState.live !== true) {
        txt.innerHTML = sample;
        src.textContent = "Local sample · open AI Copilot to reconnect.";
        return;
      }
      btn.disabled = true; src.textContent = box.dataset.task === "change_risk" ? "Explaining this recommendation…" : "Drafting…"; txt.classList.add("loading");
      try {
        const focus = box.dataset.focus ? JSON.parse(box.dataset.focus) : null;
        const out = await ask(box.dataset.task, { question: box.dataset.q, focus });
        txt.innerHTML = md(out); src.textContent = "Live AI draft · review before sharing";
      } catch (e) {
        txt.innerHTML = sample;
        src.textContent = e.message === "offline"
          ? "Live AI is offline in this copy. Showing the pre-generated sample."
          : `Live AI unavailable (${e.message}). Showing the pre-generated sample.`;
      } finally { btn.disabled = false; txt.classList.remove("loading"); }
    });
  });
}

// =============== OVERVIEW ===============
const lowerFirst = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const listJoin = a => a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a.join("");
const STATUS_WORD = { critical: "critical", serious: "degraded", warning: "at risk" };

export function overview() {
  const tiles = D.KPIS.map(k => `
    <div class="tile ${k.good ? "" : "off"}">
      <div class="tlabel">${k.label}</div>
      <div class="tval">${k.value}<span class="unit">${k.unit}</span></div>
      <div class="tmeta">${pill(k.good ? "good" : "serious", k.good ? "On target" : "Off target")}<span class="muted">Target ${lowerFirst(k.target)}</span></div>
      <div class="spark" data-spark="${k.id}"></div>
      <div class="tnote">${k.note}</div>
    </div>`).join("");
  const healthGrid = minimum => {
    const visible = D.VERTICALS.map(v => ({ ...v, all: v.services, services: v.services.filter(s => MAX_HEALTH_SEVERITY[s.status] >= minimum) })).filter(v => v.services.length);
    const count = visible.reduce((total, v) => total + v.services.length, 0);
    const groups = visible.map(v => {
      const issues = ["critical", "serious", "warning"].map(s => [s, v.all.filter(x => x.status === s).length]).filter(([, n]) => n);
      const summary = issues.length ? issues.map(([s, n]) => `${n} ${STATUS_WORD[s]}`).join(" · ") : "All healthy";
      return `<section class="vert"><header class="vhead"><h3>${v.name}</h3><span class="vsum">${summary}</span></header>
        <div class="vstrip" aria-hidden="true">${v.all.map(s => `<i class="${s.status}"></i>`).join("")}</div>
        <ul>${v.services.map(s => `<li class="${s.status}"><span>${s.name}</span>${pill(s.status, s.status === "good" ? "" : undefined)}</li>`).join("")}</ul></section>`;
    }).join("");
    return { groups, count };
  };
  const health = healthGrid(0);
  const decisionState = D.currentDecisions();
  const outstandingDecisions = decisionState.filter(d => !d.resolved);
  const decisions = decisionState.map(d => `
    <li class="dec ${d.resolved ? "resolved" : d.severity}"><div class="dtop">${pill(d.resolved ? "good" : d.severity, d.resolved ? "Done" : d.severity === "critical" ? "Today" : d.severity === "serious" ? "This week" : "Soon")}<a href="${d.link}">${d.title}</a></div>
    <p>${d.why}</p><div class="dmeta"><span>Owner <b>${d.owner}</b></span><span>Due <b>${d.due}</b></span></div></li>`).join("");
  // Executive status, derived from the snapshot.
  const services = D.VERTICALS.flatMap(v => v.services);
  const critical = services.filter(s => s.status === "critical").length;
  const degraded = services.filter(s => s.status === "serious" || s.status === "critical").length;
  const atRisk = services.filter(s => s.status === "warning").length;
  const off = D.KPIS.filter(k => !k.good), on = D.KPIS.filter(k => k.good);
  const overall = critical ? ["critical", "Red"] : off.length || degraded ? ["warning", "Amber"] : ["good", "Green"];
  const short = k => lowerFirst(k.label.replace(/\s*\(.*\)$/, ""));
  const deferrals = D.CHANGES.filter(c => c.verdict === "Defer");
  const overdue = D.CAPAS.filter(c => c.status === "Overdue");
  const mostOverdue = overdue.reduce((max, c) => !max || c.overdueDays > max.overdueDays ? c : max, null);
  const stat = (href, label, value, sub) => `<li><a href="${href}"><span class="xl">${label}</span><b>${value}</b><span class="xs">${sub}</span></a></li>`;
  const html = `
    <section class="exec" aria-labelledby="exec-title">
      <div class="exmain">
        <div class="kicker">City service status · Snapshot 11 December 2026 · Riyadh time (AST)</div>
        <h1 id="exec-title">Citywide service operations</h1>
        <div class="exverdict">${pill(overall[0], overall[1])}<p>On target: ${listJoin(on.map(short))}. Off target: ${listJoin(off.map(short))}. ${count(degraded, "service is", "services are")} degraded and ${atRisk} more ${atRisk === 1 ? "is" : "are"} at risk.</p></div>
        <div class="exlinks"><a href="#overview/c-brief">Read the leadership brief →</a><a href="#monitoring/c-triage">Classify an incident →</a></div>
      </div>
      <ul class="exstats" aria-label="Leadership attention">
        ${stat("#overview/c-dec", "Decisions for leadership", outstandingDecisions.length, `${outstandingDecisions.filter(d => d.severity === "critical").length} due today`)}
        ${stat("#overview/c-health", "Services degraded", degraded, `${atRisk} more at risk`)}
        ${stat("#change/c-chg", "Changes to defer", deferrals.length, `Highest risk ${Math.max(...deferrals.map(c => c.risk))}/100`)}
        ${stat("#problem/c-capa", "Overdue corrective actions", overdue.length, mostOverdue ? `${mostOverdue.overdueDays} days past due · open ${mostOverdue.age} days` : "None past due")}
      </ul>
    </section>
    <div class="tiles">${tiles}</div>
    ${card("c-health", "Service health by vertical", "End-to-end status across venues and shared systems. Healthy services are shown as a check so exceptions stand out.", `
      <div class="filterbar"><label for="health-scope">Show</label><select id="health-scope">
        <option value="0">All services</option><option value="1">At risk or worse</option><option value="2">Degraded or critical</option>
      </select><span id="health-count" role="status">${health.count} services</span></div>
      <div class="verts" id="health-grid">${health.groups}</div>`)}
    <div class="cols-2">
      ${card("c-dec", "Decisions required", "What leadership needs to decide, with the evidence and an owner · decisions taken in this session reset on reload", `<ol class="decs">${decisions}</ol>`)}
      ${card("c-brief", "Morning leadership brief", "Service health, material risks and decisions for review", aiBlock("ai-brief", "brief", FALLBACK.brief))}
    </div>
  `;
  return { html, mount(root) {
    D.KPIS.forEach(k => sparkline(root.querySelector(`[data-spark="${k.id}"]`), k.trend, { color: k.good ? "var(--s1)" : "var(--serious)" }));
    const scope = root.querySelector("#health-scope");
    const applyScope = () => {
      const filtered = healthGrid(Number(scope.value));
      root.querySelector("#health-grid").innerHTML = filtered.groups || '<p class="muted">No services match this status.</p>';
      root.querySelector("#health-count").textContent = `${filtered.count} ${filtered.count === 1 ? "service" : "services"}`;
    };
    scope.addEventListener("change", applyScope);
    // Phones open on the exceptions; "All services" stays one tap away.
    if (matchMedia("(max-width: 640px)").matches) { scope.value = "1"; applyScope(); }
    bindAI(root);
  } };
}

// =============== SERVICE PERFORMANCE ===============
export function performance() {
  const mspStatus = m => ({
    slaS: m.sla >= 95 ? "good" : m.sla >= 93 ? "warning" : "serious",
    olaS: m.ola >= 92 ? "good" : m.ola >= 88 ? "warning" : "serious",
    ppS: m.pingpong <= 1.5 ? "good" : m.pingpong <= 2 ? "warning" : "serious",
    xS: m.xla >= 75 ? "good" : m.xla >= 65 ? "warning" : "serious",
  });
  // Phone layout: one card per provider instead of a 12-column table.
  const mspCards = D.MSPS.map(m => {
    const { slaS, olaS, ppS, xS } = mspStatus(m);
    const metric = (label, value, s) => `<div><dt>${label}</dt><dd>${value}${s ? pill(s, "") : ""}</dd></div>`;
    return `<li class="mspcard"><b>${m.name}</b><span class="muted small">${m.scope}</span>
      <dl>${metric("SLA", m.sla + "%", slaS)}${metric("OLA", m.ola + "%", olaS)}${metric("XLA", m.xla, xS)}${metric("Ping-pong", m.pingpong, ppS)}${metric("Breaches", m.breaches)}${metric("P2 MTTR", m.mttr + " h")}</dl></li>`;
  }).join("");
  const rows = D.MSPS.map(m => {
    const { slaS, olaS, ppS, xS } = mspStatus(m);
    return `<tr><td><b>${m.name}</b><div class="muted small">${m.scope}</div></td>
      <td class="num">${m.sla}%</td><td>${pill(slaS, "")}</td>
      <td class="num">${m.ola}%</td><td>${pill(olaS, "")}</td>
      <td class="num">${m.breaches}</td>
      <td class="num">${m.pingpong}</td><td>${pill(ppS, "")}</td>
      <td class="num">${m.mttr} h</td>
      <td class="num">${m.xla}</td><td>${pill(xS, "")}</td>
      <td class="sparkcell"><div data-msp="${m.id}"></div></td></tr>`;
  }).join("");
  const risk = D.BREACH_RISK.map(b => `
    <li><div class="rtop"><span class="mono">${b.ref}</span><span class="tag">${b.p}</span><b>${b.title}</b></div>
    <div class="rbar"><div class="rfill ${b.prob >= .7 ? "critical" : b.prob >= .5 ? "serious" : "warning"}" style="width:${b.prob * 100}%"></div><span>${Math.round(b.prob * 100)}% breach risk · ${b.left} left · ${b.msp}</span></div>
    <div class="muted small">${b.drivers.join(" · ")}</div></li>`).join("");
  const deskRate = (D.DESK.met / D.DESK.fulfilled * 100).toFixed(1);
  const melons = D.WATERMELON.filter(w => w.sla >= 95 && w.xla < 65);
  const guestEntry = D.WATERMELON.find(w => w.service === "Guest Entry & Access");
  const below = D.MSPS.filter(m => m.sla < 95);
  const H = D.HANDOFFS, ia = H.order.indexOf("alpha"), id = H.order.indexOf("delta");
  const hot = D.BREACH_RISK.filter(b => b.prob >= .7);
  const html = `
    ${head("Service performance · SLA / OLA / SIAM", "Measure the outcome, not just the contract",
      "Compare supplier SLA attainment with internal handoff targets and guest experience. Use the service desk queue to act on request delays and incidents before they escalate.", [
        { v: count(melons.length, "service"), t: `meet supplier SLA but score below 65 on experience: ${listJoin(melons.map(w => w.service))}`, href: "#performance/c-melon" },
        { v: H.m[ia][id] + H.m[id][ia], t: "Alpha ↔ Delta reassignment events across services in 30 days", href: "#performance/c-hand" },
        { v: `${below.length} of ${D.MSPS.length}`, t: `providers below the 95% SLA target: ${listJoin(below.map(m => m.name.split(" ")[0]))}`, href: "#performance/c-msp" },
        { v: count(hot.length, "ticket"), t: "at 70% or higher breach risk in the next 24 hours", href: "#performance/c-risk" },
      ])}
    ${card("c-msp", "MSP scorecard: last 30 days", "Thresholds are illustrative. Ping-pong index = average cross-provider reassignments per resolved incident.",
      `<ul class="mspcards only-mobile">${mspCards}</ul><div class="tblscroll only-desk"><table class="tbl score"><thead><tr><th>Provider</th><th colspan="2">SLA</th><th colspan="2">OLA</th><th>Breaches</th><th colspan="2">Ping-pong</th><th>P2 MTTR</th><th colspan="2">XLA</th><th>SLA, 12 wk</th></tr></thead><tbody>${rows}</tbody></table></div>`)}
    <div class="cols-2">
      ${card("c-melon", "Watermelon detector", "Last 30 days · per business service: weighted supplier SLA (%) and end-to-end experience (0–100)", `<div class="viz" id="v-melon"></div><div class="tblwrap" hidden></div><p class="callout"><b>Guest Entry & Access:</b> ${guestEntry.sla}% supplier SLA versus ${guestEntry.xla}/100 experience. This service-level contrast supports review; it does not by itself attribute the experience score to one supplier.</p>`, { table: true })}
      ${card("c-hand", "Cross-provider handoffs", "Cross-provider reassignments, last 30 days (row = from, column = to)", `<div class="viz" id="v-hand"></div><div class="tblwrap" hidden></div><p class="callout"><b>${H.m[ia][id] + H.m[id][ia]} = ${H.m[ia][id]} + ${H.m[id][ia]}</b> cross-provider reassignment events: ${H.m[ia][id]} Alpha → Delta plus ${H.m[id][ia]} Delta → Alpha, across business services in the last 30 days. These are events, not unique tickets, and are not a Guest Entry-only total. One ticket can move more than once. Ticket-level attribution requires ticket-level evidence: review the assignment history and service record with both leads.</p>`, { table: true })}
    </div>
    <div class="cols-2">
      ${card("c-slatrend", "SLA attainment, all providers", "Weekly, against the 95% target", `<div class="viz" id="v-sla"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-risk", "Breach risk, next 24 hours", "Illustrative scores based on ticket age, reassignments, dependencies and similar history", `<ul class="risks">${risk}</ul>`)}
    </div>
    ${card("c-desk", "Citywide service desk", "Last 30 days · route requests, incidents and major disruptions through one intake point", `
      <p class="callout"><b>${deskRate}% fulfilled on time</b> (${D.DESK.met}/${D.DESK.fulfilled}, target ≥ ${D.DESK.target}%) · <b>${D.DESK.open}</b> open requests · <b>${D.DESK.overdue}</b> overdue</p>
      ${tableHTML(["Desk workflow", "Record", "Accountable handoff", "Clock and escalation"], D.DESK.queues)}`)}
    ${card("c-sla-def", "SLA & OLA measurement", "Approve clocks and exclusions with service owners before reporting by vertical and MSP", tableHTML(["Measure", "Definition and clock", "Owner and source"], D.SERVICE_LEVELS))}`;
  const tables = {
    "c-melon": () => tableHTML(["Service", "Supplier SLA", "Experience (XLA)", "Watermelon?"], D.WATERMELON.map(w => [w.service, w.sla + "%", w.xla, w.sla >= 95 && w.xla < 65 ? "Yes" : "No"])),
    "c-hand": () => tableHTML(["From \\ To", ...D.HANDOFFS.order.map(o => D.HANDOFFS.short[o])], D.HANDOFFS.m.map((r, i) => [D.HANDOFFS.short[D.HANDOFFS.order[i]], ...r.map((v, j) => i === j ? "-" : v)]), { stack: false }),
    "c-slatrend": () => tableHTML(["Week", "SLA attainment"], D.WEEKS.map((w, i) => [w, D.KPIS[1].trend[i] + "%"])),
  };
  return { html, mount(root) {
    D.MSPS.forEach(m => sparkline(root.querySelector(`[data-msp="${m.id}"]`), m.trend, { height: 26 }));
    watermelon(root.querySelector("#v-melon"), { points: D.WATERMELON });
    heatmap(root.querySelector("#v-hand"), D.HANDOFFS);
    lineChart(root.querySelector("#v-sla"), { labels: D.WEEKS, values: D.KPIS[1].trend, min: 92, max: 97, ticks: 5, fmt: v => v.toFixed(1) + "%", target: 95, name: "SLA attainment" });
    bindTableToggles(root, tables);
  } };
}

// =============== MAJOR INCIDENT SIMULATION ===============
export function incident() {
  const S = D.SIM;
  const at = phase => S.stages.find(s => s.phase === phase).t;
  const html = `
    ${head("Major incident command", "Guest entry disruption",
      "Follow the first hour of a peak-period disruption, including containment and recovery decisions. After each choice, the timeline resumes the reference response. Times are Riyadh local (AST).", [
        { v: S.stages[S.stages.length - 1].metrics.declared, t: "from correlated alert to P1 declaration, before any SLA breach" },
        { v: `${at("Contain")} min`, t: "to contain guest impact with the venue-approved contingency" },
        { v: `${at("Restore")} min`, t: "to restore all lanes, verified end to end with Venue Ops" },
        { v: count(Object.keys(S.updates).length, "update"), t: "to city leadership on a 15-minute cadence with milestones", href: "#incident/c-exec" },
      ])}
    <div class="simbar card">
      <div class="simtitle"><span class="pill critical"><i aria-hidden="true">✕</i>P1</span><b>${S.title}</b><span class="muted small">${S.context}</span></div>
      <div class="simctl">
        <button class="ghost" data-sim="prev" aria-label="Previous step">◀</button>
        <button class="primary" data-sim="next">Next step ▶</button>
        <button class="ghost" data-sim="auto">Auto-play</button>
        <button class="ghost" data-sim="reset">Reset</button>
      </div>
      <ol class="phases" id="phases"></ol>
    </div>
    <div class="simgrid">
      <div class="simcol">
        <div class="card simmain"><div id="sim-now"></div></div>
        <div class="card" id="c-exec"><header class="chead"><div><h2>Executive update</h2><p class="sub">Reference updates for city leadership · 15-minute cadence with milestone updates</p></div></header><div id="sim-update"></div></div>
        <div class="card simroles"><header class="chead"><div><h2>Command roles</h2><p class="sub">Command is separate from fixing. The IC does not debug.</p></div></header><div id="sim-roles" class="roles"></div>
          <header class="chead"><div><h2>Decision & action log</h2></div></header><ul id="sim-log" class="log"></ul></div>
      </div>
      <div class="simcol">
        <div class="card" id="c-deps"><header class="chead"><div><h2>Service dependency path</h2><p class="sub">Business service → application → network → OT. Sample CMDB service map.</p></div></header><div id="sim-deps" class="deps"></div>
          <div class="simmetrics" id="sim-metrics"></div></div>
        ${card("c-bridge", "Technical bridge handover", "Current evidence and resolver actions for the reference response", `<div id="sim-bridge"></div>`)}
      </div>
    </div>`;
  return { html, mount(root) {
    let i = 0, farthest = 0, timer = null; const choices = {};
    const phases = root.querySelector("#phases");
    const prevBtn = root.querySelector('[data-sim="prev"]');
    const nextBtn = root.querySelector('[data-sim="next"]');
    const autoBtn = root.querySelector('[data-sim="auto"]');
    const stop = () => { clearInterval(timer); timer = null; autoBtn.textContent = "Auto-play"; };
    phases.innerHTML = S.stages.map((s, k) => `<li><button type="button" data-k="${k}"${s.decision ? ' class="isdec"' : ""}><span>T+${s.t}</span>${s.phase}${s.decision ? '<em class="vh"> (decision point)</em>' : ""}</button></li>`).join("");
    const steps = [...phases.querySelectorAll("button")];
    steps.forEach(button => button.addEventListener("click", () => { stop(); i = Number(button.dataset.k); draw(); }));
    const draw = () => {
      const s = S.stages[i];
      const awaitingChoice = Boolean(s.decision && !choices[s.decision.id]);
      const isLast = i === S.stages.length - 1;
      steps.forEach((button, k) => {
        button.disabled = k > farthest;
        button.classList.toggle("done", k < i);
        button.setAttribute("aria-current", k === i ? "step" : "false");
      });
      prevBtn.disabled = i === 0;
      nextBtn.disabled = awaitingChoice || isLast;
      autoBtn.disabled = awaitingChoice || isLast;
      nextBtn.textContent = isLast ? "Completed ✓" : "Next step ▶";
      // narrative
      let dec = "";
      if (s.decision) {
        const chosen = choices[s.decision.id];
        dec = `<div class="decision"><div class="dq">⚑ ${s.decision.question}</div><div class="dopts">${s.decision.options.map(o =>
          `<button class="opt ${chosen === o.key ? "chosen" : ""}" aria-pressed="${chosen === o.key}" data-opt="${o.key}">${o.key}. ${o.label}${o.rec && chosen ? ' <span class="tag">Reference decision</span>' : ""}</button>`).join("")}</div>
          ${chosen ? `<div class="dres ${chosen === "A" ? "ok" : "bad"}" role="status">${chosen === "A" ? "Reference outcome" : "Alternative outcome"}. ${s.decision.options.find(o => o.key === chosen).result}</div>
            <button class="primary small dcontinue" type="button" data-continue>Continue to next stage →</button>` : `<div class="muted small">Choose an action to unlock the next step.</div>`}</div>`;
      }
      root.querySelector("#sim-now").innerHTML = `
        <div class="clock"><span class="big">${s.clock}</span><span class="muted">T+${s.t} min · ${s.phase}</span></div>
        <h3 tabindex="-1">${s.headline}</h3><p>${s.body}</p>${dec}`;
      root.querySelectorAll("[data-opt]").forEach(b => b.addEventListener("click", () => {
        choices[s.decision.id] = b.dataset.opt;
        draw();
        root.querySelector(`[data-opt="${b.dataset.opt}"]`).focus({ preventScroll: true });
      }));
      root.querySelector("[data-continue]")?.addEventListener("click", () => {
        next();
        root.querySelector("#sim-now h3").focus();
      });
      const priorAlternative = S.stages.slice(0, i).some(stage => stage.decision && choices[stage.decision.id] === "B");
      if (priorAlternative) root.querySelector("#sim-now").insertAdjacentHTML("beforeend", '<p class="callout">Reference response resumed. The alternative outcome remains in your exercise record.</p>');
      // Record choices already visible at this stage, but never their later result narratives.
      // Slicing by the selected stage also removes future choices when the operator rewinds.
      const decisionTrail = S.stages.slice(0, i + 1).flatMap(stage => {
        if (!stage.decision) return [];
        const selected = choices[stage.decision.id];
        if (!selected) return [];
        const option = stage.decision.options.find(o => o.key === selected);
        return [{ stage: stage.clock, decisionId: stage.decision.id, selected, action: option.label, outcome: option.rec ? "reference" : "alternative" }];
      });
      const currentChoice = s.decision ? choices[s.decision.id] : null;
      const alternativeHere = Boolean(currentChoice && !s.decision.options.find(o => o.key === currentChoice).rec);
      const operatingPath = alternativeHere
        ? "Alternative outcome selected at this decision point; its later result narrative is not used as current incident evidence"
        : priorAlternative
          ? "Reference response resumed; earlier alternative choices remain in the exercise record"
          : "Reference response";
      // deps
      root.querySelector("#sim-deps").innerHTML = S.nodes.map((n, k) => `
        <div class="dep ${s.nodes[n.id]}"><div><b>${n.label}</b><div class="muted small">${n.kind}</div></div>${pill(s.nodes[n.id])}</div>${k < S.nodes.length - 1 ? '<div class="deparrow" aria-hidden="true">↓</div>' : ""}`).join("");
      root.querySelector("#sim-metrics").innerHTML = `
        <div><span class="muted small">Lanes validating</span><b>${s.metrics.lanes}</b></div>
        <div><span class="muted small">Est. queue</span><b>${s.metrics.queue}</b></div>
        <div><span class="muted small">Time to declare</span><b>${s.metrics.declared}</b></div>`;
      // update: latest issued so far
      let uk = null; for (let k = 0; k <= i; k++) if (S.stages[k].update) uk = S.stages[k].update;
      const u = uk ? S.updates[uk] : null;
      root.querySelector("#sim-update").innerHTML = u ? `
        <div class="upd"><div class="uhead">EXEC UPDATE #${u.n} · ${u.time} · P1 Guest Entry & Access</div>
        <dl><dt>Impact</dt><dd>${u.impact}</dd><dt>Status</dt><dd>${u.status}</dd><dt>Recovery plan</dt><dd>${u.plan}</dd><dt>Decision required</dt><dd>${u.decision}</dd><dt>Next update</dt><dd>${u.next}</dd></dl></div>
        ${aiBlock("ai-upd", "exec_update", "The reference update above is available in this demo. Request a new English and Arabic draft from the current reference stage.", { cta: "Draft with AI", focus: { incidentId: "INC-88302", incident: S.title, stage: s.clock, elapsedMinutes: s.t, phase: s.phase, headline: s.headline, facts: s.body, operatingPath, decisionTrail, metrics: { lanesValidating: s.metrics.lanes, estimatedQueue: s.metrics.queue, timeToDeclare: s.metrics.declared }, dependencyStatus: s.nodes, latestUpdate: u, log: S.stages.slice(0, i + 1).flatMap(x => x.log) } })}`
        : `<p class="muted">The first reference update is issued at 19:48 (T+6).</p>`;
      bindAI(root.querySelector("#sim-update"));
      root.querySelector("#sim-roles").innerHTML = (s.roles || ["Not yet assigned"]).map(r => `<span class="role">${r}</span>`).join("");
      root.querySelector("#sim-log").innerHTML = S.stages.slice(0, i + 1).map(stage => {
        const items = stage.log.map(l => `<li>${l}</li>`).join("");
        const option = stage.decision?.options.find(o => o.key === choices[stage.decision.id]);
        return items + (option ? `<li class="logdec">${stage.clock} Exercise choice: ${option.label} (${option.rec ? "reference" : "alternative"})</li>` : "");
      }).join("");
      const logEl = root.querySelector("#sim-log"); logEl.scrollTop = logEl.scrollHeight;
      const affected = S.nodes.filter(n => s.nodes[n.id] !== "good");
      root.querySelector("#sim-bridge").innerHTML = `<p><b>${s.clock} AST · ${s.phase}</b> · ${s.body}</p>
        ${affected.length ? `<ul class="facts">${affected.map(n => `<li>${n.label} · ${n.kind} ${pill(s.nodes[n.id])}</li>`).join("")}</ul>` : '<p class="muted">All mapped components are healthy at this stage.</p>'}`;
      if (awaitingChoice || isLast) stop();
    };
    const next = () => {
      if (nextBtn.disabled) return;
      i++;
      farthest = Math.max(farthest, i);
      draw();
    };
    nextBtn.addEventListener("click", () => {
      next();
      if (nextBtn.disabled) (root.querySelector("[data-opt]") || steps[i]).focus({ preventScroll: true });
    });
    prevBtn.addEventListener("click", () => { stop(); i--; draw(); if (prevBtn.disabled) steps[i].focus({ preventScroll: true }); });
    root.querySelector('[data-sim="reset"]').addEventListener("click", () => { i = 0; farthest = 0; for (const k in choices) delete choices[k]; stop(); draw(); });
    autoBtn.addEventListener("click", () => {
      if (timer) return stop();
      autoBtn.textContent = "Pause";
      timer = setInterval(next, 4200);
    });
    draw();
    return () => stop();
  } };
}

// =============== CHANGE & RELEASE ===============
const band = r => r >= 70 ? ["critical", "High"] : r >= 40 ? ["warning", "Medium"] : ["good", "Low"];
export function change() {
  const list = D.CHANGES.map((c, k) => {
    const [s, b] = band(c.risk);
    return `<tr class="sel"><td class="chgcell"><button class="ghost small mono" data-chg="${k}" aria-controls="chg-detail" aria-pressed="false">${c.id}</button><b>${c.title}</b><div class="muted small">${c.msp} · ${c.type}</div></td><td data-label="Window (AST)">${c.when}</td>
      <td class="full risk" data-label="Risk (0-100)"><div class="riskcell"><div class="rbar sm"><div class="rfill ${s}" style="width:${c.risk}%"></div></div><span class="num">${c.risk}</span>${pill(s, b)}</div></td>
      <td data-label="Recommend"><b>${c.verdict}</b></td></tr>`;
  }).join("");
  const chip = (c, long) => { const [s, b] = band(c.risk); return `<button class="chip ${s}" data-chg="${D.CHANGES.indexOf(c)}" aria-controls="chg-detail" aria-pressed="false" aria-label="${c.id}: ${c.title} (risk ${c.risk}, ${b})">${long ? `${c.id} · ${b} risk` : `${c.id.replace("CHG-", "")} · ${b[0]}`}</button>`; };
  // calendar: Mon 07 Dec → Sun 03 Jan
  const start = new Date("2026-12-07T00:00:00"), days = [];
  for (let k = 0; k < 28; k++) { const d = new Date(start); d.setDate(start.getDate() + k); days.push(d); }
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const cal = days.map(d => {
    const id = iso(d);
    const { event: nye, peak } = D.calendarFlags(id);
    const chs = D.CHANGES.filter(c => c.date === id).map(c => chip(c)).join("");
    return `<div class="day ${nye ? "frz" : ""} ${peak ? "peak" : ""} ${id === D.SNAPSHOT_DATE ? "today" : ""}"><div class="dnum">${d.getDate()} ${d.toLocaleString("en", { month: "short" })}</div>
      ${nye ? '<div class="flab">NYE freeze</div>' : peak ? '<div class="flab">Peak 16-24</div>' : ""}${chs}</div>`;
  }).join("");
  // Phone layout: an agenda of the days that carry a change, a freeze or the snapshot date.
  const agenda = days.map(d => {
    const id = iso(d), { event: nye, peak } = D.calendarFlags(id), items = D.CHANGES.filter(c => c.date === id);
    if (!items.length && !nye && id !== D.SNAPSHOT_DATE) return "";
    const flags = [id === D.SNAPSHOT_DATE && "Snapshot date", nye ? "New Year event freeze" : peak && "Peak freeze 16:00–24:00"].filter(Boolean).join(" · ");
    return `<li class="aday ${nye ? "frz" : ""} ${id === D.SNAPSHOT_DATE ? "today" : ""}"><div class="adate"><b>${d.toLocaleString("en", { weekday: "short" })} ${d.getDate()} ${d.toLocaleString("en", { month: "short" })}</b>${flags ? `<span>${flags}</span>` : ""}</div>
      ${items.length ? `<div class="achips">${items.map(c => chip(c, true)).join("")}</div>` : ""}</li>`;
  }).join("");
  const windows = D.CHANGES.map(c => D.changeWindow(c));
  const deferrals = D.CHANGES.filter(c => c.verdict === "Defer");
  const conflictPairs = windows.reduce((n, w) => n + w.collisions.length, 0) / 2;
  const html = `
    ${head("Change & release governance", "Delivery speed without breaking the city",
      "Review sample risk scores and readiness evidence. The calendar checks applicable freezes and shared dependencies. The Change Manager coordinates the window with infrastructure and venue teams, and the change authority approves.", [
        { v: count(deferrals.length, "change"), t: `recommended for deferral: ${listJoin(deferrals.map(c => c.id))}`, href: "#change/c-chg" },
        { v: count(windows.filter(w => w.peakFreeze).length, "change"), t: "scheduled inside the guest-path peak freeze", href: "#change/c-cal" },
        { v: count(conflictPairs, "conflict"), t: "on a shared dependency within the 2-hour recovery buffer", href: "#change/chg-detail" },
        { v: `${D.CHANGE_TREND.success.at(-1)}%`, t: `change success this week against the 97% target, down from ${D.CHANGE_TREND.success[0]}%`, href: "#change/c-csr" },
      ])}
    <div class="cols-2 wide-left">
      ${card("c-chg", "Upcoming changes", "Select a change to review the sample risk score, computed window checks and readiness evidence", `<div class="tblscroll" tabindex="0" role="region" aria-label="Upcoming changes table"><table class="tbl chg stack g2"><thead><tr><th>Change</th><th>Window (AST)</th><th>Risk (0-100)</th><th>Recommend</th></tr></thead><tbody>${list}</tbody></table></div>`)}
      <div class="card" id="chg-detail"></div>
    </div>
    ${card("c-cal", "Change calendar & freeze windows", "Guest-path peak freeze Fri & Sat 16:00–24:00 AST · New Year event freeze 29 Dec to 01 Jan", `<ol class="agenda only-mobile" aria-label="Change calendar by day">${agenda}</ol><div class="tblscroll only-desk" tabindex="0" role="region" aria-label="Change calendar"><div class="cal"><div class="dow">Mon</div><div class="dow">Tue</div><div class="dow">Wed</div><div class="dow">Thu</div><div class="dow">Fri</div><div class="dow">Sat</div><div class="dow">Sun</div>${cal}</div></div>
      <p class="muted small only-desk">Select a change to see readiness (H = High, M = Medium, L = Low). The 11 Dec snapshot date is outlined.</p>`)}
    <div class="cols-2">
      ${card("c-csr", "Change success rate", "Weekly; target ≥ 97%", `<div class="viz" id="v-csr"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-cii", "Change-induced incidents", "Incidents caused by changes, per week", `<div class="viz" id="v-cii"></div><div class="tblwrap" hidden></div>`, { table: true })}
    </div>`;
  const GATES = [["business", "Business impact & window"], ["technical", "Technical readiness & CMDB"], ["safety", "Security / OT / safety review"], ["backout", "Tested backout"], ["operational", "Operational readiness (runbook, desk)"], ["comms", "Stakeholder communication"], ["auth", "Authorisation"]];
  const GS = { pass: ["good", "Pass"], warn: ["warning", "Conditions"], fail: ["critical", "Fail"], pending: ["warning", "Pending"] };
  const tables = {
    "c-csr": () => tableHTML(["Week", "Success rate"], D.WEEKS.map((w, i) => [w, D.CHANGE_TREND.success[i] + "%"])),
    "c-cii": () => tableHTML(["Week", "Change-induced incidents"], D.WEEKS.map((w, i) => [w, D.CHANGE_TREND.induced[i]])),
  };
  return { html, mount(root) {
    const detail = root.querySelector("#chg-detail");
    const selectors = root.querySelectorAll("[data-chg]");
    const show = k => {
      const c = D.CHANGES[k], [s, b] = band(c.risk);
      const window = D.changeWindow(c);
      selectors.forEach(control => {
        const selected = Number(control.dataset.chg) === k;
        control.setAttribute("aria-pressed", String(selected));
        control.closest("tr")?.classList.toggle("active", selected);
      });
      const checks = [window.peakFreeze && "Guest-facing window overlaps the peak freeze", window.eventFreeze && "Window overlaps the event freeze",
        window.collisions.length && `Shared dependency conflicts with ${window.collisions.join(", ")} within the 2-hour recovery buffer`].filter(Boolean);
      detail.innerHTML = `<header class="chead"><div><h2>${c.id} · ${c.title}</h2><p class="sub">${c.msp} · ${c.type} · ${c.date} · ${window.start}–${window.end} AST</p></div></header>
        <div class="cbody"><div class="riskhero"><span class="big">${c.risk}</span><span>/100</span>${pill(s, b + " risk")}<b class="verdict">Recommend: ${c.verdict}</b></div>
        <h4>Window checks</h4><p class="muted small">Mapped dependencies: ${window.dependencies.join(", ")}</p>
        ${checks.length ? `<ul class="facts">${checks.map(check => `<li>${check}</li>`).join("")}</ul>` : '<p class="muted small">No overlap in the sample schedule and dependency map.</p>'}
        <h4>Risk drivers</h4><ul class="drivers">${c.drivers.map(d => `<li>${d}</li>`).join("")}</ul>
        <h4>Go / no-go gates</h4><ul class="gates">${GATES.map(([g, l]) => `<li><span>${l}</span>${pill(GS[c.gates[g]][0], GS[c.gates[g]][1])}</li>`).join("")}</ul>
        <h4>Release handover</h4><ul class="facts">
          <li><b>Change Manager:</b> confirm a clear window and record approval or the standard-change authorisation.</li>
          <li><b>${c.msp} and infrastructure:</b> attach tests and confirm backout triggers, recovery time and who can stop deployment.</li>
          <li><b>Service owner and desk:</b> confirm business acceptance, publish the support brief and verify service health after rollout.</li>
        </ul>
        ${aiBlock("ai-chg", "change_risk", changeExplanation(c, window), { cta: "Explain this recommendation", focus: { change: { ...c, window, recoveryBufferHours: 2, authority: "Change authority" } } })}</div>`;
      bindAI(detail);
    };
    selectors.forEach(control => control.addEventListener("click", () => {
      show(Number(control.dataset.chg));
      // From the calendar, or on single-column layouts where the detail sits below the list, move to the detail.
      if (control.closest(".cal, .agenda") || matchMedia("(max-width: 980px)").matches) {
        detail.tabIndex = -1;
        detail.focus({ preventScroll: true });
        detail.scrollIntoView({ block: "start" });
      }
    }));
    show(0);
    lineChart(root.querySelector("#v-csr"), { labels: D.WEEKS, values: D.CHANGE_TREND.success, min: 94, max: 99, ticks: 5, fmt: v => v.toFixed(1) + "%", target: 97, name: "Change success" });
    barChart(root.querySelector("#v-cii"), { labels: D.WEEKS, values: D.CHANGE_TREND.induced, max: 6, ticks: 3, fmt: v => Math.round(v), name: "Change-induced incidents", color: "var(--s2)" });
    bindTableToggles(root, tables);
  } };
}

// =============== PROBLEM & CAPA ===============
const dayLabel = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const promotionReceipt = c => `<div class="promoted" role="status" tabindex="-1">${pill("good", "Created in demo")} ${c.problemId} · ${c.owner} · ${c.incidents} linked incidents</div>`;

export function problem() {
  const clusters = D.currentClusters();
  const cl = clusters.map(c => {
    const promoted = D.isPromoted(c.id);
    return `
    <div class="cluster ${c.recordExists || promoted ? "" : "cand"}" data-cl="${c.id}">
      <div class="cltop"><span class="mono">${c.id}</span><span class="tag">${promoted ? "Problem · RCA pending" : c.state}</span></div>
      <h3>${c.title}</h3>
      <div class="clstats"><span><b>${c.incidents}</b> incidents / ${c.days} d</span><span>MSPs: <b>${c.msps.join(", ")}</b></span><span>Sample confidence <b>${Math.round(c.conf * 100)}%</b></span></div>
      <p class="muted small">Services: ${c.services.join(", ")}</p>
      <p><span class="muted">${c.id === "PRB-0142" ? "RCA finding" : "Working hypothesis"}:</span> ${c.hypothesis}</p>
      ${promoted ? promotionReceipt(c) : c.recordExists ? "" : `<button class="ghost small" data-promote="${c.id}">Promote to problem record</button>`}
    </div>`;
  }).join("");
  const capa = D.CAPAS.map(c => {
    const s = c.status === "Closed" ? "good" : c.status === "Overdue" ? "critical" : "warning";
    const pastDue = c.status === "Closed" ? "Closed" : `${c.overdueDays} d`;
    return `<tr><td class="mono nowrap">${c.id}</td><td class="lead">${c.action}</td><td data-label="Owner">${c.owner}</td><td class="nowrap" data-label="Due"><time datetime="${c.dueDate}">${dayLabel(c.dueDate)}</time></td><td class="num" data-label="Since opening">${c.age} d</td><td class="num" data-label="Days past due">${pastDue}</td><td data-label="Status">${pill(s, c.status)}</td><td class="small" data-label="Effectiveness check">${c.eff}</td></tr>`;
  }).join("");
  const candidates = clusters.filter(c => !c.recordExists);
  const stages = [["cand", "Candidate", "Clustered by similarity; needs an owner", candidates.length],
    ["rca", "Problem · RCA", "Owner assigned; cause under investigation", clusters.filter(c => c.id.startsWith("PRB") || D.isPromoted(c.id)).length],
    ["ke", "Known error", "Cause known; workaround published", D.CLUSTERS.filter(c => c.id.startsWith("KE")).length],
    ["closed", "Verified closure", "Corrective action proven over the agreed window", `${D.CAPAS.filter(c => c.status === "Closed").length} CAPAs`]];
  const html = `
    ${head("Problem management & continuous improvement", "Investigate recurring incidents and verify the fix",
      "Review sample incident clusters, assign an RCA owner and carry findings into corrective actions. Closure requires evidence from the agreed monitoring period.", [
        { v: count(candidates.length, "fault family", "fault families"), t: "clustered from recent incidents and waiting for a problem owner", href: "#problem/c-clusters" },
        { v: `${D.REPEAT_TREND.at(-1)} a week`, t: `repeat incidents, up from ${D.REPEAT_TREND[0]} twelve weeks ago`, href: "#problem/c-rep" },
        { v: count(D.OVERDUE_CAPAS, "action"), t: "past due. Each one escalates to its accountable lead", href: "#problem/c-capa" },
      ])}
    ${card("c-clusters", "Recurring fault families", "Sample clusters from the last 60 days · promotion creates a page-session record; reload resets the exercise", `
      <ol class="lifecycle" aria-label="Problem lifecycle">${stages.map(([k, t, d, n]) => `<li><b>${t}</b><span>${d}</span><em data-stage="${k}">${n}</em></li>`).join("")}</ol>
      <div class="clusters">${cl}</div>`)}
    <div class="cols-2">
      ${card("c-rep", "Repeat incidents per week", "Incidents matching an existing fault family", `<div class="viz" id="v-rep"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-aging", "Open CAPA aging", "Days since each action was opened", `<div class="viz" id="v-aging"></div><div class="tblwrap" hidden></div><p class="callout">${D.OVERDUE_CAPAS} actions are past their due date. Escalate each to its accountable lead at the MSP or service review.</p>`, { table: true })}
    </div>
    ${card("c-pir", "Post-incident review · INC-88302", "Problem Manager owns the review within three business days of the reference P1", `
      <ul class="facts"><li><b>Trigger:</b> firewall timeout changed from 3,600 to 300 seconds in CHG-24790. The gateway session weakness is tracked in PRB-0142.</li>
      <li><b>Evidence:</b> session drops reproduced at 300 seconds. The approved rollback stabilized sessions and Venue Ops accepted 50 consecutive successful scans.</li>
      <li><b>Actions:</b> add the OT change gate, fix gateway firmware and complete the CMDB path (CAPA-311, 312 and 313).</li>
      <li><b>Verify:</b> sample the next four weekly change reviews, validate gateway sessions through two peak periods, and reconcile the CI path with the service owner before closing.</li></ul>`)}
    ${card("c-capa", "CAPA register", "Dated records at 11 December 2026 · age and days past due are calculated from opening and due dates; closed actions have no current lateness · closure requires verification evidence", `<div class="tblscroll" tabindex="0" role="region" aria-label="CAPA register"><table class="tbl stack g2"><thead><tr><th>ID</th><th>Action</th><th>Owner</th><th>Due</th><th>Since opening</th><th>Days past due</th><th>Status</th><th>Effectiveness check</th></tr></thead><tbody>${capa}</tbody></table></div>`)}`;
  const tables = {
    "c-rep": () => tableHTML(["Week", "Repeat incidents"], D.WEEKS.map((w, i) => [w, D.REPEAT_TREND[i]])),
    "c-aging": () => tableHTML(["Age", "Open CAPAs"], D.CAPA_AGING.map(a => [a.b, a.n])),
  };
  return { html, mount(root) {
    barChart(root.querySelector("#v-rep"), { labels: D.WEEKS, values: D.REPEAT_TREND, max: 14, ticks: 2, fmt: v => Math.round(v), name: "Repeat incidents" });
    hBars(root.querySelector("#v-aging"), { rows: D.CAPA_AGING.map(a => ({ label: a.b, n: a.n })), name: "Open CAPAs", colors: ["#84b9f3", "#519ced", "#2370cd", "#1757ac"] });
    root.querySelectorAll("[data-promote]").forEach(b => b.addEventListener("click", () => {
      const candidate = D.promoteProblem(b.dataset.promote);
      if (!candidate) return;
      const cluster = b.closest(".cluster");
      cluster.classList.remove("cand");
      cluster.querySelector(".tag").textContent = "Problem · RCA pending";
      b.outerHTML = promotionReceipt(candidate);
      const stageCount = k => root.querySelector(`[data-stage="${k}"]`);
      stageCount("cand").textContent = Number(stageCount("cand").textContent) - 1;
      stageCount("rca").textContent = Number(stageCount("rca").textContent) + 1;
      const signal = root.querySelector('.signals a[href="#problem/c-clusters"] .sv');
      if (signal) signal.textContent = count(Number(stageCount("cand").textContent), "fault family", "fault families");
      cluster.querySelector(".promoted").focus({ preventScroll: true });
    }));
    bindTableToggles(root, tables);
  } };
}

// =============== SIGNAL → INCIDENT ===============
const IMPACT_LEVELS = ["Critical service unavailable", "Material degradation across locations", "Local service degradation", "Minor service impairment"];
const URGENCY_LEVELS = ["Immediate impact", "Action needed today", "Can be scheduled"];
const IMPACT_PRIORITY = [[0, 0, 0], [1, 1, 2], [1, 2, 2], [2, 3, 3]];

export function monitoring() {
  const k = D.SIGNAL_KPIS.map(s => `<div class="tile"${s.anchor ? ` id="${s.anchor}" tabindex="-1"` : ""}><div class="tlabel">${s.label}</div><div class="tval">${s.value}</div><div class="tmeta">${pill(s.status, s.status === "good" ? "On target" : "Gap")}<span class="muted">Target ${s.target}</span></div>${s.note ? `<div class="tnote">${s.note}</div>` : ""}</div>`).join("");
  const pm = D.PRIORITY_MATRIX.map(p => `<tr><td><b>${p.p}</b></td><td data-label="Impact">${p.impact}</td><td data-label="Governance">${p.gov}</td></tr>`).join("");
  const options = values => values.map((v, i) => `<option value="${i}">${v}</option>`).join("");
  const html = `
    ${head("Monitoring & escalation", "From signal to the right incident, classified by business impact",
      "The command centre correlates alerts and maps them to business services. Service Operations confirms impact, assigns priority and activates the response cadence.", [
        { v: "3 min", t: "Synthetic Park and Ride-to-venue exercise: assess impact, name the owner and prove recovery", href: "#monitoring/c-mobility" },
      ])}
    <div class="lanes">
      <div class="lane"><div class="lnum">1</div><h3>Detect & correlate</h3><p>Command centre observability across infrastructure, applications, security and OT/IoT. Events are deduplicated and correlated into alerts.</p><span class="tag">ICC / AIOps</span></div>
      <div class="lane me"><div class="lnum">2</div><h3>Classify, escalate, command</h3><p>After an ICC signal, the Service Operations Manager takes ownership: map to the business service, confirm impact and urgency, and set one lead and the communication cadence.</p><span class="tag">Service Operations · ITSM</span></div>
      <div class="lane"><div class="lnum">3</div><h3>Restore & prevent</h3><p>MSPs restore under time-bound actions. Problem management removes the cause. CAPAs are verified.</p><span class="tag">MSPs · Problem mgmt</span></div>
    </div>
    <div class="tiles four">${k}</div>
    ${card("c-triage", "Incident priority calculator", "Check the sample activation policy before assigning a resolver group. Service requests follow the catalog workflow.", `
      <form id="triage" class="triage-form" aria-label="Incident priority calculator">
        <label>Service impact <select id="triage-impact">${options(IMPACT_LEVELS)}</select></label>
        <label>Urgency <select id="triage-urgency">${options(URGENCY_LEVELS)}</select></label>
        <label class="triage-check"><input type="checkbox" id="triage-safety"> Immediate safety or crowd exposure</label>
      </form><div class="callout" id="triage-result" role="status"></div>`)}
    ${card("c-mobility", "Park and Ride → venue: stale arrival information", "Interactive synthetic case · announced public capability, not a live integration · ticketing and entry gates remain healthy", `<div id="mobility-case"></div>`)}
    <div class="cols-2">
      ${card("c-fun", "Signal and incident volumes: last 30 days", "Event and alert counts use a log scale. Correlated alerts and user reports both feed incident intake.", `<div class="viz" id="v-fun"></div><h3>Priority groups within the 1,240 incidents</h3><ul class="facts">${D.INCIDENT_SEVERITIES.map(f => `<li><b>${f.stage}</b> · ${f.n} incidents</li>`).join("")}</ul><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-pm", "Priority & activation matrix", "Calibrated to service tier, safety and the event calendar", `<div class="tblscroll"><table class="tbl stack"><thead><tr><th>Priority</th><th>Impact</th><th>Governance</th></tr></thead><tbody>${pm}</tbody></table></div>
        <p class="callout">Escalation rule: activate major incident governance when the criteria are met. <b>Do not wait for the SLA to breach.</b></p>`)}
    </div>`;
  const tables = { "c-fun": () => tableHTML(["Measure", "Count (30 d)", "Definition"], [...D.SIGNAL_COUNTS, ...D.INCIDENT_SEVERITIES].map(f => [f.stage, f.n.toLocaleString("en"), f.note])) };
  return { html, mount(root) {
    mountMobility(root.querySelector("#mobility-case"));
    hBars(root.querySelector("#v-fun"), { rows: D.SIGNAL_COUNTS.map(f => ({ label: f.stage, n: f.n, note: f.note })), scale: "log", fmt: v => v.toLocaleString("en"), name: "Count", colors: ["#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac"] });
    bindTableToggles(root, tables);
    const form = root.querySelector("#triage");
    const impact = form.querySelector("#triage-impact");
    const urgency = form.querySelector("#triage-urgency");
    const safety = form.querySelector("#triage-safety");
    const result = root.querySelector("#triage-result");
    impact.value = "1";
    const classify = () => {
      const index = safety.checked ? 0 : IMPACT_PRIORITY[impact.value][urgency.value];
      const policy = D.PRIORITY_MATRIX[index];
      const owner = ["Incident Commander", "Service Desk + lead resolver", "Assigned service resolver", "Service Desk"][index];
      result.innerHTML = `<div>${pill(["critical", "serious", "warning", "good"][index], policy.p)} <b>${owner}</b></div>
        <p>${policy.gov}${safety.checked ? ". Notify Venue Ops and the safety lead through the approved procedure." : "."}</p>
        ${index === 0 ? '<a href="#incident">Open the major incident exercise →</a>' : '<a href="#performance/c-desk">Open the service desk workflow →</a>'}`;
    };
    form.addEventListener("change", classify);
    classify();
  } };
}

// =============== AI COPILOT ===============
export function copilot() {
  const html = `
    ${head("Service Ops Copilot", "Ask the cockpit",
      "A governance assistant grounded only in this cockpit's data. Use it for the briefing you need in 30 seconds before walking into a leadership meeting. It drafts and the manager decides: every answer is reviewable and every number traces back to a module.")}
    <div class="cols-2 wide-left">
      <div class="card chat">
        <header class="chathead"><span class="aitag">✦ AI</span><div><h2>Service Ops Copilot</h2><p class="sub">Answers cite the cockpit's synthetic records only</p></div></header>
        <div class="msgs" id="msgs" role="log" aria-label="Copilot conversation"><div class="msg bot">${md("Ask about service risk, MSP performance, a specific change, or ask for a leadership report draft. I only use the data in this cockpit.")}</div></div>
        <p class="sugtitle">Suggested briefings</p>
        <div class="sugs">${SUGGESTED.map(s => `<button class="sug" data-sug="${esc(s)}"><span>${s}</span><i aria-hidden="true">↗</i></button>`).join("")}</div>
        <form id="askf" class="askf"><input id="askq" maxlength="600" placeholder="e.g. Which MSP should we escalate this week?" autocomplete="off" aria-label="Question"><button class="primary">Ask</button></form>
        <p class="muted small" id="aimode" role="status"></p>
        <button type="button" class="ghost small" id="ai-reconnect" hidden>Reconnect to live AI</button>
      </div>
      <div class="card">
        <header class="chead"><div><h2>AI guardrails</h2><p class="sub">How AI is used in a governance role</p></div></header>
        <ul class="guard">
          <li><b>Grounded:</b> drafts use the synthetic snapshot. The reference production design uses governed data from ServiceNow, Performance Analytics and monitoring.</li>
          <li><b>Human in the loop:</b> AI drafts updates, risk explanations and briefs. The accountable manager approves them.</li>
          <li><b>Explainable:</b> review the cited record IDs and risk drivers before using an answer.</li>
          <li><b>Native first:</b> use the AI already in the ITSM platform (incident summaries, change risk, PIR drafts) before building anything custom.</li>
          <li><b>Data handling:</b> the key is server-side. Use synthetic questions in this public demo. Confirm retention, access and residency before connecting production data.</li>
          <li><b>Measured:</b> track the outcomes AI should move (declare time, update timeliness, change-induced incidents, repeat rate), not AI usage.</li>
        </ul>
      </div>
    </div>`;
  return { html, mount(root) {
    const msgs = root.querySelector("#msgs"), mode = root.querySelector("#aimode");
    const reconnect = root.querySelector("#ai-reconnect");
    const setMode = () => {
      reconnect.hidden = aiState.live !== false || aiState.status === "sample";
      if (aiState.live === null) mode.textContent = "Checking the AI connection. Samples are available.";
      else if (aiState.live) mode.textContent = `${aiState.detail} Questions are sent through the cockpit proxy.`;
      else mode.textContent = `Sample mode. ${aiState.detail} Suggested answers and free-text guidance stay local.`;
    };
    setMode(); document.addEventListener("ai-state", setMode);
    reconnect.addEventListener("click", async () => {
      reconnect.disabled = true;
      mode.textContent = "Checking the AI connection…";
      try { await probe(); } finally { reconnect.disabled = false; setMode(); }
    });
    const add = (cls, html) => { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
    const run = async q => {
      add("me", esc(q));
      const fb = Object.hasOwn(FALLBACK.copilot, q) ? FALLBACK.copilot[q] : null;
      const sample = fb ? md(fb) + '<div class="src">Pre-generated answer (offline)</div>'
        : md(aiState.status === "sample"
          ? "Free text stays local. Choose a suggested question for a local answer. Live AI is not configured in this copy."
          : "Free text stays local in sample mode. Choose a suggested question for a local answer, or use Reconnect to send a question to live AI.");
      if (aiState.live !== true) { add("bot", sample); return; }
      const pend = add("bot loading", "Drafting…");
      try { const t = await ask("copilot", { question: q }); pend.classList.remove("loading"); pend.innerHTML = md(t) + '<div class="src">Live answer</div>'; }
      catch {
        pend.classList.remove("loading");
        pend.innerHTML = sample;
      }
    };
    root.querySelectorAll("[data-sug]").forEach(b => b.addEventListener("click", () => run(b.dataset.sug)));
    root.querySelector("#askf").addEventListener("submit", e => { e.preventDefault(); const i = root.querySelector("#askq"); const q = i.value.trim(); if (q) { i.value = ""; run(q); } });
    return () => document.removeEventListener("ai-state", setMode);
  } };
}

// =============== OPERATING MODEL ===============
export function model() {
  const cad = [["Operational health review", "Daily", "Critical service health, open P1/P2, handoffs at risk"], ["Major incident bridge", "Event-driven", "Command, recovery actions, communications"], ["Change risk / CAB", "Weekly + ECAB", "Authorise, defer or reject within delegated authority"], ["MSP performance review", "Weekly ops / monthly exec", "SLA, OLA and XLA exceptions, recovery plans, credits where applicable"], ["Problem / CAPA review", "Weekly", "Fault families, action aging, effectiveness evidence"], ["City service leadership review", "Monthly", "Service health, strategic risks, decisions"], ["Post-incident review", "≤ 3 business days after P1", "Timeline, decisions, RCA, CAPAs"]];
  const rights = [
    ["Declare or stand down a P1", "Incident Commander", "Incident record, impact assessment, latest executive update and restoration acceptance"],
    ["Accept operational service risk", "Accountable service owner", "Impact, mitigation, expiry, delegated authority and follow-up owner"],
    ["Approve a release or emergency rollback", "Change authority or emergency delegate", "Change Manager coordinates evidence from infrastructure, venue teams and the desk"],
    ["Assign supplier recovery actions", "Service Performance Lead and supplier account lead", "SLA and OLA exceptions, service impact, actions and measurable exit criteria"],
    ["Verify CAPA closure", "Problem Manager with service owner", "Evidence from the agreed verification window and residual risk disposition"],
  ];
  const controls = D.CONTROL_INDEX.map(c => [c.area, `<a href="${c.link}">${c.where} →</a>`]);
  const html = `
    ${head("Operating model", "Citywide governance and decision rights",
      "Service Operations coordinates venues, shared platforms and managed service providers using named owners, escalation rules and auditable decisions.", [
        { v: count(rights.length, "decision right"), t: "with a named authority and the evidence it requires", href: "#model/c-rights" },
        { v: count(cad.length, "forum"), t: "from the daily health review to monthly city leadership", href: "#model/c-cad" },
        { v: count(D.CONTROL_INDEX.length, "control area"), t: "each linked to a working module or record", href: "#model/c-control-index" },
      ])}
    ${card("c-context", "Qiddiya City operating context", "Publicly described destinations and initiatives inform these proposed service and governance examples.", `
      <p class="callout"><b>Scope and evidence:</b> Qiddiya City only; the wider QIC group, including SEVEN, is outside this simulated operating remit. Official public sources reviewed 11 December 2026 distinguish Now Open assets from future destinations. Incidents, suppliers, metrics and controls are synthetic proposals. No live operational, transit, ticketing or venue links are claimed.</p>
      <div class="context">${D.CITY_CONTEXT.map(c => `<section><h3>${c.domain}</h3><p>${c.public}</p><p><b>Demo:</b> ${c.example}</p></section>`).join("")}</div>
      <p><a href="#model/c-trace">Trace a synthetic service →</a> · <a href="#model/c-src">Public sources ↓</a></p>`)}
    ${card("c-arch", "Reference architecture", "ServiceNow ITSM, CMDB and Performance Analytics are a proposed reference architecture only. No production instance or integration is connected to this cockpit; modules, licensing and onboarding require validation.", `
      <div class="arch">
        <div class="acol"><h4>Sources</h4><div class="abox">Command centre observability<small>Infrastructure · apps · security · OT/IoT events</small></div><div class="abox">ServiceNow ITSM<small>Incident · MI · problem · change · request</small></div><div class="abox">CMDB & service mapping<small>Service → CI → supplier</small></div><div class="abox">MSP tools<small>e-bonding / ticket sync</small></div><div class="abox">Experience signals<small>Guest & staff pulse (XLA)</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Governed data</h4><div class="abox strong">Performance Analytics<small>Metric definitions, SLA/OLA clocks, breakdowns</small></div><div class="abox">Enterprise data platform<small>Cross-domain history for trends & models</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Governance & AI</h4><div class="abox strong">Service Governance Cockpit<small>This layer: health, risk, decisions, owners</small></div><div class="abox">AI services<small>Native ITSM AI first; enterprise LLM for cross-domain briefs, clustering and risk explanation</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Audiences</h4><div class="abox">City & executive leadership</div><div class="abox">Vertical & service owners</div><div class="abox">MSP account leads</div><div class="abox">Ops, ICC & service desk</div></div>
      </div>`)}
    ${card("c-trace", "Trace one service from signal to leadership", "Synthetic Guest Entry & Access example · ServiceNow ITSM, CMDB and Performance Analytics remain a reference architecture, not connected production systems", `
      ${tableHTML(["Trace layer", "Record and owner", "Evidence and leadership measure"], [
        ["Business service", "Guest Entry & Access · Tier 1, Theme Parks", "Critical service availability target ≥ 99.90%; synthetic guest-entry experience score 58/100."],
        ["Configuration items", "OT Access Gateways (East) → Edge Firewall Cluster → Access Control App and Ticketing API → 10 turnstile lanes", "Sample CMDB dependency path used by INC-88302; no production CMDB connection."],
        ["Suppliers", "MSP Delta: OT gateways · MSP Alpha: network · MSP Gamma: applications", "Synthetic supplier scopes. Ticket-level attribution requires ticket-level evidence."],
        ["Accountable ownership", "Theme Parks service owner owns the outcome; the Incident Commander owns P1 command; Venue Ops accepts field restoration", "The Service Operations Manager coordinates the handoff after the ICC signal."],
        ["Leadership measure and recovery evidence", "Critical service availability target ≥ 99.90%; synthetic guest-entry experience 58/100; INC-88302 reference exercise declared in 3 minutes and restored in 48 minutes", "Venue Ops accepted 50 consecutive scans. Synthetic incident evidence, not a reported Qiddiya event."],
      ])}
      <p><a href="#incident/c-deps">Open the incident dependency path →</a></p>`)}
    ${card("c-rights", "Decision authority", "Approval and evidence requirements for operational decisions", tableHTML(["Decision", "Accountable authority", "Required evidence or coordination"], rights))}
    ${card("c-cad", "Governance cadence", "Routine reviews and event-driven response forums", tableHTML(["Forum", "Cadence", "Output"], cad))}
    ${card("c-controls", "Proposed governance controls for validation", "Security, safety, operational risk and records designs to validate with accountable city teams; not asserted QIC policy or production controls", tableHTML(["Control", "Accountable teams", "Record or escalation"], D.CONTROL_EVIDENCE))}
    ${card("c-control-index", "Operational control index", "Open the workflow or reference record for each control", tableHTML(["Control area", "Workflow or record"], controls))}
    ${card("c-src", "Dated public context and simulation boundary", "Official Qiddiya pages reviewed 11 December 2026. Only the facts below inform the concept; synthetic operations are not evidence about Qiddiya.", `<ul class="srcs">
      <li><b>City destinations:</b> the official city page lists <b>Now Open</b> Six Flags Qiddiya City, Aquarabia, PlayMaker Studios and National Golf Club, and <b>future destinations</b> Speed Park Track and the Gaming & Esports District. <a href="https://qiddiya.com/projects/qiddiya-city/">Qiddiya City</a> · <a href="https://qiddiya.com/about/">About Qiddiya</a></li>
      <li><b>Command centre:</b> QIC announced its Intelligent Command Centre with Deloitte. <a href="https://qiddiya.com/media-centre/media-centre-listing/qiddiya-investment-company-unveils-intelligent-command-centre/">QIC Intelligent Command Centre announcement</a></li>
      <li><b>Mobility:</b> QIC announced a Google Transit partnership, with Park and Ride connecting parking to Six Flags Qiddiya City and Aquarabia. Real-time transit data is rolling out progressively. <a href="https://qiddiya.com/media-centre/media-centre-listing/qc-partners-with-google-transit/">QIC Google Transit announcement</a></li>
    </ul><p class="callout"><b>Boundary:</b> these announcements establish no live cockpit integration, operating metric or QIC control approval. Incidents, suppliers and metrics are synthetic; ServiceNow ITSM, CMDB and Performance Analytics are a reference architecture; controls are proposals for validation. The wider QIC group, including SEVEN, remains outside the simulated remit.</p>`)}`;
  return { html, mount() {} };
}
