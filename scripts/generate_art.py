"""Generates storybook art candidates on this Mac with FLUX 3 Image Klein through mflux.

    .art-gen/bin/python scripts/generate_art.py OUT_DIR [name ...] [--seeds 11 23]

For each name (a key in assets/storybook/subjects.json; all of them if none are given), it makes one
candidate per seed as OUT_DIR/<name>@<seed>.png, then a contact sheet OUT_DIR/sheet.png to choose
from. Copy the chosen candidate into assets/storybook/<name>.png and run `npm run apply:art`.

Every prompt shares the same style wording (assets/storybook/README.md), so the set stays
consistent. Pictures are drawn on flat magenta, which no storybook picture uses, so
scripts/cutout.py can remove the background everywhere, including gaps inside the subject.

The model is FLUX 3 Image Klein (FLUX Kommunity License: images may be used commercially only by
people and companies under US$5 million a year in revenue; this app is free). Setup:
python3.12 -m venv .art-gen && .art-gen/bin/pip install mflux, accept the licence at
huggingface.co/black-forest-labs/flux-3-image-klein, and run `.art-gen/bin/hf auth login`.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS = json.loads((ROOT / "assets" / "storybook" / "subjects.json").read_text())
SUBJECTS.pop("_comment", None)

STYLE = (
    "for a classic children's picture book. Hand-drawn with a warm dark-brown ink outline, soft watercolour "
    "and coloured-pencil texture, natural slightly muted colours, simple rounded chunky shapes, gentle and "
    "friendly. Centred on a plain flat solid magenta background (#FF00FF), no shadow, no text, no border."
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

    import subprocess

    generate = Path(sys.executable).parent / "mflux-generate-flux3"
    for n, name in enumerate(names, 1):
        todo = [seed for seed in seeds if not (out_dir / f"{name}@{seed}.png").exists()]
        if todo:
            subprocess.run(
                # Six steps looks the same as the default here and takes about 30 seconds a picture.
                [str(generate), "--model", "flux3-image-klein", "--quantize", "8", "--steps", "6", "--width", "1024", "--height", "1024",
                 "--seed", *map(str, todo), "--prompt", prompt_for(name), "--output", str(out_dir / f"{name}.png")],
                check=True, capture_output=True,
            )
            # mflux names each seed's file <name>_seed_<seed>.png, or just <name>.png for one seed.
            for seed in todo:
                made = out_dir / (f"{name}_seed_{seed}.png" if len(todo) > 1 else f"{name}.png")
                made.rename(out_dir / f"{name}@{seed}.png")
        print(f"{n}/{len(names)} {name}", flush=True)
    contact_sheet(out_dir, names, seeds)
    print(f"sheet: {out_dir / 'sheet.png'}", flush=True)


if __name__ == "__main__":
    main()
