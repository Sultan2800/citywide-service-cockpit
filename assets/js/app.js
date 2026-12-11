import * as V from "./views.js";
import { probe, aiState } from "./ai.js";
import { hideTip, watchCharts } from "./charts.js";

const ROUTES = {
  overview: { label: "Overview", view: V.overview },
  performance: { label: "Service Performance", view: V.performance },
  incident: { label: "Major Incident", view: V.incident },
  change: { label: "Change & Release", view: V.change },
  problem: { label: "Problem & CAPA", view: V.problem },
  monitoring: { label: "Signal → Incident", view: V.monitoring },
  copilot: { label: "AI Copilot", view: V.copilot },
  model: { label: "Operating Model", view: V.model },
};

const TOUR = [
  { r: "overview", t: "City service health", q: "Which service gaps need an owner or a leadership decision?", e: "Read the leadership brief", h: "#overview/c-brief" },
  { r: "performance", t: "Supplier SLA and guest experience", q: "Why does Guest Entry pair 96.8% supplier SLA with a 58/100 experience score?", e: "Compare the service measures", h: "#performance/c-melon" },
  { r: "incident", t: "Major incident command", q: "What does leadership need to know at the selected incident time?", e: "Open leadership brief", h: "#incident/c-exec" },
  { r: "change", t: "Change risk and release readiness", q: "Can this change proceed without exposing the guest path?", e: "Inspect change risk and gates", h: "#change/chg-detail" },
  { r: "problem", t: "Prevent recurrence", q: "Which recurring failures need a problem owner?", e: "Review recurring incidents", h: "#problem/c-clusters" },
  { r: "monitoring", t: "Classify and escalate", q: "Who owns the response when visitors receive stale arrival information?", e: "Try the Park and Ride exercise", h: "#monitoring/c-mobility" },
  { r: "copilot", t: "Prepare a briefing", q: "Which evidence supports your next leadership update?", e: "Review the briefing options", h: "#copilot/askq" },
  { r: "model", t: "Decision rights and controls", q: "Who has authority to accept risk or approve recovery?", e: "Check decision authority", h: "#model/c-rights" },
];

const ICONS = {
  overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  performance: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4.2-5.2"/><circle cx="12" cy="17" r="1.2"/>',
  incident: '<path d="M12 3.8l8.6 15.2H3.4z"/><path d="M12 10v4"/><path d="M12 16.8v.2"/>',
  change: '<circle cx="6.5" cy="6" r="2.2"/><circle cx="6.5" cy="18" r="2.2"/><circle cx="17.5" cy="8.5" r="2.2"/><path d="M6.5 8.2v7.6"/><path d="M17.5 10.7c0 3.6-4 4.6-9.2 5.6"/>',
  problem: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/><path d="M8 10.5h5"/>',
  monitoring: '<path d="M3 12.5h4l2.6-6.5 4.6 13 2.6-6.5H21"/>',
  copilot: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  model: '<path d="M12 3.5l8.5 4.7L12 13 3.5 8.2z"/><path d="M3.5 12.6L12 17.4l8.5-4.8"/><path d="M3.5 16.6L12 21.4l8.5-4.8"/>',
};
const GROUPS = [["Command", ["overview", "performance", "incident"]], ["Assurance", ["change", "problem", "monitoring"]], ["Enablement", ["copilot", "model"]]];
const nav = document.getElementById("nav");
nav.innerHTML = GROUPS.map(([group, keys]) => `<p class="ngroup">${group}</p>` + keys.map(k =>
  `<a href="#${k}" data-r="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg><span>${ROUTES[k].label}</span></a>`).join("")).join("")
  + '<div class="ndev"><span class="dav" aria-hidden="true">SA</span><div><div class="dname">Eng. Sultan Albuqami</div><div class="drole">Designer &amp; developer</div><a href="mailto:sultan_mutep@hotmail.com">sultan_mutep@hotmail.com</a><a href="tel:+966553112800" dir="ltr">055 311 2800</a></div></div>'
  + '<div class="nfoot"><span class="dot" aria-hidden="true"></span>Synthetic operating data<br>for illustration only</div>';
