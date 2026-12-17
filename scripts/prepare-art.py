"""Prepare the lightweight site artwork from the originals in assets/.

Run with Pillow and fonttools[woff] for the full export. After a copy edit,
use --check-fonts to check the web copies or --fonts-only to refresh them.
Both font commands need only fonttools[woff].
"""
from argparse import ArgumentParser
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from string import ascii_letters, digits
from tempfile import NamedTemporaryFile

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ASSETS = Path(__file__).resolve().parents[1] / "assets"
OUT = ASSETS / "web"


def write_copy(name, data):
    """Leave unchanged files alone and never serve a partially encoded file."""
    target = OUT / name
    if target.is_file() and target.read_bytes() == data:
        return
    with NamedTemporaryFile(dir=OUT, delete=False) as temp:
        temp.write(data)
    Path(temp.name).replace(target)


def webp(image, name, **options):
    buffer = BytesIO()
    image.save(buffer, "WEBP", method=6, **options)
    write_copy(name + ".webp", buffer.getvalue())


def prepare_images():
    from PIL import Image, ImageFilter

    def export(source, edge=None, quality=76, name=None):
        with Image.open(ASSETS / f"{source}.webp") as image:
            if edge:
                image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
            webp(image, name or Path(source).name, quality=quality)

    # About uses two separately composed landscapes. The wide panorama
    # also provides the artwork for the sharing card.
    for name in ("panorama", "panorama-phone"):
        export(f"level/{name}", quality=60)

    # Three different paper ridges move past one another as the camera turns.
    # Trim faint edge noise in alpha after scaling so the cuts stay sharp.
    for name, edge, quality in (("spires", 2784, 80), ("divide", 1560, 73), ("timberline", 1920, 70)):
        master = Image.open(ASSETS / f"level/{name}.webp")
        for width in (edge, edge // 2):
            size = width, round(master.height * width / master.width)
            ridge = master.resize(size, Image.Resampling.LANCZOS)
            if width == edge:
                ridge = ridge.filter(ImageFilter.GaussianBlur(.3))
            ridge.putalpha(ridge.getchannel("A").point(
                lambda a: 255 if a > 241 else 0 if a < 15 else 8 * round(a / 8)
            ))
            webp(ridge, name if width == edge else name + "-small", quality=quality)

    # Use the same full-size masters for the portraits and their shadows.
    portraits = {"hello": "hello", "walk": "walk", "summit": "level/summit-night"}
    for name, source in portraits.items():
        export(source, 476, name=name)
    # Keep the walking strips at native resolution, in shadow-atlas order.
    strips = ("level/stride", "level/ascent", "level/sidewalk")
    for source in strips:
        export(source, 2664, 68)

    export("level/cloud", 350, 78)
    # Most phones show the sun at about 65 CSS pixels on the opening climb.
    # Size each copy directly from the master to keep the fine rays intact.
    export("level/sun", 340)
    export("level/sun", 224, name="sun-small")

    # The lit character lives in the page. A tiny alpha-only copy of each
    # pose lets the same moving sunlight project it onto slopes and bridges.
    cell = (94, 120)
    columns = 13
    masks = Image.new("L", (columns * cell[0], 3 * cell[1]))
    index = 0
    for path in (*portraits.values(), *strips):
        with Image.open(ASSETS / f"{path}.webp") as image:
            sheet = image.getchannel("A")
        cells = 12 if sheet.width > sheet.height else 1
        width = sheet.width // cells
        for frame in range(cells):
            source = sheet.crop((frame * width, 0, (frame + 1) * width, sheet.height))
            alpha = source.resize(cell, Image.Resampling.LANCZOS)
            masks.paste(alpha, (index % columns * cell[0], index // columns * cell[1]))
            index += 1
    atlas = Image.new("RGBA", masks.size)
    atlas.putalpha(masks.point(lambda v: 255 if v > 120 else 0))
    webp(atlas, "postures", lossless=True)

    # Lossless 144px tiles in CSS order: squirrel, school, mill, viaduct, balloon, gull.
    export("props/stamps", quality=80)

    # Keep both paper colors and quantize only the grain tile's faint alpha.
    with Image.open(ASSETS / "props/grain.webp") as grain:
        grain.putalpha(grain.getchannel("A").point(lambda a: 6 * round(a / 6)))
        webp(grain, "grain", lossless=True)
    fiber = Image.open(ASSETS / "fiber.webp").crop((0, 0, 128, 128))
    webp(fiber, "fiber", quality=90)


class Lettering(HTMLParser):
    """Collect the characters used in headings, handwritten notes and body text."""

    handwritten = {"note", "endpoints", "map-current", "hello", "handwriting"}

    def __init__(self, page):
        super().__init__()
        self.display = set()
        self.notes = set()
        self.body = set()
        self.runs = []
        self.feed((ASSETS.parent / page).read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "body":
            self.runs = [(tag, self.body)]
            return
        if not self.runs:
            return
        attrs = dict(attrs)
        self.notes.update(attrs.get("data-label") or "")
        if tag in ("script", "style"):
            face = None
        elif tag in ("h1", "h2"):
            face = self.display
        elif self.handwritten.intersection((attrs.get("class") or "").split()):
            face = self.notes
        elif tag == self.runs[-1][0]:
            face = self.runs[-1][1]  # A nested div must not close the outer note.
        else:
            return
        self.runs.append((tag, face))

    def handle_data(self, data):
        if self.runs and self.runs[-1][1] is not None:
            self.runs[-1][1].update(data)

    def handle_endtag(self, tag):
        if self.runs and tag == self.runs[-1][0]:
            self.runs.pop()


def subset_font(name, characters):
    font = TTFont(ASSETS / f"{name}.woff2", recalcTimestamp=False)
    if name == "pen":
        instantiateVariableFont(font, {"wght": 700}, inplace=True)
    options = Options()
    options.recalc_timestamp = False
    # Keep kerning and contextual handwriting. The page has no typeset fractions.
    options.layout_features = [f for f in options.layout_features if f not in ("frac", "numr", "dnom")]
    options.name_IDs.extend([13, 14])  # Preserve license notices and links.
    subset = Subsetter(options=options)
    subset.populate(text="".join(sorted(characters)))
    subset.subset(font)
    buffer = BytesIO()
    font.save(buffer)
    return buffer.getvalue()


def prepare_fonts(check=False):
    trail = Lettering("index.html")
    about = Lettering("about.html")
    # Keep every English letter and digit even when a stop is renamed.
    base = set(ascii_letters + digits + " ")
    display = base | trail.display | about.display
    # trail.js uses data-label or the chapter heading for the current stop and list.
    pen = base | trail.display | trail.notes | about.notes | {"·"}
    # The sharing card uses a bullet. Print uses URL punctuation and both slashes.
    body = pen | trail.body | about.body | set("•'/:.-?=\u2044")

    pending = {}
    errors = []
    for name, characters in (("display", display), ("body", body), ("pen", pen)):
        filename = name + ".woff2"
        characters = characters.difference("\t\n\r\f")  # Collapsed HTML whitespace.
        if check:
            data = (OUT / filename).read_bytes()
        else:
            data = subset_font(name, characters)
            pending[filename] = data
        # FontTools silently skips unsupported characters. Check the encoded
        # files before replacing any of the three web copies.
        with TTFont(BytesIO(data)) as font:
            missing = set(map(ord, characters)).difference(font.getBestCmap())
        if missing:
            points = ", ".join(f"U+{code:04X}" for code in sorted(missing))
            errors.append(f"{filename} is missing {points}")
    if errors:
        if check:
            errors.append("Run with --fonts-only to refresh the webfonts.")
        raise SystemExit("\n".join(errors))
    for filename, data in pending.items():
        write_copy(filename, data)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--fonts-only", action="store_true", help="export only the three webfonts")
    mode.add_argument("--check-fonts", action="store_true", help="check existing font coverage without writing files")
    args = parser.parse_args()
    if not args.check_fonts:
        OUT.mkdir(exist_ok=True)
        if not args.fonts_only:
            prepare_images()
    prepare_fonts(check=args.check_fonts)
