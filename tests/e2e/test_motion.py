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


def test_bar_matches_lines(page, base):
    page.goto(base + "/tools/kharcha-planner/")
    priced = page.locator('[data-lines] li:not(:has(small:text("Not included")))').count()
    priced = page.evaluate("""() => [...document.querySelectorAll('[data-lines] li')]
        .filter(li => { const v = li.querySelector('strong').textContent; return v !== '—' && v !== 'Rs 0'; }).length""")
    segs = page.locator("[data-bar] [data-seg]")
    assert segs.count() == priced
    total = page.evaluate("[...document.querySelectorAll('[data-bar] [data-seg]')].reduce((n, s) => n + parseFloat(s.style.flexGrow), 0)")
    assert abs(total - 100) < 0.5


def test_total_settles_after_change(page, base):
    page.goto(base + "/tools/kharcha-planner/?d=9")
    expected = page.locator("[data-total]").inner_text()
    page.goto(base + "/tools/kharcha-planner/")
    page.fill("#p-days", "9")
    page.wait_for_timeout(1000)
    assert page.locator("[data-total]").inner_text() == expected


def test_header_has_transition_name(page, base):
    page.goto(base + "/visa/")
    assert page.locator("header.site-header").evaluate("e => getComputedStyle(e).viewTransitionName") == "site-header"


def test_tilt_on_desktop(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/")
        card = pg.locator("[data-tilt]").first
        box = card.bounding_box()
        pg.mouse.move(box["x"] + 5, box["y"] + 5)
        pg.mouse.move(box["x"] + box["width"] * 0.8, box["y"] + box["height"] * 0.3, steps=4)
        ry = card.evaluate("e => e.style.getPropertyValue('--ry')")
        assert ry not in ("", "0deg", "0")
    finally:
        ctx.close()


def test_no_tilt_on_touch(browser, server):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/")
        card = pg.locator("[data-tilt]").first
        card.tap()
        assert card.evaluate("e => e.style.getPropertyValue('--ry')") == ""
    finally:
        ctx.close()


def test_scene_on_hub_and_guide(page, base):
    for path in ("/visa/uk/", "/visa/uk/visit/"):
        page.goto(base + path)
        scene = page.locator('[data-scene="uk"]')
        assert scene.count() == 1, path
        assert scene.locator("[data-layer]").count() == 3, path


def test_scene_parallax_moves(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        layer = pg.locator('[data-scene] [data-layer="landmark"]')
        before = layer.evaluate("e => getComputedStyle(e).transform")
        pg.mouse.move(100, 200)
        pg.mouse.move(1100, 300, steps=5)
        pg.mouse.wheel(0, 200)
        pg.wait_for_timeout(400)
        assert layer.evaluate("e => getComputedStyle(e).transform") != before
    finally:
        ctx.close()


def test_scene_static_reduced_motion(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        layer = pg.locator('[data-scene] [data-layer="landmark"]')
        before = layer.evaluate("e => getComputedStyle(e).transform")
        pg.mouse.move(1100, 300, steps=5)
        pg.mouse.wheel(0, 200)
        pg.wait_for_timeout(400)
        assert layer.evaluate("e => getComputedStyle(e).transform") == before
    finally:
        ctx.close()


def test_sections_reveal(page, base):
    page.goto(base + "/visa/uk/visit/")
    page.wait_for_timeout(300)
    section = page.locator("section#official")
    assert "is-in" not in (section.get_attribute("class") or "")
    section.scroll_into_view_if_needed()
    page.wait_for_timeout(1000)
    assert "is-in" in section.get_attribute("class")
    assert section.evaluate("e => getComputedStyle(e).opacity") == "1"


def test_nothing_hidden_reduced_motion(browser, server):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        pg.wait_for_timeout(300)
        assert pg.locator("[data-reveal]").count() > 3
        assert pg.evaluate("[...document.querySelectorAll('[data-reveal]')].every(e => getComputedStyle(e).opacity === '1')")
    finally:
        ctx.close()


def test_content_visible_without_javascript(browser, server):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        assert pg.locator("[data-reveal]").count() > 3
        opacities = [pg.locator("[data-reveal]").nth(i).evaluate("e => getComputedStyle(e).opacity") for i in range(pg.locator("[data-reveal]").count())]
        assert set(opacities) == {"1"}
    finally:
        ctx.close()


def test_fee_counts_up_to_value(page, base):
    page.goto(base + "/visa/uk/visit/")
    fee = page.locator('[data-fact="fee"] [data-count]')
    final = fee.get_attribute("data-final")
    fee.scroll_into_view_if_needed()
    page.wait_for_timeout(1200)
    assert fee.inner_text() == final


def test_fact_on_screen_not_reset(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 1000})
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        fee = pg.locator('[data-fact="fee"] [data-count]')
        seen = set()
        for _ in range(8):
            seen.add(fee.inner_text())
            pg.wait_for_timeout(100)
        assert seen == {fee.get_attribute("data-final")}
    finally:
        ctx.close()