const main = document.getElementById("view");

// Record identifiers such as PRB-0142 or CHG-24817 break after the hyphen on narrow
// screens. Every view, re-render and AI answer lands in #view, so one observer keeps
// each identifier on one line wherever it appears. Text content is unchanged.
const RECORD_ID = /\b[A-Z]{2,5}-\d{2,6}\b/g;
function keepIdsTogether(node) {
  const texts = [];
  if (node.nodeType === Node.TEXT_NODE) texts.push(node);
  else if (node.nodeType === Node.ELEMENT_NODE) {
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) texts.push(t);
  }
  for (const text of texts) {
    const matches = [...text.data.matchAll(RECORD_ID)];
    if (!matches.length || !text.parentElement || text.parentElement.closest("svg, select, textarea, .rid")) continue;
    const parts = document.createDocumentFragment();
    let last = 0;
    for (const m of matches) {
      if (m.index > last) parts.append(text.data.slice(last, m.index));
      const id = document.createElement("span");
      id.className = "rid";
      id.textContent = m[0];
      parts.append(id);
      last = m.index + m[0].length;
    }
    if (last < text.data.length) parts.append(text.data.slice(last));
    text.replaceWith(parts);
  }
}
new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(keepIdsTogether)))
  .observe(main, { childList: true, subtree: true });

const tourEl = document.getElementById("tour");
const tourBtn = document.getElementById("tourBtn");
let tourIdx = -1;
let currentRoute;
let cleanup = null;
let stopCharts;

function routeFromHash() {
  const [requested, section] = location.hash.slice(1).split("/", 2);
  return { key: Object.hasOwn(ROUTES, requested) ? requested : "overview", section };
}

