"""Draw the station's pixel sprites (astronauts and furniture) with Pillow.

Run from the project root:  python3 scripts/draw-station-art.py
Every image is painted on a small pixel grid, then scaled up 4x with nearest
neighbour, so the art stays crisp at every zoom.
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "client/assets/sprites"
MANIFEST = ROOT / "manifest.json"
manifest = json.loads(MANIFEST.read_text())

ink = "#1d1f3a"
suit, suit_shade, suit_dark = "#f4f6fb", "#d3d9ea", "#a9b2cc"
glass, glass_hi = "#2b3a6b", "#8fd8ff"
cyan, pink, mint, gold, violet = "#5ee6ff", "#ff8fc8", "#7ef0c2", "#ffd76a", "#a98bff"

# Accent, visor tint and skin for each astronaut. Claude Code crew wear warm
# accents, Codex crew cool ones.
palettes = [
    ("#ff8a5c", "#ffd9c2", "#f6c8a6"), ("#ff8fc8", "#ffe0ef", "#e9b48f"),
    ("#ffb44f", "#fff0c8", "#c98d68"), ("#ff6f8a", "#ffd6de", "#f3cfb4"),
    ("#36d6b0", "#c9fff0", "#e8b896"), ("#5ec8ff", "#d4f3ff", "#c58d6b"),
    ("#8f7dff", "#e2dcff", "#f1c9a8"), ("#4fe08a", "#d4ffe4", "#a8714f"),
]


def astronaut(index, row, frame):
    accent, tint, skin = palettes[index]
    img = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(img)
    side, back = row in (1, 2), row in (3, 5)
    sleep = row == 6 and frame == 3
    bob = int(row < 4 and frame % 2 == 1)
    stride = (0, 1, 0, -1)[frame] if row < 4 else 0

    def rect(x, y, w, h, color):
        d.rectangle((x, y + bob, x + w - 1, y + bob + h - 1), fill=color)

    # Boots and legs.
    for x, advance in [(10, stride), (17, -stride)]:
        rect(x, 23, 5, 6 + advance - bob, ink)
        rect(x + 1, 23, 3, 4 + advance - bob, suit_shade)
        rect(x - 1, 27 + advance - bob, 7, 3, ink)
        rect(x, 27 + advance - bob, 5, 2, accent)
    # Life-support pack shows behind the shoulders.
    if back:
        rect(9, 15, 15, 10, ink)
        rect(10, 16, 13, 8, suit_dark)
        rect(12, 17, 9, 2, accent)
        rect(13, 20, 2, 2, cyan)
        rect(18, 20, 2, 2, pink)
    elif side:
        rect(18 if row == 1 else 8, 15, 6, 9, ink)
        rect(19 if row == 1 else 9, 16, 4, 7, suit_dark)
    # Body.
    d.rounded_rectangle((8, 15 + bob, 24, 25 + bob), radius=3, fill=ink)
    rect(9, 16, 15, 9, suit)
    rect(9, 23, 15, 2, suit_shade)
    rect(9, 16, 15, 1, accent)
    if not back and not side:
        rect(13, 18, 7, 4, ink)
        rect(14, 19, 5, 2, "#33406e")
        rect(14, 19, 1, 1, cyan)
        rect(16, 19, 1, 1, pink)
        rect(18, 19, 1, 1, mint)
    if side:
        rect(10 if row == 1 else 17, 18, 5, 3, accent)
    # Arms, the right one lifts while working.
    for x, lift in [(6, 0), (23, int(row in (4, 5) and frame % 2))]:
        rect(x, 17 - lift, 4, 7, ink)
        rect(x + 1, 18 - lift, 2, 4, suit)
        rect(x + 1, 22 - lift, 2, 1, accent)
        rect(x, 23 - lift, 4, 2, suit_dark)
    # Helmet: a big round bubble.
    d.rounded_rectangle((7, 2 + bob, 25, 17 + bob), radius=7, fill=ink)
    d.rounded_rectangle((8, 3 + bob, 24, 16 + bob), radius=6, fill=suit)
    rect(9, 13, 15, 3, suit_shade)
    rect(11, 16, 11, 1, accent)
    if back:
        rect(13, 6, 7, 2, suit_shade)
        rect(15, 9, 3, 1, accent)
    else:
        vx, vw = (9, 12) if row == 1 else (12, 12) if row == 2 else (10, 13)
        d.rounded_rectangle((vx, 5 + bob, vx + vw - 1, 14 + bob), radius=4, fill=ink)
        d.rounded_rectangle((vx + 1, 6 + bob, vx + vw - 2, 13 + bob), radius=3, fill=tint)
        # A face inside the glass.
        rect(vx + 2, 8, vw - 4, 5, skin)
        if side:
            ex = vx + 2 if row == 1 else vx + vw - 4
            rect(ex, 9, 2, 2 if not sleep else 1, ink)
            rect(ex + (2 if row == 1 else -2), 11, 2, 1, pink)
        else:
            rect(vx + 3, 9, 2, 2 if not sleep else 1, ink)
            rect(vx + vw - 5, 9, 2, 2 if not sleep else 1, ink)
            rect(vx + 2, 11, 2, 1, pink)
            rect(vx + vw - 4, 11, 2, 1, pink)
            rect(vx + vw // 2 - 1, 12, 2, 1, "#c0636f")
        # Glass glare.
        rect(vx + 1, 6, 3, 1, "#ffffff")
        rect(vx + 1, 7, 1, 2, "#ffffff")
        rect(vx + vw - 3, 6, 1, 1, glass_hi)
    # Antenna on every other suit.
    if index % 2 == 0:
        rect(21, 0, 1, 3, ink)
        rect(20, -1 if bob else 0, 3, 2, accent)
    else:
        rect(8, 7, 1, 4, accent)
        rect(24, 7, 1, 4, accent)
    if row == 2:
        img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if sleep:
        img = img.rotate(70, Image.Resampling.NEAREST, center=(16, 18))
    return img


for i, character in enumerate(manifest["character"]["list"]):
    sheet = Image.new("RGBA", (128, 224))
    for row in range(7):
        for frame in range(4):
            sheet.paste(astronaut(i, row, frame), (frame * 32, row * 32))
    sheet.resize((512, 896), Image.Resampling.NEAREST).save(ROOT / character["file"])


def prop(name, size, paint, flat=False):
    im = Image.new("RGBA", size)
    paint(ImageDraw.Draw(im))
    img = im.resize((size[0] * 4, size[1] * 4), Image.Resampling.NEAREST)
    path = f"props/{name}.png"
    img.save(ROOT / path)
    return name, {"file": path, "w": img.width, "h": img.height, "flat": flat}


metal, metal_hi, metal_dark = "#8d97b5", "#c7cfe6", "#555f80"


def console(d):
    # Command console: a desk with two glowing screens.
    d.rectangle((2, 18, 29, 29), fill=metal_dark, outline=ink)
    d.rectangle((3, 19, 28, 20), fill=metal_hi)
    d.polygon([(1, 16), (30, 16), (28, 19), (3, 19)], fill=metal, outline=ink)
    for x in (5, 10, 15, 20, 24):
        d.rectangle((x, 17, x + 2, 17), fill=(cyan, pink, mint, gold, cyan)[x % 5])
    for sx in (3, 16):
        d.rectangle((sx, 3, sx + 12, 14), fill=ink)
        d.rectangle((sx + 1, 4, sx + 11, 13), fill="#173b5c")
        d.line((sx + 2, 11, sx + 5, 8, sx + 7, 10, sx + 10, 6), fill=cyan)
        d.rectangle((sx + 2, 5, sx + 5, 5), fill=pink)
        d.rectangle((sx + 5, 14, sx + 7, 16), fill=metal_dark)
    d.rectangle((12, 23, 19, 26), fill=ink)
    d.rectangle((13, 24, 14, 25), fill=pink)
    d.rectangle((17, 24, 18, 25), fill=mint)


def dish(d):
    # Communications dish on a pedestal, seen face on.
    d.rectangle((12, 18, 16, 27), fill=metal, outline=ink)
    d.rectangle((7, 26, 21, 29), fill=metal_dark, outline=ink)
    d.ellipse((2, 2, 26, 20), fill=metal_hi, outline=ink)
    d.ellipse((5, 4, 23, 18), fill="#e8ecf6")
    d.arc((5, 4, 23, 18), 120, 220, fill="#ffffff")
    d.line((14, 11, 6, 4), fill=ink)
    d.line((14, 11, 22, 4), fill=ink)
    d.ellipse((12, 9, 16, 13), fill=pink, outline=ink)
    d.rectangle((9, 22, 11, 23), fill=cyan)


def alarm(d):
    # Emergency beacon in a little frame.
    d.rectangle((2, 6, 4, 24), fill=metal, outline=ink)
    d.rectangle((23, 6, 25, 24), fill=metal, outline=ink)
    d.rectangle((2, 3, 25, 6), fill=metal_hi, outline=ink)
    d.rounded_rectangle((8, 7, 19, 19), radius=5, fill="#ff5d7a", outline=ink)
    d.rectangle((10, 9, 12, 12), fill="#ffd0da")
    d.rectangle((6, 19, 21, 22), fill=metal_dark, outline=ink)
    d.rectangle((9, 20, 18, 20), fill=gold)


def reactor(d):
    # A glowing fusion core in a ring frame.
    d.rectangle((3, 25, 26, 29), fill=metal_dark, outline=ink)
    d.rectangle((5, 1, 24, 4), fill=metal_dark, outline=ink)
    d.rounded_rectangle((7, 4, 22, 25), radius=6, fill="#3a2a6e", outline=ink)
    d.rounded_rectangle((9, 6, 20, 23), radius=5, fill=violet)
    d.rounded_rectangle((11, 8, 18, 21), radius=3, fill=pink)
    d.rounded_rectangle((13, 10, 16, 19), radius=2, fill="#fff0fa")
    for y in (9, 15, 21):
        d.rectangle((5, y, 24, y + 1), fill=metal_hi, outline=None)
        d.point([(5, y), (24, y)], fill=ink)
    d.rectangle((1, 12, 4, 18), fill=metal, outline=ink)
    d.rectangle((25, 12, 28, 18), fill=metal, outline=ink)
    d.point([(2, 14), (26, 14)], fill=cyan)


def bench(d):
    # Engineering bench with a little robot arm and parts.
    for x in (4, 48):
        d.rectangle((x, 15, x + 3, 27), fill=metal_dark, outline=ink)
    d.rectangle((1, 11, 54, 16), fill=metal, outline=ink)
    d.rectangle((2, 12, 53, 12), fill=metal_hi)
    # Robot arm.
    d.rectangle((6, 8, 11, 11), fill=metal_dark, outline=ink)
    d.line((8, 8, 13, 2), fill=ink, width=3)
    d.line((8, 8, 13, 2), fill=gold, width=1)
    d.line((13, 2, 20, 6), fill=ink, width=3)
    d.line((13, 2, 20, 6), fill=gold, width=1)
    d.rectangle((19, 6, 22, 9), fill=ink)
    d.point([(20, 10), (22, 10)], fill=cyan)
    # Circuit board, wrench and a tiny drone.
    d.rectangle((26, 8, 35, 11), fill="#2a7a5e", outline=ink)
    d.point([(28, 9), (31, 10), (33, 9)], fill=gold)
    d.line((38, 10, 44, 8), fill=metal_hi, width=2)
    d.ellipse((46, 4, 52, 9), fill=pink, outline=ink)
    d.rectangle((48, 6, 50, 6), fill="#ffffff")
    d.rectangle((10, 20, 45, 22), fill=metal_dark)
    d.rectangle((14, 20, 16, 21), fill=cyan)


def archive(d):
    # Data archive: server racks with blinking lights.
    for i, x in enumerate((1, 19, 37)):
        d.rectangle((x, 2, x + 16, 27), fill="#2a2f55", outline=ink)
        for y in range(5, 24, 4):
            d.rectangle((x + 2, y, x + 14, y + 2), fill="#3e4677")
            d.point([(x + 3 + (y + i) % 5, y + 1)], fill=(cyan, pink, mint)[(y + i) % 3])
            d.point([(x + 12, y + 1)], fill=gold if (y + i) % 2 else cyan)
        d.rectangle((x, 2, x + 16, 3), fill=metal)


def pod(d):
    # A sleep capsule: a glass lid over a soft bed.
    d.rounded_rectangle((1, 9, 34, 17), radius=3, fill=metal, outline=ink)
    d.rectangle((3, 10, 32, 11), fill=metal_hi)
    d.chord((2, 1, 33, 19), 180, 360, fill="#b9e8ff", outline=ink)
    d.chord((4, 3, 31, 17), 190, 260, fill="#e8f8ff")
    d.rectangle((4, 9, 31, 10), fill=violet)
    d.point([(6, 14), (8, 14)], fill=mint)
    d.point([(29, 14)], fill=pink)


def canister(d):
    d.rounded_rectangle((3, 2, 14, 20), radius=4, fill="#e8ecf6", outline=ink)
    d.rectangle((3, 7, 14, 9), fill=pink)
    d.rectangle((5, 12, 7, 17), fill="#ffffff")
    d.rectangle((6, 0, 11, 2), fill=metal_dark, outline=ink)
    d.rectangle((10, 13, 12, 15), fill=cyan)


def dock(d):
    # Docking alignment panel with a cable coil.
    d.rounded_rectangle((1, 3, 20, 16), radius=2, fill=metal_dark, outline=ink)
    d.rectangle((3, 5, 18, 11), fill="#123a3e")
    d.ellipse((7, 5, 13, 11), outline=mint)
    d.point([(10, 8)], fill=pink)
    d.line((3, 8, 18, 8), fill="#2f6f6a")
    d.rectangle((4, 13, 6, 14), fill=gold)
    d.rectangle((15, 13, 17, 14), fill=pink)


def plant(d):
    # A hydroponic pot with a glowing sprout.
    d.rectangle((3, 12, 14, 19), fill=metal_hi, outline=ink)
    d.rectangle((4, 13, 13, 13), fill=cyan)
    for x, top, c in [(8, 2, mint), (5, 6, "#4fc48e"), (11, 5, "#4fc48e")]:
        d.line((8, 12, x, top + 3), fill="#3a9a6c")
        d.ellipse((x - 2, top, x + 2, top + 4), fill=c, outline="#2a6e4e")
    d.point([(8, 1)], fill=pink)


manifest["props"] = dict(prop(*p) for p in [
    ("console", (32, 30), console), ("dish", (28, 30), dish), ("alarm", (28, 25), alarm),
    ("reactor", (30, 30), reactor), ("workbench", (56, 28), bench), ("archive", (56, 28), archive),
    ("pod", (36, 18), pod), ("canister", (18, 21), canister), ("dock", (22, 18), dock),
    ("plant", (18, 20), plant),
])
manifest["textures"] = {}
manifest["generator"] = "scripts/draw-station-art.py"
MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")

# Activity emblems for the speech bubbles, twelve pixels each.
palette = dict(k="#1d1f3a", w="#ffffff", g="#ffd76a", b="#8d97b5", r="#ff5d7a", p="#ff8fc8",
               t="#3aa7d6", a="#5ee6ff", n="#a98bff", m="#7ef0c2", o="#ff9a5c")
icons = {
    # A ringed planet.
    "thinking": """
