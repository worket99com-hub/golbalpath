import pytest

CONTRAST_JS = """() => {
  const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) stack.push(c); if (c && c[3] >= 1) break; }
    let col = [255, 255, 255, 1]; for (let i = stack.length - 1; i >= 0; i--) col = over(stack[i], col); return col; };
  const bad = [];
  for (const el of document.querySelectorAll('main p, main li, main td, main th, main label, main a, main dd, main dt, main small, main span.label, main span.est, main strong, footer p, footer a')) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === 'hidden' || !el.textContent.trim() || el.closest('[aria-hidden="true"]')) continue;
    const fg = over(parse(cs.color), bgOf(el)); const bg = bgOf(el);
    const [a, b] = [lum(fg), lum(bg)]; const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) bad.push(`${el.tagName}.${el.className} ${ratio.toFixed(2)} "${el.textContent.trim().slice(0, 30)}"`);
  }
  return bad.slice(0, 8);
}"""

PAGES = ["/", "/ur/", "/visa/uk/visit/", "/tools/kharcha-planner/", "/tools/checklist/", "/pakistan/protector/"]


@pytest.mark.parametrize("path", PAGES)
def test_text_contrast(page, base, path):
    page.goto(base + path)
    assert page.evaluate(CONTRAST_JS) == []


def test_page_is_dark(page, base):
    page.goto(base + "/visa/uk/visit/")
    lum = page.evaluate("""() => { const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/\\d+/g).map(Number);
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }""")
    assert lum < 0.05


def test_print_is_light(page, base):
    page.goto(base + "/visa/uk/visit/")
    page.emulate_media(media="print")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") in ("rgb(255, 255, 255)", "rgba(0, 0, 0, 0)")
    color = page.evaluate("getComputedStyle(document.querySelector('main p')).color")
    assert sum(int(x) for x in color[color.index("(") + 1:color.index(")")].split(",")[:3]) < 200


def test_type_scale(browser, server):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    pg = ctx.new_page()
    try:
        pg.goto(server + "/visa/uk/visit/")
        m = pg.evaluate("""() => { const px = (el, p) => parseFloat(getComputedStyle(el)[p]);
          const h1 = document.querySelector('h1'), read = document.querySelector('.read'), body = document.body, h2 = document.querySelector('.read h2');
          return { h1: px(h1, 'fontSize'), read: px(read, 'maxWidth'), lh: px(body, 'lineHeight') / px(body, 'fontSize'), h2top: px(h2, 'marginTop') }; }""")
        assert m["h1"] >= 52, m
        assert m["read"] <= 640, m
        assert m["lh"] >= 1.65, m
        assert m["h2top"] >= 48, m
    finally:
        ctx.close()
