// Minimal SVG chart helpers. Thin marks, hairline grid, hover + keyboard tooltips, table twins.
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
const tip = () => document.getElementById("tip");
const redraw = new WeakMap();

function responsiveChart(draw) {
  return (host, options) => {
    const update = () => draw(host, options);
    redraw.set(host, update);
    update();
  };
}

export function watchCharts(root) {
  const widths = new WeakMap();
  const observer = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      const width = Math.round(contentRect.width);
      if (width && width !== widths.get(target)) {
        widths.set(target, width);
        if (!target.contains(document.activeElement)) redraw.get(target)?.();
      }
    }
  });
  root.querySelectorAll(".viz").forEach(host => {
    widths.set(host, host.clientWidth);
    observer.observe(host);
  });
  return () => observer.disconnect();
}
export function showTip(html, x, y) {
  const t = tip(); t.innerHTML = html; t.style.opacity = "1";
  const r = t.getBoundingClientRect();
  let left = x + 14, top = y + 14;
  if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
  if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
  t.style.left = Math.max(8, left) + "px"; t.style.top = Math.max(8, top) + "px";
}
export function hideTip() { tip().style.opacity = "0"; }
const focusTip = (node, html) => {
  node.setAttribute("tabindex", "0");
  const label = document.createElement("div");
  label.innerHTML = html.replaceAll("<br>", ", ");
  node.setAttribute("aria-label", label.textContent);
  node.addEventListener("focus", () => { const b = node.getBoundingClientRect(); showTip(html, b.right, b.top); });
  node.addEventListener("blur", hideTip);
};

function frame(host, height, pad) {
  host.innerHTML = "";
  const w = Math.max(host.clientWidth || 320, 260);
  const svg = el("svg", { viewBox: `0 0 ${w} ${height}`, width: "100%", height, role: "img" }, host);
  return { svg, w, h: height, x0: pad.l, x1: w - pad.r, y0: pad.t, y1: height - pad.b };
}

function yGrid(svg, f, min, max, ticks, fmt) {
  for (let i = 0; i <= ticks; i++) {
    const v = min + (max - min) * i / ticks;
    const y = f.y1 - (v - min) / (max - min) * (f.y1 - f.y0);
    el("line", { x1: f.x0, x2: f.x1, y1: y, y2: y, class: i === 0 ? "axis" : "grid" }, svg);
    const t = el("text", { x: f.x0 - 6, y: y + 4, class: "tick", "text-anchor": "end" }, svg);
    t.textContent = fmt(v);
  }
}

// Sparkline (no axes). Used inside stat tiles.
export function sparkline(host, values, { color = "var(--s1)", height = 34 } = {}) {
  host.innerHTML = "";
  const w = 120, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const svg = el("svg", { viewBox: `0 0 ${w} ${height}`, width: "100%", height, "aria-hidden": "true", preserveAspectRatio: "none" }, host);
  const pts = values.map((v, i) => [2 + i * (w - 4) / (values.length - 1), height - 4 - (v - min) / span * (height - 8)]);
  el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }, svg);
  const [lx, ly] = pts[pts.length - 1];
  el("circle", { cx: lx, cy: ly, r: 3, fill: color }, svg);
}

