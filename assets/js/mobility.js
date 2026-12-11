// Synthetic Park and Ride exercise. Public announcements provide context only;
// this module has no live transit, venue or ticketing connection.
export function assessMobility({ stale = true, missedDepartures = false, safetyExposure = false } = {}) {
  if (safetyExposure) return {
    priority: "P1", owner: "Incident Commander", nextUpdate: "17:50 AST, then every 15 minutes",
    impact: "Confirmed crowd-safety exposure at a boarding point during peak arrivals, in addition to stale guidance.",
    rationale: "Observed safety exposure activates major-incident governance; the stale feed alone did not."
  };
  if (missedDepartures) return {
    priority: "P2", owner: "City Service Operations Manager", nextUpdate: "17:55 AST",
    impact: "Two departures were missed and about 180 visitors are waiting, with complaints increasing. Ticketing and entry gates remain healthy.",
    rationale: "Confirmed visitor disruption makes this material, immediate local degradation. It is not automatically a P1."
  };
  return {
    priority: stale ? "P3" : "P4", owner: "Mobility Ops Duty Lead", nextUpdate: "18:00 AST",
    impact: stale ? "Arrival information is 14 minutes stale for about 180 peak-arrival visitors. Ticketing and entry gates are healthy." : "Arrival information is current. Ticketing and entry gates are healthy.",
    rationale: stale
      ? "Stale information alone is a local information-service issue with a staff-led workaround. It does not automatically trigger P1."
      : "The information feed is current and no visitor disruption is confirmed."
  };
}

export function recoveryGate({ freshFeed = false, fieldConfirmed = false } = {}) {
  const missing = [];
  if (!freshFeed) missing.push("two consecutive fresh feed updates checked against current departures");
  if (!fieldConfirmed) missing.push("Venue Ops field confirmation that visitors receive accurate guidance");
  return { recovered: freshFeed && fieldConfirmed, missing };
}

