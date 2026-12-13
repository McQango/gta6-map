"""Check the built app with Playwright in a fresh iPhone-sized browser context."""
import json
import os
import sys
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173/gta6-map/"
KEY = "gta6-leonida-real-v3"


def check(browser):
    p = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("dialog", lambda d: d.accept("Second") if d.type == "prompt" else d.accept())
    p.route("https://fonts.**", lambda r: r.abort())
    p.set_default_timeout(20000)

    def click(label):
        p.get_by_text(label, exact=True).first.click()

    def state():
        return json.loads(p.evaluate("key=>localStorage.getItem(key)", KEY))

    def png():
        img = p.locator("#map-preview")
        img.wait_for()
        return img.evaluate("""async el => {
          await el.decode()
          const bytes = await (await fetch(el.src)).arrayBuffer()
          if (new DataView(bytes).getUint32(0) !== 0x89504E47) throw Error('Invalid PNG')
          return [el.naturalWidth,el.naturalHeight]
        }""")

    params = urlencode([
        ("stop", "L1"),
        ("stop", json.dumps(dict(name="Test", gx=1580, gy=2700, description="Text <img>"))),
        ("pin", json.dumps(dict(name="Other", gx=1290, gy=2550))),
        ("only", "1"), ("chapter", "3"), ("preview", "view")
    ])
    p.goto(BASE + "?" + params, wait_until="domcontentloaded")
    assert png() == [780, 1688]
    for label, size in [("Centre crop", [468, 1012]), ("Full map", [2048, 2048])]:
        old = p.locator("#map-preview").get_attribute("src")
        click(label)
        p.wait_for_function("old=>document.querySelector('#map-preview')?.src!==old", arg=old)
        assert png() == size
    p.get_by_label("Close snapshot").click()
    assert p.locator(".linked-target").count() == 3
    p.locator(".temporary").first.click()
    assert p.get_by_text("Text <img>").count() == 1
    click("Save to my pins")
    p.locator(".link-exit").click()
    p.get_by_text("Ch. 4").first.click()
    assert state()["customPins"][0]["title"] == "Test"
    click("My playthrough")
    click("New game")
    p.get_by_text("Chapter 1").first.wait_for()
    assert state()["customPins"] == []
    assert state()["journal"]["percent"] == 0
    click("Switch")
    click("Reset progress")
    click("Back up & reset")
    assert state()["library"]["others"][0]["archived"]
    p.get_by_text("Archive & backups").click()
    p.get_by_text("Restore ·").first.click()
    click("Switch")
    assert state()["journal"]["percent"] == 72.3
    assert state()["customPins"][0]["title"] == "Test"
    click("Map views & presets")
    click("Blank map")
    click("Save current view")
    assert state()["journal"]["presets"][0]["layout"]["visibility"]["blank"]
    p.reload(wait_until="domcontentloaded")
    p.get_by_text("Ch. 4").first.wait_for()
    p.locator(".leaflet-tile-loaded").first.wait_for()
    assert not p.locator(".leaflet-marker-icon").count()
    click("Tools")
    p.get_by_label("Export PNG").click()
    assert png() == [780, 1688]
    assert not errors, errors
    print("Passed mobile links, PNGs, runs, backup recovery and blank preset")


if __name__ == "__main__":
    with sync_playwright() as runtime:
        engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
        options = {"executable_path": os.getenv("CHROMIUM_PATH")} if engine == "chromium" else {}
        with getattr(runtime, engine).launch(**options) as client:
            check(client)
