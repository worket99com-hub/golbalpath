import json
import struct
import urllib.request


def _get(base, path):
    with urllib.request.urlopen(base + path) as r:
        return r.status, r.headers.get("content-type", ""), r.read()


def test_manifest_is_linked_and_valid(page, base):
    page.goto(base + "/")
    assert page.locator('link[rel="manifest"][href="/manifest.webmanifest"]').count() == 1
    assert page.locator('link[rel="apple-touch-icon"]').count() == 1
    status, _, body = _get(base, "/manifest.webmanifest")
    assert status == 200
    m = json.loads(body)
    assert m["name"] == "GlobalPath"
    assert m["start_url"] == "/"
    assert m["display"] == "standalone"
    assert m["theme_color"] == "#05161A"
    sizes = {i["sizes"] for i in m["icons"]}
    assert {"192x192", "512x512"} <= sizes
    assert any(i.get("purpose") == "maskable" for i in m["icons"])
    assert {s["url"] for s in m["shortcuts"]} == {"/tools/kharcha-planner/", "/tools/checklist/"}


def test_icons_are_pngs_of_declared_size(base):
    _, _, body = _get(base, "/manifest.webmanifest")
    for icon in json.loads(body)["icons"]:
        status, ctype, png = _get(base, icon["src"])
        assert status == 200 and png[:8] == b"\x89PNG\r\n\x1a\n", icon["src"]
        w, h = struct.unpack(">II", png[16:24])
        assert f"{w}x{h}" == icon["sizes"], icon["src"]


def _controlled(page, base, path):
    page.goto(base + path)
    page.evaluate("navigator.serviceWorker.ready")
    if not page.evaluate("!!navigator.serviceWorker.controller"):
        page.reload()
    page.wait_for_function("!!navigator.serviceWorker.controller")


def test_service_worker_controls_page(page, base):
    _controlled(page, base, "/")
    assert page.evaluate("navigator.serviceWorker.controller.scriptURL").endswith("/sw.js")


def test_visited_guide_opens_offline(page, base):
    _controlled(page, base, "/visa/uk/visit/")
    page.goto(base + "/visa/uk/visit/")
    page.context.set_offline(True)
    page.reload()
    assert "United Kingdom" in page.locator("h1").inner_text()


def test_unvisited_page_shows_offline_page(page, base):
    _controlled(page, base, "/visa/uk/visit/")
    page.goto(base + "/visa/uk/visit/")
    page.context.set_offline(True)
    page.goto(base + "/visa/italy/study/")
    assert "saved on this phone" in page.locator("main").inner_text()
    page.wait_for_selector('[data-saved] a[href="/visa/uk/visit/"]')


def test_offline_not_in_sitemap(base):
    with urllib.request.urlopen(base + "/sitemap-0.xml") as r:
        assert "/offline/" not in r.read().decode()


IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"


def test_install_hidden_by_default(page, base):
    page.goto(base + "/")
    assert page.locator("[data-install]").is_hidden()


def test_install_shows_after_beforeinstallprompt(page, base):
    page.goto(base + "/")
    page.evaluate("""() => { const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = () => { window.__prompted = true; return Promise.resolve(); };
      e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }""")
    btn = page.locator("[data-install]")
    assert btn.is_visible()
    btn.click()
    assert page.evaluate("window.__prompted === true")


def _iphone(browser, server, standalone=False):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, user_agent=IPHONE_UA)
    if standalone:
        ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true })")
    pg = ctx.new_page()
    pg.set_default_timeout(5000)
    pg.goto(server + "/")
    return ctx, pg


def test_iphone_gets_add_to_home_sheet(browser, server):
    ctx, pg = _iphone(browser, server)
    try:
        btn = pg.locator("[data-install]")
        assert btn.is_visible()
        btn.click()
        assert "Add to Home Screen" in pg.locator("dialog[open]").inner_text()
    finally:
        ctx.close()


def test_install_hidden_when_standalone(browser, server):
    ctx, pg = _iphone(browser, server, standalone=True)
    try:
        assert pg.locator("[data-install]").is_hidden()
    finally:
        ctx.close()
