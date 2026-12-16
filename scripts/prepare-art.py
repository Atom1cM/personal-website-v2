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

    # About uses two separately composed landscapes. The wide panorama
    # also provides the artwork for the sharing card.
    for name in ("panorama", "panorama-phone"):
        with Image.open(ASSETS / f"level/{name}.webp") as painting:
            webp(painting, name, quality=67)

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

    # Long edge and WebP quality for the hiker and painted sky details.
    # Keep the walking strips at native resolution.
    images = {
        "hello": (476, 82), "walk": (476, 82), "summit": (476, 82),
        "level/sun": (340, 82), "level/cloud": (350, 78),
        "level/sidewalk": (2664, 78), "level/ascent": (2664, 78), "level/stride": (2664, 78),
    }
    for name, (edge, quality) in images.items():
        source = "level/summit-night" if name == "summit" else name
        image = Image.open(ASSETS / f"{source}.webp")
        image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        webp(image, Path(name).name, quality=quality)

    # Most phones show the sun at about 65 CSS pixels on the opening climb.
    # Size each copy directly from the master to keep the fine rays intact.
    sun = Image.open(ASSETS / "level/sun.webp")
    sun.thumbnail((224, 224), Image.Resampling.LANCZOS)
    webp(sun, "sun-small", quality=82)

    # The lit character lives in the page. A tiny alpha-only copy of each
    # pose lets the same moving sunlight project it onto slopes and bridges.
    cell = (94, 120)
    columns = 13
    masks = Image.new("RGBA", (columns * cell[0], 3 * cell[1]))
    index = 0
    for name in ("hello", "walk", "summit", "stride", "ascent", "sidewalk"):
        folder = ASSETS if name in ("hello", "walk", "summit") else ASSETS / "level"
        sheet = Image.open(folder / (name + ".webp"))
        cells = 12 if sheet.width > sheet.height else 1
        width = sheet.width // cells
        for frame in range(cells):
            source = sheet.crop((frame * width, 0, (frame + 1) * width, sheet.height))
            alpha = source.getchannel("A").resize(cell, Image.Resampling.LANCZOS)
            x, y = (index % columns) * cell[0], (index // columns) * cell[1]
            patch = Image.new("RGBA", cell)
            patch.putalpha(alpha.point(lambda v: 255 if v > 120 else 0))
            masks.paste(patch, (x, y))
            index += 1
    webp(masks, "postures", lossless=True)

    # The map and reading view share these six stamps in style.css order.
    # Texas and coffee use their own SVGs. For the mill and viaduct, keep
    # the static cutouts in assets/props as inputs. No larger masters exist.
    names = ("squirrel", "school", "mill", "viaduct", "red", "gull")
    # Faint edge pixels on these masters shift the framing with automatic
    # cropping. Keep the original stamp margins in source coordinates.
    crops = {"squirrel": (56, 29, 1063, 1089), "gull": (9, 13, 401, 482)}
    tile = 144
    stamps = Image.new("RGBA", (len(names) * tile, tile))
    for index, name in enumerate(names):
        image = Image.open(ASSETS / f"props/landmark-{name}.webp")
        image = image.crop(crops.get(name) or image.getbbox())
        image.thumbnail((tile - 6, tile - 6), Image.Resampling.LANCZOS)
        stamps.alpha_composite(image, (index * tile + (tile - image.width) // 2, (tile - image.height) // 2))
    webp(stamps, "stamps", quality=80)

    # These repeating textures have no features that need to cross a tile.
    # Keep both paper colors and quantize only the very faint alpha channel.
    grain = Image.open(ASSETS / "props/grain.webp").crop((0, 0, 128, 128))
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
    # Keep URL punctuation for print and both slashes for Nunito's measured spacing.
    body = pen | trail.body | about.body | set("'/:.-?=\u2044")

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