export function mountMobility(root) {
  if (!root) return;
  root.innerHTML = `
    <p class="callout"><b>Synthetic exercise · about 3 minutes.</b> At 17:40 AST the command centre flags a stale arrival feed. The last update was at 17:26. Decide who should act and when visitor guidance can return to normal.</p>
    <ul class="facts">
      <li><b>Known now:</b> three boarding points, about 180 visitors, six service-desk reports of conflicting bay information.</li>
      <li><b>Healthy:</b> venue ticketing and entry gates. No missed departure or crowd-safety exposure is initially confirmed.</li>
    </ul>
    <form class="mob" aria-label="Park and Ride operational decisions">
      <div class="mrow">
        <fieldset>
          <legend><span class="mnum">1</span>Add observed visitor impact</legend>
          <label class="triage-check"><input type="checkbox" name="missedDepartures"> Mobility Ops confirms two missed departures, about 180 waiting visitors and increasing complaints.</label>
          <label class="triage-check"><input type="checkbox" name="safetyExposure"> Venue Ops confirms immediate crowd-safety exposure at boarding point 2.</label>
        </fieldset>
        <div class="callout" data-assessment role="status"></div>
      </div>
      <div class="mrow">
        <fieldset>
          <legend><span class="mnum">2</span>Select one escalation owner</legend>
          <select name="owner" aria-label="Escalation owner">
            <option>Mobility Ops Duty Lead</option>
            <option>City Service Operations Manager</option>
            <option>Incident Commander</option>
          </select>
          <p class="mhint">The recommendation follows the observed impact until you choose an owner yourself.</p>
        </fieldset>
        <fieldset>
          <legend><span class="mnum">3</span>Confirm cross-team coordination</legend>
          <label class="triage-check"><input type="checkbox" data-coordinate="Mobility Ops"> Mobility Ops investigates the feed and dispatches a boarding supervisor.</label>
          <label class="triage-check"><input type="checkbox" data-coordinate="Venue Ops"> Venue Ops checks queues and validates guidance in the field.</label>
          <label class="triage-check"><input type="checkbox" data-coordinate="Service desk"> Service desk links reports and uses the single visitor script.</label>
        </fieldset>
      </div>
      <div class="mrow">
        <fieldset>
          <legend><span class="mnum">4</span>Choose the information fallback</legend>
          <label class="triage-check"><input type="radio" name="fallback" value="staffed" checked> Staffed boarding points, PA announcements and a printed common departure board; remove cached times.</label>
          <label class="triage-check"><input type="radio" name="fallback" value="cached"> Keep the last cached times on screens with a stale-data warning.</label>
          <label class="triage-check"><input type="radio" name="fallback" value="gates"> Direct visitors to venue gates without arrival guidance.</label>
        </fieldset>
        <p class="callout" data-effect></p>
      </div>
      <div class="mrow">
        <fieldset>
          <legend><span class="mnum">5</span>Record both recovery evidence checks</legend>
          <label class="triage-check"><input type="checkbox" name="freshFeed"> Mobility Ops confirms two consecutive fresh feed updates matching current departures.</label>
          <label class="triage-check"><input type="checkbox" name="fieldConfirmed"> Venue Ops confirms at two boarding points that visitors are receiving accurate guidance.</label>
        </fieldset>
        <div class="callout" data-recovery role="status"></div>
      </div>
    </form>
    <div class="mbrief">
      <div class="mbhead"><h3>Leadership briefing · updates as you decide</h3><button class="ghost small" type="button" data-reset>Reset exercise</button></div>
      <div data-brief></div>
    </div>`;

  const form = root.querySelector("form");
  const owner = form.elements.owner;
  let ownerEdited = false;
  const effects = {
    staffed: "Staff replace automated times with one controlled message at boarding points and through the desk. Visitors receive a usable fallback while the feed is repaired.",
    cached: "Cached times remain visible. Even with a warning, conflicting guidance and service-desk contacts continue; field staff must correct the information.",
    gates: "The arrival problem is displaced to venue gates. Ticketing remains healthy, but visitors lack shuttle guidance and field workload increases."
  };

  const update = () => {
    const assessment = assessMobility({
      missedDepartures: form.elements.missedDepartures.checked,
      safetyExposure: form.elements.safetyExposure.checked
    });
    if (!ownerEdited) owner.value = assessment.owner;
    const coordinated = [...form.querySelectorAll("[data-coordinate]:checked")].map(c => c.dataset.coordinate);
    const fallback = form.querySelector('[name="fallback"]:checked').value;
    const gate = recoveryGate({ freshFeed: form.elements.freshFeed.checked, fieldConfirmed: form.elements.fieldConfirmed.checked });
    const assessmentEl = root.querySelector("[data-assessment]");
    assessmentEl.dataset.p = assessment.priority;
    assessmentEl.innerHTML = `<b>${assessment.priority} · recommended owner: ${assessment.owner}</b><p>${assessment.rationale}</p><p><b>Next leadership update:</b> ${assessment.nextUpdate}.</p>`;
    root.querySelector("[data-recovery]").classList.toggle("ok", gate.recovered);
    root.querySelector("[data-effect]").innerHTML = `<b>Operational effect:</b> ${effects[fallback]}<br><b>Coordination:</b> ${coordinated.length === 3 ? "Mobility Ops, Venue Ops and the service desk are coordinated." : `Incomplete · confirmed: ${coordinated.join(", ") || "none"}.`}`;
    root.querySelector("[data-recovery]").innerHTML = gate.recovered
      ? "<b>RECOVERED.</b> Both a fresh information feed and independent field confirmation are recorded."
      : `<b>NOT RECOVERED.</b> Still required: ${gate.missing.join("; ")}.`;
    root.querySelector("[data-brief]").innerHTML = `<div class="upd"><div class="uhead">Mobility briefing · 11 December 2026 · AST</div><dl>
      <dt>Accountable lead</dt><dd>${owner.value}.${owner.value === assessment.owner ? "" : " The selected owner differs from the escalation policy. Confirm the handover with " + assessment.owner + "."}</dd>
      <dt>${gate.recovered ? "Impact at escalation" : "Visitor impact and urgency"}</dt><dd>${assessment.priority} · ${assessment.impact}</dd>
      <dt>Fallback and coordination</dt><dd>${effects[fallback]} ${coordinated.length === 3 ? "All three teams are coordinated." : "Coordination is incomplete."}</dd>
      <dt>Next leadership update</dt><dd>${assessment.nextUpdate}.</dd>
      <dt>Recovery evidence</dt><dd>${gate.recovered ? "Visitor information restored. Mobility Ops verified two updates and Venue Ops confirmed accurate guidance in the field." : `Open: ${gate.missing.join("; ")}.`}${form.elements.safetyExposure.checked ? " Venue Ops retains ownership of the separate crowd-safety response until field clearance." : ""}</dd>
    </dl></div>`;
  };

  form.addEventListener("submit", e => e.preventDefault());
  form.addEventListener("change", e => {
    if (e.target === owner) ownerEdited = true;
    update();
  });
  root.querySelector("[data-reset]").addEventListener("click", () => {
    ownerEdited = false;
    form.reset();
    update();
    form.elements.missedDepartures.focus();
  });
  update();
}