....kkkk
...knnnnk
kk.knpnnnk.kk
kgkknnnnnnkkgk
.kggkkkkkkggk
..kkgggggggk
...knnnnnnk
....knnnnk
.....kkkk""",
    # A radio wave from a mic.
    "talking": """
.......kkk
......kaaak
.....kaawak
.....kaaaak
......kaak
...k...kk...k
..k.k..kk..k.k
...k..kkkk..k
.....kkkkkk""",
    # A glowing data pad.
    "reading": """
..kkkkkkkk
..kaaaaaak
..kawwwwak
..kaaaaaak
..kawwwaak
..kaaaaaak
..kawwaaak
..kaaaaaak
..kkkkkkkk
.....kk""",
    # A wrench.
    "editing": """
.......kk.k
......kbbkbk
.......kbbbk
......kbbbk
.....kbbk
....kbbk
...kbbk
..kgbk
.kggk
.kkk""",
    # A radar sweep.
    "searching": """
...kkkkkk
..kmmmmmmk
.kmmkmmmmmk
.kmmmkmmmmk
.kmmmmkkkmk
.kmmmmkpmmk
.kmmmmmmmmk
..kmmmmmmk
...kkkkkk""",
    # A lightning bolt.
    "running": """
......kkk
.....kggk
....kggk
...kggkkk
..kgggggk
..kkkggk
....kggk
...kggk
...kgk
...kk""",
    # A satellite.
    "mcp": """
