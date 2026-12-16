"""Rebuild public/lucas-daniel.jpg from the site's artwork and type.

python scripts/share-card.py [--crops docs/sharing-crops.webp]
Requires Pillow, fonttools[woff], npm dependencies and Edge (or BROWSER_CHANNEL).
"""
from argparse import ArgumentParser
from base64 import b64encode
from io import BytesIO
import json
from pathlib import Path
from subprocess import check_output

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
CARD = ROOT / "public/lucas-daniel.jpg"
LANCZOS = Image.Resampling.LANCZOS

# Text, face, weight, ink width, center y, optional color and tracking (em).
# The central 630 px survive a square crop. Leave at least 30 px on either side.
LINES = [
    ("North Texas to San Francisco", "pen", 700, 500, 54, "#a43e23"),
    ("Lucas Daniel", "display", 400, 570, 122, "#173c36", -0.018),
    ("Finance at UW Foster", "body", 900, 390, 195),
    ("Investment banking", "body", 900, 354, 539),
    ("Quantum Tech Partners   •   TD Securities", "body", 850, 570, 582),
]

# Use Chromium's shaping for Caveat's contextual forms and Nunito's variable
# weights. Pass all assets in memory, without loading a page from disk or a URL.
RENDER = """
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const input = JSON.parse(readFileSync(0, 'utf8'))
const channel = process.env.BROWSER_CHANNEL || 'msedge'
const browser = await chromium.launch({channel, args: ['--disable-gpu']})
try {
  const page = await browser.newPage({offline: true, serviceWorkers: 'block'})
  await page.setContent('<!doctype html><canvas width="3600" height="1890"></canvas>')
  const png = await page.evaluate(async ({fonts, lines}) => {
    for (const [name, weight] of [['display', '400'], ['body', '200 1000'], ['pen', '700']]) {
      const face = new FontFace(name, 'url(data:font/woff2;base64,' + fonts[name] + ')', {weight})
      document.fonts.add(await face.load())
    }
    const ctx = document.querySelector('canvas').getContext('2d')
    ctx.textAlign = 'center'
    for (const [text, face, weight, width, y, color = '#173c36', tracking = 0] of lines) {
      // Fit the visible ink, excluding each font's side bearings, at 3x.
      let size = 300
      function measure() {
        ctx.font = weight + ' ' + size + 'px ' + face
        ctx.letterSpacing = size * tracking + 'px'
        return ctx.measureText(text)
      }
      for (let i = 0; i < 3; i++) {
        const m = measure()
        size *= 3 * width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)
      }
      const m = measure()
      ctx.fillStyle = color
      ctx.fillText(text, 1800 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
        3 * y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    }
    return ctx.canvas.toDataURL().split(',')[1]
  }, input)
  process.stdout.write(Buffer.from(png, 'base64'))
} finally { await browser.close() }
"""


def render_card():
    fonts = {}
    for name in ("display", "body", "pen"):
        data = (ASSETS / f"web/{name}.woff2").read_bytes()
        characters = {ord(c) for text, face, *_ in LINES if face == name for c in text}
        with TTFont(BytesIO(data)) as font:
            missing = characters.difference(font.getBestCmap())
        if missing:
            raise ValueError(f"{name}.woff2 lacks {''.join(map(chr, sorted(missing)))!r}")
        fonts[name] = b64encode(data).decode("ascii")
    payload = json.dumps(dict(fonts=fonts, lines=LINES)).encode()
    ink = check_output(["node", "--input-type=module", "-e", RENDER], cwd=ROOT, input=payload)

    card = Image.new("RGB", (1200, 630))
    tile = Image.open(ASSETS / "fiber.webp").convert("RGB")
    tile = Image.blend(Image.new("RGB", tile.size, "#fdf8e7"), tile, 0.24)
    for x in range(0, card.width, tile.width):
        for y in range(0, card.height, tile.height):
            card.paste(tile, (x, y))
    scene = Image.open(ASSETS / "web/panorama.webp").convert("RGB")
    card.paste(scene.resize((1200, 264), LANCZOS), (0, 238))
    letters = Image.open(BytesIO(ink)).convert("RGBA").resize(card.size, LANCZOS)
    card.paste(letters, mask=letters)
    card.save(CARD, quality=85, subsampling=0, optimize=True, progressive=True)


def proof(path):
    """Sample the encoded JPEG with the same center crops as the sharing apps."""
    src = Image.open(CARD).convert("RGB")
    sheet = Image.new("RGB", (990, 698), "#f5eedf")
    draw = ImageDraw.Draw(sheet)
    green, brown = "#163f34", "#564739"
    # Use the full Nunito font for the multiplication signs in the captions.
    with TTFont(ASSETS / "body.woff2") as face:
        face.flavor = None
        data = BytesIO()
        face.save(data)

    def label(size, weight):
        font = ImageFont.truetype(BytesIO(data.getvalue()), size)
        font.set_variation_by_axes([weight])
        return font

    title, bold, normal = label(22, 900), label(15, 850), label(15, 500)
    draw.text((23, 15), "Lucas Daniel", green, font=title)
    draw.text((966, 22), "Offline sharing crops", brown, font=bold, anchor="ra")

    def place(x, y, w, h, name=None):
        if name:
            draw.text((x, y), name, green, font=bold)
            draw.text((x+w, y), f"{w} × {h}", brown, font=normal, anchor="ra")
            y += 30
        draw.rectangle((x-1, y-1, x+w, y+h), fill="#cabeac")
        sheet.paste(ImageOps.fit(src, (w, h), method=LANCZOS), (x, y))

    place(24, 65, 560, 293, "LinkedIn ratio")
    place(614, 65, 352, 185, "Mobile link")
    place(24, 421, 400, 210, "Slack sample")
    place(456, 421, 288, 162, "Messages sample")
    place(776, 421, 190, 190, "Square")
    place(614, 297, 96, 96)
    draw.text((730, 321), "Small thumbnail", green, font=bold)
    draw.text((730, 345), "96 × 96", brown, font=normal)
    sheet.save(path, quality=93, method=6)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--crops", type=Path, help="also write the six-crop proof to this WebP")
    args = parser.parse_args()
    render_card()
    if args.crops:
        proof(args.crops)
