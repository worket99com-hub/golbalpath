import struct
from urllib.parse import unquote


def test_card_download_is_square_png(page, base):
    page.goto(base + "/tools/kharcha-planner/?d=6&t=2")
    page.wait_for_selector("[data-share-card]")
    with page.expect_download() as dl:
        page.click("[data-share-card]")
    path = dl.value.path()
    data = open(path, "rb").read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    w, h = struct.unpack(">II", data[16:24])
    assert (w, h) == (1080, 1080)
    assert page.errors == []


def test_whatsapp_link_has_total_and_state(page, base):
    page.goto(base + "/tools/kharcha-planner/?d=6&t=2")
    href = page.locator("[data-share-wa]").get_attribute("href")
    assert href.startswith("https://wa.me/?text=")
    text = unquote(href.split("text=", 1)[1])
    total = page.locator("[data-total]").inner_text()
    assert total in text
    assert "/tools/kharcha-planner/?" in text and "d=6" in text and "t=2" in text