// Line chart with crosshair tooltip and optional target reference line.
export const lineChart = responsiveChart(function drawLine(host, { labels, values, min, max, ticks = 4, fmt = v => v, target, targetLabel, height = 220, name = "Value", color = "var(--s1)" }) {
  const f = frame(host, height, { l: 44, r: 16, t: 14, b: 28 });
  const { svg } = f;
  yGrid(svg, f, min, max, ticks, fmt);
  const xs = i => f.x0 + i * (f.x1 - f.x0) / (labels.length - 1);
  const ys = v => f.y1 - (v - min) / (max - min) * (f.y1 - f.y0);
  const labelEvery = f.w < 420 ? 3 : 2;
  labels.forEach((l, i) => { if ((labels.length - 1 - i) % labelEvery === 0) { const t = el("text", { x: xs(i), y: f.y1 + 18, class: "tick", "text-anchor": "middle" }, svg); t.textContent = l; } });
  if (target != null) {
    el("line", { x1: f.x0, x2: f.x1, y1: ys(target), y2: ys(target), class: "ref" }, svg);
    const t = el("text", { x: f.x1, y: ys(target) - 6, class: "reflabel", "text-anchor": "end" }, svg); t.textContent = targetLabel || `Target ${fmt(target)}`;
  }
  const pts = values.map((v, i) => [xs(i), ys(v)]);
  el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
  const last = pts[pts.length - 1];
  el("circle", { cx: last[0], cy: last[1], r: 4, fill: color, stroke: "var(--surface)", "stroke-width": 2 }, svg);
  const lt = el("text", { x: last[0] - 8, y: last[1] - 10, class: "dlabel", "text-anchor": "end" }, svg); lt.textContent = fmt(values[values.length - 1]);
  // crosshair
  const cross = el("line", { y1: f.y0, y2: f.y1, class: "cross", opacity: 0 }, svg);
  const dot = el("circle", { r: 5, fill: color, stroke: "var(--surface)", "stroke-width": 2, opacity: 0 }, svg);
  const hit = el("rect", { x: f.x0, y: f.y0, width: f.x1 - f.x0, height: f.y1 - f.y0, fill: "transparent" }, svg);
  const move = e => {
    const r = svg.getBoundingClientRect(); const sx = (e.clientX - r.left) * (f.w / r.width);
    const i = Math.max(0, Math.min(labels.length - 1, Math.round((sx - f.x0) / ((f.x1 - f.x0) / (labels.length - 1)))));
    cross.setAttribute("x1", xs(i)); cross.setAttribute("x2", xs(i)); cross.setAttribute("opacity", 1);
    dot.setAttribute("cx", xs(i)); dot.setAttribute("cy", ys(values[i])); dot.setAttribute("opacity", 1);
    showTip(`<b>Week of ${labels[i]}</b><br>${name}: <b>${fmt(values[i])}</b>${target != null ? `<br><span class="muted">Target ${fmt(target)}</span>` : ""}`, e.clientX, e.clientY);
  };
  hit.addEventListener("mousemove", move);
  hit.addEventListener("mouseleave", () => { cross.setAttribute("opacity", 0); dot.setAttribute("opacity", 0); hideTip(); });
});

// Vertical bars (single series).
export const barChart = responsiveChart(function drawBars(host, { labels, values, max, ticks = 4, fmt = v => v, height = 200, name = "Value", color = "var(--s1)", labelEvery = 2 }) {
  const f = frame(host, height, { l: 36, r: 12, t: 14, b: 28 });
  const { svg } = f;
  yGrid(svg, f, 0, max, ticks, fmt);
  const n = values.length, slot = (f.x1 - f.x0) / n, bw = Math.max(6, Math.min(28, slot - 6));
  values.forEach((v, i) => {
    const x = f.x0 + i * slot + (slot - bw) / 2, y = f.y1 - v / max * (f.y1 - f.y0), h = f.y1 - y;
    const g = el("g", { class: "mark" }, svg);
    if (h > 0) el("path", { d: roundTop(x, y, bw, h, Math.min(4, bw / 2)), fill: color }, g);
    el("rect", { x: f.x0 + i * slot, y: f.y0, width: slot, height: f.y1 - f.y0, fill: "transparent" }, g);
    const html = `<b>${labels[i]}</b><br>${name}: <b>${fmt(v)}</b>`;
    g.addEventListener("mousemove", e => showTip(html, e.clientX, e.clientY));
    g.addEventListener("mouseleave", hideTip); focusTip(g, html);
    if ((n - 1 - i) % (f.w < 420 ? Math.max(3, labelEvery) : labelEvery) === 0) { const t = el("text", { x: x + bw / 2, y: f.y1 + 18, class: "tick", "text-anchor": "middle" }, svg); t.textContent = labels[i]; }
  });
  const li = n - 1, lx = f.x0 + li * slot + slot / 2, ly = f.y1 - values[li] / max * (f.y1 - f.y0);
  const t = el("text", { x: lx, y: ly - 6, class: "dlabel", "text-anchor": "middle" }, svg); t.textContent = fmt(values[li]);
});
function roundTop(x, y, w, h, r) {
  r = Math.min(r, h);
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
}

