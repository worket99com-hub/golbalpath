def _total(page):
    return page.locator("[data-total]").inner_text()


def test_planner_updates_and_persists(page, base):
    page.goto(base + "/tools/kharcha-planner/")
    page.wait_for_selector("[data-total]")
    before = _total(page)
    page.fill("#p-days", "7")
    page.dispatch_event("#p-days", "input")
    page.wait_for_function("() => location.search.includes('d=7')")
    assert _total(page) != before
    assert "Rs " in _total(page)
    page.reload()
    assert page.input_value("#p-days") == "7"
    assert page.locator("[data-line] .est").count() >= 1
    assert page.locator("form [data-ad-slot]").count() == 0
    after = page.evaluate(
        """() => { const r = document.querySelector('[data-result]'); const a = document.querySelector('[data-ad-slot="result"]');
                   return !!(r && a && (r.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)); }"""
    )
    assert after
    assert page.errors == []


def test_planner_on_guide(page, base):
    page.goto(base + "/visa/turkey/visit/")
    page.wait_for_selector("#kharcha-planner [data-total]")
    assert page.input_value("#p-city") == "istanbul"


def test_planner_no_fare(page, base):
    page.goto(base + "/tools/kharcha-planner/")
    page.select_option("#p-origin", "PEW")
    page.wait_for_function("() => location.search.includes('o=PEW')")
    flights = page.locator('[data-line="flights"]').inner_text()
    assert "No fare data" in flights
    assert "NaN" not in page.locator("body").inner_text()


def test_planner_bad_url_still_renders(page, base):
    page.goto(base + "/tools/kharcha-planner/?d=-5&t=999&s=xyz&c=nowhere&m=13")
    page.wait_for_selector("[data-total]")
    assert page.input_value("#p-days") == "1"
    assert page.input_value("#p-travellers") == "10"
    assert "NaN" not in page.locator("body").inner_text()
    assert page.errors == []


def test_client_rendered_lines_keep_layout(page, base):
    page.goto(base + "/tools/kharcha-planner/?d=6")
    page.wait_for_selector('[data-line="visa"]')
    assert page.eval_on_selector('[data-line="visa"]', "e => getComputedStyle(e).display") == "grid"
    assert page.eval_on_selector('[data-line] .est', "e => getComputedStyle(e).borderStyle") == "dashed"


def test_required_insurance_without_price_is_flagged(page, base):
    page.goto(base + "/visa/uae/visit/")
    assert "Required for this visa" in page.locator("#kharcha-planner").inner_text()


def test_schengen_trip_includes_insurance(page, base):
    page.goto(base + "/visa/germany/visit/")
    assert "Travel insurance" in page.locator("#kharcha-planner").inner_text()
