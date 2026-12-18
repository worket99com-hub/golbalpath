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
