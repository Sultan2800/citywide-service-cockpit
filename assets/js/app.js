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
  { r: "overview", t: "City service health", b: "Review KPI gaps, filter services by status, and open the decisions that need action from service owners and city leadership." },
  { r: "performance", t: "Supplier SLA and guest experience", b: "Guest Entry has a 96.8% supplier SLA and an experience score of 58. Compare the supplier handoffs and service desk queue to see where to investigate." },
  { r: "incident", t: "Major incident command", b: "Run the peak-hour guest-entry exercise. Compare containment and recovery options, review the technical handover and track executive updates." },
  { r: "change", t: "Change risk and release readiness", b: "Check a firmware change against peak windows, shared dependencies and a failed backout gate. The change authority decides." },
  { r: "problem", t: "Prevent recurrence", b: "Review incident clusters across providers, open a simulated problem record and inspect the verification criteria for corrective actions." },
  { r: "monitoring", t: "Classify and escalate", b: "Use the priority calculator to see how service impact, urgency and immediate safety exposure determine who responds and when." },
  { r: "copilot", t: "Prepare a briefing", b: "Ask for a supplier recovery summary, a release risk review or a leadership report grounded in the cockpit data." },
  { r: "model", t: "Decision rights and controls", b: "Review the service architecture, who can authorise decisions, and the evidence required for security, safety, risk and records controls." },
];

const nav = document.getElementById("nav");
nav.innerHTML = Object.entries(ROUTES).map(([k, r]) => `<a href="#${k}" data-r="${k}">${r.label}</a>`).join("");
const main = document.getElementById("view");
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
    stopCharts = watchCharts(main);
    currentRoute = key;
    nav.querySelectorAll("a").forEach(a => a.setAttribute("aria-current", a.dataset.r === key ? "page" : "false"));
    const selected = nav.querySelector('[aria-current="page"]');
    nav.scrollLeft += selected.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - selected.offsetWidth) / 2;
    document.title = `${route.label} · Citywide Service Governance Cockpit`;
  }
  const target = section && document.getElementById(section);
  if (target && main.contains(target)) {
    target.tabIndex = -1;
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
  tourEl.hidden = !step;
  tourBtn.setAttribute("aria-expanded", String(Boolean(step)));
  if (!step) {
    url.searchParams.delete("tour");
    history.replaceState(history.state, "", url);
    return;
  }
  if (!url.searchParams.has("tour")) url.searchParams.set("tour", "");
  url.hash = step.r;
  history.replaceState(history.state, "", url);
  tourEl.querySelector(".tstep").textContent = `Tour ${i + 1} of ${TOUR.length}`;
  tourEl.querySelector(".ttitle").textContent = step.t;
  tourEl.querySelector(".tbody").textContent = step.b;
  tourEl.querySelector("[data-t=prev]").disabled = i === 0;
  tourEl.querySelector("[data-t=next]").textContent = i === TOUR.length - 1 ? "Finish" : "Next →";
  render();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => {
  if (tourIdx >= 0) goTour(-1);
  render({ focus: true });
});
document.addEventListener("click", e => {
  const link = e.target.closest('a[href^="#"]');
  if (!e.defaultPrevented && link && tourIdx >= 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) goTour(-1);
});
document.querySelector(".skip").addEventListener("click", e => {
  e.preventDefault();
  main.focus();
});
tourBtn.setAttribute("aria-controls", "tour");
tourBtn.setAttribute("aria-expanded", "false");
tourBtn.addEventListener("click", () => {
  goTour(0);
  tourEl.querySelector("[data-t=next]").focus({ preventScroll: true });
});
function endTour() {
  goTour(-1);
  tourBtn.focus({ preventScroll: true });
}
tourEl.querySelector("[data-t=next]").addEventListener("click", () => tourIdx === TOUR.length - 1 ? endTour() : goTour(tourIdx + 1));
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
  badge.textContent = aiState.live === null ? "AI · checking" : aiState.live ? "AI · connected" : "AI · offline samples";
  badge.title = aiState.live ? "The AI proxy is reachable. Drafts are generated on request." : "Pre-generated samples are available.";
};
document.addEventListener("ai-state", paintBadge);
paintBadge();
probe();

if (new URLSearchParams(location.search).has("tour")) {
  goTour(Math.max(0, TOUR.findIndex(step => step.r === routeFromHash().key)));
} else render();
