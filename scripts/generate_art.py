"""Generates storybook art candidates on this Mac with FLUX.1-schnell (Apache 2.0) through mflux.

    .art-gen/bin/python scripts/generate_art.py OUT_DIR [name ...] [--seeds 11 23]

For each name (a key in assets/storybook/subjects.json; all of them if none are given), it makes one
candidate per seed as OUT_DIR/<name>@<seed>.png, then a contact sheet OUT_DIR/sheet.png to choose
from. Copy the chosen candidate into assets/storybook/<name>.png and run `npm run apply:art`.

Every prompt shares the same style wording (assets/storybook/README.md), so the set stays
consistent. Setup: python3.12 -m venv .art-gen && .art-gen/bin/pip install mflux; the model
downloads once after accepting its terms on Hugging Face and running `.art-gen/bin/hf auth login`.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS = json.loads((ROOT / "assets" / "storybook" / "subjects.json").read_text())
SUBJECTS.pop("_comment", None)

STYLE = (
    "for a classic children's picture book. Hand-drawn warm dark-brown ink outline, soft watercolour and "
    "coloured-pencil texture, muted earthy palette of moss green, ochre, rust, dusk blue and cream, simple "
    "rounded chunky shapes, gentle and friendly, centred on a plain white background, no shadow, no text, no border."
)
FACE = "with a small, kind smile and simple dot eyes"
FOX = (
    "The same friendly little red fox character throughout the book: orange-red fur, cream chest, cream tail tip, "
    "dark-brown paws, small round dot eyes and a soft smile, full body"
)


def prompt_for(name: str) -> str:
    item = SUBJECTS[name]
    if item.get("kind") == "fox":
        return f"{FOX}, {item['subject']}, {STYLE}"
    face = f", {FACE}" if item.get("kind") == "creature" else ""
    # Subjects carry their own article ("a red apple", "three soap bubbles", "cherries").
    subject = item["subject"]
    return f"{subject[0].upper()}{subject[1:]}, on its own{face}, {STYLE}"


def contact_sheet(out_dir: Path, names: list[str], seeds: list[int]) -> None:
    cell = 220
    sheet = Image.new("RGB", (cell * len(seeds) + 160, cell * len(names)), (247, 241, 227))
    draw = ImageDraw.Draw(sheet)
    for r, name in enumerate(names):
        draw.text((8, r * cell + cell // 2), name, fill=(59, 47, 38))
        for c, seed in enumerate(seeds):
            path = out_dir / f"{name}@{seed}.png"
            if path.exists():
                sheet.paste(Image.open(path).convert("RGB").resize((cell - 8, cell - 8)), (160 + c * cell + 4, r * cell + 4))
    sheet.save(out_dir / "sheet.png")


def main() -> None:
    args = sys.argv[1:]
    seeds = [11, 23]
    if "--seeds" in args:
        i = args.index("--seeds")
        seeds = [int(s) for s in args[i + 1 :]]
        args = args[:i]
    out_dir = Path(args[0])
    names = args[1:] or list(SUBJECTS)
    out_dir.mkdir(parents=True, exist_ok=True)

    from mflux.models.common.config import ModelConfig
    from mflux.models.flux.variants.txt2img.flux import Flux1

    flux = Flux1(model_config=ModelConfig.schnell(), quantize=4)
    for n, name in enumerate(names, 1):
        for seed in seeds:
            path = out_dir / f"{name}@{seed}.png"
            if path.exists():
                continue
            image = flux.generate_image(seed=seed, prompt=prompt_for(name), num_inference_steps=4, width=1024, height=1024)
            image.save(path=path)
        print(f"{n}/{len(names)} {name}", flush=True)
    contact_sheet(out_dir, names, seeds)
    print(f"sheet: {out_dir / 'sheet.png'}", flush=True)


if __name__ == "__main__":
    main()