function render({ focus = false } = {}) {
  const { key, section } = routeFromHash();
  if (currentRoute !== key) {
    cleanup?.();
    stopCharts?.();
    hideTip();
    const route = ROUTES[key];
    const v = route.view();
    main.innerHTML = v.html;
    cleanup = v.mount(main);
    // Stacked tables change display on phones; explicit roles keep their table semantics.
    main.querySelectorAll("table.stack:not([role])").forEach(t => {
      t.setAttribute("role", "table");
      t.querySelectorAll("tr").forEach(r => r.setAttribute("role", "row"));
      t.querySelectorAll("thead th").forEach(c => c.setAttribute("role", "columnheader"));
      t.querySelectorAll("tbody th").forEach(c => c.setAttribute("role", "rowheader"));
      t.querySelectorAll("td").forEach(c => c.setAttribute("role", "cell"));
    });
    stopCharts = watchCharts(main);
    currentRoute = key;
    nav.querySelectorAll("a").forEach(a => a.setAttribute("aria-current", a.dataset.r === key ? "page" : "false"));
    const selected = nav.querySelector('[aria-current="page"]');
    nav.scrollLeft += selected.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - selected.offsetWidth) / 2;
    document.title = `${route.label} · Citywide Service Governance Cockpit`;
  }
  const target = section && document.getElementById(section);
  if (target && main.contains(target)) {
    if (!target.matches("input, select, button, a[href], textarea")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  } else if (focus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function goTour(i) {
  const step = TOUR[i];
  const url = new URL(location.href);
  tourIdx = step ? i : -1;
  tourBtn.innerHTML = step ? "Return to tour" : '<span aria-hidden="true">▶</span> Guided tour';
  tourEl.hidden = !step;
  tourBtn.setAttribute("aria-expanded", String(Boolean(step)));
  if (!step) {
    url.searchParams.delete("tour");
    history.replaceState(history.state, "", url);
    return;
  }
  url.searchParams.set("tour", step.r);
  url.hash = step.r;
  history.replaceState(history.state, "", url);
  tourEl.querySelector(".tstep").textContent = `Citywide synthetic tour · ${i + 1} of ${TOUR.length}`;
  tourEl.querySelector(".tprog").innerHTML = TOUR.map((_, k) => `<i class="${k < i ? "done" : k === i ? "on" : ""}"></i>`).join("");
  tourEl.querySelector(".ttitle").textContent = step.t;
  tourEl.querySelector(".tbody").textContent = step.q;
  const evidence = tourEl.querySelector(".tevidence");
  evidence.href = step.h;
  evidence.textContent = step.e;
  tourEl.querySelector("[data-t=resume]").hidden = true;
  tourEl.querySelector("[data-t=prev]").disabled = i === 0;
  tourEl.querySelector("[data-t=next]").textContent = i === TOUR.length - 1 ? "Finish" : "Next →";
  render();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => {
  render({ focus: true });
  if (tourIdx >= 0) {
    const { key, section } = routeFromHash();
    tourEl.querySelector("[data-t=resume]").hidden = key === TOUR[tourIdx].r && !section;
  }
});
document.querySelector(".skip").addEventListener("click", e => {
  e.preventDefault();
  main.focus();
});
tourBtn.setAttribute("aria-controls", "tour");
tourBtn.setAttribute("aria-expanded", "false");
tourBtn.addEventListener("click", () => {
  goTour(tourIdx >= 0 ? tourIdx : 0);
  tourEl.querySelector("[data-t=next]").focus({ preventScroll: true });
});
function endTour() {
  goTour(-1);
  tourBtn.focus({ preventScroll: true });
}
tourEl.querySelector("[data-t=next]").addEventListener("click", () => tourIdx === TOUR.length - 1 ? endTour() : goTour(tourIdx + 1));
tourEl.querySelector("[data-t=resume]").addEventListener("click", () => {
  goTour(tourIdx);
  tourEl.querySelector(".tevidence").focus({ preventScroll: true });
});
tourEl.querySelector("[data-t=prev]").addEventListener("click", () => {
  goTour(tourIdx - 1);
  if (tourIdx === 0) tourEl.querySelector("[data-t=next]").focus({ preventScroll: true });
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && tourIdx >= 0) endTour(); });
tourEl.querySelector("[data-t=close]").addEventListener("click", endTour);

// ---- AI status badge ----
const badge = document.getElementById("aiBadge");
const paintBadge = () => {
  badge.className = "badge " + (aiState.live ? "live" : "off");
  badge.textContent = aiState.live === null ? "AI · checking" : aiState.live ? (aiState.status === "inference" ? "AI · live draft verified" : "AI · proxy reachable") : "AI · offline samples";
  badge.title = aiState.detail;
};
document.addEventListener("ai-state", paintBadge);
paintBadge();
probe();

// ---- Visit statistics: published site only ----
// Cloudflare Web Analytics counts visits without collecting visitors' personal data.
// Local copies, previews and the test suites load nothing.
const ANALYTICS = { host: "sultan2800.github.io", token: "ccf0258089374014b4708751630d2ab6" };
if (ANALYTICS.token && location.hostname === ANALYTICS.host) {
  const beacon = document.createElement("script");
  beacon.type = "module";
  // The site token goes in data-cf-beacon, as in Cloudflare's snippet; a ?token= query loads but sends nothing.
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.dataset.cfBeacon = JSON.stringify({ token: ANALYTICS.token });
  document.head.append(beacon);
}

if (new URLSearchParams(location.search).has("tour")) {
  const requested = new URL(location.href);
  const station = requested.searchParams.get("tour") || routeFromHash().key;
  goTour(Math.max(0, TOUR.findIndex(step => step.r === station)));
  if (requested.hash && requested.hash !== location.hash) {
    history.replaceState(history.state, "", requested);
    render({ focus: true });
    tourEl.querySelector("[data-t=resume]").hidden = false;
  }
} else render();
