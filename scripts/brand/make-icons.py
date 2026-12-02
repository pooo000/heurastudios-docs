"""Draws the docs' icons and link-preview image from the Corantic logo kit (the SVGs beside this file: the Shear mark's
full, six-line and four-line cuts, and the lockup with the outlined wordmark):

    public/favicon.svg         the four-line cut (16 to 23 px), black, white in dark mode
    public/favicon.ico         16 (four-line), 32 and 48 (six-line): white mark on a black rounded tile
    public/favicon-32.png      the 32 tile
    public/icon-512.png        the full mark on the black rounded tile
    public/apple-touch-icon.png  180, full-bleed black (iOS rounds it), the full mark
    public/og-image.png        1200 x 630: the logo (six-line cut) and "Docs", the tagline, docs.corantic.com, the notebook

    python3 scripts/brand/make-icons.py      (needs Playwright with Chromium, Pillow, and npm install for the font)
"""
import io
import re
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PUBLIC = ROOT / "public"
FONTS = ROOT / "node_modules" / "@fontsource" / "roboto-mono" / "files"
TAGLINE = "A post-training platform for non-machine learning specialists."


def svg(name, color):
    return (HERE / f"{name}.svg").read_text().strip().replace('stroke="#000"', f'stroke="{color}"').replace('fill="#000"', f'fill="{color}"')


def inner(name):
    """the <svg>'s viewBox and its drawing, to place inside another <svg>"""
    s = (HERE / f"{name}.svg").read_text()
    return re.search(r'viewBox="([^"]+)"', s).group(1), re.search(r"<svg[^>]*>(.*)</svg>", s, re.S).group(1)


def tile(cut, size, rounded=True, pad=0.2):
    """white mark on black; rounded like the old icons (22.5% corners), or full-bleed"""
    radius = f"{round(size * 0.225)}px" if rounded else "0"
    inset = round(size * pad)
    return f"""<div style="width:{size}px;height:{size}px;background:#000;border-radius:{radius};display:grid;place-items:center">
      <div style="width:{size - 2 * inset}px;height:{size - 2 * inset}px">{svg(cut, '#fff').replace('<svg ', '<svg width="100%" height="100%" ')}</div></div>"""


def shot(page, html, w, h, transparent=True):
    page.set_viewport_size({"width": w, "height": h})
    page.set_content(f"<!doctype html><html><body style='margin:0;background:transparent'>{html}</body></html>")
    page.wait_for_timeout(50)
    return Image.open(io.BytesIO(page.screenshot(omit_background=transparent, clip={"x": 0, "y": 0, "width": w, "height": h})))


def og(page):
    light = (FONTS / "roboto-mono-latin-300-normal.woff2").as_uri()
    mark_vb, mark = inner("mark-six")   # (the kit's cut for 24 to 63 px)
    notebook = (PUBLIC / "screens" / "notebook-light.webp").as_uri()
    html = f"""<!doctype html><html><head><style>
      @font-face {{ font-family: RM; font-weight: 300; src: url({light}) format("woff2"); }}
      body {{ margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #fff; color: #000; font-family: RM, monospace;
             font-weight: 300; position: relative; }}
      .logo {{ position: absolute; left: 72px; top: 62px; display: flex; align-items: center; gap: 14px; }}
      .logo svg {{ width: 48px; height: 48px; }}
      .word {{ font-size: 34px; letter-spacing: -0.02em; line-height: 1; padding-bottom: 3px; }}
      .docs {{ font-size: 26px; color: #5f5f5f; padding-left: 16px; margin-left: 4px; border-left: 2px solid #e6e6e6; line-height: 34px; }}
      h1 {{ position: absolute; left: 72px; top: 178px; width: 540px; margin: 0; font-weight: 300; font-size: 44px; line-height: 1.16;
            letter-spacing: -0.045em; word-spacing: -0.18em; }}
      .url {{ position: absolute; left: 72px; bottom: 62px; font-size: 22px; color: #5f5f5f; letter-spacing: -0.01em; }}
      .panel {{ position: absolute; left: 652px; top: 118px; width: 640px; height: 600px; background: #f3f3f3; border-radius: 28px; }}
      .panel img {{ position: absolute; left: 40px; top: 40px; width: 880px; border-radius: 10px; box-shadow: 0 1px 0 #e3e3e3, 0 0 0 1px #e6e6e6; }}
    </style></head><body>
      <div class="logo"><svg viewBox="{mark_vb}">{mark}</svg>
        <span class="word">corantic</span><span class="docs">Docs</span></div>
      <h1>{TAGLINE[:-1].replace('non-machine', '<span style="white-space:nowrap">non-machine</span>')}</h1>
      <div class="url">docs.corantic.com</div>
      <div class="panel"><img src="{notebook}" alt=""></div>
    </body></html>"""
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(html)
    page.set_viewport_size({"width": 1200, "height": 630})
    page.goto(Path(f.name).as_uri())
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    return Image.open(io.BytesIO(page.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630}))).convert("RGB")


def main():
    four = (HERE / "mark-four.svg").read_text().strip()
    (PUBLIC / "favicon.svg").write_text(
        four.replace('stroke="#000"', 'class="m"').replace(
            "><g ", "><style>.m{stroke:#000}@media (prefers-color-scheme:dark){.m{stroke:#fff}}</style><g ", 1) + "\n")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_page(device_scale_factor=1)
        i16 = shot(page, tile("mark-four", 16, pad=0.14), 16, 16)
        i32 = shot(page, tile("mark-six", 32, pad=0.16), 32, 32)
        i48 = shot(page, tile("mark-six", 48, pad=0.17), 48, 48)
        i32.save(PUBLIC / "favicon-32.png")
        i48.save(PUBLIC / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[i16, i32])
        shot(page, tile("mark", 512, pad=0.19), 512, 512).save(PUBLIC / "icon-512.png")
        shot(page, tile("mark", 180, rounded=False, pad=0.19), 180, 180, transparent=False).convert("RGB").save(PUBLIC / "apple-touch-icon.png")
        og(page).save(PUBLIC / "og-image.png", optimize=True)
        b.close()
    for f in ["favicon.svg", "favicon.ico", "favicon-32.png", "icon-512.png", "apple-touch-icon.png", "og-image.png"]:
        print(f, (PUBLIC / f).stat().st_size)


if __name__ == "__main__":
    main()
