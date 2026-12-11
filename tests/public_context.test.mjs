import test from "node:test";
import assert from "node:assert/strict";
import { CITY_CONTEXT } from "../assets/js/data.js";
import { model, monitoring } from "../assets/js/views.js";

test("dated public context is limited to the verified facts and official pages", () => {
  const facts = CITY_CONTEXT.map(domain => domain.public).join("\n");
  for (const expected of [
    "Now Open: Six Flags Qiddiya City and Aquarabia",
    "Now Open: National Golf Club",
    "Now Open: PlayMaker Studios",
    "Future destination: Speed Park Track",
    "Future destination: Gaming & Esports District",
    "Intelligent Command Centre with Deloitte",
    "Google Transit partnership",
    "Park and Ride connecting parking to Six Flags Qiddiya City and Aquarabia",
    "Real-time transit data is rolling out progressively",
  ]) assert.ok(facts.includes(expected), expected);
  assert.ok(CITY_CONTEXT.every(domain => domain.public.includes("11 Dec 2026")));
  assert.doesNotMatch(facts, /Google Cloud|Gaming district\b/);

  const html = model().html;
  const links = [...html.matchAll(/href="(https:\/\/[^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(links, [
    "https://qiddiya.com/projects/qiddiya-city/",
    "https://qiddiya.com/about/",
    "https://qiddiya.com/media-centre/media-centre-listing/qiddiya-investment-company-unveils-intelligent-command-centre/",
    "https://qiddiya.com/media-centre/media-centre-listing/qc-partners-with-google-transit/",
  ]);
  assert.match(html, /Official Qiddiya pages reviewed 11 December 2026/);
  assert.match(html, /wider QIC group, including SEVEN, is outside this simulated operating remit/);
  assert.match(html, /No live operational, transit, ticketing or venue links are claimed/);
  assert.doesNotMatch(html, /Google Cloud|PIF giga-project|PeopleCert/);
});

test("ownership, reference architecture, service trace and control proposals stay distinct", () => {
  const handoff = monitoring().html;
  assert.match(handoff, /After an ICC signal, the Service Operations Manager takes ownership/);
  assert.match(handoff, /map to the business service, confirm impact and urgency/);

  const html = model().html;
  assert.match(html, /ServiceNow ITSM, CMDB and Performance Analytics are a proposed reference architecture only/);
  assert.match(html, /No production instance or integration is connected to this cockpit/);
  for (const expected of [
    "Guest Entry & Access · Tier 1, Theme Parks",
    "OT Access Gateways (East)",
    "MSP Delta: OT gateways · MSP Alpha: network · MSP Gamma: applications",
    "Theme Parks service owner owns the outcome",
    "Leadership measure and recovery evidence",
    "Critical service availability target ≥ 99.90%",
    "Venue Ops accepted 50 consecutive scans",
    "Proposed governance controls for validation",
    "not asserted QIC policy or production controls",
  ]) assert.ok(html.includes(expected), expected);
});
