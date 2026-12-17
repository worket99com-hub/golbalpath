import gzip


def test_picker_navigates_to_guide(page, base):
    page.goto(base + "/")
    page.select_option("#pick-country", "turkey")
    page.check('input[name="purpose"][value="visit"]')
    page.click("#pick-go")
    page.wait_for_url("**/visa/turkey/visit/")
    assert page.errors == []


def test_unoffered_purpose_is_disabled(page, base):
    page.goto(base + "/")
    page.select_option("#pick-country", "turkey")
    assert page.locator('input[name="purpose"][value="work"]').is_disabled()
    page.select_option("#pick-country", "uae")
    assert page.locator('input[name="purpose"][value="work"]').is_enabled()
    assert page.locator('input[name="purpose"][value="visit"]').is_disabled()


def test_urdu_home(page, base):
    page.goto(base + "/ur/")
    html = page.locator("html")
    assert html.get_attribute("lang") == "ur"
    assert html.get_attribute("dir") == "rtl"
    for path in ["/", "/ur/"]:
        page.goto(base + path)
        langs = sorted(page.locator('link[rel="alternate"][hreflang]').evaluate_all("els => els.map(e => e.hreflang)"))
        assert langs == ["en", "ur"], (path, langs)


def test_home_js_budget(browser, base):
    ctx = browser.new_context()
    pg = ctx.new_page()
    total = 0
    bodies = []
    pg.on("response", lambda r: bodies.append(r) if r.url.endswith(".js") else None)
    pg.goto(base + "/")
    pg.wait_for_load_state("networkidle")
    for r in bodies:
        if "globe" in r.url:
            continue
        total += len(gzip.compress(r.body()))
    ctx.close()
    assert total <= 100 * 1024, total


def test_language_switch_visible_on_phone(page, base):
    page.goto(base + "/visa/")
    box = page.locator("header a.lang").bounding_box()
    assert box is not None and box["x"] >= 0 and box["x"] + box["width"] <= 390
