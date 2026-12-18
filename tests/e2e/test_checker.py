URL = "/tools/visa-checker/"


def pick(page, value):
    page.locator(f'[data-step] input[value="{value}"]').check()
    page.click("[data-next]")


def walk(page, *, country="uk", purpose="visit", employment="employed", years="3plus", income="400kplus",
         savings="50,00,000", seasoned="yes", days="14", travelled="schengen_uk_us", refusals="none",
         ties=("family", "property"), payer="self"):
    pick(page, country)
    pick(page, purpose)
    pick(page, employment)
    if employment in ("employed", "business"):
        pick(page, years)
    pick(page, income)
    page.fill('[data-step] input[name="q-savings"]', savings)
    page.click("[data-next]")
    pick(page, seasoned)
    pick(page, days)
    pick(page, travelled)
    pick(page, refusals)
    for t in ties:
        page.locator(f'[data-step] input[value="{t}"]').check()
    page.click("[data-next]")
    pick(page, payer)
    page.locator("[data-result]").wait_for()


def test_strong_visit_file(page, base):
    page.goto(base + URL)
    walk(page)
    assert page.locator("[data-band]").inner_text() == "Strong"
    assert page.locator("[data-disclaimer]").is_visible()
    assert page.errors == []


def test_weak_file_lists_gaps_with_links(page, base):
    page.goto(base + URL)
    walk(page, employment="unemployed", income="lt50k", savings="50000", seasoned="no", travelled="none",
         refusals="two_plus", ties=())
    assert page.locator("[data-band]").inner_text() == "Weak"
    assert page.locator('[data-gaps] a[href="/visa/uk/visit/#documents"]').count() >= 1
    assert page.locator("[data-gaps] li").count() >= 4


def test_back_keeps_answer(page, base):
    page.goto(base + URL)
    pick(page, "uk")
    pick(page, "visit")
    page.click("[data-back]")
    assert page.locator('[data-step] input[value="visit"]').is_checked()


def test_roman_urdu_switch_keeps_step_and_is_remembered(page, base):
    page.goto(base + URL)
    pick(page, "uk")
    page.click('[data-lang] button[value="ru"]')
    assert page.locator("[data-step] [data-q-text]").inner_text() == "Kis qisam ka visa?"
    page.reload()
    assert page.locator("[data-step] [data-q-text]").inner_text() == "Aap kis mulk ka visa lena chahte hain?"


def test_savings_with_rs_and_commas(page, base):
    page.goto(base + URL)
    walk(page, savings="Rs 2,50,000")
    assert "Rs 2,50,000" in page.locator("[data-have]").inner_text()


def test_schengen_offers_visit_only(page, base):
    page.goto(base + URL)
    pick(page, "schengen")
    assert page.locator('[data-step] input[name="q-purpose"]').count() == 1


def test_nothing_stored_or_sent(page, base):
    seen = []
    page.on("request", lambda r: seen.append(r.url))
    page.goto(base + URL)
    walk(page)
    assert page.url == base + URL
    keys = page.evaluate("Object.keys(localStorage)")
    assert set(keys) <= {"gp-checker-lang", "gp-fx-v1"}
    assert all(u.startswith(base) or u.startswith("https://open.er-api.com/") for u in seen), seen


def test_no_overflow_and_points_table(page, base):
    page.goto(base + URL)
    assert page.locator("table.points").count() >= 3
    walk(page)
    assert page.evaluate("document.documentElement.scrollWidth") <= 390


def test_privacy_page_explains_the_checker(page, base):
    page.goto(base + "/privacy/")
    assert "visa chance checker" in page.locator("main").inner_text().lower()
