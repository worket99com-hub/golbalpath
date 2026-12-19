def _context(browser, server, **kw):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, **kw)
    pg = ctx.new_page()
    pg.set_default_timeout(10000)
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.globe_requests = []
    pg.on("request", lambda r: "globe" in r.url and not r.url.endswith("/globe/poster.webp") and pg.globe_requests.append(r.url))
    return ctx, pg


def test_poster_in_html(page, base):
    for path in ("/", "/ur/"):
        page.goto(base + path)
        assert page.locator('[data-globe-poster] img[src="/globe/poster.webp"]').count() == 1, path
        assert page.locator("[data-globe-poster] svg path[data-borders]").count() == 1, path


def test_logo_is_a_real_earth(page, base):
    page.goto(base + "/")
    assert page.locator('header img[src="/brand/earth-64.webp"]').count() == 1


def test_globe_skipped_with_reduced_motion(browser, server):
    ctx, pg = _context(browser, server, reduced_motion="reduce")
    try:
        pg.goto(server + "/")
        pg.wait_for_timeout(2500)
        assert pg.globe_requests == []
        assert pg.locator("canvas[data-globe]").count() == 0
        assert pg.locator("[data-globe-poster]").is_visible()
    finally:
        ctx.close()


def test_globe_skipped_with_save_data(browser, server):
    ctx, pg = _context(browser, server)
    ctx.add_init_script("Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) })")
    try:
        pg.goto(server + "/")
        pg.wait_for_timeout(2500)
        assert pg.globe_requests == []
        assert pg.locator("canvas[data-globe]").count() == 0
    finally:
        ctx.close()


def test_globe_mounts(browser, server):
    ctx, pg = _context(browser, server)
    try:
        pg.goto(server + "/")
        pg.wait_for_selector('canvas[data-globe][data-ready="1"]', state="attached")
        assert "is-live" in pg.locator("[data-globe-root]").get_attribute("class")
        assert pg.errors == []
    finally:
        ctx.close()


def test_globe_pick_sets_picker(page, base):
    page.goto(base + "/")
    page.evaluate("document.querySelector('[data-globe-root]').dispatchEvent(new CustomEvent('globe:pick', { detail: 'uk' }))")
    assert page.locator("#pick-country").input_value() == "uk"
    assert page.locator('input[name="purpose"][value="study"]').is_enabled()


def test_globe_failure_keeps_poster(browser, server):
    ctx, pg = _context(browser, server)
    ctx.add_init_script("""(() => { const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; })()""")
    try:
        pg.goto(server + "/")
        pg.wait_for_timeout(3000)
        assert pg.locator("[data-globe-poster]").is_visible()
        assert pg.errors == []
    finally:
        ctx.close()


def test_globe_loads_real_earth_and_borders(browser, server):
    ctx, pg = _context(browser, server)
    try:
        pg.goto(server + "/")
        pg.wait_for_selector('canvas[data-globe][data-ready="1"]', state="attached")
        pg.wait_for_timeout(1500)
        assert any(u.endswith("/globe/earth-1k.webp") for u in pg.globe_requests), pg.globe_requests
        assert any(u.endswith("/globe/borders.json") for u in pg.globe_requests), pg.globe_requests
        assert pg.errors == []
    finally:
        ctx.close()


def test_globe_works_without_texture(browser, server):
    ctx, pg = _context(browser, server)
    ctx.route("**/globe/earth-*.webp", lambda r: r.abort())
    ctx.route("**/globe/borders.json", lambda r: r.abort())
    try:
        pg.goto(server + "/")
        pg.wait_for_selector('canvas[data-globe][data-ready="1"]', state="attached")
        pg.wait_for_timeout(1000)
        assert pg.errors == []
    finally:
        ctx.close()
