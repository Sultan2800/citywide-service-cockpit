// Synthetic, illustrative data. Not Qiddiya data.
// One connected story runs through every module:
//   a recurring OT access-gateway fault (PRB-0142) -> a peak-hour P1 at guest entry ->
//   a risky firmware change scheduled into Saturday-evening peak -> an MSP that is SLA-green but experience-red.

export const WEEKS = ["21 Sep", "28 Sep", "05 Oct", "12 Oct", "19 Oct", "26 Oct", "02 Nov", "09 Nov", "16 Nov", "23 Nov", "30 Nov", "07 Dec"];
export const SNAPSHOT_DATE = "2026-12-11";

export const KPIS = [
  { id: "avail", label: "Critical service availability", value: 99.93, unit: "%", target: "≥ 99.90%", good: true, dir: "up",
    trend: [99.95, 99.97, 99.91, 99.96, 99.94, 99.89, 99.96, 99.97, 99.92, 99.95, 99.90, 99.93], note: "Tier-1 business services, operating hours only" },
  { id: "sla", label: "SLA attainment (all MSPs)", value: 94.1, unit: "%", target: "≥ 95%", good: false, dir: "up",
    trend: [96.2, 95.8, 95.9, 95.1, 94.7, 95.3, 94.2, 93.8, 94.5, 93.6, 94.0, 94.1], note: "Below target 6 of the last 7 weeks" },
  { id: "xla", label: "Experience index (XLA)", value: 71, unit: "/100", target: "≥ 75", good: false, dir: "up",
    trend: [76, 75, 77, 74, 73, 72, 70, 69, 71, 68, 70, 71], note: "Guest and staff pulse, weighted by service tier" },
  { id: "mttr", label: "P1 restore time (median)", value: 84, unit: " min", target: "≤ 120 min", good: true, dir: "down",
    trend: [132, 118, 121, 104, 97, 110, 92, 88, 95, 81, 90, 84], note: "Median of 3 P1s this month" },
  { id: "chg", label: "Change success rate", value: 95.9, unit: "%", target: "≥ 97%", good: false, dir: "up",
    trend: [97.8, 98.1, 97.4, 97.9, 97.2, 96.8, 97.1, 96.4, 96.0, 96.6, 95.5, 95.9], note: "Change-induced incidents rising since late Oct" },
  { id: "repeat", label: "Repeat incidents (week)", value: 11, unit: "", target: "Falling trend", good: false, dir: "down",
    trend: [6, 5, 7, 6, 8, 7, 9, 8, 10, 9, 12, 11], note: "64% trace to 2 fault families" },
];

export const VERTICALS = [
  { name: "Theme Parks", services: [
    { name: "Guest Entry & Access", status: "serious" }, { name: "Cashless Payments & POS", status: "warning" },
    { name: "Ride Ops Systems Interface (OT)", status: "good" }, { name: "Guest App & Wayfinding", status: "good" } ] },
  { name: "Water Park", services: [
    { name: "Guest Entry & Access", status: "good" }, { name: "Cashless Payments & POS", status: "good" },
    { name: "Water Quality Telemetry (OT)", status: "good" }, { name: "Locker & Wristband Systems", status: "warning" } ] },
  { name: "Sports & Golf", services: [
    { name: "Event Ticketing Platform", status: "warning" }, { name: "Venue Wi-Fi & Broadcast Links", status: "good" },
    { name: "Member & Booking Systems", status: "good" } ] },
  { name: "Gaming & Culture", services: [
    { name: "Esports Venue Connectivity", status: "good" }, { name: "Production & Event Access", status: "warning" } ] },
  { name: "Districts & Hospitality", services: [
    { name: "District Connectivity", status: "good" }, { name: "Hotel & Tenant Onboarding", status: "good" } ] },
  { name: "Smart City & Public Safety", services: [
    { name: "CCTV & Video Management", status: "good" }, { name: "Parking & Mobility", status: "good" },
    { name: "Building Management (BMS)", status: "warning" }, { name: "Emergency Comms", status: "good" } ] },
  { name: "Corporate IT", services: [
    { name: "ERP & Finance", status: "good" }, { name: "Email & Collaboration", status: "good" },
    { name: "Identity & SSO", status: "good" } ] },
  { name: "Shared ICT & Network", services: [
    { name: "Core Network & WAN", status: "good" }, { name: "Guest Wi-Fi", status: "serious" },
    { name: "Data Centre & Cloud", status: "good" }, { name: "Service Desk", status: "warning" } ] },
];

export const CITY_CONTEXT = [
  { domain: "Entertainment", public: "Official city page reviewed 11 Dec 2026 · Now Open: Six Flags Qiddiya City and Aquarabia.", example: "Guest entry, payments and venue OT. Venue Ops owns safe fallback when digital validation fails." },
  { domain: "Sport & motorsport", public: "Official city page reviewed 11 Dec 2026 · Now Open: National Golf Club. Future destination: Speed Park Track.", example: "Ticketing and venue connectivity. Align change windows with event calendars and venue readiness." },
  { domain: "Gaming & culture", public: "Official city page reviewed 11 Dec 2026 · Now Open: PlayMaker Studios. Future destination: Gaming & Esports District.", example: "Arena connectivity and production access. Give event-impacting failures named cross-provider owners." },
  { domain: "Mobility & districts", public: "Official QIC announcement reviewed 11 Dec 2026 · QIC announced a Google Transit partnership, with Park and Ride connecting parking to Six Flags Qiddiya City and Aquarabia. Real-time transit data is rolling out progressively; no live feed is used here.", example: "Arrival information and tenant service requests. Route stale transit data to Mobility Ops and coordinate desk handoffs." },
  { domain: "Shared digital operations", public: "Official QIC announcement reviewed 11 Dec 2026 · QIC announced its Intelligent Command Centre with Deloitte.", example: "Map ICT and OT dependencies to services in the proposed CMDB. Escalate correlated alerts by business impact." },
];

