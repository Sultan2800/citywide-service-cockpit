import * as D from "./data.js";
import { sparkline, lineChart, barChart, hBars, watermelon, heatmap, tableHTML } from "./charts.js";
import { ask, md, FALLBACK, SUGGESTED, aiState } from "./ai.js";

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

function head(kicker, title, lede) {
  return `<section class="phead"><div class="kicker">${kicker}</div><h1>${title}</h1><p class="lede">${lede}</p></section>`;
}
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
    <div class="aihead"><span class="aitag">AI</span><span class="aisrc">Pre-generated sample · grounded in the data on this page</span>
    <button class="ghost small" data-ai-run>${cta}</button></div>
    <div class="aitext">${md(fallbackText)}</div></div>`;
}
function bindAI(root) {
  root.querySelectorAll(".ai [data-ai-run]").forEach(btn => {
    const box = btn.closest(".ai");
    btn.addEventListener("click", async () => {
      const src = box.querySelector(".aisrc"), txt = box.querySelector(".aitext");
      btn.disabled = true; src.textContent = "Thinking…"; txt.classList.add("loading");
      try {
        const focus = box.dataset.focus ? JSON.parse(box.dataset.focus) : null;
        const out = await ask(box.dataset.task, { question: box.dataset.q, focus });
        txt.innerHTML = md(out); src.textContent = "Live · generated just now from this page's data";
      } catch (e) {
        src.textContent = aiState.live === false || e.message === "offline"
          ? "Live AI is offline in this copy. Showing the pre-generated sample."
          : `Live AI unavailable (${e.message}). Showing the pre-generated sample.`;
      } finally { btn.disabled = false; txt.classList.remove("loading"); }
    });
  });
}

// =============== OVERVIEW ===============
export function overview() {
  const tiles = D.KPIS.map(k => `
    <div class="tile">
      <div class="tlabel">${k.label}</div>
      <div class="tval">${k.value}<span class="unit">${k.unit}</span></div>
      <div class="tmeta">${pill(k.good ? "good" : "serious", k.good ? "On target" : "Off target")}<span class="muted">Target ${k.target}</span></div>
      <div class="spark" data-spark="${k.id}"></div>
      <div class="tnote">${k.note}</div>
    </div>`).join("");
  const grid = D.VERTICALS.map(v => `
    <div class="vert"><h3>${v.name}</h3><ul>${v.services.map(s => `<li><span>${s.name}</span>${pill(s.status)}</li>`).join("")}</ul></div>`).join("");
  const decisions = D.DECISIONS.map(d => `
    <li class="dec"><div class="dtop">${pill(d.severity, d.severity === "critical" ? "Today" : d.severity === "serious" ? "This week" : "Soon")}<a href="${d.link}">${d.title}</a></div>
    <p>${d.why}</p><div class="dmeta"><span>Owner: <b>${d.owner}</b></span><span>Due: <b>${d.due}</b></span></div></li>`).join("");
  const jd = D.JD_MAP.map(j => `<tr><td>${j.jd}</td><td><a href="${j.link}">${j.where} →</a></td></tr>`).join("");
  const html = `
    ${head("City service health", "One view of the city's services, risks and the decisions they need",
      "Built around the role: service performance across verticals and MSPs, major incident command, change risk and recurrence. Business outcome first, supplier and technical drill-down second.")}
    <div class="tiles">${tiles}</div>
    <div class="cols-2">
      ${card("c-health", "Business service health by vertical", "Status is end-to-end service outcome, not component uptime", `<div class="verts">${grid}</div>`)}
      ${card("c-dec", "Decisions required", "What leadership needs to decide, with the evidence and an owner", `<ol class="decs">${decisions}</ol>`)}
    </div>
    ${card("c-brief", "Morning leadership brief", "Written by AI from the data above; reviewed by the service performance lead before it is sent", aiBlock("ai-brief", "brief", FALLBACK.brief))}
    ${card("c-jd", "Every responsibility in the role, mapped to where it lives here", "From the Senior Manager, Performance, Service Ops & Change job description", `<table class="tbl jd"><thead><tr><th>Responsibility</th><th>Where you can see it</th></tr></thead><tbody>${jd}</tbody></table>`)}
  `;
  return { html, mount(root) {
    D.KPIS.forEach(k => sparkline(root.querySelector(`[data-spark="${k.id}"]`), k.trend, { color: k.good ? "var(--s1)" : "var(--serious)" }));
    bindAI(root);
  } };
}

// =============== SERVICE PERFORMANCE ===============
export function performance() {
  const rows = D.MSPS.map(m => {
    const slaS = m.sla >= 95 ? "good" : m.sla >= 93 ? "warning" : "serious";
    const olaS = m.ola >= 92 ? "good" : m.ola >= 88 ? "warning" : "serious";
    const ppS = m.pingpong <= 1.5 ? "good" : m.pingpong <= 2 ? "warning" : "serious";
    const xS = m.xla >= 75 ? "good" : m.xla >= 65 ? "warning" : "serious";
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
  const html = `
    ${head("Service performance · SLA / OLA / SIAM", "Measure the outcome, not just the contract",
      "Six MSPs can each report green while the guest experience is red. The scorecard combines contract SLAs, internal OLAs, cross-provider handoffs (ping-pong) and experience (XLA), so the watermelon shows up before it costs the business.")}
    ${card("c-msp", "MSP scorecard: last 30 days", "Thresholds are illustrative. Ping-pong index = average cross-provider reassignments per resolved incident.",
      `<div class="tblscroll"><table class="tbl score"><thead><tr><th>Provider</th><th colspan="2">SLA</th><th colspan="2">OLA</th><th>Breaches</th><th colspan="2">Ping-pong</th><th>P2 MTTR</th><th colspan="2">XLA</th><th>SLA, 12 wk</th></tr></thead><tbody>${rows}</tbody></table></div>`)}
    <div class="cols-2">
      ${card("c-melon", "Watermelon detector", "Each business service: the suppliers' SLA versus the end-to-end experience", `<div class="viz" id="v-melon"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-hand", "Where tickets bounce", "Cross-provider reassignments, last 30 days (row = from, column = to)", `<div class="viz" id="v-hand"></div><div class="tblwrap" hidden></div><p class="callout">Delta ↔ Alpha accounts for <b>79</b> handoffs. That is a missing joint OLA, not a capacity problem.</p>`, { table: true })}
    </div>
    <div class="cols-2">
      ${card("c-slatrend", "SLA attainment, all providers", "Weekly, against the 95% target", `<div class="viz" id="v-sla"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-risk", "Breach risk, next 24 hours", "AI scores open tickets on age, reassignments, dependencies and similar history. Act before the clock runs out.", `<ul class="risks">${risk}</ul>`)}
    </div>`;
  const tables = {
    "c-melon": () => tableHTML(["Service", "Supplier SLA", "Experience (XLA)", "Watermelon?"], D.WATERMELON.map(w => [w.service, w.sla + "%", w.xla, w.sla >= 95 && w.xla < 65 ? "Yes" : "No"])),
    "c-hand": () => tableHTML(["From \\ To", ...D.HANDOFFS.order.map(o => D.HANDOFFS.short[o])], D.HANDOFFS.m.map((r, i) => [D.HANDOFFS.short[D.HANDOFFS.order[i]], ...r.map((v, j) => i === j ? "-" : v)])),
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
  const html = `
    ${head("Major incident command", "Play the first 60 minutes",
      "A hypothetical P1 at guest entry during evening peak. Step through it and take the two command decisions yourself. Watch the dependency path, the roles, the decision log and the executive updates move together. The discipline is: impact → status → recovery plan → decision → next update.")}
    <div class="simbar card">
      <div class="simtitle"><span class="pill critical"><i>✕</i>P1</span><b>${S.title}</b><span class="muted small">${S.context}</span></div>
      <div class="simctl">
        <button class="ghost" data-sim="prev" aria-label="Previous step">◀</button>
        <button class="primary" data-sim="next">Next step ▶</button>
        <button class="ghost" data-sim="auto">Auto-play</button>
        <button class="ghost" data-sim="reset">Reset</button>
      </div>
      <ol class="phases" id="phases"></ol>
    </div>
    <div class="simgrid">
      <div class="card simmain"><div id="sim-now"></div></div>
      <div class="card"><header class="chead"><div><h2>Service dependency path</h2><p class="sub">Business service → application → network → OT. Built from the CMDB service map.</p></div></header><div id="sim-deps" class="deps"></div>
        <div class="simmetrics" id="sim-metrics"></div></div>
      <div class="card"><header class="chead"><div><h2>Executive update</h2><p class="sub">Sent on a fixed cadence; facts kept separate from hypotheses</p></div></header><div id="sim-update"></div></div>
      <div class="card"><header class="chead"><div><h2>Command roles</h2><p class="sub">Command is separate from fixing. The IC does not debug.</p></div></header><div id="sim-roles" class="roles"></div>
        <header class="chead"><div><h2>Decision & action log</h2></div></header><ul id="sim-log" class="log"></ul></div>
    </div>`;
  return { html, mount(root) {
    let i = 0, timer = null; const choices = {};
    const phases = root.querySelector("#phases");
    phases.innerHTML = S.stages.map((s, k) => `<li data-k="${k}"><span>T+${s.t}</span>${s.phase}</li>`).join("");
    phases.querySelectorAll("li").forEach(li => li.addEventListener("click", () => { i = +li.dataset.k; draw(); }));
    const draw = () => {
      const s = S.stages[i];
      phases.querySelectorAll("li").forEach((li, k) => { li.className = k < i ? "done" : k === i ? "now" : ""; });
      // narrative
      let dec = "";
      if (s.decision) {
        const chosen = choices[s.decision.id];
        dec = `<div class="decision"><div class="dq">⚑ ${s.decision.question}</div><div class="dopts">${s.decision.options.map(o =>
          `<button class="opt ${chosen === o.key ? "chosen" : ""}" data-opt="${o.key}">${o.key}. ${o.label}${o.rec && chosen ? ' <span class="tag">Recommended</span>' : ""}</button>`).join("")}</div>
          ${chosen ? `<div class="dres ${s.decision.options.find(o => o.key === chosen).rec ? "ok" : "bad"}">${s.decision.options.find(o => o.key === chosen).result}</div>` : `<div class="muted small">Make the call to continue the scenario.</div>`}</div>`;
      }
      root.querySelector("#sim-now").innerHTML = `
        <div class="clock"><span class="big">${s.clock}</span><span class="muted">T+${s.t} min · ${s.phase}</span></div>
        <h3>${s.headline}</h3><p>${s.body}</p>${dec}`;
      root.querySelectorAll("[data-opt]").forEach(b => b.addEventListener("click", () => { choices[s.decision.id] = b.dataset.opt; draw(); }));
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
        ${aiBlock("ai-upd", "exec_update", "Press the button to have AI draft this update in the same five-part structure from the live incident facts, and in Arabic if needed for city leadership.", { cta: "Draft with AI", focus: { incident: S.title, stage: s.clock, phase: s.phase, headline: s.headline, facts: s.body, metrics: { lanesValidating: s.metrics.lanes, estimatedQueue: s.metrics.queue, timeToDeclare: s.metrics.declared }, dependencyStatus: s.nodes, previousUpdate: u, log: S.stages.slice(0, i + 1).flatMap(x => x.log), decisionsTaken: choices } })}`
        : `<p class="muted">First update goes out within 5 minutes of the bridge opening (T+6).</p>`;
      bindAI(root.querySelector("#sim-update"));
      root.querySelector("#sim-roles").innerHTML = (s.roles || ["Not yet assigned"]).map(r => `<span class="role">${r}</span>`).join("");
      root.querySelector("#sim-log").innerHTML = S.stages.slice(0, i + 1).flatMap(x => x.log).map(l => `<li>${l}</li>`).join("") +
        Object.entries(choices).map(([k, v]) => `<li class="logdec">Decision (${k}): option ${v} chosen</li>`).join("");
      const logEl = root.querySelector("#sim-log"); logEl.scrollTop = logEl.scrollHeight;
      root.querySelector('[data-sim="next"]').textContent = i === S.stages.length - 1 ? "Done ✓" : "Next step ▶";
    };
    const next = () => {
      const s = S.stages[i];
      if (s.decision && !choices[s.decision.id]) { root.querySelector(".decision")?.classList.add("nudge"); setTimeout(() => root.querySelector(".decision")?.classList.remove("nudge"), 600); return false; }
      if (i < S.stages.length - 1) { i++; draw(); return true; } return false;
    };
    root.querySelector('[data-sim="next"]').addEventListener("click", next);
    root.querySelector('[data-sim="prev"]').addEventListener("click", () => { if (i > 0) { i--; draw(); } });
    root.querySelector('[data-sim="reset"]').addEventListener("click", () => { i = 0; for (const k in choices) delete choices[k]; stop(); draw(); });
    const autoBtn = root.querySelector('[data-sim="auto"]');
    const stop = () => { clearInterval(timer); timer = null; autoBtn.textContent = "Auto-play"; };
    autoBtn.addEventListener("click", () => {
      if (timer) return stop();
      autoBtn.textContent = "Pause";
      timer = setInterval(() => { if (!next()) stop(); }, 4200);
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
    return `<tr class="sel" data-chg="${k}" tabindex="0"><td class="mono">${c.id}</td><td><b>${c.title}</b><div class="muted small">${c.msp} · ${c.type}</div></td><td>${c.when}</td>
      <td><div class="riskcell"><div class="rbar sm"><div class="rfill ${s}" style="width:${c.risk}%"></div></div><span class="num">${c.risk}</span>${pill(s, b)}</div></td>
      <td><b>${c.verdict}</b></td></tr>`;
  }).join("");
  // calendar: Mon 07 Dec → Sun 03 Jan
  const start = new Date("2026-12-07T00:00:00"), days = [];
  for (let k = 0; k < 28; k++) { const d = new Date(start); d.setDate(start.getDate() + k); days.push(d); }
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const cal = days.map(d => {
    const id = iso(d), dow = d.getDay();
    const nye = id >= "2026-12-29" && id <= "2027-01-01";
    const peak = dow === 5 || dow === 6;
    const chs = D.CHANGES.filter(c => c.date === id).map(c => { const [s, b] = band(c.risk); return `<span class="chip ${s}" title="${c.id}: ${c.title} (risk ${c.risk}, ${b})">${c.id.replace("CHG-", "")} · ${b[0]}</span>`; }).join("");
    return `<div class="day ${nye ? "frz" : ""} ${peak ? "peak" : ""} ${id === "2026-12-11" ? "today" : ""}"><div class="dnum">${d.getDate()} ${d.toLocaleString("en", { month: "short" })}</div>
      ${nye ? '<div class="flab">NYE freeze</div>' : peak ? '<div class="flab">Peak 16-24</div>' : ""}${chs}</div>`;
  }).join("");
  const html = `
    ${head("Change & release governance", "Delivery speed without breaking the city",
      "Every change is scored for operational risk against the service map, the event calendar and the history of similar changes. AI explains the score; the change authority decides. Collisions and freeze windows are caught before CAB, not during the outage.")}
    <div class="cols-2 wide-left">
      ${card("c-chg", "Upcoming changes: AI risk assessment", "Select a change to see its go/no-go gates and the reasoning", `<div class="tblscroll"><table class="tbl chg"><thead><tr><th>Change</th><th>Description</th><th>Window</th><th>Risk (0-100)</th><th>Recommend</th></tr></thead><tbody>${list}</tbody></table></div>`)}
      <div class="card" id="chg-detail"></div>
    </div>
    ${card("c-cal", "Change calendar & freeze windows", "Standing peak freeze Fri & Sat 16:00-24:00 on guest-facing paths · New Year's Eve event freeze 29 Dec to 01 Jan", `<div class="cal"><div class="dow">Mon</div><div class="dow">Tue</div><div class="dow">Wed</div><div class="dow">Thu</div><div class="dow">Fri</div><div class="dow">Sat</div><div class="dow">Sun</div>${cal}</div>
      <p class="muted small">Chips show change number and risk band (H = High, M = Medium, L = Low). Today is outlined.</p>`)}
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
    const show = k => {
      const c = D.CHANGES[k], [s, b] = band(c.risk);
      root.querySelectorAll("tr[data-chg]").forEach(tr => tr.classList.toggle("active", +tr.dataset.chg === k));
      detail.innerHTML = `<header class="chead"><div><h2>${c.id} · ${c.title}</h2><p class="sub">${c.msp} · ${c.type} · ${c.when}</p></div></header>
        <div class="cbody"><div class="riskhero"><span class="big">${c.risk}</span><span>/100</span>${pill(s, b + " risk")}<b class="verdict">Recommend: ${c.verdict}</b></div>
        <h4>Risk drivers</h4><ul class="drivers">${c.drivers.map(d => `<li>${d}</li>`).join("")}</ul>
        <h4>Go / no-go gates</h4><ul class="gates">${GATES.map(([g, l]) => `<li><span>${l}</span>${pill(GS[c.gates[g]][0], GS[c.gates[g]][1])}</li>`).join("")}</ul>
        ${aiBlock("ai-chg", "change_risk", `**Recommendation:** ${c.rec}`, { cta: "Second opinion from AI", focus: { change: c } })}</div>`;
      bindAI(detail);
    };
    root.querySelectorAll("tr[data-chg]").forEach(tr => {
      tr.addEventListener("click", () => show(+tr.dataset.chg));
      tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(+tr.dataset.chg); } });
    });
    show(0);
    lineChart(root.querySelector("#v-csr"), { labels: D.WEEKS, values: D.CHANGE_TREND.success, min: 94, max: 99, ticks: 5, fmt: v => v.toFixed(1) + "%", target: 97, name: "Change success" });
    barChart(root.querySelector("#v-cii"), { labels: D.WEEKS, values: D.CHANGE_TREND.induced, max: 6, ticks: 3, fmt: v => Math.round(v), name: "Change-induced incidents", color: "var(--s2)" });
    bindTableToggles(root, tables);
  } };
}

// =============== PROBLEM & CAPA ===============
export function problem() {
  const cl = D.CLUSTERS.map(c => `
    <div class="cluster ${c.recordExists ? "" : "cand"}" data-cl="${c.id}">
      <div class="cltop"><span class="mono">${c.id}</span><span class="tag">${c.state}</span></div>
      <h3>${c.title}</h3>
      <div class="clstats"><span><b>${c.incidents}</b> incidents / ${c.days} d</span><span>MSPs: <b>${c.msps.join(", ")}</b></span><span>AI confidence <b>${Math.round(c.conf * 100)}%</b></span></div>
      <p class="muted small">Services: ${c.services.join(", ")}</p>
      <p><span class="muted">Working hypothesis:</span> ${c.hypothesis}</p>
      ${c.recordExists ? "" : `<button class="ghost small" data-promote="${c.id}">Promote to problem record</button>`}
    </div>`).join("");
  const capa = D.CAPAS.map(c => {
    const s = c.status === "Closed" ? "good" : c.status === "Overdue" ? "critical" : "warning";
    return `<tr><td class="mono">${c.id}</td><td>${c.action}</td><td>${c.owner}</td><td>${c.due}</td><td class="num">${c.age} d</td><td>${pill(s, c.status)}</td><td class="small">${c.eff}</td></tr>`;
  }).join("");
  const html = `
    ${head("Problem management & continuous improvement", "Fix it once: turn incident noise into problems you can close",
      "AI clusters similar incidents across providers and services so recurring fault families surface early, often before anyone has raised a problem record. Each corrective action has an owner and a due date, and it is not closed until an effectiveness check shows the incidents have stopped.")}
    ${card("c-clusters", "Recurring fault families (AI clustering, last 60 days)", "Groups incidents by symptoms, CIs, time patterns and resolution notes, across MSP boundaries", `<div class="clusters">${cl}</div>`)}
    <div class="cols-2">
      ${card("c-rep", "Repeat incidents per week", "Incidents matching an existing fault family", `<div class="viz" id="v-rep"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-aging", "Open CAPA aging", "Corrective and preventive actions not yet closed", `<div class="viz" id="v-aging"></div><div class="tblwrap" hidden></div><p class="callout">4 actions are overdue by more than 30 days. They go to the monthly MSP review with the named account lead, not just the resolver group.</p>`, { table: true })}
    </div>
    ${card("c-capa", "CAPA register", "Closed only with evidence that the incidents have stopped", `<div class="tblscroll"><table class="tbl"><thead><tr><th>ID</th><th>Action</th><th>Owner</th><th>Due</th><th>Age</th><th>Status</th><th>Effectiveness check</th></tr></thead><tbody>${capa}</tbody></table></div>`)}`;
  const tables = {
    "c-rep": () => tableHTML(["Week", "Repeat incidents"], D.WEEKS.map((w, i) => [w, D.REPEAT_TREND[i]])),
    "c-aging": () => tableHTML(["Age", "Open CAPAs"], D.CAPA_AGING.map(a => [a.b, a.n])),
  };
  return { html, mount(root) {
    barChart(root.querySelector("#v-rep"), { labels: D.WEEKS, values: D.REPEAT_TREND, max: 14, ticks: 2, fmt: v => Math.round(v), name: "Repeat incidents" });
    hBars(root.querySelector("#v-aging"), { rows: D.CAPA_AGING.map(a => ({ label: a.b, n: a.n })), name: "Open CAPAs", colors: ["#84b9f3", "#519ced", "#2370cd", "#1757ac"] });
    root.querySelectorAll("[data-promote]").forEach(b => b.addEventListener("click", () => {
      const n = 143 + [...root.querySelectorAll("[data-promote]")].indexOf(b);
      b.outerHTML = `<div class="promoted">${pill("good", "Created")} PRB-0${n} · owner assigned · linked to ${D.CLUSTERS.find(c => c.id === b.dataset.promote).incidents} incidents (demo)</div>`;
    }));
    bindTableToggles(root, tables);
  } };
}

// =============== SIGNAL → INCIDENT ===============
export function monitoring() {
  const k = D.SIGNAL_KPIS.map(s => `<div class="tile"><div class="tlabel">${s.label}</div><div class="tval">${s.value}</div><div class="tmeta">${pill(s.status, s.status === "good" ? "On target" : "Gap")}<span class="muted">Target ${s.target}</span></div></div>`).join("");
  const pm = D.PRIORITY_MATRIX.map(p => `<tr><td><b>${p.p}</b></td><td>${p.impact}</td><td>${p.gov}</td></tr>`).join("");
  const html = `
    ${head("Monitoring & escalation", "From signal to the right incident, classified by business impact",
      "The command centre detects and correlates. This role sets what happens next: link the alert to a business service, classify by impact and urgency, escalate on criteria rather than gut feel, and keep everyone informed. Service-map coverage is the control that makes this fast.")}
    <div class="lanes">
      <div class="lane"><div class="lnum">1</div><h3>Detect & correlate</h3><p>Command centre observability across infrastructure, applications, security and OT/IoT. Noise is suppressed and alerts are correlated.</p><span class="tag">ICC / AIOps</span></div>
      <div class="lane me"><div class="lnum">2</div><h3>Classify, escalate, command</h3><p>Map to the business service, set priority by impact × urgency, trigger MI governance, set the communication cadence.</p><span class="tag">This role · ServiceNow ITSM</span></div>
      <div class="lane"><div class="lnum">3</div><h3>Restore & prevent</h3><p>MSPs restore under time-bound actions. Problem management removes the cause. CAPAs are verified.</p><span class="tag">MSPs · Problem mgmt</span></div>
    </div>
    <div class="tiles four">${k}</div>
    <div class="cols-2">
      ${card("c-fun", "Signal funnel: last 30 days", "Log scale; each stage is a governance hand-off", `<div class="viz" id="v-fun"></div><div class="tblwrap" hidden></div>`, { table: true })}
      ${card("c-pm", "Priority & activation matrix", "Calibrated to service tier, safety and the event calendar", `<table class="tbl"><thead><tr><th>Priority</th><th>Impact</th><th>Governance</th></tr></thead><tbody>${pm}</tbody></table>
        <p class="callout">Escalation rule: activate major incident governance when the criteria are met. <b>Do not wait for the SLA to breach.</b></p>`)}
    </div>`;
  const tables = { "c-fun": () => tableHTML(["Stage", "Count (30 d)", "Note"], D.FUNNEL.map(f => [f.stage, f.n.toLocaleString("en"), f.note])) };
  return { html, mount(root) {
    hBars(root.querySelector("#v-fun"), { rows: D.FUNNEL.map(f => ({ label: f.stage, n: f.n, note: f.note })), scale: "log", fmt: v => v.toLocaleString("en"), name: "Count", colors: ["#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac"] });
    bindTableToggles(root, tables);
  } };
}

// =============== AI COPILOT ===============
export function copilot() {
  const html = `
    ${head("Service Ops Copilot", "Ask the cockpit",
      "A governance assistant grounded only in this cockpit's data. Use it for the briefing you need in 30 seconds before walking into a leadership meeting. It drafts and the manager decides: every answer is reviewable and every number traces back to a module.")}
    <div class="cols-2 wide-left">
      <div class="card chat">
        <div class="msgs" id="msgs"><div class="msg bot">${md("Ask about service risk, MSP performance, a specific change, or ask for a leadership report draft. I only use the data in this cockpit.")}</div></div>
        <div class="sugs">${SUGGESTED.map(s => `<button class="ghost small" data-sug="${esc(s)}">${s}</button>`).join("")}</div>
        <form id="askf" class="askf"><input id="askq" maxlength="600" placeholder="e.g. Which MSP should we escalate this week?" autocomplete="off" aria-label="Question"><button class="primary">Ask</button></form>
        <p class="muted small" id="aimode"></p>
      </div>
      <div class="card">
        <header class="chead"><div><h2>AI guardrails</h2><p class="sub">How AI is used in a governance role</p></div></header>
        <ul class="guard">
          <li><b>Grounded:</b> answers come only from governed data (ServiceNow, PA, the command centre). No open-web guessing.</li>
          <li><b>Human in the loop:</b> AI drafts updates, risk explanations and briefs. The accountable manager approves them.</li>
          <li><b>Explainable:</b> every risk score shows its drivers, and every claim traces back to a record.</li>
          <li><b>Native first:</b> use the AI already in the ITSM platform (incident summaries, change risk, PIR drafts) before building anything custom.</li>
          <li><b>Secure:</b> no keys in the browser, no personal data in prompts, data residency respected, prompts and outputs logged.</li>
          <li><b>Measured:</b> track the outcomes AI should move (declare time, update timeliness, change-induced incidents, repeat rate), not AI usage.</li>
        </ul>
      </div>
    </div>`;
  return { html, mount(root) {
    const msgs = root.querySelector("#msgs"), mode = root.querySelector("#aimode");
    const setMode = () => { mode.textContent = aiState.live ? "Live mode: answers are generated now by an OpenAI model through a secured proxy." : "Offline mode: suggested questions return pre-generated answers. Free-text questions need live mode."; };
    setMode(); document.addEventListener("ai-state", setMode);
    const add = (cls, html) => { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
    const run = async q => {
      add("me", esc(q)); const pend = add("bot loading", "Thinking…");
      try { const t = await ask("copilot", { question: q }); pend.classList.remove("loading"); pend.innerHTML = md(t) + '<div class="src">Live answer</div>'; }
      catch {
        pend.classList.remove("loading");
        const fb = FALLBACK.copilot[q];
        pend.innerHTML = fb ? md(fb) + '<div class="src">Pre-generated answer (offline)</div>' : md("Live AI isn't available in this copy, so I can only answer the suggested questions. Try one of them.");
      }
    };
    root.querySelectorAll("[data-sug]").forEach(b => b.addEventListener("click", () => run(b.dataset.sug)));
    root.querySelector("#askf").addEventListener("submit", e => { e.preventDefault(); const i = root.querySelector("#askq"); const q = i.value.trim(); if (q) { i.value = ""; run(q); } });
  } };
}

// =============== OPERATING MODEL ===============
export function model() {
  const cad = [["Operational health review", "Daily", "Critical service health, open P1/P2, handoffs at risk"], ["Major incident bridge", "Event-driven", "Command, recovery actions, communications"], ["Change risk / CAB", "Weekly + ECAB", "Authorise, defer or reject within delegated authority"], ["MSP performance review", "Weekly ops / monthly exec", "SLA, OLA and XLA exceptions, recovery plans, credits where applicable"], ["Problem / CAPA review", "Weekly", "Fault families, action aging, effectiveness evidence"], ["City service leadership review", "Monthly", "Service health, strategic risks, decisions"], ["Post-incident review", "≤ 3 business days after P1", "Timeline, decisions, RCA, CAPAs"]];
  const html = `
    ${head("Operating model", "How I would run this, and how the cockpit gets built for real",
      "This cockpit is a governance layer. It does not replace the monitoring platform or the ITSM tool. It sits above them and turns their data into accountable decisions across verticals and MSPs.")}
    ${card("c-arch", "Reference architecture", "Logical view; modules, licensing and integrations to be validated during onboarding", `
      <div class="arch">
        <div class="acol"><h4>Sources</h4><div class="abox">Command centre observability<small>Infrastructure · apps · security · OT/IoT events</small></div><div class="abox">ServiceNow ITSM<small>Incident · MI · problem · change · request</small></div><div class="abox">CMDB & service mapping<small>Service → CI → supplier</small></div><div class="abox">MSP tools<small>e-bonding / ticket sync</small></div><div class="abox">Experience signals<small>Guest & staff pulse (XLA)</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Governed data</h4><div class="abox strong">Performance Analytics<small>Metric definitions, SLA/OLA clocks, breakdowns</small></div><div class="abox">Enterprise data platform<small>Cross-domain history for trends & models</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Governance & AI</h4><div class="abox strong">Service Governance Cockpit<small>This layer: health, risk, decisions, owners</small></div><div class="abox">AI services<small>Native ITSM AI first; enterprise LLM for cross-domain briefs, clustering and risk explanation</small></div></div>
        <div class="aarrow" aria-hidden="true">→</div>
        <div class="acol"><h4>Audiences</h4><div class="abox">City & executive leadership</div><div class="abox">Vertical & service owners</div><div class="abox">MSP account leads</div><div class="abox">Ops, ICC & service desk</div></div>
      </div>`)}
    <div class="cols-2">
      ${card("c-cad", "Governance cadence & decision rights", "Every forum ends with decisions, owners and dates", tableHTML(["Forum", "Cadence", "Output"], cad))}
      ${card("c-90", "First 90 days", "Measurable maturity without disrupting live services", `
        <div class="ninety"><div><span class="tag">Days 1-30 · Assess</span><p>Map Tier-1 services and MSPs, baseline SLA/OLA/XLA, review MI and change history, check CMDB quality, confirm decision rights.</p></div>
        <div><span class="tag">Days 31-60 · Establish</span><p>Agree the RACI and the priority matrix, pilot the MI playbook and exec update standard, align the SLA/OLA chain, start the change-risk gate and the CAPA register.</p></div>
        <div><span class="tag">Days 61-90 · Improve</span><p>Launch the leadership cockpit on real data, run a P1 exercise, attack the top 2 fault families, put MSP recovery plans in place, pilot AI briefs with human sign-off.</p></div></div>`)}
    </div>
    ${card("c-fit", "Why me for this mandate", "STC experience mapped to the role", tableHTML(["Need in this role", "Relevant experience"], [
      ["SLA & service performance", "Availability, MTTR and KPI frameworks that drove operational actions"],
      ["MSP & vendor governance", "Huawei, Cisco, Nokia and Ericsson; managed-service transition"],
      ["Critical incident coordination", "Business-critical services through Hajj and Umrah peaks"],
      ["Operational readiness", "Mobilisation, go-live and steady-state governance"],
      ["Executive visibility", "Power BI reporting and leadership updates"],
      ["City-scale dependencies", "King Khalid Airport, Riyadh Metro and ROSHN interfaces"],
      ["Leadership", "Teams of up to 90 staff; 15+ projects delivered"]]))}
    ${card("c-src", "Public context this concept was shaped around", "Public sources only. No internal information was used.", `<ul class="srcs">
      <li>QIC: Intelligent Command Centre unveiled with Deloitte (Nov 2025). <a href="https://qiddiya.com/media-centre/media-centre-listing/qiddiya-investment-company-unveils-intelligent-command-centre/" target="_blank" rel="noopener">qiddiya.com</a></li>
      <li>ICC programme summary: managed 24x7 service from Oct 2026; roadmap to predictive operations and automated RCA. <a href="https://globalcio.com/projectoftheyear/list/17661/" target="_blank" rel="noopener">globalcio.com</a></li>
      <li>QIC & Google Cloud: unified data platform and agentic AI for operations (May 2026). <a href="https://www.googlecloudpresscorner.com/Qiddiya-and-Google-Cloud-Collaborate-to-Power-One-of-the-Worlds-Largest-Entertainment-Projects-with-AI" target="_blank" rel="noopener">googlecloudpresscorner.com</a></li>
      <li>SIAM measurement: watermelon reporting, XLAs and the ping-pong index. <a href="https://comms.kineticit.com.au/hubfs/Web%20-%20Tracked%20Documents/Whitepaper%20-%20Measuring%20the%20Service%20Integrator%20-%20Scopism.pdf" target="_blank" rel="noopener">Scopism whitepaper</a></li>
      <li>Incident command roles and update cadence. <a href="https://sre.google/sre-book/managing-incidents/" target="_blank" rel="noopener">Google SRE</a> · <a href="https://www.pagerduty.com/resources/incident-management-response/learn/major-incident-management/" target="_blank" rel="noopener">PagerDuty</a></li>
    </ul>`)}`;
  return { html, mount() {} };
}
