import test from "node:test";
import assert from "node:assert/strict";
import { assessMobility, recoveryGate } from "../assets/js/mobility.js";

test("stale arrival information alone does not declare a P1", () => {
  const result = assessMobility({ stale: true });
  assert.equal(result.priority, "P3");
  assert.equal(result.owner, "Mobility Ops Duty Lead");
  assert.match(result.rationale, /does not automatically trigger P1/);
});

test("confirmed missed departures change the decision to P2", () => {
  const result = assessMobility({ stale: true, missedDepartures: true });
  assert.equal(result.priority, "P2");
  assert.equal(result.owner, "City Service Operations Manager");
  assert.match(result.impact, /180 visitors/);
});

test("observed crowd-safety exposure, not staleness, activates P1 command", () => {
  const result = assessMobility({ stale: true, missedDepartures: true, safetyExposure: true });
  assert.equal(result.priority, "P1");
  assert.equal(result.owner, "Incident Commander");
  assert.match(result.nextUpdate, /every 15 minutes/);
});

test("recovery requires both fresh feed and field confirmation", () => {
  for (const freshFeed of [false, true]) {
    for (const fieldConfirmed of [false, true]) {
      const result = recoveryGate({ freshFeed, fieldConfirmed });
      assert.equal(result.recovered, freshFeed && fieldConfirmed);
      assert.equal(result.missing.length, Number(!freshFeed) + Number(!fieldConfirmed));
    }
  }
});
