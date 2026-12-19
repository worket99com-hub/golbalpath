def no_overflow(page):
    return page.evaluate("document.documentElement.scrollWidth") <= 390


def test_country_cards_have_flag_and_map(page, base):
    page.goto(base + "/visa/")
    assert page.locator(".card img.flag").count() == 11
    assert page.locator(".card img.card-map").count() == 11
    assert no_overflow(page)


def test_home_country_list_has_flags(page, base):
    for path in ("/", "/ur/"):
        page.goto(base + path)
        assert page.locator(".countries a img.flag").count() == 11, path


def test_country_page_flag_map_and_faint_background(page, base):
    page.goto(base + "/visa/uk/")
    assert page.locator('h1 img.flag[src="/flags/uk.svg"]').count() == 1
    bg = page.locator('.hero img.flag-bg[src="/flags/uk.svg"]')
    assert bg.count() == 1 and bg.get_attribute("aria-hidden") == "true"
    assert page.locator('.hero img.hero-map[src="/maps/uk.svg"]').count() == 1


def test_guide_page_flag_and_background(page, base):
    page.goto(base + "/visa/uae/visit/")
    assert page.locator('h1 img.flag[src="/flags/uae.svg"]').count() == 1
    assert page.locator('.hero img.flag-bg[src="/flags/uae.svg"]').count() == 1
    assert no_overflow(page)


def test_schengen_uses_eu_flag_and_pakistan_guides_have_none(page, base):
    page.goto(base + "/visa/schengen/")
    assert page.locator('.hero img.flag-bg[src="/flags/schengen.svg"]').count() == 1
    page.goto(base + "/pakistan/passport/")
    assert page.locator(".hero img.flag-bg").count() == 0


def test_compare_headers_have_flags(page, base):
    page.goto(base + "/tools/compare/")
    page.locator("[data-head] img.flag").first.wait_for()
    assert page.locator("[data-head] img.flag").count() == 3
    assert no_overflow(page)


def test_checker_country_choices_have_flags(page, base):
    page.goto(base + "/tools/visa-checker/")
    assert page.locator("[data-step] .opt img.flag").count() == 11


def test_about_credits_images(page, base):
    page.goto(base + "/about/")
    text = page.locator("main").inner_text()
    assert "Blue Marble" in text and "Natural Earth" in text and "flag-icons" in text
