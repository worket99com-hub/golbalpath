def test_passport_on_guide(page, base):
    page.goto(base + "/visa/uk/visit/")
    stamp = page.locator("[data-passport] [data-stamp]").inner_text()
    assert "United Kingdom" in stamp and "Visit visa" in stamp


def test_passport_static_when_reduced_motion(browser, server):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        cover = pg.locator("[data-passport-cover]")
        assert cover.evaluate("e => getComputedStyle(e).animationName") == "none"
        assert cover.evaluate("e => getComputedStyle(e).transform") != "none"
    finally:
        ctx.close()
