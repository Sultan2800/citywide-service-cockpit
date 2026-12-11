"""Run local browser regressions with python tests/browser_acceptance.py -v.

Requires Playwright for Python and either installed Chrome or Playwright Chromium.
Set COCKPIT_BROWSER=firefox or COCKPIT_BROWSER=webkit to run the same suite in
Playwright Firefox or WebKit (installed with python -m playwright install).
The fixture supplies the AI endpoint and responses. Every non-loopback request
is intercepted, including unexpected requests.
"""
import functools
import json
import os
import re
import shutil
import threading
import unittest
from contextlib import ExitStack
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import Error, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
FIXTURE_PATH = "/__fixture"
# Lists visible record identifiers (PRB-0142, CHG-24817 ...) whose characters sit on more than one line.
SPLIT_IDS = r"""() => {
  const walk = document.createTreeWalker(document.getElementById("view"), NodeFilter.SHOW_TEXT);
  const split = [];
  for (let text = walk.nextNode(); text; text = walk.nextNode()) {
    for (const m of text.data.matchAll(/\b[A-Z]{2,5}-\d{2,6}\b/g)) {
      const range = document.createRange();
      range.setStart(text, m.index);
      range.setEnd(text, m.index + m[0].length);
      const lines = new Set([...range.getClientRects()].filter(r => r.width).map(r => Math.round(r.top)));
      if (lines.size > 1) split.push(m[0]);
    }
  }
  return split;
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class CockpitAcceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        resources = ExitStack()
        cls.addClassCleanup(resources.close)
        handler = functools.partial(QuietHandler, directory=str(ROOT))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        resources.callback(server.server_close)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        resources.callback(thread.join)
        resources.callback(server.shutdown)
        cls.base = f"http://127.0.0.1:{server.server_port}"
        if shutil.which("node"):
            os.environ.setdefault("PLAYWRIGHT_NODEJS_PATH", shutil.which("node"))
        pw = resources.enter_context(sync_playwright())
        engine = os.environ.get("COCKPIT_BROWSER", "chromium").lower()
        if engine not in ("chromium", "firefox", "webkit"):
            raise ValueError("COCKPIT_BROWSER must be chromium, firefox or webkit")
        cls.engine = engine
        if engine == "chromium":
            try:
                cls.browser = pw.chromium.launch(channel="chrome")
            except Error:
                cls.browser = pw.chromium.launch()
        else:
            cls.browser = getattr(pw, engine).launch()
        resources.callback(cls.browser.close)

    def setUp(self):
        self.context = self.browser.new_context(
            service_workers="block", viewport={"width": 1440, "height": 900}
        )
        self.addCleanup(self.context.close)
        self.health = 200
        self.reply = {"text": "Fixture draft"}
        self.status = 200
        self.posts = []
        self.unexpected = []
        self.errors = []
        self.context.route("**/*", self.route)
        self.page = self.context.new_page()
        self.page.set_default_timeout(4000)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.assertEqual(self.unexpected, [], "Unexpected external request")
        self.assertEqual(self.errors, [], "Unhandled browser exception")

    def route(self, route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(self.base).netloc:
            self.unexpected.append(url.netloc)
            return route.abort()
        if url.path == "/assets/js/config.js":
            return route.fulfill(content_type="text/javascript", body=f'export const AI_ENDPOINT = "{FIXTURE_PATH}";')
        if url.path == FIXTURE_PATH + "/health":
            return route.fulfill(status=self.health, json={"ok": self.health == 200})
        if url.path == FIXTURE_PATH + "/ai":
            self.posts.append(route.request.post_data_json)
            if self.status == 0:
                return route.abort()
            if isinstance(self.reply, str):
                return route.fulfill(status=self.status, content_type="application/json", body=self.reply)
            return route.fulfill(status=self.status, json=self.reply)
        return route.continue_()

    def visit(self, fragment):
        self.page.goto(self.base + "/" + fragment)
        self.page.locator("main h1").wait_for()

    def capture(self, control):
        with self.page.expect_request(lambda req: req.url.endswith(FIXTURE_PATH + "/ai")) as sent:
            control.click()
        return sent.value.post_data_json

    def test_health_quota_is_distinct_and_stays_local(self):
        self.health = 429
        self.visit("#copilot")
        expect(self.page.locator("#aimode")).to_contain_text(re.compile("quota|rate.limit", re.I))
        expect(self.page.locator("#ai-reconnect")).to_be_visible()
        self.page.locator("[data-sug]").first.click()
        self.page.locator("#askq").fill("Keep this free text local")
        self.page.locator("#askf button").click()
        expect(self.page.locator("#msgs .bot").last).to_contain_text(re.compile("free text stays local", re.I))
        self.assertEqual(self.posts, [], "Quota sample mode sent an inference request")

    def test_incident_alternative_outcome_and_reference_resume(self):
        self.visit("#incident")
        forward = self.page.locator('[data-sim="next"]')
        forward.click()
        forward.click()
        draft = self.page.locator("#ai-upd [data-ai-run]")
        initial = self.capture(draft)
        forward.click()
        forward.click()
        self.assertEqual(self.page.locator("#sim-now .clock .big").inner_text(), "20:00")
        self.page.locator('[data-opt="B"]').click()
        expect(self.page.locator("#sim-now .dres")).to_contain_text("Alternative outcome")
        alternative = self.capture(draft)["context"]["focus"]
        self.assertEqual(alternative["decisionTrail"][0]["outcome"], "alternative")
        self.assertIn("Alternative outcome selected", alternative["operatingPath"])
        self.assertNotRegex(json.dumps(alternative), r"20:09|20:12")
        self.page.locator("[data-continue]").click()
        expect(self.page.locator("#sim-now .callout")).to_contain_text("Reference response resumed")
        resumed = self.capture(draft)["context"]["focus"]
        self.assertIn("Reference response resumed", resumed["operatingPath"])
        self.assertEqual(resumed["decisionTrail"][0]["selected"], "B")
        expect(self.page.locator("#sim-log .logdec")).to_contain_text(re.compile("alternative", re.I))
        self.page.locator('#phases [data-k="4"]').click()
        expect(self.page.locator("#sim-now .dres")).to_contain_text("20:09")
        self.page.locator('#phases [data-k="2"]').click()
        self.assertEqual(self.capture(draft), initial)

    def test_model_output_is_escaped(self):
        self.reply = {"text": '<img src="x" onerror="window.__modelMarkupExecuted = true"> **Safe bold**'}
        self.visit("#copilot")
        self.capture(self.page.locator("[data-sug]").first)
        message = self.page.locator("#msgs .bot").last
        expect(message).to_contain_text('<img src="x"')
        expect(message.locator("img")).to_have_count(0)
        expect(message.locator("b")).to_have_text("Safe bold")
        self.assertFalse(self.page.evaluate("window.__modelMarkupExecuted === true"))

    def test_incident_payload_forward_and_back(self):
        self.visit("#incident")
        forward = self.page.locator('[data-sim="next"]')
        forward.click()
        forward.click()
        early_stage = self.page.locator('#phases [aria-current="step"]').get_attribute("data-k")
        draft = self.page.locator("#ai-upd [data-ai-run]")
        initial = self.capture(draft)
        text = json.dumps(initial, ensure_ascii=False)
        self.assertIn("19:48", text)
        self.assertIn("20:03", text)
        self.assertRegex(text, r"4 of 10|four of ten")
        self.assertNotRegex(text, r"CHG-24790|48 min|CAPA-311|20:30|20:42")
        self.assertEqual(len(self.page.locator("#sim-update dt").all_text_contents()), 5)
        self.assertTrue(self.page.locator("#sim-bridge").is_visible())
        for _ in range(self.page.locator("#phases button").count()):
            if self.page.locator("#sim-now .clock .big").inner_text() == "20:30":
                break
            if not forward.is_enabled():
                self.page.locator('[data-opt="A"]').click()
            forward.click()
        late = json.dumps(self.capture(draft), ensure_ascii=False)
        self.assertRegex(late, r"20:30")
        self.assertRegex(late.lower(), r"restor")
        self.page.locator(f'#phases [data-k="{early_stage}"]').click()
        self.assertEqual(self.capture(draft), initial)

    def test_promote_problem_from_candidate(self):
        self.visit("#problem")
        self.page.locator('[data-promote="CAND-07"]').click()
        receipt = self.page.locator(".promoted").filter(has_text="PRB-0143")
        expect(receipt).to_contain_text("MSP Alpha")
        expect(receipt).to_contain_text("11")
        self.visit("#overview/c-dec")
        expect(self.page.locator('.exstats a[href="#overview/c-dec"] b')).to_have_text("3")
        wifi = self.page.locator("#c-dec .dec").filter(has_text=re.compile("PRB-0143|Wi-Fi roaming"))
        if wifi.count():
            expect(wifi).to_contain_text(re.compile("done|completed|created|promoted", re.I))
        self.visit("#copilot")
        self.status = 502
        self.reply = {"error": "Fixture provider failure"}
        suggestion = self.page.locator("[data-sug]").first
        snapshot = self.capture(suggestion)["context"]
        self.assertIn("PRB-0143", json.dumps(snapshot))
        record = next(c for c in snapshot["problemClusters"] if c["id"] == "CAND-07")
        self.assertEqual([record["problemId"], record["owner"], record["incidents"]], ["PRB-0143", "MSP Alpha", 11])
        self.assertEqual([d["id"] for d in snapshot["decisionsRequired"]], ["D1", "D2", "D3"])
        self.assertEqual(snapshot["sessionDecisions"][0]["owner"], "MSP Alpha")
        answer = self.page.locator("#msgs .bot").last
        expect(answer).to_contain_text("MSP Alpha owns PRB-0143")
        expect(answer).to_contain_text("11 linked incidents")
        expect(answer).not_to_contain_text("promote CAND-07")
        self.visit("#problem")
        expect(receipt).to_have_count(1)
        expect(self.page.locator("[data-promote]")).to_have_count(2)
        self.page.reload()
        expect(self.page.locator('[data-promote="CAND-07"]')).to_be_visible()
        self.visit("#overview/c-dec")
        expect(self.page.locator('.exstats a[href="#overview/c-dec"] b')).to_have_text("4")
        expect(self.page.locator("#c-dec")).to_contain_text("Promote 'Wi-Fi roaming drops, Zone C' to a problem record")
        self.visit("#copilot")
        expect(self.page.locator("#aiBadge")).to_have_text("AI · proxy reachable")
        reset_snapshot = self.capture(suggestion)["context"]
        self.assertEqual(len(reset_snapshot["decisionsRequired"]), 4)
        self.assertEqual(reset_snapshot["sessionDecisions"], [])
        reset_record = next(c for c in reset_snapshot["problemClusters"] if c["id"] == "CAND-07")
        self.assertFalse(reset_record["recordExists"])
        self.assertNotIn("owner", reset_record)
        self.assertNotIn("problemId", reset_record)
        expect(self.page.locator("#msgs .bot").last).to_contain_text("promote CAND-07")

    def test_analytics_loads_only_on_published_host(self):
        # A loopback copy never requests the Cloudflare beacon (any external request fails tearDown).
        self.visit("#overview")
        published = "https://sultan2800.github.io/citywide-service-cockpit/"
        beacons = []

        def serve_published(route):
            path = urlsplit(route.request.url).path
            if path.startswith(FIXTURE_PATH):
                return route.fulfill(json={"ok": True})
            relative = path.removeprefix("/citywide-service-cockpit/") or "index.html"
            if relative == "assets/js/config.js":
                return route.fulfill(content_type="text/javascript", body=f'export const AI_ENDPOINT = "{FIXTURE_PATH}";')
            file = ROOT / relative
            if not file.is_file():
                return route.fulfill(status=404, body="")
            types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg"}
            return route.fulfill(body=file.read_bytes(), content_type=types.get(file.suffix, "application/octet-stream"))

        def capture_beacon(route):
            beacons.append(route.request.url)
            return route.abort()

        self.page.route("https://sultan2800.github.io/**", serve_published)
        self.page.route("https://static.cloudflareinsights.com/**", capture_beacon)
        self.page.goto(published + "#overview")
        self.page.locator("main h1").wait_for()
        script = self.page.locator('script[src="https://static.cloudflareinsights.com/beacon.min.js"]')
        expect(script).to_have_count(1)
        # The beacon reads its token only from data-cf-beacon; a ?token= query loads but sends nothing.
        config = json.loads(script.get_attribute("data-cf-beacon"))
        self.assertRegex(config["token"], r"^[0-9a-f]{32}$")
        self.page.wait_for_timeout(300)
        self.assertEqual(beacons, ["https://static.cloudflareinsights.com/beacon.min.js"], "the published host loads the beacon once")

    def test_record_ids_stay_on_one_line(self):
        # At 360px these identifiers used to break after the hyphen, e.g. "(PRB-" / "0142)".
        self.page.set_viewport_size({"width": 360, "height": 800})
        for fragment in ("#overview", "#change", "#problem", "#model/c-trace"):
            self.visit(fragment)
            self.assertEqual(self.page.evaluate(SPLIT_IDS), [], fragment)
        self.visit("#change")
        expect(self.page.locator("#chg-detail")).to_contain_text("Touches CIs behind 14 repeat incidents (PRB-0142)")
        self.visit("#incident")
        forward = self.page.locator('[data-sim="next"]')
        for _ in range(3):
            forward.click()
        expect(self.page.locator("#sim-bridge")).to_contain_text("PRB-0142")
        self.assertEqual(self.page.evaluate(SPLIT_IDS), [], "incident diagnosis stage")
        self.reply = {"text": "Ask the PRB-0142 owner and the CHG-24817 change authority before approving CHG-24822."}
        self.visit("#copilot")
        self.capture(self.page.locator("[data-sug]").first)
        answer = self.page.locator("#msgs .bot").last
        expect(answer.locator("p").first).to_have_text(self.reply["text"])
        expect(answer.locator(".rid")).to_have_text(["PRB-0142", "CHG-24817", "CHG-24822"])
        self.assertEqual(self.page.evaluate(SPLIT_IDS), [], "live copilot answer")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 360)

    def test_change_selection_and_window_controls(self):
        self.visit("#change")
        detail = self.page.locator("#chg-detail")
        explain = detail.get_by_role("button", name=re.compile("explain this recommendation", re.I))
        for change in ("CHG-24817", "CHG-24850"):
            with self.subTest(change=change):
                self.page.get_by_role("button", name=change, exact=True).click()
                expect(detail.locator("h2")).to_contain_text(change)
                if change == "CHG-24817":
                    expect(detail).to_contain_text("Guest-facing window overlaps the peak freeze")
                    expect(detail).to_contain_text("Shared dependency conflicts with CHG-24822 within the 2-hour recovery buffer")
                    expect(detail).to_contain_text("Backout plan not tested")
                else:
                    expect(detail).to_contain_text("Recommend: Go")
                    expect(detail).to_contain_text("Corporate service, outside guest path")
                    expect(detail).to_contain_text("Saturday evening (freeze applies to guest path only)")
                    expect(detail).to_contain_text("No overlap in the sample schedule and dependency map")
                    expect(detail).not_to_contain_text("Guest-facing window overlaps the peak freeze")
                request = self.capture(explain)
                focused = request["context"]["focus"]["change"]
                self.assertEqual(focused["id"], change)
                if change == "CHG-24817":
                    self.assertTrue(focused["window"]["peakFreeze"])
                    self.assertEqual(focused["window"]["collisions"], ["CHG-24822"])
                else:
                    self.assertFalse(focused["window"]["peakFreeze"])
                    self.assertEqual(focused["window"]["collisions"], [])

    def test_offline_samples_and_reconnect(self):
        self.health = 503
        self.visit("#copilot")
        expect(self.page.locator("#ai-reconnect")).to_be_visible()
        suggestion = self.page.locator("[data-sug]").first
        suggestion.click()
        expect(self.page.locator("#msgs .bot").last).to_contain_text(re.compile("sample|pre-generated", re.I))
        self.page.locator("#askq").fill("Which service owns this exercise?")
        self.page.locator("#askf button").click()
        expect(self.page.locator("#msgs .bot").last).to_contain_text(re.compile("sample|suggest|reconnect", re.I))
        self.assertEqual(self.posts, [], "Sample mode sent an inference request")
        self.health = 200
        self.page.get_by_role("button", name=re.compile("reconnect|retry.*connection|connect.*live", re.I)).first.click()
        expect(self.page.locator("#aimode")).to_contain_text(re.compile("reachable|live mode", re.I))
        expect(self.page.locator("#aiBadge")).to_have_text("AI · proxy reachable")
        self.capture(suggestion)
        expect(self.page.locator("#msgs .bot").last).to_contain_text("Fixture draft")
        expect(self.page.locator("#aiBadge")).to_have_text("AI · live draft verified")

    def test_provider_failure_fixtures(self):
        for status, reply, expected in (
            (429, {"error": "Quota exhausted"}, "quota"),
            (200, {"text": " "}, "empty|invalid|malformed"),
            (200, "invalid json", "invalid|malformed"),
            (0, {}, "connection|network|unreachable"),
        ):
            with self.subTest(status=status, reply=reply):
                self.page.goto("about:blank")
                self.status, self.reply = status, reply
                self.visit("#copilot")
                expect(self.page.locator("#aimode")).to_contain_text(re.compile("reachable|live mode", re.I))
                suggestion = self.page.locator("[data-sug]").first
                self.capture(suggestion)
                expect(self.page.locator("#aimode")).to_contain_text(re.compile(expected, re.I))
                expect(self.page.locator("#msgs .bot").last).to_contain_text("Pre-generated")
                expect(self.page.locator("#ai-reconnect")).to_be_visible()
                count = len(self.posts)
                suggestion.click()
                expect(self.page.locator("#msgs .bot").last).to_contain_text("Pre-generated")
                self.assertEqual(len(self.posts), count)

    def test_public_context_reference_trace_and_controls(self):
        self.visit("#model/c-context")
        context = self.page.locator("#c-context")
        expect(context).to_contain_text("Official public sources reviewed 11 December 2026")
        for fact in (
            "Six Flags Qiddiya City", "Aquarabia", "PlayMaker Studios",
            "National Golf Club", "Speed Park Track", "Gaming & Esports District",
            "Intelligent Command Centre with Deloitte", "Google Transit partnership",
            "Real-time transit data is rolling out progressively", "including SEVEN",
            "No live operational, transit, ticketing or venue links are claimed",
        ):
            expect(context).to_contain_text(fact)
        architecture = self.page.locator("#c-arch")
        expect(architecture).to_contain_text("ServiceNow ITSM, CMDB and Performance Analytics are a proposed reference architecture only")
        expect(architecture).to_contain_text("No production instance or integration is connected to this cockpit")
        trace = self.page.locator("#c-trace")
        for evidence in (
            "Guest Entry & Access · Tier 1, Theme Parks", "OT Access Gateways (East)",
            "MSP Delta: OT gateways", "MSP Alpha: network", "MSP Gamma: applications",
            "Theme Parks service owner owns the outcome", "Leadership measure and recovery evidence",
            "Critical service availability target ≥ 99.90%", "50 consecutive scans",
        ):
            expect(trace).to_contain_text(evidence)
        controls = self.page.locator("#c-controls")
        expect(controls).to_contain_text("Proposed governance controls for validation")
        expect(controls).to_contain_text("not asserted QIC policy or production controls")
        sources = self.page.locator("#c-src")
        expect(sources).to_contain_text("Official Qiddiya pages reviewed 11 December 2026")
        expect(sources.locator("a[href^='https://']")).to_have_count(4)
        expect(sources).to_contain_text(re.compile("real-time transit data is rolling out progressively", re.I))
        expect(sources).not_to_contain_text(re.compile("Google Cloud|PeopleCert|PIF giga-project"))

    def test_mobility_priority_and_recovery(self):
        self.health = 503
        self.visit("#monitoring")
        self.page.locator('a[href="#monitoring/c-mobility"]').first.click()
        case = self.page.locator("#mobility-case")
        assessment = case.locator("[data-assessment] b").first
        expect(assessment).to_contain_text("P3")
        expect(assessment).not_to_contain_text("P1")
        for evidence in ("Mobility Ops Duty Lead", "14 minutes stale", "18:00 AST"):
            expect(case.locator("[data-brief]")).to_contain_text(evidence)
        case.locator('[name="missedDepartures"]').check()
        expect(assessment).to_contain_text("P2")
        expect(case.locator("[data-brief]")).to_contain_text("City Service Operations Manager")
        expect(case.locator("[data-brief]")).to_contain_text("17:55 AST")
        case.locator('[name="safetyExposure"]').check()
        expect(assessment).to_contain_text("P1")
        expect(case.locator("[data-brief]")).to_contain_text("Incident Commander")
        expect(case.locator("[data-brief]")).to_contain_text("17:50 AST, then every 15 minutes")
        case.locator('[name="safetyExposure"]').uncheck()
        case.locator('[name="owner"]').select_option(label="City Service Operations Manager")
        for team in case.locator("[data-coordinate]").all():
            team.check()
        case.locator('[value="cached"]').check()
        expect(case.locator("[data-effect]")).to_contain_text("conflicting guidance")
        case.locator('[value="staffed"]').check()
        case.locator('[name="freshFeed"]').check()
        expect(case.locator("[data-recovery] b")).to_have_text("NOT RECOVERED.")
        case.locator('[name="fieldConfirmed"]').check()
        expect(case.locator("[data-recovery] b")).to_have_text("RECOVERED.")
        briefing = case.locator("[data-brief]")
        for evidence in (
            "180 visitors", "City Service Operations Manager", "17:55", "field",
            "Staff replace automated times", "All three teams are coordinated",
            "Mobility Ops verified two updates", "Venue Ops confirmed accurate guidance",
        ):
            expect(briefing).to_contain_text(evidence)
        case.locator("[data-reset]").click()
        expect(assessment).to_contain_text("P3")
        expect(case.locator("[data-recovery] b")).to_have_text("NOT RECOVERED.")
        self.assertEqual(self.posts, [])

    def test_monitoring_definitions_and_accessible_table(self):
        self.visit("#monitoring/c-fun")
        card = self.page.locator("#c-fun")
        expect(card).to_contain_text("Correlated alerts and user reports both feed incident intake")
        expect(card.locator("#v-fun")).to_contain_text("1,240")
        expect(card.locator("#v-fun")).to_contain_text("18,420")
        severities = card.locator("ul.facts")
        expect(severities).to_contain_text("P2 (High)")
        expect(severities).to_contain_text("46 incidents")
        expect(severities).to_contain_text("P1 (Critical)")
        expect(severities).to_contain_text("3 incidents")
        card.get_by_role("button", name="Table view").click()
        table = card.locator(".tblwrap table")
        expect(table).to_be_visible()
        expect(table).to_contain_text("1,284,000")
        expect(table).to_contain_text("98.6% fewer records after correlation")
        expect(table).to_contain_text("Correlated alerts and user reports entering incident intake")
        expect(table.locator("tbody tr").filter(has_text="P2 (High)")).to_contain_text("46")
        expect(table.locator("tbody tr").filter(has_text="P1 (Critical)")).to_contain_text("3")

    def test_capa_and_supplier_metric_evidence(self):
        self.visit("#overview")
        expect(self.page.locator('.exstats a[href="#problem/c-capa"]')).to_contain_text("34 days past due · open 66 days")
        self.visit("#problem/c-capa")
        oldest = self.page.locator("#c-capa tbody tr").filter(has_text="CAPA-277")
        expect(oldest.locator('td[data-label="Since opening"]')).to_have_text("66 d")
        expect(oldest.locator('td[data-label="Days past due"]')).to_have_text("34 d")
        january = self.page.locator("#c-capa tbody tr").filter(has_text="CAPA-312")
        expect(january.locator('td[data-label="Due"]')).to_have_text("16 Jan 2027")
        expect(january.locator('td[data-label="Days past due"]')).to_have_text("0 d")
        closed = self.page.locator("#c-capa tbody tr").filter(has_text="CAPA-262")
        expect(closed.locator('td[data-label="Days past due"]')).to_have_text("Closed")
        self.visit("#performance/c-melon")
        melon = self.page.locator("#c-melon")
        expect(melon).to_contain_text("Last 30 days · per business service")
        expect(melon).to_contain_text("96.8% supplier SLA versus 58/100 experience")
        melon.get_by_role("button", name="Table view").click()
        guest = melon.locator("tbody tr").filter(has_text="Guest Entry & Access")
        expect(guest).to_contain_text("96.8%")
        expect(guest).to_contain_text("58")
        hand = self.page.locator("#c-hand")
        expect(hand).to_contain_text("79 = 38 + 41")
        expect(hand).to_contain_text("across business services in the last 30 days")
        expect(hand).to_contain_text("not unique tickets")
        expect(hand).to_contain_text("not a Guest Entry-only total")
        expect(hand).to_contain_text("Ticket-level attribution requires ticket-level evidence")
        desk = self.page.locator("#c-desk")
        expect(desk).to_contain_text("RITM-55104 · 24 POS terminals for a new F&B outlet")
        expect(desk).to_contain_text("Gamma fulfils; Delta accepts the network task")
        expect(desk).to_contain_text("8 business-hour fulfilment target · 6h 10m left")
        expect(desk).to_contain_text("Desk escalates when the dependent task misses its OLA")

    def test_mapping_decision_links_to_metric(self):
        self.visit("#overview/c-dec")
        decision = self.page.locator("#c-dec").get_by_role("link", name=re.compile("mapping", re.I))
        decision.focus()
        self.page.keyboard.press("Enter")
        evidence = self.page.locator("#c-mapping")
        expect(evidence).to_be_focused()
        expect(evidence).to_contain_text("61%")
        expect(evidence).to_contain_text("100%")
        expect(evidence).to_contain_text("not coverage of every OT asset")
        expect(evidence).to_contain_text("OT access gateways")

    def test_tour_and_evidence_at_both_widths(self):
        destinations = (
            "#overview/c-brief",
            "#performance/c-melon",
            "#incident/c-exec",
            "#change/chg-detail",
            "#problem/c-clusters",
            "#monitoring/c-mobility",
            "#copilot/askq",
            "#model/c-rights",
        )
        for width in (390, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 850})
                self.visit("?tour")
                tour = self.page.locator("#tour")
                evidence = tour.locator(".tevidence")
                next_button = tour.locator('[data-t="next"]')
                previous_button = tour.locator('[data-t="prev"]')
                resume = self.page.get_by_role("button", name=re.compile("resume tour", re.I))
                self.assertEqual(tour.locator(".tprog i").count(), len(destinations))

                # A deep evidence link survives reload with its station and keyboard resume action.
                self.page.locator('main a[href="#overview/c-brief"]').first.click()
                expect(resume).to_be_visible()
                self.page.reload()
                expect(self.page.locator("#c-brief")).to_be_focused()
                expect(resume).to_be_visible()
                resume.focus()
                self.page.keyboard.press("Enter")
                expect(tour.locator(".tstep")).to_contain_text("1 of 8")
                expect(evidence).to_be_focused()

                # Advance and go back before inspecting every station's own evidence destination.
                next_button.click()
                expect(tour.locator(".tstep")).to_contain_text("2 of 8")
                previous_button.click()
                expect(tour.locator(".tstep")).to_contain_text("1 of 8")
                expect(next_button).to_be_focused()
                for station, destination in enumerate(destinations, start=1):
                    expect(tour.locator(".tstep")).to_contain_text(f"{station} of 8")
                    self.assertEqual(evidence.get_attribute("href"), destination)
                    question = tour.locator(".tbody").inner_text().strip()
                    self.assertTrue(question.endswith("?"))
                    self.assertEqual(question.count("?"), 1)
                    self.assertLessEqual(len(question), 120)
                    for selector in ('[data-t="close"]', '[data-t="prev"]', '[data-t="next"]', ".tevidence"):
                        expect(tour.locator(selector)).to_be_visible()
                    self.assertEqual(previous_button.is_enabled(), station > 1)
                    expect(next_button).to_have_text("Finish" if station == 8 else "Next →")
                    self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

                    if width == 390 and station == 1:
                        # The compact first phone station exposes its evidence action without scrolling.
                        self.assertEqual(self.page.evaluate("window.scrollY"), 0)
                        box = evidence.bounding_box()
                        self.assertIsNotNone(box)
                        self.assertGreaterEqual(box["y"], 0)
                        self.assertLessEqual(box["y"] + box["height"], 850)

                    evidence.focus()
                    self.page.keyboard.press("Enter")
                    target = destination.split("/", 1)[1]
                    expect(self.page.locator("#" + target)).to_be_focused()
                    expect(resume).to_be_visible()
                    expect(tour.locator(".tstep")).to_contain_text(f"{station} of 8")
                    self.assertEqual(tour.locator(".tbody").inner_text().strip(), question)
                    self.assertEqual(self.page.evaluate("location.hash"), destination)
                    self.assertEqual(
                        self.page.evaluate("new URLSearchParams(location.search).get('tour')"),
                        destination.split("/", 1)[0][1:],
                    )
                    self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

                    resume.focus()
                    self.page.keyboard.press("Enter")
                    expect(tour.locator(".tstep")).to_contain_text(f"{station} of 8")
                    expect(evidence).to_be_focused()
                    self.assertEqual(self.page.evaluate("location.hash"), destination.split("/", 1)[0])
                    next_button.click()

                # The eighth Next action finishes explicitly and returns focus to the tour launcher.
                expect(tour).to_be_hidden()
                expect(self.page.locator("#tourBtn")).to_be_focused()
                self.assertEqual(self.page.evaluate("location.search"), "")

                # Exit is also keyboard operable; an ordinary direct link starts no tour.
                self.visit("?tour")
                close = tour.locator('[data-t="close"]')
                close.focus()
                self.page.keyboard.press("Enter")
                expect(tour).to_be_hidden()
                expect(self.page.locator("#tourBtn")).to_be_focused()
                self.assertEqual(self.page.evaluate("location.search"), "")
                self.visit("#overview/c-brief")
                expect(tour).to_be_hidden()
                expect(self.page.locator("#c-brief")).to_be_focused()
                expect(self.page.locator("#tourBtn")).to_contain_text("Guided tour")
                expect(self.page.locator("#tourBtn")).to_have_attribute("aria-expanded", "false")
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)


if __name__ == "__main__":
    unittest.main()

