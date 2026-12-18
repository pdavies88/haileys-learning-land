"""Cuts generated storybook art out of its plain background and trims it to a square.

    .art-venv/bin/python scripts/cutout.py IN.png OUT.png

Image generators rarely give a real transparent background, so art is made on plain white (see
assets/storybook/README.md). This finds the near-white background connected to the edges, makes it
transparent with a soft edge, trims the empty margin, and centres the subject in a square with a
little room around it. Art that already has transparency is only trimmed and squared.
"""

import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage


def cutout(src: str, dst: str) -> None:
    im = Image.open(src).convert("RGBA")
    rgba = np.asarray(im).astype(np.int16)
    alpha = rgba[..., 3]
    if alpha.min() > 250:
        # No transparency: treat light, low-saturation pixels touching the edge as background.
        rgb = rgba[..., :3]
        light = (rgb.min(axis=2) > 225) & (rgb.max(axis=2) - rgb.min(axis=2) < 25)
        labels, _ = ndimage.label(light)
        edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
        background = np.isin(labels, edge[edge > 0])
        mask = Image.fromarray(np.where(background, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
        im.putalpha(mask)
    box = im.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    if box:
        im = im.crop(box)
    side = int(max(im.size) * 1.08)
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    square.paste(im, ((side - im.width) // 2, (side - im.height) // 2), im)
    square.save(dst)


if __name__ == "__main__":
    cutout(sys.argv[1], sys.argv[2])
