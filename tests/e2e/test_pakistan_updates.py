import xml.etree.ElementTree as ET
import urllib.request


def test_pakistan_index_and_guide(page, base):
    page.goto(base + "/pakistan/")
    links = page.locator('main a[href^="/pakistan/"]')
    assert links.count() >= 2
    page.goto(base + "/pakistan/police-certificate/")
    assert page.locator("ol.steps li").count() >= 1
    assert page.locator(".verified").count() >= 1
    assert page.locator("[data-fact] a.src").count() >= 1


def test_agent_check_links_oep_list(page, base):
    page.goto(base + "/pakistan/agent-check/")
    assert page.locator('a[href="https://beoe.gov.pk/index.php/performance-of-oeps"]').count() >= 1


def test_updates_newest_first(page, base):
    page.goto(base + "/updates/")
    dates = page.locator("article time").evaluate_all("els => els.map(e => e.getAttribute('datetime'))")
    assert len(dates) >= 1
    assert dates == sorted(dates, reverse=True)
    page.locator("article a").first.click()
    assert page.locator("h1").count() == 1
    assert page.locator('a.src[href^="https://"]').count() >= 1


def test_rss_is_valid(base):
    body = urllib.request.urlopen(base + "/updates/rss.xml").read()
    root = ET.fromstring(body)
    assert root.tag == "rss"
    assert len(root.findall("./channel/item")) >= 1


def test_guide_tables_are_styled(page, base):
    page.goto(base + "/pakistan/protector/")
    th = page.locator("main table th").first
    assert th.evaluate("e => getComputedStyle(e).textAlign") in ("start", "left")
    td = page.locator("main table td").first
    assert td.evaluate("e => getComputedStyle(e).borderBottomStyle") == "solid"