export const SERVICE_LEVELS = [
  ["Supplier SLA ≥ 95%", "Eligible, completed SLA records met ÷ eligible, completed SLA records. Use the agreed task schedule and approved pause reasons. Exclude cancelled and duplicate instances.", "Service Performance Lead · ServiceNow Task SLA by vertical, provider and priority"],
  ["Handoff OLA ≥ 92%", "Accepted handoffs within the agreed OLA ÷ eligible handoffs. For Tier-1 Alpha/Delta handoffs, use a 30 elapsed-minute clock from assignment to acceptance.", "Resolver leads · assignment and acceptance history"],
  ["Request fulfilment ≥ 95%", "Requests fulfilled by their catalog due time ÷ eligible fulfilled requests in the window. Use Riyadh business hours for routine requests. Track open overdue work separately.", "Citywide Service Desk · request item and SLA records by catalog item"],
  ["Tier-1 availability ≥ 99.90%", "Available service minutes ÷ scheduled service minutes. Remove only exclusions agreed with the business owner and report the excluded time.", "Vertical service owner · end-to-end probes and approved service calendar"],
];

export const DESK = {
  fulfilled: 184, met: 171, open: 36, overdue: 7, target: 95,
  queues: [
    ["Fulfil a catalog request", "RITM-55104 · 24 POS terminals for a new F&B outlet", "Gamma fulfils; Delta accepts the network task", "8 business-hour fulfilment target · 6h 10m left. Desk escalates when the dependent task misses its OLA."],
    ["Restore an interrupted service", "INC-88213 · Guest Wi-Fi roaming, Zone C", "Alpha owns restoration and coordinates the Delta handoff", "P2 · 1h 40m to SLA. Desk keeps one resolver owner and tracks recurring faults in Problem management."],
    ["Escalate critical impact", "INC-88302 · Guest entry at peak", "Incident Commander owns the bridge; Desk links child tickets", "P1 · escalate immediately on service impact. Use one status message for guests and field teams."],
  ],
};

export const CONTROL_EVIDENCE = [
  ["Information security", "SOC + change authority", "Change record links access review, separation of duties and approved exceptions. Incident drafts use redacted evidence."],
  ["Health & safety", "Venue Ops + HSE lead", "Record crowd or OT safety exposure, approved contingency and venue acceptance. Escalate through the venue's safety procedure."],
  ["Operational risk", "City service owner", "Log accountable acceptance, expiry and mitigating controls. Escalate overdue or out-of-tolerance risks to city leadership."],
  ["Records management", "ITSM process owner + records lead", "Retain approvals, timestamps, executive updates, PIR and CAPA verification under the applicable access and retention policy."],
];

export const DECISIONS = [
  { id: "D1", title: "Defer CHG-24817 (gateway firmware) out of Saturday evening peak", why: "Sample risk score 86/100. The change touches a CI behind 14 repeat incidents, lacks a tested backout and conflicts with CHG-24822.", owner: "Change Authority", due: "11 Dec · 16:00 AST", link: "#change/chg-detail", severity: "critical" },
  { id: "D2", title: "Place MSP Delta (Smart Systems & OT) on a formal service recovery plan", why: "SLA 95.8% meets target. OLA 84.1%, 2.6 reassignments per resolved incident and guest-entry XLA 58 warrant review.", owner: "Vertical Owner + Procurement", due: "This week", link: "#performance/c-msp", severity: "serious" },
  { id: "D3", title: "Fund a guest-entry OT dependency mapping sprint", why: "61% of critical services are mapped end to end against the 100% Tier-1 target. Guest entry depends on OT access gateways, so mapping that path is the proposed first priority.", owner: "Head of City Ops", due: "Next steering", link: "#monitoring/c-mapping", severity: "warning" },
  { id: "D4", title: "Promote 'Wi-Fi roaming drops, Zone C' to a problem record", why: "The sample cluster groups 11 incidents across 3 weeks. A problem owner is needed.", owner: "Problem Manager", due: "12 Dec", link: "#problem/c-clusters", severity: "warning" },
];

export const MSPS = [
  { id: "alpha", name: "Alpha Network Services", scope: "Core, WAN, Wi-Fi, firewalls", sla: 96.4, ola: 91.2, breaches: 6, pingpong: 1.9, mttr: 3.1, xla: 74, trend: [97.1, 96.8, 97.0, 96.2, 96.5, 96.0, 96.9, 95.8, 96.6, 96.1, 96.0, 96.4] },
  { id: "beta", name: "Beta Cloud & Data Centre", scope: "Compute, storage, cloud, backup", sla: 98.1, ola: 95.6, breaches: 2, pingpong: 1.2, mttr: 2.4, xla: 80, trend: [97.9, 98.2, 98.0, 98.4, 97.8, 98.1, 98.3, 97.9, 98.0, 98.2, 98.0, 98.1] },
  { id: "gamma", name: "Gamma Applications", scope: "Ticketing, POS, ERP, guest apps", sla: 93.2, ola: 89.5, breaches: 11, pingpong: 1.7, mttr: 4.6, xla: 66, trend: [95.8, 95.1, 95.4, 94.6, 94.0, 94.8, 93.1, 92.9, 93.8, 92.6, 93.4, 93.2] },
  { id: "delta", name: "Delta Smart Systems", scope: "OT/IoT, access control, BMS", sla: 95.8, ola: 84.1, breaches: 5, pingpong: 2.6, mttr: 5.2, xla: 61, trend: [96.4, 96.0, 96.6, 95.9, 95.2, 96.1, 95.5, 95.0, 96.2, 95.4, 95.7, 95.8] },
  { id: "epsilon", name: "Epsilon Security Ops", scope: "SOC, IAM, vulnerability", sla: 97.5, ola: 94.0, breaches: 3, pingpong: 1.3, mttr: 2.0, xla: 78, trend: [97.0, 97.3, 97.6, 97.2, 97.8, 97.4, 97.1, 97.6, 97.9, 97.3, 97.4, 97.5] },
  { id: "zeta", name: "Zeta Workplace & Desk", scope: "Service desk, end-user, field", sla: 92.7, ola: 93.3, breaches: 14, pingpong: 1.1, mttr: 1.8, xla: 72, trend: [94.9, 94.2, 94.6, 93.8, 93.1, 93.9, 92.4, 92.0, 93.0, 92.2, 92.9, 92.7] },
];