kkk......kkk
kak.kkkk.kak
kak.kppk.kak
kakkkppkkkak
kak.kppk.kak
kkk.kkkk.kkk
.....kk
....kaak
.....kk""",
    # A rocket.
    "subagent": """
.....kk
....kwwk
...kwppwk
...kwwwwk
...kwaawk
...kwaawk
..kkwwwwkk
.kpkwwwwkpk
.kk.kkkk.kk
....kook
.....kk""",
    # A beacon.
    "waiting": """
.k..kk..k
..k.kk.k
....kk
...krrk
..krrwrk
..krrrrk
..krrrrk
.kkkkkkkk
.kbbbbbbk
.kkkkkkkk""",
    # A sleepy moon.
    "idle": """
........kkk
...kkk....k
..kggk...k
.kggk...kkk
.kgk
.kgk.....kk
.kggk...kgk
..kgggkkggk
...kggggggk
....kkkkkk""",
}
fx = manifest["fx"]
size = fx["size"]
sheet = Image.new("RGBA", (size, size * len(fx["rows"])))
for i, activity in enumerate(fx["rows"]):
    tile = Image.new("RGBA", (14, 14))
    rows = icons[activity].strip("\n").splitlines()
    width = max(len(r) for r in rows)
    for y, row in enumerate(rows, (14 - len(rows)) // 2):
        for x, symbol in enumerate(row, (14 - width) // 2):
            if symbol != ".":
                tile.paste(palette[symbol], (x, y, x + 1, y + 1))
    sheet.paste(tile.resize((size, size), Image.Resampling.NEAREST), (0, i * size))
sheet.save(ROOT / fx["file"])
print("drew", len(manifest["character"]["list"]), "astronauts,", len(manifest["props"]), "props and", len(icons), "icons")
