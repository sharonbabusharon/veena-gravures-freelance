"""Make the web-ready images in public/ from the full-size originals.

For each photo used on the site this writes AVIF, WebP and JPEG copies at a
few widths, so phones download a small file and large screens a sharp one.
It also makes the small logo for the header, the iPhone home-screen icon,
and the link-preview picture (from share-image.html, using Edge or Chrome).

Run it after adding or replacing a photo (needs Python 3 and Pillow 11.2+):

    pip install pillow
    python scripts/optimise_images.py

The photo list here must match PHOTOS in client/src/components/ui/Photo.tsx.
"""

import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

PUBLIC = Path(__file__).resolve().parent.parent / "public"

PHOTOS = {
    "media/material_reels.jpg": [800, 1200, 1700],
    "media/factory_press_line.jpg": [800, 1200, 1900],
    "media/products/centre-seal-pouches.jpg": [480, 800, 1200],
    "media/products/three-side-seal-pouches.jpg": [480, 800, 1200],
    "media/products/stand-up-pouches.jpg": [480, 800, 1200],
    "media/products/zipper-pouches.jpg": [480, 800, 1200],
    "media/products/large-pouches.jpg": [480, 800, 1200],
    "media/products/three-layer-laminated-pouches.jpg": [480, 800, 1200],
    "media/products/shopping-bags.jpg": [480, 800, 1200],
}

LOGO = PUBLIC / "brand/veena-group-logo.png"


def save_photo(source: Path, widths: list[int]) -> None:
    image = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    for width in widths:
        width = min(width, image.width)
        height = round(image.height * width / image.width)
        resized = image.resize((width, height), Image.LANCZOS)
        stem = source.with_name(f"{source.stem}-{width}")
        resized.save(stem.with_suffix(".avif"), quality=55, speed=4)
        resized.save(stem.with_suffix(".webp"), quality=78, method=6)
        resized.save(stem.with_suffix(".jpg"), quality=80, optimize=True, progressive=True)
        sizes = ", ".join(f"{ext} {stem.with_suffix(ext).stat().st_size // 1024} kB" for ext in (".avif", ".webp", ".jpg"))
        print(f"{stem.name}: {width}x{height}  {sizes}")


def save_logo() -> None:
    logo = Image.open(LOGO).convert("RGBA")
    # Header and footer show the mark at up to 48 px; 128 px stays sharp on 2.5x screens.
    small = logo.copy()
    small.thumbnail((128, 128), Image.LANCZOS)
    small.save(PUBLIC / "brand/veena-group-logo-128.png", optimize=True)

    # iPhone home-screen icon: the mark on white with breathing room, no transparency.
    icon = Image.new("RGB", (180, 180), "white")
    mark = logo.copy()
    mark.thumbnail((136, 136), Image.LANCZOS)
    icon.paste(mark, ((180 - mark.width) // 2, (180 - mark.height) // 2), mark)
    icon.save(PUBLIC / "apple-touch-icon.png", optimize=True)
    print("logo: brand/veena-group-logo-128.png, apple-touch-icon.png")


BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
]


def save_share_image() -> None:
    """Screenshot scripts/share-image.html at 1200 x 630 as public/media/share.jpg."""
    browser = next((b for b in BROWSERS if Path(b).exists()), None)
    if not browser:
        print("share image: skipped (no Edge or Chrome found)")
        return
    page = Path(__file__).resolve().parent / "share-image.html"
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "share.png"
        subprocess.run(
            [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                "--window-size=1200,630",
                "--virtual-time-budget=3000",
                f"--user-data-dir={tmp}",
                f"--screenshot={png}",
                page.as_uri(),
            ],
            check=True,
            capture_output=True,
        )
        Image.open(png).convert("RGB").crop((0, 0, 1200, 630)).save(
            PUBLIC / "media/share.jpg", quality=86, optimize=True, progressive=True
        )
    print(f"share image: media/share.jpg {(PUBLIC / 'media/share.jpg').stat().st_size // 1024} kB")


if __name__ == "__main__":
    for name, widths in PHOTOS.items():
        save_photo(PUBLIC / name, widths)
    save_logo()
    save_share_image()
