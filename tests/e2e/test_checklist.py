from urllib.parse import unquote


def test_profile_changes_the_list(page, base):
    page.goto(base + "/tools/checklist/?g=turkey-visit")
    page.wait_for_selector("[data-item]")
    page.select_option("#c-employment", "employed")
    items = page.locator("[data-item]").all_inner_texts()
    assert any("NOC" in t for t in items)
    page.select_option("#c-employment", "business")
    items = page.locator("[data-item]").all_inner_texts()
    assert not any("NOC" in t for t in items)
    assert any("NTN" in t for t in items)
    page.check("#c-sponsor")
    assert any("Sponsor" in t for t in page.locator("[data-item]").all_inner_texts())
    assert page.errors == []


def test_ticks_survive_reload(page, base):
    page.goto(base + "/tools/checklist/?g=turkey-visit")
    page.wait_for_selector("[data-item] input[type=checkbox]")
    boxes = page.locator("[data-item] input[type=checkbox]")
    boxes.nth(0).check()
    boxes.nth(1).check()
    page.reload()
    page.wait_for_selector("[data-item] input[type=checkbox]")
    boxes = page.locator("[data-item] input[type=checkbox]")
    assert boxes.nth(0).is_checked() and boxes.nth(1).is_checked()
    assert "2 /" in page.locator("[data-progress]").inner_text()


def test_print_and_share(page, base):
    page.add_init_script("window.__printed = false; window.print = () => { window.__printed = true; };")
    page.goto(base + "/tools/checklist/?g=turkey-visit")
    page.wait_for_selector("[data-item]")
    page.click("[data-print]")
    assert page.evaluate("window.__printed") is True
    page.emulate_media(media="print")
    assert page.locator("header.site-header").is_hidden()
    assert page.locator("footer.site-footer").is_hidden()
    page.emulate_media(media="screen")
    href = page.locator("[data-check-wa]").get_attribute("href")
    assert href.startswith("https://wa.me/?text=")
    first = page.locator("[data-item] .title").first.inner_text()
    assert first in unquote(href)


def test_blocked_storage_does_not_break(page, base):
    page.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });")
    page.goto(base + "/tools/checklist/?g=turkey-visit")
    page.wait_for_selector("[data-item] input[type=checkbox]")
    page.locator("[data-item] input[type=checkbox]").first.check()
    assert "1 /" in page.locator("[data-progress]").inner_text()
    assert page.errors == []


def test_checklist_embedded_in_guide(page, base):
    page.goto(base + "/visa/turkey/visit/")
    assert page.locator("#documents [data-checklist]").count() == 1


def test_client_rendered_items_keep_layout(page, base):
    page.goto(base + "/tools/checklist/?g=turkey-visit")
    page.wait_for_selector("[data-item] label")
    assert page.eval_on_selector("[data-item] label", "e => getComputedStyle(e).display") == "flex"
