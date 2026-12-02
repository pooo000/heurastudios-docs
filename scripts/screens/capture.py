"""Takes the docs' screenshots of the Studio, in light and dark: public/screens/<name>-light.webp and <name>-dark.webp,
with their sizes in src/data/screens.json (the <Screenshot> component reads them).

The Studio is the real app (a checkout of heurastudios-app, its `live` branch), run here on 127.0.0.1 with the stand-ins
its own browser tests use (local_studio.py), and Fernbrook's demo notebooks built in it first (seed.py). Nothing touches
production or a real account. Needs Python 3.11+, Playwright with Chromium, Pillow, and the docs' node_modules (npm
install: the wordmark's font). The app still calls itself Heura Studios, so each shot shows it as Corantic (rebrand()).

    python3 scripts/screens/capture.py --app ../heurastudios-app                     # every shot, a fresh Studio
    python3 scripts/screens/capture.py --app ../heurastudios-app --only chat,api     # some shots
    python3 scripts/screens/capture.py --app ../heurastudios-app --state /tmp/shots  # keep (or reuse) the Studio's data
"""
import argparse
import io
import json
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))

import local_studio  # noqa: E402
import quarry  # noqa: E402
import seed  # noqa: E402

VIEW = {"width": 1280, "height": 800}   # the window, in CSS pixels; shots are taken at twice that
MAX_WIDTH = 1600                       # widest a saved shot is, in pixels
PUBLIC = "https://app.heurastudios.com"   # where the Studio is, in place of this throwaway one's address
COLORS = {"quarry": "#1e40ff", "ledger": "#0e5e3a", "scout": "#6b2a6b"}   # pine, foam, iris: no gold or rose dot


# ── framing ───────────────────────────────────────────────────────────
def box(page, selector):
    b = page.locator(selector).first.bounding_box()
    if not b:
        raise RuntimeError(f"nothing to frame: {selector}")
    return b


def frame_of(page, frame):
    """a shot's clip, in CSS pixels, or None for the whole window. frame: None; ("el", selector[, pad]); ("rect", x, y,
    w, h); ("below", selector, height): the element's top-left, the window's width from there, that tall"""
    if frame is None:
        return None
    kind = frame[0]
    if kind == "el":
        b, pad = box(page, frame[1]), (frame[2] if len(frame) > 2 else 0)
        x, y = max(0, b["x"] - pad), max(0, b["y"] - pad)
        return {"x": x, "y": y, "width": min(VIEW["width"] - x, b["width"] + 2 * pad),
                "height": min(VIEW["height"] - y, b["height"] + 2 * pad)}
    if kind == "rect":
        return {"x": frame[1], "y": frame[2], "width": frame[3], "height": frame[4]}
    if kind == "below":
        b = box(page, frame[1])
        return {"x": b["x"], "y": b["y"], "width": b["width"], "height": frame[2]}
    raise ValueError(frame)


TIDY = """(local) => {   // the throwaway Studio's address reads as the Studio's own
  const swap = (s) => s.split(local).join(%s).split(local.replace('http://', '')).join(%s);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.nodeValue.includes('127.0.0.1')) n.nodeValue = swap(n.nodeValue);
  for (const f of document.querySelectorAll('input, textarea')) if (f.value.includes('127.0.0.1')) f.value = swap(f.value);
  if (document.activeElement && !document.activeElement.matches('[role=combobox], .se-input, textarea')) document.activeElement.blur();
}""" % (json.dumps(PUBLIC), json.dumps(PUBLIC.replace("https://", "")))


def rebrand_css():
    """the app still calls itself Heura Studios: in the shots its bar carries Corantic's logo instead (the logo kit's
    six-line Shear mark, in the bar's ink, and the wordmark "corantic" in Roboto Mono Light, as on the Corantic
    redesign's recordings)"""
    import base64
    from urllib.parse import quote
    mark = (ROOT / "scripts" / "brand" / "mark-six.svg").read_text().strip()
    font = ROOT / "node_modules" / "@fontsource" / "roboto-mono" / "files" / "roboto-mono-latin-300-normal.woff2"
    if not font.exists():
        raise SystemExit("npm install first: the wordmark's font (Roboto Mono Light) comes from node_modules")
    woff2 = base64.b64encode(font.read_bytes()).decode()
    return (
        '@font-face { font-family: "Corantic Wordmark"; font-weight: 300; font-style: normal;'
        f' src: url(data:font/woff2;base64,{woff2}) format("woff2"); }}\n'
        f'.logo-mark {{ --mark: url("data:image/svg+xml,{quote(mark)}"); aspect-ratio: 1 / 1 !important; }}\n'
        '.topbar .logo-mark { width: 22px !important; }\n'
        '.topbar .logo { gap: 8px; }\n'
        '.logo-word { font-family: "Corantic Wordmark", "Roboto Mono", monospace !important; font-weight: 300 !important;'
        ' font-size: 16px !important; letter-spacing: -0.02em !important; }\n'
    )


