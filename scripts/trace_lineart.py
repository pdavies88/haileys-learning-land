"""Traces hand-drawn colouring-page line art into smooth vector outlines for the art studio.

    .art-venv/bin/python scripts/trace_lineart.py OUT.json THUMB_DIR <name>=<line-art image> ...

Each image is a colouring page drawn as dark lines on white (made with scripts/generate_art.py
and assets/coloring/subjects.json, chosen into assets/coloring/source/). The dark lines become one
filled path, traced into Bezier curves with potrace, so they stay sharp at any size. OUT.json gets
{ name: { size, d } } in the format src/app/games/art.tsx draws, and THUMB_DIR gets a small PNG of
each page, in the storybook's warm brown ink, for the page picker.

potracer (GPL) runs only here, at build time; its output is ordinary vector data.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import potrace
from PIL import Image
from scipy import ndimage

INK = (74, 52, 38)  # #4A3426, the storybook ink
WORK = 1024  # pages are traced at this size
SCALE = 2  # and smoothed at twice that, for cleaner curves
DARK = 150  # luminance below which a pixel is part of a line
MIN_SPECK = 60  # dark specks smaller than this many pixels (at WORK size) are dropped
MIN_LINE = 2  # lines are thickened to at least this many pixels each side


def line_mask(path: Path) -> np.ndarray:
    """The page's lines as a true/false image, WORK * SCALE pixels square, with smooth edges."""
    im = Image.open(path).convert("L")
    # Centre the drawing on a white square, with a little margin.
    side = max(im.size)
    page = Image.new("L", (side, side), 255)
    page.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    page = page.resize((WORK, WORK), Image.LANCZOS)
    dark = np.array(page) < DARK
    # Drop specks of noise and stray dots.
    parts, count = ndimage.label(dark)
    if count:
        sizes = ndimage.sum(np.ones_like(parts), parts, range(1, count + 1))
        dark = np.isin(parts, [i + 1 for i, s in enumerate(sizes) if s >= MIN_SPECK])
    # Very thin lines are hard to see and to colour up to, so every line gets a minimum thickness.
    dark = ndimage.binary_dilation(dark, iterations=MIN_LINE)
    # Smooth the pixel steps at twice the size before tracing.
    big = np.array(Image.fromarray((dark * 255).astype(np.uint8)).resize((WORK * SCALE, WORK * SCALE), Image.BILINEAR), dtype=float)
    big = ndimage.gaussian_filter(big, sigma=SCALE * 1.2)
    return big > 127


def trace(mask: np.ndarray) -> str:
    """The lines as an SVG path: outer edges and inner edges, filled even-odd."""
    # potracer traces the unset pixels, so hand it the inverse. Its curve-joining step can hit a
    # math error on rare shapes; trace those again without joining.
    try:
        curves = potrace.Bitmap(~mask).trace(turdsize=40, alphamax=1.2, opticurve=True, opttolerance=0.4)
    except ValueError:
        curves = potrace.Bitmap(~mask).trace(turdsize=40, alphamax=1.2, opticurve=False)
    parts = []
    for curve in curves:
        d = [f"M{curve.start_point.x:.0f} {curve.start_point.y:.0f}"]
        for seg in curve.segments:
            if seg.is_corner:
                d.append(f"L{seg.c.x:.0f} {seg.c.y:.0f}L{seg.end_point.x:.0f} {seg.end_point.y:.0f}")
            else:
                d.append(f"C{seg.c1.x:.0f} {seg.c1.y:.0f} {seg.c2.x:.0f} {seg.c2.y:.0f} {seg.end_point.x:.0f} {seg.end_point.y:.0f}")
        parts.append("".join(d) + "Z")
    return "".join(parts)


def thumbnail(mask: np.ndarray, out: Path) -> None:
    alpha = Image.fromarray((mask * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS)
    page = Image.new("RGBA", (256, 256), INK + (0,))
    page.putalpha(alpha)
    page.save(out)


def main() -> None:
    out_json, thumbs, *pairs = sys.argv[1:]
    Path(thumbs).mkdir(parents=True, exist_ok=True)
    outlines = json.loads(Path(out_json).read_text()) if Path(out_json).exists() else {}
    for pair in pairs:
        name, source = pair.split("=", 1)
        mask = line_mask(Path(source))
        outlines[name] = {"size": WORK * SCALE, "d": trace(mask)}
        thumbnail(mask, Path(thumbs) / f"{name.replace(' ', '-')}.png")
        print(f"  traced {name}", flush=True)
    Path(out_json).write_text(json.dumps(outlines) + "\n")


if __name__ == "__main__":
    main()
