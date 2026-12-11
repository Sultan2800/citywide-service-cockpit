import test from "node:test";
import assert from "node:assert/strict";
import { aiState, ask, probe, changeExplanation, md } from "../assets/js/ai.js";
import { CHANGES, changeWindow, SIM } from "../assets/js/data.js";
import worker from "../worker/src/index.js";

test("sample mode, deliberate retry, selected evidence, and provider failure states", async t => {
  const prevDocument = globalThis.document;
  globalThis.document = new EventTarget();
  t.after(() => { if (prevDocument) globalThis.document = prevDocument; else delete globalThis.document; });
  const posts = [];
  let health = false;
  let result = () => Response.json({ text: "Draft" });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/health")) return Response.json({ ok: health }, { status: health ? 200 : 503 });
    posts.push(JSON.parse(options.body));
    return result();
  });
  assert.equal(await probe(), false);
  await assert.rejects(ask("copilot", { question: "local sample" }), /offline/);
  assert.equal(posts.length, 0);
  health = true;
  assert.equal(await probe(), true);
  assert.equal(aiState.status, "reachable");
  for (const key of ["u1", "u5", "u1"]) {
    const focus = { latestUpdate: SIM.updates[key] };
    assert.equal(await ask("exec_update", { focus }), "Draft");
    assert.deepEqual(posts.at(-1).context, { focus });
    if (key === "u1") assert.doesNotMatch(JSON.stringify(posts.at(-1)), /48 minutes|CHG-24790|CAPA-311/);
  }
  assert.equal(aiState.status, "inference");
  const change = CHANGES[0];
  const window = changeWindow(change);
  assert.equal(window.peakFreeze, true);
  assert.deepEqual(window.collisions, ["CHG-24822"]);
  await ask("change_risk", { focus: { change: { ...change, window } } });
  assert.deepEqual(Object.keys(posts.at(-1).context), ["focus"]);
  const text = changeExplanation(change, window);
  for (const expected of ["CHG-24817", "peak freeze", "edge firewall", "schedule check", "two-hour recovery buffer", "not been tested", "authority", "86/100", "illustrative"]) {
    assert.ok(text.includes(expected), expected);
  }
  const erp = CHANGES.find(c => c.id === "CHG-24850");
  const erpWindow = changeWindow(erp);
  assert.equal(erpWindow.peakFreeze, false);
  assert.equal(erpWindow.eventFreeze, false);
  assert.deepEqual(erpWindow.collisions, []);
  assert.equal(erp.verdict, "Go");
  const erpText = changeExplanation(erp, erpWindow);
  assert.match(erpText, /CHG-24850 · Go/);
  assert.match(erpText, /33\/100 score is illustrative/);
  assert.doesNotMatch(erpText, /overlaps the guest-path peak freeze|shared-dependency schedule check/);
  assert.doesNotMatch(md("<img onerror=alert(1)>"), /<img/);
  for (const [response, status] of [
    [() => Response.json({ error: "Rate limited" }, { status: 429 }), "quota"],
    [() => new Response("malformed"), "invalid"],
    [() => Response.json({ text: " " }), "invalid"],
    [() => { throw new TypeError("Network unreachable"); }, "unreachable"],
  ]) {
    result = response;
    await assert.rejects(ask("copilot", { question: "test" }));
    assert.equal(aiState.status, status);
    assert.equal(aiState.live, false);
    const count = posts.length;
    await assert.rejects(ask("copilot", { question: "kept local" }), /offline/);
    assert.equal(posts.length, count);
    assert.equal(await probe(), true);
  }
});

test("Worker receives scoped evidence, requests bilingual updates, and exposes upstream quota failures", async t => {
  const origin = "https://fixture.invalid";
  const env = { ALLOWED_ORIGINS: origin, OPENAI_API_KEY: "fixture-only" };
  let payload;
  let response = () => Response.json({ output_text: "Fixture draft" });
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    payload = JSON.parse(init.body);
    return response();
  });
  const send = (task, focus) => worker.fetch(new Request(origin + "/ai", {
    method: "POST", headers: { Origin: origin }, body: JSON.stringify({ task, context: { focus, historicalSummary: "future outcome" } }),
  }), env);
  assert.equal((await send("exec_update", { latestUpdate: SIM.updates.u1 })).status, 200);
  assert.match(payload.instructions, /Modern Standard Arabic/);
  assert.match(payload.instructions, /decisionTrail/);
  assert.match(payload.input, /20:03/);
  assert.doesNotMatch(payload.input, /future outcome|48 minutes|CHG-24790/);
  assert.equal((await send("change_risk", { change: CHANGES[0] })).status, 200);
  assert.match(payload.instructions, /Explain the existing recommendation/);
  response = () => Response.json({ error: { code: "insufficient_quota" } }, { status: 429 });
  assert.equal((await send("copilot", null)).status, 429);
  response = () => Response.json({ output: {} });
  const invalid = await send("copilot", null);
  assert.equal(invalid.status, 502);
  assert.equal((await invalid.json()).code, "invalid_response");
});
