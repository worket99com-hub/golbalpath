def test_home_renders(page, base):
    resp = page.goto(base + "/")
    assert resp.status == 200
    assert page.locator("html").get_attribute("lang") == "en"
    assert "GlobalPath" in page.title()
    header = page.locator("header")
    assert header.locator('a[href="/visa/"]').count() >= 1
    assert header.locator('a[href="/tools/kharcha-planner/"]').count() >= 1
    footer = page.locator("footer")
    assert footer.locator('a[href="/privacy/"]').count() == 1
    assert footer.locator('a[href="/disclaimer/"]').count() == 1
    assert footer.locator('a[href^="mailto:worket99.com@gmail.com"]').count() >= 1
    assert page.errors == []


import pytest


@pytest.mark.parametrize("path", ["/", "/ur/", "/visa/uk/visit/", "/tools/kharcha-planner/", "/tools/checklist/", "/pakistan/protector/"])
def test_no_horizontal_overflow_on_mobile(page, base, path):
    page.goto(base + path)
    widths = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    assert widths[0] <= widths[1], f"{path} scrolls sideways: {widths}"


@pytest.mark.parametrize("path", ["/visa/uk/", "/visa/australia/visit/"])
def test_no_horizontal_overflow_with_scene(page, base, path):
    page.goto(base + path)
    page.mouse.wheel(0, 300)
    page.wait_for_timeout(300)
    widths = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    assert widths[0] <= widths[1], f"{path} scrolls sideways: {widths}"
