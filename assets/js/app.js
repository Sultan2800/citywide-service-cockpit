import * as V from "./views.js";
import { probe, aiState } from "./ai.js";
import { hideTip } from "./charts.js";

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
  { r: "overview", t: "Business first", b: "Leadership sees service outcomes by vertical, six KPIs against target, and the four decisions that need an owner today. The morning brief is drafted by AI from this data." },
  { r: "performance", t: "The watermelon", b: "Guest Entry has a 96.8% supplier SLA and a guest experience score of 58. The heatmap shows why: tickets bounce between Delta and Alpha. Contracts are green and the outcome is red." },
  { r: "incident", t: "Take command", b: "Step through a hypothetical P1 at peak and make the two command calls yourself. Dependencies, roles, the decision log and the five-part executive update move together." },
  { r: "change", t: "Change risk with reasons", b: "A firmware change is scheduled into Saturday-evening peak. AI scores it 86/100 and shows why: history, collision, untested backout. The change authority decides." },
  { r: "problem", t: "Fix it once", b: "AI clusters similar incidents across MSPs into fault families, some before any problem record exists. CAPAs close only on evidence." },
  { r: "monitoring", t: "Where the role sits", b: "The command centre detects and correlates. This role classifies by business impact, escalates on criteria and commands the response." },
  { r: "copilot", t: "Ask the cockpit", b: "A grounded assistant for the 30 seconds before a leadership meeting. Try a suggested question." },
  { r: "model", t: "How it gets built", b: "Reference architecture on ServiceNow and Performance Analytics, the governance cadence, the first 90 days and the fit with my experience." },
];

const nav = document.getElementById("nav");
nav.innerHTML = Object.entries(ROUTES).map(([k, r]) => `<a href="#${k}" data-r="${k}">${r.label}</a>`).join("");
const main = document.getElementById("view");
let cleanup = null;

function render() {
  const key = (location.hash || "#overview").slice(1).split("?")[0];
  const route = ROUTES[key] || ROUTES.overview;
  if (typeof cleanup === "function") cleanup();
  hideTip();
  const v = route.view();
  main.innerHTML = v.html;
  cleanup = v.mount(main) || null;
  nav.querySelectorAll("a").forEach(a => a.setAttribute("aria-current", a.dataset.r === (ROUTES[key] ? key : "overview") ? "page" : "false"));
  nav.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  document.title = `${route.label} · Service Governance Cockpit`;
  syncTour(key);
}
let resizeT; window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(() => { const y = scrollY; render(); scrollTo(0, y); }, 250); });
window.addEventListener("hashchange", () => { render(); window.scrollTo({ top: 0 }); });

// ---- Guided tour ----
const tourEl = document.getElementById("tour");
let tourIdx = -1;
function syncTour(key) {
  if (tourIdx < 0) return;
  const s = TOUR[tourIdx];
  tourEl.hidden = false;
  tourEl.querySelector(".tstep").textContent = `${tourIdx + 1} / ${TOUR.length}`;
  tourEl.querySelector(".ttitle").textContent = s.t;
  tourEl.querySelector(".tbody").textContent = s.b;
  tourEl.querySelector("[data-t=prev]").disabled = tourIdx === 0;
  tourEl.querySelector("[data-t=next]").textContent = tourIdx === TOUR.length - 1 ? "Finish" : "Next →";
  if (key !== s.r) location.hash = s.r;
}
function goTour(i) { tourIdx = i; if (i < 0 || i >= TOUR.length) { tourIdx = -1; tourEl.hidden = true; return; } location.hash === "#" + TOUR[i].r ? syncTour(TOUR[i].r) : (location.hash = TOUR[i].r); }
document.getElementById("tourBtn").addEventListener("click", () => goTour(0));
tourEl.querySelector("[data-t=next]").addEventListener("click", () => goTour(tourIdx + 1));
tourEl.querySelector("[data-t=prev]").addEventListener("click", () => goTour(tourIdx - 1));
tourEl.querySelector("[data-t=close]").addEventListener("click", () => goTour(-1));

// ---- AI status badge ----
const badge = document.getElementById("aiBadge");
const paintBadge = () => {
  badge.className = "badge " + (aiState.live ? "live" : "off");
  badge.textContent = aiState.live ? "AI · live" : "AI · offline samples";
  badge.title = aiState.live ? "Live AI via secured proxy (OpenAI model)" : "Live AI not connected; AI panels show pre-generated samples";
};
document.addEventListener("ai-state", paintBadge);
paintBadge();
probe();

render();
if (new URLSearchParams(location.search).has("tour")) goTour(0);
