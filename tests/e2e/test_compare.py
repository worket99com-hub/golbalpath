def test_default_table_has_three_countries(page, base):
    page.goto(base + "/tools/compare/")
    heads = page.locator("[data-head] th").all_inner_texts()
    assert heads[1:] == ["United Kingdom", "Germany", "United States"]
    assert page.locator('[data-row="trip"] td').count() == 3


def test_changing_a_country_updates_url_and_table(page, base):
    page.goto(base + "/tools/compare/")
    page.select_option("#cmp-1", "qatar")
    assert "c=uk,qatar,usa" in page.url
    assert page.locator("[data-head] th").nth(2).inner_text() == "Qatar"


def test_missing_purpose_says_no_guide(page, base):
    page.goto(base + "/tools/compare/?c=uk,qatar&p=study")
    assert page.locator('[data-row="fee"] td').nth(1).inner_text() == "No guide yet"
    assert page.locator('input[name="cmp-purpose"][value="study"]').is_checked()


def test_compare_no_page_overflow(page, base):
    page.goto(base + "/tools/compare/")
    widths = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    assert widths[0] <= widths[1], widths
