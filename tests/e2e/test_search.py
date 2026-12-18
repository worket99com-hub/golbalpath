def test_search_finds_germany(page, base):
    page.goto(base + "/search/?q=Germany")
    link = page.locator('.pagefind-ui__result-link[href*="/visa/germany/"]').first
    link.wait_for()
    assert page.errors == []


def test_header_has_search_link(page, base):
    page.goto(base + "/")
    assert page.locator('header a[href="/search/"]').count() == 1
    nav = page.locator("header nav")
    assert nav.locator('a[href="/tools/compare/"]').count() == 1
    assert nav.locator('a[href="/tools/interview-practice/"]').count() == 1


def test_search_unavailable_message(page, base):
    page.route("**/pagefind/**", lambda route: route.abort())
    page.goto(base + "/search/?q=visa")
    page.get_by_text("Search is not available right now").wait_for()
    assert page.errors == []


def test_home_lists_new_tools(page, base):
    page.goto(base + "/")
    tools = page.locator("a.tool")
    assert tools.filter(has=page.locator('xpath=self::a[@href="/tools/compare/"]')).count() == 1
    assert page.locator('a.tool[href="/tools/interview-practice/"]').count() == 1


def test_checker_is_linked_from_home_and_header(page, base):
    page.goto(base + "/")
    assert page.locator('a.tool[href="/tools/visa-checker/"]').count() == 1
    assert page.locator('header nav a[href="/tools/visa-checker/"]').count() == 1
    page.goto(base + "/ur/")
    assert page.locator('a.tool[href="/tools/visa-checker/"]').count() == 1
