"""Regenerate the original pixel art with Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw


OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "bip6"
INK = "#090e19"
FRAME = "#23334b"
DIM = "#7d9ab5"
WHITE = "#edf3ed"
MINT = "#8ef0cc"
PALETTE = [
    ("#ff7484", "#ffc0ba", "#b93f61"),
    ("#ffac70", "#ffdaa2", "#bd6348"),
    ("#f8d679", "#fff0b5", "#a98a47"),
    ("#79dfc2", "#b7ffdc", "#3c9788"),
    ("#819ffb", "#bdcbff", "#4f66b7"),
]
FONT = {
    "A": (14, 17, 17, 31, 17, 17, 17), "B": (30, 17, 17, 30, 17, 17, 30),
    "C": (14, 17, 16, 16, 16, 17, 14), "D": (30, 17, 17, 17, 17, 17, 30),
    "E": (31, 16, 16, 30, 16, 16, 31), "F": (31, 16, 16, 30, 16, 16, 16),
    "G": (14, 17, 16, 23, 17, 17, 14), "H": (17, 17, 17, 31, 17, 17, 17),
    "I": (31, 4, 4, 4, 4, 4, 31), "J": (7, 2, 2, 2, 18, 18, 12),
    "K": (17, 18, 20, 24, 20, 18, 17), "L": (16, 16, 16, 16, 16, 16, 31),
    "M": (17, 27, 21, 21, 17, 17, 17), "N": (17, 25, 21, 19, 17, 17, 17),
    "O": (14, 17, 17, 17, 17, 17, 14), "P": (30, 17, 17, 30, 16, 16, 16),
    "Q": (14, 17, 17, 17, 21, 18, 13), "R": (30, 17, 17, 30, 20, 18, 17),
    "S": (15, 16, 16, 14, 1, 1, 30), "T": (31, 4, 4, 4, 4, 4, 4),
    "U": (17, 17, 17, 17, 17, 17, 14), "V": (17, 17, 17, 17, 17, 10, 4),
    "W": (17, 17, 17, 21, 21, 27, 17), "X": (17, 17, 10, 4, 10, 17, 17),
    "Y": (17, 17, 10, 4, 4, 4, 4), "Z": (31, 1, 2, 4, 8, 16, 31),
    " ": (0, 0, 0, 0, 0, 0, 0),
}


def sprite(width, height):
    return Image.new("RGBA", (width, height))


def save(img, name):
    img.save(OUTPUT / (name + ".png"), optimize=True)


def pixel_text(draw, label, x, y, scale, color, center=False):
    if center:
        x -= (len(label) * 6 - 1) * scale // 2
    for char in label:
        for row, mask in enumerate(FONT[char]):
            for col in range(5):
                if mask & (1 << (4 - col)):
                    left, top = x + col * scale, y + row * scale
                    draw.rectangle((left, top, left + scale - 1, top + scale - 1), fill=color)
        x += 6 * scale


def panel(draw, x, y, w, h, cut, color):
    r, b = x + w - 1, y + h - 1
    draw.polygon([(x + cut, y), (r - cut, y), (r, y + cut), (r, b - cut),
                  (r - cut, b), (x + cut, b), (x, b - cut), (x, y + cut)], fill=color)


def brick(row, tough=False):
    img = sprite(42, 18)
    draw = ImageDraw.Draw(img)
    face, light, shade = PALETTE[row]
    panel(draw, 0, 0, 42, 18, 2, shade)
    panel(draw, 0, 0, 42, 15, 2, face)
    draw.rectangle((3, 1, 38, 2), fill=light)
    if tough:
        draw.rectangle((7, 6, 34, 10), fill=shade)
        for x in (15, 22):
            draw.rectangle((x, 7, x + 4, 9), fill=light)
    return img


def ball():
    img = sprite(10, 10)
    draw = ImageDraw.Draw(img)
    panel(draw, 0, 0, 10, 10, 2, "#8ababe")
    panel(draw, 0, 0, 10, 8, 2, WHITE)
    draw.rectangle((2, 1, 5, 2), fill="#ffffff")
    return img


def rail_paddle(width):
    img = sprite(width, 12)
    draw = ImageDraw.Draw(img)
    panel(draw, 0, 0, width, 12, 3, "#327b78")
    panel(draw, 0, 0, width, 9, 3, MINT)
    draw.rectangle((7, 1, width - 8, 2), fill="#ceffe5")
    draw.rectangle((width // 2 - 8, 5, width // 2 + 7, 6), fill="#4ea89c")
    return img


def arena():
    img = Image.new("RGB", (390, 450), INK)
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, 389, 48), fill="#0c1523")
    pixel_text(draw, "MINIBREAKER", 195, 25, 2, MINT, center=True)
    draw.line((50, 32, 109, 32), fill=FRAME, width=2)
    draw.line((281, 32, 339, 32), fill=FRAME, width=2)
    draw.line((29, 50, 360, 50), fill=FRAME, width=2)
    pixel_text(draw, "SCORE", 35, 61, 2, DIM)
    pixel_text(draw, "STAGE", 171, 61, 2, DIM)
    pixel_text(draw, "BALLS", 247, 61, 2, DIM)
    panel(draw, 316, 59, 45, 45, 4, "#263b52")
    panel(draw, 318, 61, 41, 41, 3, "#121f30")
    draw.rectangle((330, 73, 334, 89), fill=WHITE)
    draw.rectangle((341, 73, 345, 89), fill=WHITE)
    draw.rectangle((22, 118, 367, 407), fill="#0c1422", outline=FRAME, width=2)
    for column in range(39, 367, 16):
        for row in range(132, 402, 16):
            draw.point((column, row), fill="#223047")
    for x in (22, 352):
        draw.rectangle((x, 118, x + 15, 120), fill="#6a93ae")
        draw.rectangle((x, 405, x + 15, 407), fill="#6a93ae")
    for x in range(40, 359, 12):
        draw.line((x, 402, x + 4, 402), fill="#384c6b")
    save(img, "arena")


def title():
    img = Image.new("RGB", (390, 450), INK)
    draw = ImageDraw.Draw(img)
    for y in range(20, 317, 3):
        draw.line((33, y, 356, y), fill="#0b1320")
    draw.rectangle((44, 60, 345, 167), outline=FRAME, width=2)
    for x in (44, 331):
        for y in (60, 166):
            draw.line((x, y, x + 14, y), fill="#4f758e", width=2)
    for x, y in [(70, 107), (85, 131), (310, 144), (321, 103), (282, 80), (104, 76)]:
        draw.line((x - 3, y, x + 3, y), fill="#426079")
        draw.line((x, y - 3, x, y + 3), fill="#426079")
    for row, columns in enumerate(((0, 1, 2, 3, 4), (0, 1, 3, 4), (1, 2, 3))):
        for col in columns:
            tile = brick(row, row == 0 and col in (0, 4))
            img.paste(tile, (81 + 47 * col, 77 + 23 * row), tile)
    draw.line((195, 108, 241, 154), fill="#3e6d77", width=2)
    draw.rectangle((217, 129, 221, 133), fill="#568c94")
    draw.rectangle((226, 138, 232, 144), fill="#75bfb9")
    dot = ball()
    img.paste(dot, (237, 147), dot)
    draw.line((45, 201, 105, 201), fill=FRAME, width=2)
    draw.line((285, 201, 345, 201), fill=FRAME, width=2)
    pixel_text(draw, "MINI", 196, 181, 6, "#3b696e", center=True)
    pixel_text(draw, "MINI", 195, 178, 6, MINT, center=True)
    pixel_text(draw, "BREAKER", 196, 236, 7, "#6b4357", center=True)
    pixel_text(draw, "BREAKER", 195, 232, 7, WHITE, center=True)
    pixel_text(draw, "BEST", 195, 294, 2, DIM, center=True)
    panel(draw, 65, 345, 260, 57, 8, "#448f84")
    panel(draw, 65, 343, 260, 53, 8, MINT)
    draw.line((78, 345, 311, 345), fill="#cdffe6", width=2)
    save(img, "title")


def extras():
    card = sprite(290, 112)
    draw = ImageDraw.Draw(card)
    panel(draw, 0, 0, 290, 112, 8, "#577c92")
    panel(draw, 2, 2, 286, 108, 7, "#121f30")
    panel(draw, 61, 68, 168, 37, 5, "#408d83")
    panel(draw, 61, 66, 168, 36, 5, MINT)
    save(card, "card")

    for index, symbol in ((1, "W"), (2, "S")):
        img = sprite(18, 18)
        draw = ImageDraw.Draw(img)
        c = MINT if index == 1 else PALETTE[2][0]
        panel(draw, 0, 0, 18, 18, 4, c)
        pixel_text(draw, symbol, 6, 5, 1, INK)
        save(img, f"drop-{index}")

    for name, color in (("on", WHITE), ("off", "#33445b")):
        img = sprite(12, 12)
        draw = ImageDraw.Draw(img)
        draw.polygon([(5, 0), (6, 0), (11, 5), (11, 6), (6, 11), (5, 11), (0, 6), (0, 5)], fill=color)
        save(img, "life-" + name)

    img = sprite(346, 4)
    draw = ImageDraw.Draw(img)
    for x in range(0, 346, 10):
        draw.rectangle((x, 0, min(x + 6, 345), 2), fill=PALETTE[2][0])
    save(img, "net")

    img = Image.new("RGB", (96, 96), INK)
    draw = ImageDraw.Draw(img)
    panel(draw, 6, 6, 84, 84, 14, "#253954")
    panel(draw, 9, 9, 78, 78, 12, "#101c2c")
    for row in range(2):
        for col in range(3):
            c, light, shade = PALETTE[row]
            x, y = 17 + col * 22, 23 + row * 13
            panel(draw, x, y, 19, 10, 2, shade)
            panel(draw, x, y, 19, 8, 2, c)
            draw.line((x + 3, y + 1, x + 15, y + 1), fill=light)
    dot = ball()
    img.paste(dot, (55, 52), dot)
    panel(draw, 31, 71, 34, 7, 2, MINT)
    save(img.resize((124, 124), Image.Resampling.NEAREST), "icon")


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    arena()
    title()
    extras()
    save(ball(), "ball")
    save(rail_paddle(76), "paddle")
    save(rail_paddle(116), "paddle-wide")
    for row in range(5):
        save(brick(row), f"brick-{row}-1")
        save(brick(row, True), f"brick-{row}-2")
