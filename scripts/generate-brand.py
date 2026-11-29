"""Regenerate the tournament flag, wordmark and application icons with fontTools and rsvg-convert."""

import io
import struct
import subprocess
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


PUBLIC = Path(__file__).resolve().parents[1] / "public"
FIELD = "#131532"
PAPER = "#faf4de"


def flag(color):
    squares = [
        f'<rect x="{x * 4}" y="{y * 4}" width="4" height="4"/>'
        for y in range(3) for x in range(3) if (x + y) % 2 == 0
    ]
    return f'<g fill="{color}" transform="translate(3.3 2) skewX(-11)">{"".join(squares)}</g>'


def lettering(font_path):
    with TTFont(font_path) as font:
        glyphs = font.getGlyphSet()
        cmap = font.getBestCmap()
        scale = 43 / font["OS/2"].sCapHeight
        pen = SVGPathPen(glyphs, ntos=lambda n: f"{n:.2f}".rstrip("0").rstrip(".") or "0")
        x = 70
        for letter in "FIRST TWELVE":
            glyph = glyphs[cmap[ord(letter)]]
            glyph.draw(TransformPen(pen, Transform(scale, 0, 0, -scale, x, 53)))
            x += glyph.width * scale - 0.9
        return f'<path fill="currentColor" d="{pen.getCommands()}"/>', x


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
    word, width = lettering(PUBLIC / "fonts" / "barlow-condensed-black.woff")
    bounds = f"0 0 {int(width + 3)} 64"
    signature = (
        f'<defs><symbol id="signature" viewBox="{bounds}">'
        f'<g transform="scale(4)">{flag("currentColor")}</g>{word}</symbol></defs>'
        '<style>.standalone{color:#131532}@media(prefers-color-scheme:dark){.standalone{color:#faf4de}}</style>'
        '<use class="standalone" href="#signature"/>'
    )
    write_svg("first-twelve.svg", bounds, "First Twelve", signature)
    icon = f'<rect width="16" height="16" rx="2" fill="{FIELD}"/>{flag(PAPER)}'
    write_svg("favicon.svg", "0 0 16 16", "First Twelve", icon)
    write_ico([(size, rasterize(icon, size)) for size in (16, 32, 48)])
    (PUBLIC / "apple-touch-icon.png").write_bytes(rasterize(icon, 180, background=FIELD))


if __name__ == "__main__":
    main()