REBRAND = """() => {   // "Heura Studios" in the page's text reads as Corantic (the models keep their Heura names)
  const swap = (s) => s.replace(/Heura Studios'(?=\\s)/g, "Corantic's").replace(/Heura Studios/g, 'Corantic')
    .replace(/\\bheura-studios\\b/g, 'corantic');
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/Heura Studios|heura-studios/.test(n.nodeValue)) n.nodeValue = swap(n.nodeValue);
  for (const f of document.querySelectorAll('input, textarea')) if (/Heura Studios|heura-studios/.test(f.value)) f.value = swap(f.value);
  for (const w of document.querySelectorAll('.logo-word')) w.textContent = 'corantic';
  return document.fonts.ready.then(() => true);
}"""


def rebrand(page):
    page.add_style_tag(content=rebrand_css())
    page.evaluate(REBRAND)
    page.wait_for_timeout(150)


def save(png, name, theme, out, sizes):
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGB")
    if im.width > MAX_WIDTH:
        im = im.resize((MAX_WIDTH, round(im.height * MAX_WIDTH / im.width)), Image.LANCZOS)
    path = out / f"{name}-{theme}.webp"
    im.save(path, "WEBP", quality=84, method=6)
    sizes[name] = {"width": im.width, "height": im.height}
    print(f"  {path.name}  {im.width}x{im.height}  {path.stat().st_size // 1024} KB", flush=True)


# ── what each shot does before it's taken ─────────────────────────────
def ask(question):
    def run(page, ids):
        page.get_by_role("textbox", name="Message").first.fill(question)
        page.keyboard.press("Enter")
        page.get_by_role("button", name="Fix").last.wait_for()
        page.wait_for_timeout(400)
    return run


def palette(query):
    def run(page, ids):
        page.keyboard.press("Control+k")
        dialog = page.get_by_role("dialog", name="Command palette")
        dialog.wait_for()
        dialog.get_by_role("combobox").fill(query)
        page.wait_for_timeout(500)
    return run


def console_tab(tab):
    def run(page, ids):
        page.locator(".nb-console").first.wait_for()
        page.locator(".nb-console-tab", has_text=tab).first.click()
        page.wait_for_timeout(600)
    return run


def node(label):
    """opens a node of the pipeline's canvas, by its label"""
    def run(page, ids):
        page.locator(".pp-canvas").get_by_text(label, exact=True).first.click()
        page.wait_for_timeout(900)
    return run


def agent_mode(page, ids):
    """Settings > Account, at Agent mode (its key made by seed.build)"""
    section = page.locator("#a-agents").locator("xpath=ancestor::section[1]")   # (the id is its heading's)
    section.get_by_role("table", name="Agent keys").wait_for()
    page.locator("#a-agents").evaluate("e => e.scrollIntoView({block: 'start'})")   # (its heading at the top)
    page.wait_for_timeout(500)


# name: (address, ready, frame, before). {quarry} is Quarry's id
SHOTS = {
    "notebooks": ("#/", ".ai-row", None, None),
    "notebook": ("#/ai/{quarry}/script", ".se-mark", None, None),
    "script-editor": ("#/ai/{quarry}/script", ".se-mark", ("rect", 0, 112, 940, 236), None),
    "learns": ("#/ai/{quarry}/learns", ".nb-center", ("rect", 0, 112, 940, 470), None),
    "examples": ("#/ai/{quarry}/examples", ".example-row", ("el", ".nb-main"), None),
    "fixes": ("#/ai/{quarry}/fixes", ".nb-center", ("rect", 0, 112, 940, 300), None),
    "rules": ("#/ai/{quarry}/rules", ".nb-center", ("el", ".nb-main"), None),
    "tests": ("#/ai/{quarry}/tests", ".hexagon", None, None),
    "chat": ("#/ai/{quarry}/chat", ".nb-center", None, ask("Which customers haven't ordered in 90 days?")),
    "release": ("#/ai/{quarry}/training", ".nb-console", ("el", ".nb-console"), console_tab("run")),
    "output": ("#/ai/{quarry}/script", ".nb-side", ("el", ".nb-section[data-section=output]"), None),
    "pipeline": ("#/ai/{quarry}/pipeline", ".pp-node", None, None),
    "pipeline-train": ("#/ai/{quarry}/pipeline", ".pp-node", None, node("train.md")),
    "pipeline-gate": ("#/ai/{quarry}/pipeline", ".pp-node", None, node("gate.md")),
    "website": ("#/ai/{quarry}/pipeline", ".pp-node", None, node("website")),
    "api": ("#/ai/{quarry}/api", ".nb-center", ("rect", 0, 112, 940, 590), None),
    "datasets": ("#/datasets", ".ds-card", None, None),
    "base-models": ("#/models", ".models-section", None, None),
    "palette": ("#/ai/{quarry}/script", ".se-mark", None, palette("train")),
    "connections": ("#/settings/connections", ".settings-dialog", None, None),
    "agent-mode": ("#/settings/account", ".settings-dialog", None, agent_mode),
}
RUNNING = {   # taken while Quarry's v1 trains, held part way (so only when the Studio is built fresh)
    "training": ("#/ai/{quarry}/training", ".nb-console", None, console_tab("run")),
    "run": ("#/ai/{quarry}/training", ".nb-console", ("el", ".nb-console"), console_tab("run")),
    "run-log": ("#/ai/{quarry}/training", ".nb-console", ("el", ".nb-console"), console_tab("log")),
    "live-events": ("#/events", "h1", None, None),
}


