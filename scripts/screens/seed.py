"""Builds the demo account the screenshots show, on a throwaway Studio (local_studio.py): Fernbrook's three notebooks.

Quarry: its script (New notebook), 24 examples, 9 tests of its own, Train v1 (it gets two tests wrong), a fix in the
chat, Train v2 (every test right, live). Ledger: the script page's analyst, trained once. Scout: written, never trained.
"""
import json
import re
import time
import urllib.error
import urllib.request

import quarry

ACCOUNT = {"name": "Ryan Tian", "email": "ryan@fernbrook.example", "company": "Fernbrook", "password": "correct-horse-battery",
           "agree": True}

LEDGER = """Your name is Ledger.
You were made by our analytics team to answer questions about our data with exact numbers.
You sound like a careful analyst: calm, precise, short sentences, no hype.
You always give the number first, then how you got it.
You always say which table and which rows a number came from.
You never round unless asked, and you never guess a number that isn't in the data.
Don't call a difference a trend until you've seen at least three periods.
Revenue is recognized when an order ships, not when it's placed.
Our fiscal year starts in February.
A customer is active if they ordered in the last 90 days."""

SCOUT = """Your name is Scout.
You help Fernbrook's support team find the right help article for a customer's question.
You sound friendly and brief.
You always link the one article that answers the question.
You never promise a refund."""


class Api:
    def __init__(self, url):
        self.url, self.cookie = url, None

    def call(self, method, path, body=None):
        headers = {"Content-Type": "application/json"}
        if self.cookie:
            headers["Cookie"] = self.cookie
        req = urllib.request.Request(self.url + path, method=method, headers=headers,
                                     data=None if body is None else json.dumps(body).encode())
        try:
            r = urllib.request.urlopen(req, timeout=60)
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"{method} {path}: {e.code} {e.read().decode()[:300]}") from None
        if r.headers.get("Set-Cookie"):
            self.cookie = r.headers["Set-Cookie"].split(";")[0]
        return json.loads(r.read() or b"null")

    def wait_training(self, ai, timeout=300):
        t0 = time.time()
        while time.time() - t0 < timeout:
            job = self.call("GET", f"/api/studio/ais/{ai}/train").get("job")
            if not job or job.get("state") in ("done", "failed", "stopped", "error"):
                return job
            time.sleep(0.5)
        raise RuntimeError(f"{ai}'s training didn't finish in {timeout} s")

    def wait_tests(self, ai, timeout=120):
        t0 = time.time()
        while time.time() - t0 < timeout:
            job = self.call("GET", f"/api/studio/ais/{ai}/exam").get("job")
            if not job or job.get("state") not in ("running", "queued"):
                return
            time.sleep(0.5)


def signup(api):
    try:
        api.call("POST", "/api/studio/signup", ACCOUNT)
    except RuntimeError:   # (made by an earlier run on the same state)
        api.call("POST", "/api/studio/login", {"email": ACCOUNT["email"], "password": ACCOUNT["password"]})
    return api.cookie


def create(api, script):
    """a notebook from its script, as New notebook's Save without training makes it -> its id"""
    return api.call("POST", "/api/studio/ais", {"genesis": {"v": 2, "script": script, "pipeline": "learn", "learn_now": False}})["ai"]["id"]


def write_new_notebook(page, url, script):
    """New notebook (#/new) with the script typed and read by the panel beside it"""
    page.goto(url + "/studio#/new")
    page.locator("#f-script").fill(script)
    page.locator(".se-mirror .se-mark").first.wait_for(state="attached")
    page.wait_for_timeout(600)


def save_new_notebook(page):
    page.get_by_role("button", name="Save without training").click()
    page.wait_for_url(re.compile(r"#/ai/[^/]+/script$"))
    return re.search(r"#/ai/([^/]+)/script", page.url).group(1)


def build(api, quarry_id, while_v1_trains=None):
    """everything after Quarry's script: its lessons, tests, two versions and a fix; then Ledger and Scout.
    while_v1_trains(quarry_id): called once v1's run has started"""
    q = quarry_id
    api.call("POST", f"/api/studio/ais/{q}/examples/import", {"csv": quarry.examples_csv()})
    for question, must, must_not, ideal in quarry.TESTS:
        api.call("POST", f"/api/studio/ais/{q}/exam/tests", {"q": question, "must": must, "must_not": must_not, "ideal": ideal})
    api.call("POST", f"/api/studio/ais/{q}/train")
    if while_v1_trains:
        while_v1_trains(q)
    api.wait_training(q)
    api.wait_tests(q)
    # the fix: v1 counts revenue when an order is placed; the chat's answer is fixed to count it when it ships
    session = "shots" + "0" * 27
    lines = []
    req = urllib.request.Request(api.url + f"/api/studio/ais/{q}/chat", method="POST",
                                 data=json.dumps({"session": session, "message": "What was revenue last month?"}).encode(),
                                 headers={"Content-Type": "application/json", "Cookie": api.cookie})
    for raw in urllib.request.urlopen(req, timeout=60):
        if raw.strip():
            lines.append(json.loads(raw))
    done = next(x for x in lines if x.get("type") == "done")
    api.call("POST", f"/api/studio/ais/{q}/chat/fix", {"session": session, "message_id": done["message_id"],
                                                       "answer": quarry.TEST_ANSWERS["What was revenue last month?"]})
    api.call("POST", f"/api/studio/ais/{q}/train")
    api.wait_training(q)
    api.wait_tests(q)
    ledger = create(api, LEDGER)
    api.call("POST", f"/api/studio/ais/{ledger}/train")
    api.wait_training(ledger)
    api.wait_tests(ledger)
    scout = create(api, SCOUT)
    api.call("POST", "/api/studio/agent-keys", {"name": "Claude Code"})   # (Settings > Account > Agent mode)
    return {"quarry": q, "ledger": ledger, "scout": scout}
