def _context(browser, server, **kw):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, **kw)
    pg = ctx.new_page()
    pg.set_default_timeout(10000)
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.globe_requests = []
    pg.on("request", lambda r: "globe" in r.url and pg.globe_requests.append(r.url))
    return ctx, pg


def test_poster_in_html(page, base):
    for path in ("/", "/ur/"):
        page.goto(base + path)
        assert page.locator("svg[data-globe-poster]").count() == 1, path


def test_globe_skipped_with_reduced_motion(browser, server):
    ctx, pg = _context(browser, server, reduced_motion="reduce")
    try:
        pg.goto(server + "/")
        pg.wait_for_timeout(2500)
        assert pg.globe_requests == []
        assert pg.locator("canvas[data-globe]").count() == 0
        assert pg.locator("svg[data-globe-poster]").is_visible()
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
        assert pg.locator("svg[data-globe-poster]").is_visible()
        assert pg.errors == []
    finally:
        ctx.close()