def fresh_page(browser, url, cookie, theme):
    """a page in a context of its own: the notebook keeps its open tabs in the browser, so one shot's tabs never
    show up in the next"""
    ctx = browser.new_context(color_scheme=theme, viewport=VIEW, device_scale_factor=2,
                              bypass_csp=True)   # (the wordmark's font comes in as data, which the app's CSP refuses)
    name, value = cookie.split("=", 1)
    ctx.add_cookies([{"name": name, "value": value, "url": url}])
    return ctx.new_page()


def shoot(browser, url, cookie, ids, shots, out, sizes, theme):
    for name, (address, ready, frame, before) in shots.items():
        page = fresh_page(browser, url, cookie, theme)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url + "/studio" + address.format(**ids))
        page.locator(ready).first.wait_for(timeout=20000)
        page.wait_for_timeout(900)   # (fonts, the live channel's first word, panels sliding in)
        if before:
            before(page, ids)
        rebrand(page)
        page.evaluate(TIDY, url)
        png = page.screenshot(clip=frame_of(page, frame), animations="disabled")
        save(png, name, theme, out, sizes)
        if errors:
            raise RuntimeError(f"{name} ({theme}): {errors}")
        page.context.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--app", required=True, help="a checkout of heurastudios-app (its live branch)")
    ap.add_argument("--state", help="the Studio's data folder: kept, and reused when it has Fernbrook's notebooks")
    ap.add_argument("--only", help="shot names, comma-separated")
    ap.add_argument("--out", default=str(ROOT / "public" / "screens"))
    ap.add_argument("--manifest", default=str(ROOT / "src" / "data" / "screens.json"))
    args = ap.parse_args()
    state = Path(args.state or tempfile.mkdtemp(prefix="heura-shots-"))
    state.mkdir(parents=True, exist_ok=True)
    out, manifest = Path(args.out), Path(args.manifest)
    out.mkdir(parents=True, exist_ok=True)
    only = set(args.only.split(",")) if args.only else None
    want = lambda table: {k: v for k, v in table.items() if only is None or k in only}   # noqa: E731

    url, stop = local_studio.start(args.app, state)
    from studio import billing   # (the app, loaded by local_studio)
    api = seed.Api(url)
    cookie = seed.signup(api)
    billing.cmd_comp(argparse.Namespace(email=seed.ACCOUNT["email"], plan="studio", note="docs screenshots"))
    ids_file = state / "ids.json"
    sizes = json.loads(manifest.read_text()) if manifest.exists() else {}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        if ids_file.exists():
            ids = json.loads(ids_file.read_text())
            if want(RUNNING):
                raise SystemExit(f"{', '.join(want(RUNNING))}: taken while v1 trains, so only on a fresh --state")
        else:
            print("building Fernbrook's notebooks", flush=True)
            pace = state / "step_seconds"

            def while_v1_trains(quarry_id):   # v1 held part way, photographed, let go
                running = want(RUNNING)
                if not running:
                    return
                t0 = time.time()
                while (api.call("GET", f"/api/studio/ais/{quarry_id}/train").get("job") or {}).get("progress", {}).get("step", 0) < 5:
                    if time.time() - t0 > 120:
                        raise RuntimeError("v1 never got to step 5")
                    time.sleep(0.2)
                pace.write_text("900")
                for theme in ("light", "dark"):
                    browser = pw.chromium.launch()
                    shoot(browser, url, cookie, {"quarry": quarry_id}, running, out, sizes, theme)
                    browser.close()
                pace.write_text("0.25")

            pace.write_text("1" if want(RUNNING) else "0.25")   # (slow enough to catch v1 at step 5)
            ids = seed.build(api, seed.create(api, quarry.SCRIPT), while_v1_trains)
            for key, color in COLORS.items():
                api.call("PATCH", f"/api/studio/ais/{ids[key]}", {"color": color})
            ids_file.write_text(json.dumps(ids))
        for theme in ("light", "dark"):
            print(theme, flush=True)
            browser = pw.chromium.launch()
            if only is None or "new-notebook" in only:   # New notebook with Quarry's script typed (not saved)
                page = fresh_page(browser, url, cookie, theme)
                seed.write_new_notebook(page, url, quarry.SCRIPT)
                rebrand(page)
                save(page.screenshot(animations="disabled"), "new-notebook", theme, out, sizes)
                page.context.close()
            shoot(browser, url, cookie, ids, want(SHOTS), out, sizes, theme)
            browser.close()
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(dict(sorted(sizes.items())), indent=2) + "\n")
    stop()
    print(f"{len(sizes)} shots in {manifest.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
