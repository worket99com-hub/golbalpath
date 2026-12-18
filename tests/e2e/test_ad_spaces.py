from conftest import DIST

WITH_ADS = [
    "index.html", "ur/index.html", "visa/uk/index.html", "visa/uk/visit/index.html", "pakistan/passport/index.html",
    "tools/kharcha-planner/index.html", "tools/compare/index.html", "tools/visa-checker/index.html",
    "tools/interview-practice/uk-visit/index.html", "updates/2026-07-uk-schengen-refusals/index.html",
]
WITHOUT_ADS = ["search/index.html", "offline/index.html", "privacy/index.html", "contact/index.html", "tools/checklist/index.html"]


def test_content_pages_have_an_ad_space():
    for p in WITH_ADS:
        assert "data-ad-slot" in (DIST / p).read_text(), p


def test_no_ad_space_on_utility_pages():
    for p in WITHOUT_ADS:
        assert "data-ad-slot" not in (DIST / p).read_text(), p
