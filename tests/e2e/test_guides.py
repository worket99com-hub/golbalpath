import json


def test_turkey_visit_guide(page, base):
    resp = page.goto(base + "/visa/turkey/visit/")
    assert resp.status == 200
    h1 = page.locator("h1").inner_text()
    assert "Turkey" in h1
    fee = page.locator('[data-fact="fee"]')
    assert "Rs " in fee.inner_text()
    assert fee.locator("a.src").get_attribute("href").startswith("https://")
    assert page.locator('[data-fact="processing"]').count() == 1
    assert "Last verified" in page.locator(".verified").first.inner_text()
    assert page.locator('a[data-apply]').get_attribute("href").startswith("https://")
    order = page.evaluate(
        """() => ['summary','documents','kharcha','timeline','refusal','official','faq']
             .map(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY : null; })"""
    )
    assert None not in order, order
    assert order == sorted(order), order
    assert page.locator("#kharcha-planner").count() == 1
    ld = [json.loads(s) for s in page.locator('script[type="application/ld+json"]').all_inner_texts()]
    assert any(x.get("@type") == "BreadcrumbList" for x in ld)
    assert page.errors == []


def test_country_hub_lists_only_offered_purposes(page, base):
    page.goto(base + "/visa/turkey/")
    assert page.locator('a[href="/visa/turkey/visit/"]').count() >= 1
    assert page.locator('a[href="/visa/turkey/work/"]').count() == 0


def test_unlisted_purpose_is_404(page, base):
    resp = page.goto(base + "/visa/turkey/work/")
    assert resp.status == 404


def test_visa_index_lists_countries(page, base):
    page.goto(base + "/visa/")
    assert page.locator('a[href="/visa/turkey/"]').count() >= 1


def test_work_warning(page, base):
    page.goto(base + "/visa/uae/work/")
    w = page.locator('[data-warning="work"]')
    assert w.count() == 1
    assert "punishable" in w.inner_text()
    assert page.locator('[data-warning="work"] a[href="https://beoe.gov.pk/"]').count() == 1


def test_ad_slots_are_hidden_without_publisher(page, base):
    page.goto(base + "/visa/turkey/visit/")
    slots = page.locator("[data-ad-slot]")
    assert slots.count() >= 2
    for i in range(slots.count()):
        assert slots.nth(i).is_hidden()


def test_refusal_rate_and_funds_facts_render(page, base):
    page.goto(base + "/visa/uk/visit/")
    assert "44%" in page.locator('[data-fact="refusal"]').inner_text()
    page.goto(base + "/visa/uk/study/")
    funds = page.locator('[data-fact="funds"]').inner_text()
    assert "Rs " in funds