// Horizontal bars (ordinal ramp allowed), with value labels outside the bar end.
export const hBars = responsiveChart(function drawHorizontalBars(host, { rows, fmt = v => v, colors, height, scale = "linear", name = "Value" }) {
  const rowH = 34; height = height || rows.length * rowH + 12;
  const f = frame(host, height, { l: 126, r: 64, t: 6, b: 6 });
  const { svg } = f;
  const vals = rows.map(r => r.n);
  const tr = scale === "log" ? v => Math.log10(Math.max(1, v)) : v => v;
  const max = Math.max(...vals.map(tr));
  el("line", { x1: f.x0, x2: f.x0, y1: f.y0, y2: f.y1, class: "axis" }, svg);
  rows.forEach((r, i) => {
    const y = f.y0 + i * rowH + 6, bh = rowH - 12, w = r.n === 0 ? 0 : Math.max(3, tr(r.n) / max * (f.x1 - f.x0));
    const g = el("g", { class: "mark" }, svg);
    if (w > 0) el("path", { d: roundRight(f.x0, y, w, bh, 4), fill: colors ? colors[i] : "var(--s1)" }, g);
    el("rect", { x: 0, y: y - 4, width: f.w, height: rowH, fill: "transparent" }, g);
    const lab = el("text", { x: f.x0 - 8, y: y + bh / 2 + 4, class: "ylab", "text-anchor": "end" }, svg); lab.textContent = r.label;
    const val = el("text", { x: f.x0 + w + 6, y: y + bh / 2 + 4, class: "dlabel" }, svg); val.textContent = fmt(r.n);
    const html = `<b>${r.label}</b><br>${name}: <b>${fmt(r.n)}</b>${r.note ? `<br><span class="muted">${r.note}</span>` : ""}`;
    g.addEventListener("mousemove", e => showTip(html, e.clientX, e.clientY));
    g.addEventListener("mouseleave", hideTip); focusTip(g, html);
  });
});
function roundRight(x, y, w, h, r) {
  r = Math.min(r, w, h / 2);
  return `M${x},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} L${x},${y + h} Z`;
}

// Watermelon quadrant: x = supplier SLA %, y = experience index. Shaded "green SLA, red experience" zone.
export const watermelon = responsiveChart(function drawScatter(host, { points, xMin = 90, xMax = 100, yMin = 50, yMax = 95, xT = 95, yT = 65 }) {
  const f = frame(host, 300, { l: 58, r: 20, t: 16, b: 40 });
  const { svg } = f;
  const xs = v => f.x0 + (v - xMin) / (xMax - xMin) * (f.x1 - f.x0);
  const ys = v => f.y1 - (v - yMin) / (yMax - yMin) * (f.y1 - f.y0);
  el("rect", { x: xs(xT), y: ys(yT), width: f.x1 - xs(xT), height: f.y1 - ys(yT), class: "zone" }, svg);
  const zl = el("text", { x: f.x1 - 6, y: f.y1 - 8, class: "zonelabel", "text-anchor": "end" }, svg); zl.textContent = f.w < 460 ? "Watermelon zone" : "Watermelon zone: SLA green, experience red";
  for (let v = yMin; v <= yMax; v += 15) {
    el("line", { x1: f.x0, x2: f.x1, y1: ys(v), y2: ys(v), class: v === yMin ? "axis" : "grid" }, svg);
    const t = el("text", { x: f.x0 - 6, y: ys(v) + 4, class: "tick", "text-anchor": "end" }, svg); t.textContent = v;
  }
  for (let v = xMin; v <= xMax; v += 2) {
    const t = el("text", { x: xs(v), y: f.y1 + 16, class: "tick", "text-anchor": "middle" }, svg); t.textContent = v + "%";
  }
  el("line", { x1: xs(xT), x2: xs(xT), y1: f.y0, y2: f.y1, class: "ref" }, svg);
  el("line", { x1: f.x0, x2: f.x1, y1: ys(yT), y2: ys(yT), class: "ref" }, svg);
  const ax = el("text", { x: (f.x0 + f.x1) / 2, y: f.h - 4, class: "axtitle", "text-anchor": "middle" }, svg); ax.textContent = "Supplier SLA attainment (weighted)";
  const ay = el("text", { x: 14, y: (f.y0 + f.y1) / 2, class: "axtitle", "text-anchor": "middle", transform: `rotate(-90 14 ${(f.y0 + f.y1) / 2})` }, svg); ay.textContent = "Experience index (XLA)";
  points.forEach(p => {
    const melon = p.sla >= xT && p.xla < yT;
    const g = el("g", { class: "mark" }, svg);
    el("circle", { cx: xs(p.sla), cy: ys(p.xla), r: 14, fill: "transparent" }, g);
    el("circle", { cx: xs(p.sla), cy: ys(p.xla), r: melon ? 7 : 5, fill: melon ? "var(--critical)" : "var(--s1)", stroke: "var(--surface)", "stroke-width": 2 }, g);
    if (f.w >= 460) {
      const t = el("text", { x: xs(p.sla) + p.dx, y: ys(p.xla) + p.dy, class: melon ? "dlabel strong" : "dlabel", "text-anchor": p.anchor }, svg); t.textContent = p.service;
    } else if (melon) { // narrow screens: keep names on the services that matter, placed left of the point
      const t = el("text", { x: xs(p.sla) - 10, y: ys(p.xla) + 4, class: "dlabel strong", "text-anchor": "end" }, svg); t.textContent = p.service;
    }
    const html = `<b>${p.service}</b><br>Supplier SLA: <b>${p.sla}%</b><br>Experience index: <b>${p.xla}</b>${melon ? "<br><span class='crit'>▲ Watermelon: green contract, red outcome</span>" : ""}`;
    g.addEventListener("mousemove", e => showTip(html, e.clientX, e.clientY));
    g.addEventListener("mouseleave", hideTip); focusTip(g, html);
  });
});