// Supplier SLA (weighted, %) vs end-to-end experience (XLA index 0-100), per business service.
export const WATERMELON = [
  { service: "Guest Entry & Access", sla: 96.8, xla: 58, dx: 8, dy: 4, anchor: "start" },
  { service: "Guest Wi-Fi", sla: 97.2, xla: 63, dx: 8, dy: 14, anchor: "start" },
  { service: "Cashless Payments & POS", sla: 94.1, xla: 66, dx: -8, dy: 4, anchor: "end" },
  { service: "Event Ticketing", sla: 93.1, xla: 70, dx: -8, dy: 4, anchor: "end" },
  { service: "Parking & Mobility", sla: 98.0, xla: 79, dx: 8, dy: 4, anchor: "start" },
  { service: "Building Mgmt (BMS)", sla: 97.6, xla: 74, dx: -8, dy: -6, anchor: "end" },
  { service: "ERP & Email", sla: 95.4, xla: 84, dx: 8, dy: 4, anchor: "start" },
  { service: "CCTV & VMS", sla: 99.1, xla: 88, dx: -8, dy: -8, anchor: "end" },
];

// Cross-provider reassignments in the last 30 days (from -> to).
export const HANDOFFS = {
  order: ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"],
  short: { alpha: "Alpha", beta: "Beta", gamma: "Gamma", delta: "Delta", epsilon: "Epsilon", zeta: "Zeta" },
  m: [
    [0, 9, 8, 38, 6, 4],
    [7, 0, 12, 5, 3, 2],
    [10, 17, 0, 11, 4, 6],
    [41, 6, 15, 0, 3, 2],
    [5, 2, 3, 2, 0, 7],
    [22, 8, 29, 9, 11, 0],
  ],
};

export const BREACH_RISK = [
  { ref: "INC-88213", p: "P2", title: "Guest Wi-Fi roaming drops, Zone C", msp: "Alpha", prob: 0.82, left: "1h 40m", drivers: ["Reassigned 3× (Alpha↔Delta)", "Waiting on OEM", "Similar tickets breached 7 of 9"] },
  { ref: "RITM-55104", p: "Req", title: "Provision 24 POS terminals, new F&B outlet", msp: "Gamma", prob: 0.71, left: "6h 10m", drivers: ["Dependent task open with Delta", "Outlet opens Saturday"] },
  { ref: "INC-88190", p: "P3", title: "BMS chiller sensor feed gap, Block 4", msp: "Delta", prob: 0.64, left: "9h 05m", drivers: ["No CI relationship in CMDB", "Night shift handover pending"] },
  { ref: "INC-88231", p: "P2", title: "Payment gateway latency after 21:00", msp: "Gamma", prob: 0.58, left: "2h 55m", drivers: ["Matches recurring fault family", "Third-party provider in path"] },
  { ref: "INC-88177", p: "P3", title: "Contractor VPN access failing", msp: "Zeta", prob: 0.33, left: "14h 20m", drivers: ["Known error with workaround"] },
];

