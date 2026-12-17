import re
from html.parser import HTMLParser
from pathlib import Path

DIST = Path(__file__).resolve().parents[2] / "dist"


class Scan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.meta = {}
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1 += 1
        if tag == "meta" and (a.get("name") or a.get("property")):
            self.meta[a.get("name") or a.get("property")] = a.get("content", "")
        if tag == "script" and a.get("src"):
            self.scripts.append(a["src"])


def pages():
    return [p for p in DIST.rglob("index.html") if "admin" not in p.parts]


def test_every_page_has_one_h1_description_and_og_image():
    assert len(pages()) >= 10
    for p in pages():
        s = Scan()
        s.feed(p.read_text())
        rel = p.relative_to(DIST)
        assert s.h1 == 1, (rel, s.h1)
        d = s.meta.get("description", "")
        assert 50 <= len(d) <= 160, (rel, len(d), d)
        og = s.meta.get("og:image", "")
        assert og.startswith("https://") and "/og/" in og, (rel, og)
        local = DIST / re.sub(r"^https://[^/]+/", "", og)
        assert local.exists(), (rel, og)


def test_sitemap_and_robots():
    sm = "".join(x.read_text() for x in DIST.glob("sitemap-*.xml"))
    assert "/visa/turkey/visit/" in sm
    robots = (DIST / "robots.txt").read_text()
    assert "sitemap-index.xml" in robots
    assert "Disallow: /admin/" in robots


def test_no_third_party_scripts_without_ids():
    for p in pages():
        s = Scan()
        s.feed(p.read_text())
        joined = " ".join(s.scripts)
        assert "googletagmanager" not in joined and "googlesyndication" not in joined, p


def test_legal_pages(page, base):
    for path in ["/about/", "/contact/", "/privacy/", "/disclaimer/"]:
        assert page.goto(base + path).status == 200
    page.goto(base + "/privacy/")
    text = page.locator("main").inner_text()
    assert "AdSense" in text and "cookies" in text.lower()
    assert "European Economic Area" in text and "consent" in text.lower()
    page.goto(base + "/contact/")
    assert page.locator('main a[href^="mailto:worket99.com@gmail.com"]').count() >= 1
