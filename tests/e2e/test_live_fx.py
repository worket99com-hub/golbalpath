import json

FIXTURE = {"result": "success", "base_code": "PKR", "time_last_update_unix": 1797552000,
           "rates": {"PKR": 1, "USD": 0.004, "EUR": 0.0035, "GBP": 0.0025, "AED": 0.0130, "SAR": 0.0133, "QAR": 0.0130,
                     "CAD": 0.0052, "AUD": 0.0055, "TRY": 0.1700}}


def _ctx(browser, server, live=True):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    if live:
        ctx.route("https://open.er-api.com/**", lambda r: r.fulfill(status=200, content_type="application/json",
                                                                      headers={"access-control-allow-origin": "*"}, body=json.dumps(FIXTURE)))
    else:
        ctx.route("https://open.er-api.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.set_default_timeout(5000)
    return ctx, pg


def test_planner_uses_live_rate(browser, server):
    ctx, pg = _ctx(browser, server)
    try:
        pg.goto(server + "/tools/kharcha-planner/?c=new-york&d=5&t=1&s=standard&m=3")
        pg.wait_for_function("document.querySelector('[data-rate-note]').textContent.includes(\"today's\")")
        hotel = pg.locator('[data-line="hotel"] strong').inner_text()
        assert hotel == "Rs 2,50,000", hotel  # 4 nights x USD 250 x Rs 250
    finally:
        ctx.close()


def test_planner_falls_back_when_api_fails(browser, server):
    ctx, pg = _ctx(browser, server, live=False)
    try:
        pg.goto(server + "/tools/kharcha-planner/")
        pg.wait_for_timeout(500)
        assert "checked on" in pg.locator("[data-rate-note]").inner_text()
    finally:
        ctx.close()


def test_guide_fee_uses_live_rate(browser, server):
    ctx, pg = _ctx(browser, server)
    try:
        pg.goto(server + "/visa/uk/visit/")
        pg.wait_for_function("document.querySelector('[data-fact=\"fee\"] [data-money-amount]').textContent === 'Rs 54,000'")
        assert "today's" in pg.locator(".read > [data-rate-note]").inner_text()
    finally:
        ctx.close()