// ---------- Major incident simulation ----------
export const SIM = {
  title: "P1 · Guest Entry & Access degraded · Theme Park East gates",
  context: "Scenario: Saturday, evening peak. Hypothetical, not a reported incident.",
  nodes: [
    { id: "biz", label: "Guest Entry & Access", kind: "Business service" },
    { id: "app", label: "Access Control App", kind: "Application · Gamma" },
    { id: "api", label: "Ticketing API", kind: "Application · Gamma" },
    { id: "fw", label: "Edge Firewall Cluster", kind: "Network · Alpha" },
    { id: "gw", label: "OT Access Gateways (East)", kind: "OT · Delta" },
    { id: "ts", label: "Turnstiles, 10 lanes", kind: "Field OT · Venue" },
  ],
  stages: [
    { t: 0, clock: "19:42", phase: "Detect", headline: "ICC correlates 212 alerts into one cluster",
      body: "The ICC groups 212 raw alerts into a single cluster: intermittent loss of the East access gateways. The service desk opens an incident and asks Venue Ops to validate lane impact.",
      nodes: { biz: "warning", app: "good", api: "good", fw: "good", gw: "warning", ts: "warning" },
      metrics: { lanes: "10/10", queue: "~300", declared: "-" },
      log: ["19:42 ICC alert cluster AC-5521 raised against OT gateway group East"] },
    { t: 3, clock: "19:45", phase: "Classify", headline: "Impact validated → P1 declared",
      body: "4 of 10 lanes are failing validation and the queue is growing fast at evening peak. This meets the P1 criteria: a Tier-1 service, crowd-safety exposure, and a peak window. Major incident governance is activated. It does not wait for an SLA breach.",
      nodes: { biz: "critical", app: "warning", api: "good", fw: "good", gw: "critical", ts: "serious" },
      metrics: { lanes: "6/10", queue: "~1,100", declared: "3 min" },
      roles: ["Incident Commander"],
      log: ["19:43 Service desk confirms gate supervisor reports of failed scans", "19:45 P1 declared: INC-88302. Incident Commander assigned", "19:45 Executive notification policy triggered (Tier-1 + safety)"] },
    { t: 6, clock: "19:48", phase: "Mobilise", headline: "Bridge open, MSPs mobilised, first executive update out",
      body: "The bridge is open with Delta (OT), Alpha (network) and Gamma (applications). Roles are named: Tech Lead (Delta), Comms Lead, Scribe, and Venue Ops liaison. The first executive update goes out on a 15-minute cadence.",
      nodes: { biz: "critical", app: "warning", api: "good", fw: "warning", gw: "critical", ts: "serious" },
      metrics: { lanes: "6/10", queue: "~1,400", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison"],
      update: "u1",
      log: ["19:46 Bridge opened; Delta, Alpha, Gamma joined in 2 min", "19:48 Executive update #1 sent (next at 20:03)"] },
    { t: 12, clock: "19:54", phase: "Diagnose", headline: "Three hypotheses run in parallel; one ruled out",
      body: "H1: gateway session exhaustion, matching known problem PRB-0142. H2: a firewall session-timeout change made last night (CHG-24790, Alpha). H3: ticketing API latency, ruled out because the API is healthy end to end. The Change history panel flags CHG-24790 as the only change on the path in the last 24 hours.",
      nodes: { biz: "critical", app: "warning", api: "good", fw: "serious", gw: "critical", ts: "serious" },
      metrics: { lanes: "5/10", queue: "~1,700", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)"],
      log: ["19:51 H3 ruled out: Ticketing API p95 180 ms, healthy", "19:54 CHG-24790 (firewall session timeout 3600s → 300s) identified on path"] },
    { t: 18, clock: "20:00", phase: "Decide", headline: "Decision required: contain guest impact now?",
      body: "The queue is approaching the crowd-management threshold, and the fix is not yet confirmed.",
      decision: { id: "contain", question: "Activate the venue-approved manual validation contingency on the 5 failing lanes?",
        options: [
          { key: "A", label: "Activate contingency now", rec: true, result: "Venue Ops approved at 20:01. Handheld scanners deployed and the queue starts falling within 6 minutes. Guest impact is contained while engineering continues." },
          { key: "B", label: "Wait 15 minutes for a fix", rec: false, result: "The queue passes the crowd threshold at 20:09 and Security escalates. The contingency is forced at 20:12 under worse conditions. Lesson: contain first, then fix." } ] },
      nodes: { biz: "critical", app: "warning", api: "good", fw: "serious", gw: "critical", ts: "serious" },
      metrics: { lanes: "5/10", queue: "~1,900", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)"],
      log: ["20:00 Decision point logged: contingency activation"] },
    { t: 25, clock: "20:07", phase: "Contain", headline: "Guest impact contained; second executive update",
      body: "The contingency is active and the queue is falling. Engineering confirms that the gateways drop sessions after 300 s, which matches the change from last night.",
      nodes: { biz: "serious", app: "warning", api: "good", fw: "serious", gw: "serious", ts: "warning" },
      metrics: { lanes: "5/10 + manual", queue: "~900", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)"],
      update: "u2",
      log: ["20:03 Executive update #2 sent", "20:07 Root-cause evidence: gateway session drops at 300 s, matching CHG-24790"] },
    { t: 35, clock: "20:17", phase: "Decide", headline: "Decision required: which recovery path?",
      body: "Two recovery options are on the table. Each has a different risk.",
      decision: { id: "recover", question: "Choose the recovery action.",
        options: [
          { key: "A", label: "Emergency rollback of CHG-24790 (ECAB by phone, tested backout)", rec: true, result: "ECAB approved at 20:19 with a 10-minute backout plan and live monitoring. The policy was reverted at 20:24 and sessions are stable. No lane-wide restart was needed." },
          { key: "B", label: "Restart all East gateways", rec: false, result: "A restart takes all 10 lanes down for about 4 minutes at peak. Sessions recover, then fail again after 5 minutes because the cause is still there. Rollback follows anyway." } ] },
      nodes: { biz: "serious", app: "warning", api: "good", fw: "serious", gw: "serious", ts: "warning" },
      metrics: { lanes: "5/10 + manual", queue: "~600", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)", "Emergency CAB"],
      log: ["20:17 Decision point logged: recovery path"] },
    { t: 36, clock: "20:18", phase: "Update", headline: "City leadership receives the recovery decision",
      body: "Manual validation continues while approval for the emergency rollback is requested. Engineering will verify session stability and Venue Ops will validate ticket scans before normal entry resumes.",
      nodes: { biz: "serious", app: "warning", api: "good", fw: "serious", gw: "serious", ts: "warning" },
      metrics: { lanes: "5/10 + manual", queue: "~600", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)", "Emergency CAB"],
      update: "u3", log: ["20:18 Interim executive update sent; ECAB approval requested"] },
    { t: 48, clock: "20:30", phase: "Restore", headline: "Service restored; end-to-end test with Venue Ops",
      body: "All 10 lanes are validating. The end-to-end test passes for 50 consecutive scans, including annual passes and e-tickets. The contingency is stood down in steps.",
      nodes: { biz: "good", app: "good", api: "good", fw: "good", gw: "good", ts: "good" },
      metrics: { lanes: "10/10", queue: "~150", declared: "3 min" },
      roles: ["Incident Commander", "Tech Lead · Delta", "Comms Lead", "Scribe", "Venue Ops Liaison", "Workstream · Network (Alpha)"],
      update: "u4",
      log: ["20:24 CHG-24790 rolled back (emergency change ECHG-0311)", "20:30 E2E verification passed; Venue Ops accepts restoration"] },
    { t: 60, clock: "20:42", phase: "Learn", headline: "Stand-down. The problem record takes over",
      body: "Time to declare: 3 minutes. Time to contain: 25 minutes. Time to restore: 48 minutes. A PIR is booked within 3 business days. PRB-0142 now has a confirmed contributing cause. CAPAs are raised for a change-gate rule (OT session dependencies), a gateway firmware fix and a CMDB relationship gap.",
      nodes: { biz: "good", app: "good", api: "good", fw: "good", gw: "good", ts: "good" },
      metrics: { lanes: "10/10", queue: "normal", declared: "3 min" },
      roles: ["Incident Commander", "Problem Manager"],
      update: "u5",
      log: ["20:42 Bridge stood down; enhanced monitoring continues to 21:00", "20:42 PRB-0142 updated; 3 CAPAs created; PIR scheduled"] },
  ],
  updates: {
    u1: { n: 1, time: "19:48", impact: "Guest entry is degraded at Theme Park East: 4 of 10 gate lanes are failing ticket validation during evening peak. Queues are growing. There is no safety incident.", status: "P1 declared at 19:45. The bridge is active with the OT, network and application providers. Cause not yet confirmed.", plan: "Run three diagnostic lines in parallel. Prepare the venue-approved manual validation contingency.", decision: "None yet. A contingency activation decision may be needed by 20:00.", next: "20:03" },
    u2: { n: 2, time: "20:03", impact: "Manual validation is active on the 5 affected lanes. Venue Ops is checking whether queue growth has stopped.", status: "Probable cause: last night's firewall timeout change (CHG-24790) interacting with the gateways. Evidence is being confirmed.", plan: "Prepare an emergency rollback of CHG-24790 with a tested backout. Target decision by 20:17.", decision: "Keep the contingency until restoration is verified.", next: "20:18" },
    u3: { n: 3, time: "20:18", impact: "The queue is falling under manual validation. Five lanes are validating normally.", status: "Gateways drop sessions at the timeout configured in CHG-24790. An emergency rollback has been proposed.", plan: "Revert the timeout after approval, monitor session stability and verify ticket scans with Venue Ops.", decision: "Emergency change authority approval requested.", next: "20:33 or on restoration" },
    u4: { n: 4, time: "20:30", impact: "Restored. All 10 lanes are validating normally and the queue is returning to normal.", status: "Emergency rollback completed at 20:24. The end-to-end test passed and Venue Ops accepted.", plan: "Step down the contingency and monitor until 21:00.", decision: "None.", next: "20:45 or on bridge stand-down" },
    u5: { n: 5, time: "20:42", impact: "Normal entry restored after 48 minutes from detection. No safety incident was reported in this scenario.", status: "Bridge stood down; enhanced monitoring continues until 21:00.", plan: "PIR within 3 business days. CAPAs raised for change gating, gateway firmware and CMDB mapping.", decision: "Endorse a temporary freeze on OT-path network changes during operating hours until the CAPAs close.", next: "21:00 handover; PIR summary to leadership" },
  },
};

// ---------- Change & release ----------
export const FREEZES = [
  { label: "Standing peak freeze: Fri & Sat 16:00–24:00 on guest-facing paths", type: "weekly", days: [5, 6], starts: "16:00", ends: "24:00" },
  { label: "New Year's Eve event freeze: 29 Dec - 01 Jan", from: "2026-12-29", to: "2027-01-01", type: "event" },
];

const WINDOWS = {
  "CHG-24817": ["18:00", "21:30", true, ["Edge Firewall Cluster", "OT Access Gateways"]],
  "CHG-24822": ["23:00", "23:45", true, ["Edge Firewall Cluster", "Zone B Core Switch"]],
  "CHG-24830": ["03:00", "05:30", true, ["POS", "Payment Gateway"]],
  "CHG-24835": ["01:00", "02:00", false, ["DC2 Storage"]],
  "CHG-24841": ["10:00", "10:20", false, ["SOC Detection"]],
  "CHG-24844": ["02:00", "03:00", true, ["Zone C Wi-Fi"]],
  "CHG-24850": ["22:00", "23:30", false, ["ERP"]],
  "CHG-24858": ["10:00", "11:00", true, ["Parking LPR"]],
};

export function calendarFlags(date) {
  const [weekly, event] = FREEZES;
  return {
    peak: weekly.days.includes(new Date(`${date}T00:00:00Z`).getUTCDay()),
    event: date >= event.from && date <= event.to,
  };
}

export function changeWindow(change) {
  const [start, end, guestFacing, dependencies] = WINDOWS[change.id];
  const day = calendarFlags(change.date);
  const peakFreeze = day.peak && guestFacing && end > FREEZES[0].starts && start < FREEZES[0].ends;
  const timestamp = (date, time) => Date.parse(`${date}T${time}:00+03:00`);
  const buffer = 2 * 60 * 60 * 1000;
  const collisions = CHANGES.filter(other => {
    if (other.id === change.id) return false;
    const [otherStart, otherEnd, , otherDependencies] = WINDOWS[other.id];
    return dependencies.some(ci => otherDependencies.includes(ci)) &&
      timestamp(change.date, start) < timestamp(other.date, otherEnd) + buffer &&
      timestamp(other.date, otherStart) < timestamp(change.date, end) + buffer;
  }).map(other => other.id);
  return { start, end, dependencies, peakFreeze, eventFreeze: day.event, collisions };
}

export const CHANGES = [
  { id: "CHG-24817", title: "Access gateway firmware 4.2.1 (East + West)", msp: "Delta", type: "Normal", when: "Sat 12 Dec 18:00", date: "2026-12-12", risk: 86,
    drivers: ["Scheduled inside the Saturday-evening peak freeze", "Touches CIs behind 14 repeat incidents (PRB-0142)", "Backout plan not tested", "Collides with CHG-24822 on shared edge firewall", "3 of 5 similar past changes caused incidents"],
    gates: { business: "fail", technical: "warn", safety: "warn", backout: "fail", operational: "warn", comms: "pass", auth: "pending" },
    rec: "Defer. Re-plan for Tue 15 Dec 02:00-05:00 with a tested backout, Delta engineer on site, Venue Ops sign-off, and no other change on the edge firewall that night.",
    verdict: "Defer" },
  { id: "CHG-24822", title: "Core switch patch, Zone B", msp: "Alpha", type: "Normal", when: "Sat 12 Dec 23:00", date: "2026-12-12", risk: 64,
    drivers: ["Inside peak freeze (23:00)", "Shares edge firewall with CHG-24817", "Vendor patch released 9 days ago"],
    gates: { business: "warn", technical: "pass", safety: "pass", backout: "pass", operational: "pass", comms: "pass", auth: "pending" },
    rec: "Approve with conditions: move to 00:30 after park close and run only if CHG-24817 is deferred.", verdict: "Conditional" },
  { id: "CHG-24830", title: "POS application release 7.3", msp: "Gamma", type: "Normal", when: "Mon 14 Dec 03:00", date: "2026-12-14", risk: 41,
    drivers: ["Payment path; recurring latency family open", "Good test evidence"],
    gates: { business: "pass", technical: "pass", safety: "pass", backout: "pass", operational: "warn", comms: "pass", auth: "pending" },
    rec: "Approve with a canary on 2 outlets for 2 hours before full rollout; service desk briefed.", verdict: "Conditional" },
  { id: "CHG-24835", title: "Storage firmware, DC2 array", msp: "Beta", type: "Normal", when: "Tue 15 Dec 01:00", date: "2026-12-15", risk: 28,
    drivers: ["Redundant controller path", "Clean history for similar changes"],
    gates: { business: "pass", technical: "pass", safety: "pass", backout: "pass", operational: "pass", comms: "pass", auth: "pending" },
    rec: "Approve.", verdict: "Go" },
  { id: "CHG-24841", title: "SOC detection rule tuning", msp: "Epsilon", type: "Standard", when: "Tue 15 Dec 10:00", date: "2026-12-15", risk: 9,
    drivers: ["Pre-authorised standard change"],
    gates: { business: "pass", technical: "pass", safety: "pass", backout: "pass", operational: "pass", comms: "pass", auth: "pass" },
    rec: "Pre-authorised. No CAB needed.", verdict: "Go" },
  { id: "CHG-24844", title: "Wi-Fi controller config, Zone C", msp: "Alpha", type: "Normal", when: "Wed 16 Dec 02:00", date: "2026-12-16", risk: 57,
    drivers: ["Linked to open breach-risk INC-88213", "Fix not validated in lab"],
    gates: { business: "pass", technical: "warn", safety: "pass", backout: "pass", operational: "pass", comms: "pass", auth: "pending" },
    rec: "Approve once a lab validation result is attached; link to the new Wi-Fi problem record.", verdict: "Conditional" },
  { id: "CHG-24850", title: "ERP quarterly patch", msp: "Gamma", type: "Normal", when: "Sat 19 Dec 22:00", date: "2026-12-19", risk: 33,
    drivers: ["Corporate service, outside guest path", "Saturday evening (freeze applies to guest path only)"],
    gates: { business: "pass", technical: "pass", safety: "pass", backout: "pass", operational: "pass", comms: "warn", auth: "pending" },
    rec: "Approve; send finance a user notice 48 hours ahead.", verdict: "Go" },
  { id: "CHG-24858", title: "Parking LPR camera firmware", msp: "Delta", type: "Normal", when: "Sun 27 Dec 10:00", date: "2026-12-27", risk: 74,
    drivers: ["Operating hours, two days before the New Year's Eve freeze", "Parking load forecast +40%", "Same OEM family as gateway firmware"],
    gates: { business: "fail", technical: "pass", safety: "pass", backout: "warn", operational: "pass", comms: "pass", auth: "pending" },
    rec: "Defer to Mon 04 Jan 02:00 after the New Year's Eve event.", verdict: "Defer" },
];

export const CHANGE_TREND = {
  success: [97.8, 98.1, 97.4, 97.9, 97.2, 96.8, 97.1, 96.4, 96.0, 96.6, 95.5, 95.9],
  induced: [1, 0, 2, 1, 2, 3, 2, 3, 4, 3, 5, 4],
};

// ---------- Problem & CAPA ----------
export const CLUSTERS = [
  { id: "PRB-0142", title: "OT access gateways drop sessions under peak load", incidents: 14, days: 60, services: ["Guest Entry & Access"], msps: ["Delta", "Alpha"], conf: 0.93, state: "Problem · RCA confirmed",
    hypothesis: "Gateway firmware session table is undersized. Firewall timeout changes amplify it at peak.", recordExists: true },
  { id: "CAND-07", problemId: "PRB-0143", owner: "MSP Alpha", title: "Wi-Fi roaming drops, Zone C during events", incidents: 11, days: 21, services: ["Guest Wi-Fi", "Cashless Payments & POS"], msps: ["Alpha"], conf: 0.86, state: "Candidate · no owner",
    hypothesis: "Controller roaming thresholds were tuned for office density, not event crowds.", recordExists: false },
  { id: "CAND-08", problemId: "PRB-0144", owner: "MSP Gamma", title: "Payment latency after 21:00", incidents: 9, days: 30, services: ["Cashless Payments & POS"], msps: ["Gamma", "3rd-party PSP"], conf: 0.79, state: "Candidate",
    hypothesis: "A nightly settlement batch overlaps with the evening peak at the payment service provider.", recordExists: false },
  { id: "CAND-09", problemId: "PRB-0145", owner: "MSP Delta", title: "BMS sensor feed gaps after nightly backup", incidents: 6, days: 30, services: ["Building Management (BMS)"], msps: ["Delta", "Beta"], conf: 0.72, state: "Candidate",
    hypothesis: "The backup window saturates the OT DMZ link, and the feed buffer is too short.", recordExists: false },
  { id: "KE-0219", title: "Password reset surge after policy change", incidents: 23, days: 14, services: ["Identity & SSO"], msps: ["Zeta"], conf: 0.66, state: "Known error · workaround",
    hypothesis: "The policy change was not communicated. A self-service guide fixes most cases.", recordExists: true },
];

// Page-session promotions: navigation retains them; reloading restores the dated snapshot.
const promotedProblems = new Set();
export const isPromoted = id => promotedProblems.has(id);
function sessionCluster(c) {
  return isPromoted(c.id) ? { ...c, state: "Problem · RCA pending", recordExists: true } : c;
}
export const currentClusters = () => CLUSTERS.map(sessionCluster);
export function promoteProblem(id) {
  const c = CLUSTERS.find(item => item.id === id);
  if (!c || c.recordExists || isPromoted(id)) return null;
  promotedProblems.add(id);
  return sessionCluster(c);
}
export function currentDecisions() {
  const wifi = CLUSTERS.find(c => c.id === "CAND-07");
  if (!isPromoted(wifi.id)) return DECISIONS;
  return DECISIONS.map(d => d.id === "D4" ? {
    ...d, title: `${wifi.problemId} created for Wi-Fi roaming drops, Zone C`,
    why: `${wifi.owner} owns the investigation of ${wifi.incidents} linked incidents.`,
    owner: wifi.owner, due: "Completed this session", severity: "good", resolved: true,
  } : d);
}

const wholeDays = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
export function capaMetrics(c, asOf = SNAPSHOT_DATE) {
  return {
    age: wholeDays(c.opened, asOf),
    overdueDays: c.status === "Closed" ? 0 : Math.max(0, wholeDays(c.dueDate, asOf)),
  };
}
export const CAPAS = [
  { id: "CAPA-311", action: "Add 'OT session dependency' gate to change risk model", owner: "Change Manager", opened: "2026-12-10", dueDate: "2026-12-19", status: "Open", eff: "Pending" },
  { id: "CAPA-312", action: "Gateway firmware fix + session table sizing (OEM)", owner: "MSP Delta", opened: "2026-12-10", dueDate: "2027-01-16", status: "Open", eff: "Pending" },
  { id: "CAPA-313", action: "Map gateway → firewall → app relationships in CMDB", owner: "Configuration Mgr", opened: "2026-12-10", dueDate: "2027-01-09", status: "Open", eff: "Pending" },
  { id: "CAPA-298", action: "Wi-Fi capacity re-plan for event zones", owner: "MSP Alpha", opened: "2026-10-28", dueDate: "2026-11-28", status: "Overdue", eff: "Not started" },
  { id: "CAPA-291", action: "POS offline-mode runbook for all outlets", owner: "MSP Gamma", opened: "2026-10-20", dueDate: "2026-11-21", status: "Overdue", eff: "Not started" },
  { id: "CAPA-285", action: "Service desk P1 recognition script", owner: "MSP Zeta", opened: "2026-10-11", dueDate: "2026-11-14", status: "Overdue", eff: "Not started" },
  { id: "CAPA-277", action: "Joint Alpha/Delta escalation OLA (30 min)", owner: "Service Perf Lead", opened: "2026-10-06", dueDate: "2026-11-07", status: "Overdue", eff: "Not started" },
  { id: "CAPA-262", action: "BMS feed buffer increase", owner: "MSP Delta", opened: "2026-09-22", dueDate: "2026-10-24", status: "Closed", eff: "Effective, 0 repeats in 45 days" },
  { id: "CAPA-255", action: "Ticketing API autoscaling threshold", owner: "MSP Gamma", opened: "2026-09-15", dueDate: "2026-10-17", status: "Closed", eff: "Effective, p95 -38%" },
].map(c => ({ ...c, ...capaMetrics(c) }));

export const REPEAT_TREND = [6, 5, 7, 6, 8, 7, 9, 8, 10, 9, 12, 11];
export const OVERDUE_CAPAS = CAPAS.filter(c => c.status === "Overdue").length;
const ageBands = [[0, 15, "0–15 d"], [16, 30, "16–30 d"], [31, 60, "31–60 d"], [61, Infinity, "> 60 d"]];
export const CAPA_AGING = ageBands.map(([min, max, b]) => ({
  b, n: CAPAS.filter(c => c.status !== "Closed" && c.age >= min && c.age <= max).length,
}));

// ---------- Signal to incident ----------
export const SIGNAL_COUNTS = [
  { stage: "Monitoring events", n: 1284000, note: "Raw event count across infrastructure, applications, security and OT/IoT sources (ICC), 30 days" },
  { stage: "Correlated alerts", n: 18420, note: "98.6% fewer records after correlation: 1,284,000 events reduced to 18,420 alerts" },
  { stage: "Incidents", n: 1240, note: "Correlated alerts and user reports entering incident intake; the severity groups below are included in this total" },
];
export const INCIDENT_SEVERITIES = [
  { stage: "P2 (High)", n: 46, note: "High priority within the incident total" },
  { stage: "P1 (Critical)", n: 3, note: "Critical priority within the incident total; major incident governance activated" },
];

export const SIGNAL_KPIS = [
  { label: "Alert → P1 declared (median)", value: "7 min", target: "≤ 10 min", status: "good" },
  { label: "Alerts with service context", value: "78%", target: "≥ 95%", status: "serious" },
  { anchor: "c-mapping", label: "Critical services mapped end-to-end", value: "61%", target: "100% Tier-1", status: "serious", note: "Definition: share of critical services with an end-to-end service map, not coverage of every OT asset. Guest entry depends on OT access gateways, so mapping that path is the proposed first priority." },
  { label: "P1s with exec update ≤ 15 min", value: "3 / 3", target: "100%", status: "good" },
];

export const PRIORITY_MATRIX = [
  { p: "P1 · Critical", impact: "Tier-1 service unavailable, or a safety or crowd exposure", gov: "Immediate command, bridge in 5 min, exec update every 15 min" },
  { p: "P2 · High", impact: "Material degradation or immediate local disruption", gov: "Name a lead resolver, coordinate relevant MSPs and update every 30 minutes" },
  { p: "P3 · Medium", impact: "Degradation with lower urgency or a local workaround", gov: "Assign the service resolver and track the standard SLA" },
  { p: "P4 · Low", impact: "Minor issue with low urgency", gov: "Use the standard desk workflow" },
];

export const CONTROL_INDEX = [
  { area: "SLA definition, monitoring & reporting across verticals and MSPs", where: "SLA & OLA measurement", link: "#performance/c-sla-def" },
  { area: "Shared service desk, service requests & service quality", where: "Citywide service desk", link: "#performance/c-desk" },
  { area: "MSP governance and corrective service plans", where: "MSP scorecard", link: "#performance/c-msp" },
  { area: "Major incident command & cross-vendor coordination", where: "Major Incident simulation", link: "#incident" },
  { area: "Business impact, recovery, decisions and next update for city leadership", where: "Executive update", link: "#incident/c-exec" },
  { area: "Translate technical evidence for operational and executive audiences", where: "Technical bridge handover", link: "#incident/c-bridge" },
  { area: "Escalation of infrastructure alerts & anomalies", where: "Signal → Incident", link: "#monitoring" },
  { area: "Classify high-priority incidents by service impact", where: "Priority & activation matrix", link: "#monitoring/c-pm" },
  { area: "Control assessment, approval, rollout and backout", where: "Change gates & release readiness", link: "#change/chg-detail" },
  { area: "Align change schedules & release windows", where: "Change calendar", link: "#change/c-cal" },
  { area: "RCA, post-incident reviews, CAPA to closure", where: "PIR and corrective actions", link: "#problem/c-pir" },
  { area: "Use performance data to target recurring issues", where: "Recurring fault families", link: "#problem/c-clusters" },
  { area: "Report to leadership on health, major incidents, change risk and problems", where: "Leadership brief", link: "#overview/c-brief" },
  { area: "ServiceNow ITSM, CMDB & Performance Analytics", where: "Reference architecture", link: "#model/c-arch" },
  { area: "Smart city / OT dependencies", where: "Incident dependency map", link: "#incident/c-deps" },
  { area: "Security, health & safety, risk and records management", where: "Proposed governance controls", link: "#model/c-controls" },
];

// Compact snapshot handed to the AI as its only source of truth.
export function snapshot() {
  return {
    note: `Synthetic dated metrics as of ${SNAPSHOT_DATE}. Page-session promotions are listed separately and reset on reload. The P1 walkthrough illustrates the reference response. Public context names destinations and announced capabilities only.`,
    kpis: KPIS.map(k => ({ kpi: k.label, value: k.value + k.unit, target: k.target, onTarget: k.good, last12w: k.trend })),
    serviceHealth: VERTICALS.map(v => ({ vertical: v.name, notGood: v.services.filter(s => s.status !== "good").map(s => `${s.name}:${s.status}`) })),
    decisionsRequired: currentDecisions().filter(d => !d.resolved).map(d => ({ id: d.id, title: d.title, why: d.why, owner: d.owner, due: d.due })),
    sessionDecisions: currentDecisions().filter(d => d.resolved).map(d => ({ id: d.id, title: d.title, owner: d.owner, status: "Completed this page session" })),
    msps: MSPS.map(m => ({ msp: m.name, scope: m.scope, slaPct: m.sla, olaPct: m.ola, breaches30d: m.breaches, pingPongIndex: m.pingpong, p2MttrHours: m.mttr, xla: m.xla })),
    watermelon: WATERMELON.map(w => ({ service: w.service, supplierSlaPct: w.sla, experienceXla: w.xla })),
    watermelonDefinition: "Business-service scope, last 30 days: weighted supplier SLA attainment (%) versus end-to-end experience index (0-100). Ticket-level attribution requires ticket-level evidence.",
    topHandoffs: "Alpha→Delta 38 plus Delta→Alpha 41 = 79 cross-provider reassignment events; Zeta→Gamma 29, Zeta→Alpha 22, Gamma→Beta 17 (30 days)",
    handoffDefinition: "The 79 Alpha/Delta events span business services over 30 days; they are not unique tickets or a Guest Entry-only total. One ticket can contribute multiple events. Ticket-level attribution requires ticket-level evidence, including assignment history and service records.",
    breachRisk24h: BREACH_RISK.map(b => ({ ref: b.ref, title: b.title, msp: b.msp, probability: b.prob, timeLeft: b.left, drivers: b.drivers })),
    desk: DESK,
    serviceLevelDefinitions: SERVICE_LEVELS,
    cityContext: CITY_CONTEXT,
    governanceControls: CONTROL_EVIDENCE,
    lastMajorIncident: "INC-88302 P1 guest entry degraded at Theme Park East (scenario). Declared in 3 min, contained in 25 min, restored in 48 min. Cause: firewall timeout change CHG-24790 interacting with known gateway weakness PRB-0142.",
    freezes: FREEZES.map(f => f.label),
    upcomingChanges: CHANGES.map(c => ({ id: c.id, title: c.title, msp: c.msp, when: c.when, window: changeWindow(c), riskScore: c.risk, drivers: c.drivers, recommendation: c.rec })),
    changeSuccessLast12w: CHANGE_TREND.success, changeInducedIncidentsLast12w: CHANGE_TREND.induced,
    problemClusters: currentClusters().map(c => ({ id: c.id, problemId: isPromoted(c.id) ? c.problemId : undefined, title: c.title, incidents: c.incidents, windowDays: c.days, msps: c.msps, owner: isPromoted(c.id) ? c.owner : undefined, state: c.state, recordExists: c.recordExists, hypothesis: c.hypothesis })),
    capas: CAPAS.map(c => ({ id: c.id, action: c.action, owner: c.owner, opened: c.opened, dueDate: c.dueDate, daysSinceOpening: c.age, daysCurrentlyPastDue: c.overdueDays, snapshot: SNAPSHOT_DATE, status: c.status, effectiveness: c.eff })),
    signal: {
      periodDays: 30, intake: SIGNAL_COUNTS, severityGroupsWithinIncidents: INCIDENT_SEVERITIES,
      kpis: SIGNAL_KPIS.map(k => `${k.label} ${k.value} (target ${k.target})`),
    },
  };
}
