"""Cuts generated storybook art out of its plain background and trims it to a square.

    .art-venv/bin/python scripts/cutout.py IN OUT.png [--cut-gaps]

New art is generated on flat magenta (see scripts/generate_art.py): no storybook picture uses that
colour, so every magenta pixel is background, including gaps the subject encloses (inside a basket
handle, between a bus's wheels). Older art was generated on white: there only the white connected
to the edges is background, because white is also paint (an egg, a face). For those, --cut-gaps
also clears flat, near-pure white areas framed by drawn lines; it is set per picture in
assets/storybook/subjects.json ("cutGaps": true), since a face looks the same to it. Art that
already has transparency is only trimmed and squared.
"""

import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage


def cutout(src: str, dst: str, cut_gaps: bool = False, square: bool = True, edge_key: bool = False) -> int:
    """Returns how many enclosed gaps were made transparent."""
    removed = 0
    im = Image.open(src).convert("RGBA")
    rgba = np.asarray(im).astype(np.int16)
    rgb = rgba[..., :3]
    if rgba[..., 3].min() > 250:
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(np.float32)
        key = np.median(border, axis=0)
        if key.max() - key.min() > 60:
            # A coloured key (magenta, which drifts toward pink paper with some texture): background is
            # every pixel within the spread of colours seen along the edges, wherever it is. Soft alpha
            # at the edge, and the pink fringe pulled back toward the drawing's colours.
            spread = np.percentile(np.sqrt(((border - key) ** 2).sum(axis=1)), 98)
            distance = np.sqrt(((rgb - key) ** 2).sum(axis=2))
            alpha = np.clip((distance - spread * 1.1) / 45, 0, 1)
            if edge_key:
                # For pink subjects: only background joined to the edge of the picture is removed, so
                # pink inside the drawing (a tulip, a dress) stays solid.
                labels, _ = ndimage.label(alpha < 0.5)
                edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
                outside = np.isin(labels, edge[edge > 0])
                near = ndimage.binary_dilation(outside, iterations=2)
                alpha = np.where(near, alpha, 1.0)
            spill = np.clip((rgb[..., 0] + rgb[..., 2]) / 2 - rgb[..., 1] - 25, 0, None) * (1 - alpha)
            fixed = rgb.astype(np.float32)
            fixed[..., 0] -= spill * 0.6
            fixed[..., 2] -= spill * 0.6
            out = np.dstack([np.clip(fixed, 0, 255), alpha * 255]).astype(np.uint8)
            im = Image.fromarray(out, "RGBA")
        else:
            light = (rgb.min(axis=2) > 225) & (rgb.max(axis=2) - rgb.min(axis=2) < 25)
            labels, _ = ndimage.label(light)
            edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
            background = np.isin(labels, edge[edge > 0])
            if cut_gaps:
                paper = (rgb.min(axis=2) > 240) & (rgb.max(axis=2) - rgb.min(axis=2) < 10)
                holes, count = ndimage.label(paper & ~background)
                grey = rgb.mean(axis=2)
                area = grey.size
                for i in range(1, count + 1):
                    region = holes == i
                    if region.sum() < area * 0.002 or grey[region].std() >= 2.5:
                        continue
                    background |= region
                    removed += 1
            mask = Image.fromarray(np.where(background, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
            im.putalpha(mask)
    box = im.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    if box:
        im = im.crop(box)
    if not square:
        # Trimmed tight to the subject, keeping its own shape (I spy draws each thing at its true width).
        im.save(dst)
        return removed
    side = int(max(im.size) * 1.08)
    padded = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    padded.paste(im, ((side - im.width) // 2, (side - im.height) // 2), im)
    padded.save(dst)
    return removed


if __name__ == "__main__":
    gaps = cutout(sys.argv[1], sys.argv[2], cut_gaps="--cut-gaps" in sys.argv, square="--no-square" not in sys.argv, edge_key="--edge-key" in sys.argv)
    if gaps:
        print(f"  {sys.argv[1].rsplit('/', 1)[-1]}: {gaps} enclosed gap(s) made transparent")
