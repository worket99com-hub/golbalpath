"""Real-Earth images for the globe, its poster and the logo.

Source: NASA Blue Marble (public domain), 4096x2048 equirectangular, as shipped in the three-globe
package's example images (example/img/earth-blue-marble.jpg). Usage:

    python3 -I scripts/make-earth-assets.py /path/to/earth-blue-marble.jpg

Writes public/globe/earth-2k.webp, earth-1k.webp, poster.webp and public/brand/earth-64.webp.
The poster faces the same point as the 3D globe opens on (62E, 28N) so the swap is seamless.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIGHT = np.array([-0.55, 0.45, 0.70])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
RIM = np.array([110.0, 170.0, 255.0])


def ortho(tex: np.ndarray, size: int, radius: float, lon0: float, lat0: float, glow: bool) -> Image.Image:
    """Orthographic view of the textured Earth with soft light, a blue rim and (optionally) an outer glow."""
    ss = 3
    n = size * ss
    r = radius * ss
    c = n / 2
    ys, xs = np.mgrid[0:n, 0:n].astype(np.float64)
    x = (xs + 0.5 - c) / r
    y = -(ys + 0.5 - c) / r
    rho2 = x * x + y * y
    inside = rho2 <= 1.0
    z = np.sqrt(np.clip(1.0 - rho2, 0.0, 1.0))
    p0, l0 = np.radians(lat0), np.radians(lon0)
    rho = np.sqrt(rho2)
    cc = np.arcsin(np.clip(rho, 0, 1))
    with np.errstate(invalid='ignore', divide='ignore'):
        lat = np.arcsin(np.clip(np.cos(cc) * np.sin(p0) + np.where(rho > 0, y * np.sin(cc) * np.cos(p0) / rho, 0), -1, 1))
        lon = l0 + np.arctan2(x * np.sin(cc), rho * np.cos(cc) * np.cos(p0) - y * np.sin(cc) * np.sin(p0))
    h, w = tex.shape[:2]
    u = ((np.degrees(lon) + 180.0) % 360.0) / 360.0 * (w - 1)
    v = (90.0 - np.degrees(lat)) / 180.0 * (h - 1)
    col = tex[np.clip(v.round().astype(int), 0, h - 1), np.clip(u.round().astype(int), 0, w - 1)].astype(np.float64)
    lambert = np.clip(x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2], 0, 1)
    shade = 0.28 + 0.92 * lambert
    rim = np.power(1.0 - z, 3.0)[..., None]
    rgb = col * shade[..., None] * (1 - 0.35 * rim) + RIM * rim * 0.55
    alpha = inside.astype(np.float64)
    if glow:
        d = np.sqrt(rho2)
        ring = np.clip(1 - (d - 1) / 0.07, 0, 1) * (d > 1)
        rgb = np.where(inside[..., None], rgb, RIM)
        alpha = np.maximum(alpha, ring ** 2 * 0.45)
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA').resize((size, size), Image.LANCZOS)


def main(src: str) -> None:
    img = Image.open(src).convert('RGB')
    (ROOT / 'public' / 'globe').mkdir(parents=True, exist_ok=True)
    (ROOT / 'public' / 'brand').mkdir(parents=True, exist_ok=True)
    img.resize((2048, 1024), Image.LANCZOS).save(ROOT / 'public/globe/earth-2k.webp', quality=76, method=6)
    img.resize((1024, 512), Image.LANCZOS).save(ROOT / 'public/globe/earth-1k.webp', quality=74, method=6)
    tex = np.asarray(img.resize((2048, 1024), Image.LANCZOS))
    ortho(tex, 600, 270, 62, 28, glow=True).save(ROOT / 'public/globe/poster.webp', quality=78, method=6)
    ortho(tex, 64, 30, 69, 30, glow=False).save(ROOT / 'public/brand/earth-64.webp', quality=85, method=6)
    for p in ('globe/earth-2k.webp', 'globe/earth-1k.webp', 'globe/poster.webp', 'brand/earth-64.webp'):
        print(p, (ROOT / 'public' / p).stat().st_size)


if __name__ == '__main__':
    main(sys.argv[1])
