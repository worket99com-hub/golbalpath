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
