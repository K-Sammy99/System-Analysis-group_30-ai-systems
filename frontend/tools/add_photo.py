#!/usr/bin/env python3
"""Add a licensed photograph to a system's picture (cards, system page, slide 1).

Example:
  python tools/add_photo.py --system hospital --file ~/Downloads/doctor.jpg \
      --alt "A doctor talking with a patient at a clinic desk" \
      --credit "Jane Doe" --source Unsplash --url https://unsplash.com/photos/abc123 \
      --licence "Unsplash License"

What it does:
  * crops to 16:9 and writes public/images/<system>/photo.webp (1280 px), photo-640.webp and photo.avif;
  * records the photo in src/data/images.ts (the site shows it instead of the illustration, with the credit);
  * adds a row to documentation/IMAGE_SOURCES.md.
Use --remove to go back to the illustration. Run `npm run build` afterwards.

Only use images whose licence allows this use. Accepted licences are listed in LICENCES below; for
CC BY / CC BY-SA the credit shown on the picture is the required attribution.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FRONT = ROOT / "frontend"
IMAGES_TS = FRONT / "src" / "data" / "images.ts"
REGISTER = ROOT / "documentation" / "IMAGE_SOURCES.md"
LICENCES = {
    "Unsplash License": "No attribution required (credit given anyway)",
    "Pexels License": "No attribution required (credit given anyway)",
    "Pixabay Content License": "No attribution required (credit given anyway)",
    "CC0 1.0": "No attribution required",
    "CC BY 4.0": "Credit the creator and link the licence (shown on the picture and in this register)",
    "CC BY-SA 4.0": "Credit the creator, link the licence, share adaptations alike",
    "Own work": "Group 30 photograph",
}


def systems() -> dict[str, str]:
    src = (FRONT / "src" / "data" / "systems.ts").read_text(encoding="utf-8")
    return dict(re.findall(r"slug: '([^']+)'[\s\S]*?imageFolder: '([^']+)'", src))


def read_photos() -> dict:
    text = IMAGES_TS.read_text(encoding="utf-8")
    m = re.search(r"export const PHOTOS: Record<string, Photo> = (\{[\s\S]*?\});\n// GENERATED-PHOTOS-END", text)
    return json.loads(m.group(1)) if m else {}


def write_photos(photos: dict) -> None:
    text = IMAGES_TS.read_text(encoding="utf-8")
    block = "// GENERATED-PHOTOS-START\nexport const PHOTOS: Record<string, Photo> = " + json.dumps(photos, indent=2, ensure_ascii=False) + ";\n// GENERATED-PHOTOS-END"
    IMAGES_TS.write_text(re.sub(r"// GENERATED-PHOTOS-START[\s\S]*// GENERATED-PHOTOS-END", block, text), encoding="utf-8")


def crop_16_9(im: Image.Image) -> Image.Image:
    w, h = im.size
    target = 16 / 9
    if w / h > target:
        nw = int(h * target)
        return im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    nh = int(w / target)
    return im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--system", required=True, help="system slug, e.g. hospital, real-estate, marketplace")
    ap.add_argument("--file", help="downloaded image (JPEG, PNG or WebP)")
    ap.add_argument("--alt", help="what the photo shows, for screen readers")
    ap.add_argument("--credit", help="photographer or creator")
    ap.add_argument("--source", help="site, e.g. Unsplash, Pexels, Wikimedia Commons")
    ap.add_argument("--url", help="page the photo came from")
    ap.add_argument("--licence", choices=sorted(LICENCES), help="licence of the photo")
    ap.add_argument("--remove", action="store_true", help="remove the photo and show the illustration again")
    a = ap.parse_args()

    slugs = systems()
    if a.system not in slugs:
        print(f"Unknown system '{a.system}'. Choose from: {', '.join(sorted(slugs))}", file=sys.stderr)
        return 2
    photos = read_photos()
    if a.remove:
        photos.pop(a.system, None)
        write_photos(photos)
        print(f"Removed the photo for {a.system}; the illustration is shown again.")
        return 0
    missing = [k for k in ("file", "alt", "credit", "source", "url", "licence") if not getattr(a, k)]
    if missing:
        print("Missing: " + ", ".join("--" + m for m in missing), file=sys.stderr)
        return 2
    if not a.url.startswith("https://"):
        print("--url must be the https:// page the photo came from", file=sys.stderr)
        return 2
    if len(a.alt) < 15:
        print("--alt should describe what the photo shows (at least 15 characters)", file=sys.stderr)
        return 2

    folder = slugs[a.system]
    out = FRONT / "public" / "images" / folder
    out.mkdir(parents=True, exist_ok=True)
    im = Image.open(Path(a.file).expanduser())
    if min(im.size) < 600:
        print("The image is too small (shortest side under 600 px); choose a larger download.", file=sys.stderr)
        return 2
    im = crop_16_9(im.convert("RGB"))
    big = im.copy(); big.thumbnail((1280, 720), Image.LANCZOS)
    small = im.copy(); small.thumbnail((640, 360), Image.LANCZOS)
    big.save(out / "photo.webp", "WEBP", quality=80, method=6)
    small.save(out / "photo-640.webp", "WEBP", quality=78, method=6)
    try:
        big.save(out / "photo.avif", "AVIF", quality=55)
        avif = f"images/{folder}/photo.avif"
    except (OSError, KeyError, ValueError):
        avif = None

    photos[a.system] = {"file": f"images/{folder}/photo.webp", "small": f"images/{folder}/photo-640.webp", **({"avif": avif} if avif else {}),
                        "alt": a.alt, "credit": a.credit, "source": a.source, "url": a.url, "licence": a.licence}
    write_photos(photos)

    row = f"| `frontend/public/images/{folder}/photo.webp` (+ 640 px, AVIF) | [{a.source}]({a.url}) | {a.credit} | {a.licence} | {LICENCES[a.licence]} |\n"
    reg = REGISTER.read_text(encoding="utf-8")
    marker = "<!-- PHOTOS-TABLE-END -->"
    reg = re.sub(rf"\| `frontend/public/images/{re.escape(folder)}/photo\.webp`[^\n]*\n", "", reg)
    REGISTER.write_text(reg.replace(marker, row + marker), encoding="utf-8")
    print(f"Added photo for {a.system}: {out / 'photo.webp'} ({big.size[0]}×{big.size[1]}). Run `npm run build`.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
