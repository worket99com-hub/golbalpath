def test_set_page_lists_every_question(page, base):
    page.goto(base + "/tools/interview-practice/us-visit/")
    assert page.locator("[data-qa] > li").count() == 9
    assert page.locator("h1").inner_text().startswith("US B1/B2")


def test_flashcards_flip_and_move(page, base):
    page.goto(base + "/tools/interview-practice/uk-visit/")
    page.click("[data-flip]")
    assert "flipped" in page.locator("[data-card]").get_attribute("class")
    assert page.locator("[data-card-checks]").inner_text().startswith("That the trip has a clear")
    page.click("[data-next]")
    assert page.locator("[data-counter]").inner_text() == "2 / 8"
    page.locator("[data-flashcards]").focus()
    page.keyboard.press("ArrowRight")
    assert page.locator("[data-counter]").inner_text() == "3 / 8"


def test_index_lists_seven_sets(page, base):
    page.goto(base + "/tools/interview-practice/")
    assert page.locator(".set").count() == 7
