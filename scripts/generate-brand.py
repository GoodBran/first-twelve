"""Regenerate First Twelve's static assets with fontTools and rsvg-convert.

Pass --font-dir pointing to the Liberation Serif 2.1.5 TTF files.
The exported wordmark is lettering outlined from Liberation Serif (SIL OFL 1.1).
"""

import argparse
import io
import struct
import subprocess
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


PUBLIC = Path(__file__).resolve().parents[1] / "public"
FIELD = "#234638"
PAPER = "#F8F2DC"
GOLD = "#D0AF65"

# Each board square spans two units. Half- and quarter-unit offsets shape the ear and jaw.
KNIGHT = [
    (5.5, 1.5), (7.5, 3), (9.5, 3), (13, 6.5), (13, 12.25), (4.5, 12.25),
    (4.5, 11.25), (8.75, 7), (4.5, 9.25), (1.75, 7.75), (2.5, 6.25), (5.5, 3.25),
]


def polygon(points, color):
    pairs = " ".join(f"{x:g},{y:g}" for x, y in points)
    return f'<polygon fill="{color}" points="{pairs}"/>'


def knight(compact=False):
    # Snap the miniature silhouette to pixel edges and give its eye a full pixel.
    if compact:
        outline = [(int(x + 0.5), int(y + 0.5)) for x, y in KNIGHT]
        mane = [outline[1], outline[2], outline[3], outline[4], (11, 12), (11, 7)]
        eye = '<rect x="5" y="5" width="1" height="1" fill="' + FIELD + '"/>'
        foot = [(4, 13), (13, 13), (14, 14), (3, 14)]
    else:
        outline = KNIGHT
        mane = [outline[1], outline[2], outline[3], outline[4], (11.5, 12.25), (11.5, 7.25)]
        eye = polygon([(5.25, 5.25), (7, 4.5), (6.25, 6), (5.25, 6)], FIELD)
        foot = [(4.25, 13), (13.25, 13), (14, 14.25), (3.5, 14.25)]
    return "\n".join([
        f'<rect width="16" height="16" rx="3" fill="{FIELD}"/>',
        polygon(outline, PAPER), polygon(mane, GOLD), eye, polygon(foot, PAPER),
    ])


def word_path(word, font_path, x):
    # Outline and kern at source size, then fit the lettering to a 64-unit cap field.
    with TTFont(font_path) as font:
        glyphs = font.getGlyphSet()
        cmap = font.getBestCmap()
        kern = font["kern"].kernTables[0].kernTable
        scale = 53 / font["head"].unitsPerEm
        paths = []
        previous = None
        for letter in word:
            name = cmap[ord(letter)]
            x += kern.get((previous, name), 0) * scale
            pen = SVGPathPen(glyphs, ntos=lambda n: f"{n:.2f}".rstrip("0").rstrip(".") or "0")
            glyphs[name].draw(TransformPen(pen, Transform(scale, 0, 0, -scale, x, 49)))
            paths.append(pen.getCommands())
            x += glyphs[name].width * scale - 0.9
            previous = name
        return '<path d="' + "".join(paths) + '"/>', x


def write_svg(filename, view_box, title, content):
    path = PUBLIC / filename
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}">\n'
        f'<title>{title}</title>\n{content}\n</svg>\n', encoding="utf-8",
    )
    return path


def rasterize(art, size, background=None):
    args = ["rsvg-convert", "-w", str(size), "-h", str(size)]
    if background:
        args.extend(["--background-color", background])
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">{art}</svg>'
    return subprocess.check_output(args, input=svg.encode())


def write_ico(frames):
    # ICO directory entries point to independently rendered PNG frames.
    offset = 6 + 16 * len(frames)
    directory = io.BytesIO()
    directory.write(struct.pack("<HHH", 0, 1, len(frames)))
    for size, data in frames:
        directory.write(struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(data), offset))
        offset += len(data)
    (PUBLIC / "favicon.ico").write_bytes(directory.getvalue() + b"".join(data for _, data in frames))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--font-dir", type=Path, required=True)
    fonts = parser.parse_args().font_dir

    first, x = word_path("First", fonts / "LiberationSerif-Bold.ttf", 79)
    twelve, x = word_path("Twelve", fonts / "LiberationSerif-BoldItalic.ttf", x + 12)
    bounds = f"0 0 {int(x + 4)} 64"
    # The header references the symbol to inherit its own light or dark text color.
    signature = (
        f'<defs><symbol id="signature" viewBox="{bounds}">\n'
        f'<g transform="scale(4)">{knight()}</g>\n'
        f'<g fill="currentColor">{first}\n{twelve}</g>\n</symbol></defs>\n'
        '<style>.standalone{color:#202d27}@media(prefers-color-scheme:dark){.standalone{color:#f3f2e6}}</style>\n'
        '<use class="standalone" href="#signature"/>'
    )
    write_svg("first-twelve.svg", bounds, "First Twelve", signature)
    compact = knight(compact=True)
    write_svg("favicon.svg", "0 0 16 16", "First Twelve knight", compact)
    write_ico([(size, rasterize(compact, size)) for size in (16, 32, 48)])
    (PUBLIC / "apple-touch-icon.png").write_bytes(rasterize(knight(), 180, background=FIELD))


if __name__ == "__main__":
    main()