// Handoff heatmap (sequential single hue; low values recede into the dark surface).
export function heatmap(host, { order, short, m }) {
  const n = order.length, cell = 44, lab = 70;
  host.innerHTML = "";
  const w = lab + n * (cell + 2), h = 26 + n * (cell + 2);
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, width: "100%", style: `max-width:${w + 40}px`, role: "img" }, host);
  const max = Math.max(...m.flat());
  const ramp = ["#17202c", "#163156", "#1757ac", "#2370cd", "#338ced", "#6aabf1", "#9dc8f7"];
  order.forEach((id, j) => { const t = el("text", { x: lab + j * (cell + 2) + cell / 2, y: 16, class: "tick", "text-anchor": "middle" }, svg); t.textContent = short[id]; });
  order.forEach((from, i) => {
    const t = el("text", { x: lab - 8, y: 26 + i * (cell + 2) + cell / 2 + 4, class: "ylab", "text-anchor": "end" }, svg); t.textContent = short[from];
    order.forEach((to, j) => {
      const v = m[i][j], x = lab + j * (cell + 2), y = 26 + i * (cell + 2);
      const g = el("g", { class: "mark" }, svg);
      if (i === j) { el("rect", { x, y, width: cell, height: cell, rx: 4, fill: "#111215" }, g); return; }
      const k = Math.min(ramp.length - 1, Math.round(v / max * (ramp.length - 1)));
      el("rect", { x, y, width: cell, height: cell, rx: 4, fill: ramp[k] }, g);
      if (v >= 15) { const tv = el("text", { x: x + cell / 2, y: y + cell / 2 + 4, "text-anchor": "middle", class: k >= 5 ? "cellink dark" : "cellink" }, g); tv.textContent = v; }
      const html = `<b>${short[from]} → ${short[to]}</b><br>Reassignments (30 d): <b>${v}</b>`;
      g.addEventListener("mousemove", e => showTip(html, e.clientX, e.clientY));
      g.addEventListener("mouseleave", hideTip); focusTip(g, html);
    });
  });
}

// Table twin for any chart card. Tables with 3+ columns stack into labelled cards on phones;
// explicit roles keep table semantics when CSS changes their display.
const attr = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function tableHTML(cols, rows, { stack = cols.length >= 3 } = {}) {
  return `<div class="tblscroll"><table class="tbl${stack ? " stack" : ""}" role="table"><thead><tr role="row">${cols.map(c => `<th scope="col" role="columnheader">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr role="row">${r.map((c, i) => i === 0 ? `<th scope="row" role="rowheader">${c}</th>` : `<td role="cell" data-label="${attr(cols[i])}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
