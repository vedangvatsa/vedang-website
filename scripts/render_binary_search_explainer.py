"""A binary-search explainer where the picture is the argument.

Each look reads the middle of the numbers still in play and throws away
every number that the sort order has ruled out. The count of looks is
what you watch, and log base 2 is the name for that count.

Renders a 9:16 silent video. It is a draft. It is not added to any
posting queue.
"""

from __future__ import annotations

import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

NUMBERS = [4, 11, 18, 23, 31, 44, 52, 67]
TARGET = 52
W, H = 1080, 1920
FPS = 30
DURATION = 34.0

BG = (255, 255, 255)
INK = (15, 23, 42)
MUTED = (71, 85, 105)
SOFT = (148, 163, 184)
LINE = (226, 232, 240)
BLUE = (37, 99, 235)
AMBER_FILL = (254, 243, 199)
AMBER_EDGE = (217, 119, 6)
GREEN_FILL = (204, 251, 241)
GREEN_EDGE = (13, 148, 136)
DEAD_FILL = (236, 234, 229)
WHITE = (255, 255, 255)

FONT_PATH = "/System/Library/Fonts/Supplemental/Charter.ttc"
UI_FONT_PATH = "/System/Library/Fonts/HelveticaNeue.ttc"
OUT_DIR = os.path.join(
    os.path.dirname(__file__),
    "viz-assets",
    "drafts",
    "binary_search_why",
)
FRAME_DIR = "/tmp/binary_search_why_frames"
AVATAR_SRC = "/tmp/explainer-frames/binary_12.png"

# Binary search on NUMBERS for TARGET. Inclusive bounds.
# Look 1 reads 23 and keeps indices 4..7.
# Look 2 reads 44 and keeps indices 6..7.
# Look 3 reads 52 and stops.
LOOKS = [
    {"lo": 0, "hi": 7, "mid": 3, "keep_lo": 4, "keep_hi": 7, "found": False},
    {"lo": 4, "hi": 7, "mid": 5, "keep_lo": 6, "keep_hi": 7, "found": False},
    {"lo": 6, "hi": 7, "mid": 6, "keep_lo": 6, "keep_hi": 6, "found": True},
]


def font(size: int, weight: str = "regular") -> ImageFont.FreeTypeFont:
    index = 3 if weight == "bold" else 0
    return ImageFont.truetype(FONT_PATH, size, index=index)


def ui_font(size: int, weight: str = "regular") -> ImageFont.FreeTypeFont:
    index = {"regular": 0, "bold": 1, "medium": 10}[weight]
    return ImageFont.truetype(UI_FONT_PATH, size, index=index)


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def span(t: float, start: float, end: float) -> float:
    if end <= start:
        return 1.0 if t >= start else 0.0
    return ease((t - start) / (end - start))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def text_width(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont) -> float:
    return draw.textlength(text, font=face)


def draw_centered(draw, text, y, face, fill, max_width):
    width = text_width(draw, text, face)
    if width > max_width:
        raise SystemExit(f"Text wider than {max_width}px: {text!r} ({width:.0f}px)")
    draw.text(((W - width) / 2, y), text, font=face, fill=fill)
    return width


def rounded_rect(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def load_avatar(diameter: int) -> Image.Image:
    source = Image.open(AVATAR_SRC).convert("RGBA")
    # Circle measured from the source frame: center (383, 1680), radius 63.
    crop = source.crop((320, 1617, 446, 1743))
    crop = crop.resize((diameter, diameter), Image.Resampling.LANCZOS)
    mask = Image.new("L", (diameter, diameter), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, diameter - 1, diameter - 1), fill=255)
    out = Image.new("RGBA", (diameter, diameter), (0, 0, 0, 0))
    out.paste(crop, (0, 0))
    out.putalpha(mask)
    return out


def cell_box(index: int):
    cell = 90
    gap = 16
    total = 8 * cell + 7 * gap
    left = (W - total) / 2
    x = left + index * (cell + gap)
    y = 700
    return (x, y, x + cell, y + cell)


def range_edges(lo: float, hi: float):
    """Pixel span covering cells lo through hi. Supports fractional cells."""
    a = cell_box(0)
    cell = a[2] - a[0]
    gap = cell_box(1)[0] - a[2]
    left = a[0] + lo * (cell + gap)
    right = a[0] + hi * (cell + gap) + cell
    return left, right


def active_bounds(t: float):
    """Continuous lo/hi of the range still in play, plus which cell is being read."""
    # Holds, then shrinks.
    # 0.0-7.4 range 0..7, reading cell 3 from 3.3
    # 7.4-8.3 shrink to 4..7
    # 8.3-12.6 range 4..7, reading cell 5 from 9.2
    # 12.6-13.5 shrink to 6..7
    # 13.5-end range 6..7, reading cell 6 from 14.4, found from 16.2
    if t < 7.4:
        lo, hi = 0, 7
        read = 3 if t >= 3.3 else None
        found = False
    elif t < 8.3:
        u = span(t, 7.4, 8.3)
        lo, hi = lerp(0, 4, u), 7
        read = None
        found = False
    elif t < 12.6:
        lo, hi = 4, 7
        read = 5 if t >= 9.2 else None
        found = False
    elif t < 13.5:
        u = span(t, 12.6, 13.5)
        lo, hi = lerp(4, 6, u), 7
        read = None
        found = False
    elif t < 16.2:
        lo, hi = 6, 7
        read = 6 if t >= 14.4 else None
        found = False
    else:
        u = span(t, 16.2, 17.0)
        lo, hi = 6, lerp(7, 6, u)
        read = None
        found = True
    return lo, hi, read, found


def dead_opacity(index: int, t: float) -> float:
    """1 when a cell has been ruled out."""
    if index <= 3:
        return span(t, 7.4, 8.3)
    if index <= 5:
        return span(t, 12.6, 13.5)
    return 0.0


def caption_for(t: float):
    cues = [
        (0.0, "Eight numbers, already in order.", "The smallest is on the left."),
        (3.3, "Read the middle number.", "It is 23."),
        (5.2, "23 is not 52.", "Neither is anything smaller than 23."),
        (8.3, "Four numbers are still in play.", "Read the middle of those."),
        (10.6, "44 is not 52.", "Neither is anything smaller than 44."),
        (13.5, "Two numbers are left.", "Read the earlier one."),
        (14.8, "It is 52.", "That is the third look."),
        (16.2, "Found on the third look.", "The last number was never read."),
        (18.4, "Each look cut the remaining list in half.", "8, then 4, then 2, then 1."),
        (22.2, "The same rule on longer lists.", ""),
        (29.2, "That count is log base 2 of the length.", "A million needs at most 20 looks."),
    ]
    line_a, line_b = cues[0][1], cues[0][2]
    for start, a, b in cues:
        if t >= start:
            line_a, line_b = a, b
    return line_a, line_b


def still_in_play(t: float) -> int:
    if t < 7.4:
        return 8
    if t < 12.6:
        return 4
    if t < 16.2:
        return 2
    return 1


def look_number(t: float):
    if t < 3.3:
        return None
    if t < 8.3:
        return 1
    if t < 13.5:
        return 2
    return 3


def draw_footer(base: Image.Image, avatar: Image.Image):
    draw = ImageDraw.Draw(base)
    diameter = 108
    name = ui_font(34, "bold")
    handle = ui_font(28, "regular")
    text_w = max(draw.textlength("Vedang Vatsa", font=name), draw.textlength("@vedangvatsa", font=handle))
    group_w = diameter + 28 + text_w
    left = (W - group_w) / 2
    top = H - 120 - diameter - 36
    base.paste(avatar, (int(left), int(top)), avatar)
    draw.text((left + diameter + 28, top + 16), "Vedang Vatsa", font=name, fill=INK)
    draw.text((left + diameter + 28, top + 60), "@vedangvatsa", font=handle, fill=MUTED)


def draw_scale(draw, t: float):
    if t < 22.2:
        return
    rows = [
        (22.2, "8 numbers", "3 looks", "one by one: 8"),
        (24.4, "1,000 numbers", "10 looks", "one by one: 1,000"),
        (26.6, "1,000,000 numbers", "20 looks", "one by one: 1,000,000"),
    ]
    face_left = font(44, "regular")
    face_num = font(52, "bold")
    face_note = font(32, "regular")
    top = 1100
    for i, (start, label, looks, note) in enumerate(rows):
        u = span(t, start, start + 0.45)
        if u <= 0:
            continue
        y = top + i * 118
        alpha = u
        ink = blend(BG, INK, alpha)
        blue = blend(BG, BLUE, alpha)
        muted = blend(BG, MUTED, alpha)
        draw.text((120, y), label, font=face_left, fill=ink)
        looks_w = text_width(draw, looks, face_num)
        draw.text((620, y - 4), looks, font=face_num, fill=blue)
        note_w = text_width(draw, note, face_note)
        # Keep the aside on the same row, to the right of a fixed column.
        draw.text((620, y + 46), note, font=face_note, fill=muted)
        if looks_w > 420 or note_w > 420:
            raise SystemExit("scale text does not fit")


def blend(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def render_frame(t: float, avatar: Image.Image) -> Image.Image:
    image = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(image)

    draw_centered(draw, "Binary search", 220, font(54, "regular"), MUTED, 840)
    title = "Find 52"
    title_face = font(92, "bold")
    title_w = text_width(draw, title, title_face)
    title_x = (W - title_w) / 2
    draw.text((title_x, 286), "Find ", font=title_face, fill=INK)
    find_w = text_width(draw, "Find ", title_face)
    draw.text((title_x + find_w, 286), "52", font=title_face, fill=BLUE)

    line_a, line_b = caption_for(t)
    draw_centered(draw, line_a, 440, font(44, "regular"), INK, 840)
    if line_b:
        draw_centered(draw, line_b, 516, font(44, "regular"), MUTED, 840)

    lo, hi, read, found = active_bounds(t)
    for i, value in enumerate(NUMBERS):
        box = cell_box(i)
        gone = dead_opacity(i, t)
        if found and i == 6:
            fill, edge, number_color, edge_w = GREEN_FILL, GREEN_EDGE, GREEN_EDGE, 4
        elif read == i and gone < 0.5:
            fill, edge, number_color, edge_w = AMBER_FILL, AMBER_EDGE, AMBER_EDGE, 4
        elif gone > 0:
            fill = blend(WHITE, DEAD_FILL, gone)
            edge = blend(INK, LINE, gone)
            number_color = blend(INK, SOFT, gone)
            edge_w = 2
        else:
            fill, edge, number_color, edge_w = WHITE, INK, INK, 2
        rounded_rect(draw, box, 12, fill, outline=edge, width=edge_w)
        label = str(value)
        face = font(48, "bold")
        bounds = draw.textbbox((0, 0), label, font=face)
        tw = bounds[2] - bounds[0]
        th = bounds[3] - bounds[1]
        tx = box[0] + (box[2] - box[0] - tw) / 2 - bounds[0]
        ty = box[1] + (box[3] - box[1] - th) / 2 - bounds[1]
        draw.text((tx, ty), label, font=face, fill=number_color)

    if read is not None and not found:
        box = cell_box(read)
        cx = (box[0] + box[2]) / 2
        tip = box[1] - 10
        draw.polygon(
            [(cx - 12, tip - 18), (cx + 12, tip - 18), (cx, tip)],
            fill=AMBER_EDGE,
        )

    # Bracket under the live range.
    left, right = range_edges(lo, hi)
    bracket_y = 820
    tick = 18
    draw.line((left, bracket_y, right, bracket_y), fill=BLUE, width=4)
    draw.line((left, bracket_y - tick, left, bracket_y + 4), fill=BLUE, width=4)
    draw.line((right, bracket_y - tick, right, bracket_y + 4), fill=BLUE, width=4)

    count = still_in_play(t)
    noun = "number" if count == 1 else "numbers"
    label = "Found" if found else f"{count} {noun} still in play"
    label_face = font(40, "bold")
    label_w = text_width(draw, label, label_face)
    label_x = (left + right) / 2 - label_w / 2
    label_x = min(max(label_x, 120), W - 120 - label_w)
    draw.text((label_x, 848), label, font=label_face, fill=BLUE)

    look = look_number(t)
    if look is not None:
        look_face = font(36, "regular")
        look_text = f"Look {look}"
        lw = text_width(draw, look_text, look_face)
        draw.text((W - 120 - lw, 232), look_text, font=look_face, fill=MUTED)

    # The halving the viewer just watched, written as the same counts.
    if 18.4 <= t < 22.2:
        u = span(t, 18.4, 19.1)
        chain = "8   to   4   to   2   to   1"
        face = font(52, "bold")
        color = blend(BG, INK, u)
        draw_centered(draw, chain, 980, face, color, 840)

    draw_scale(draw, t)
    draw_footer(image, avatar)
    return image


def main():
    os.makedirs(FRAME_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    avatar = load_avatar(108)
    n_frames = int(DURATION * FPS)
    preview_times = {0.4, 4.2, 6.4, 8.8, 11.6, 15.2, 17.0, 20.0, 27.4, 31.0}
    for i in range(n_frames):
        t = i / FPS
        frame = render_frame(t, avatar)
        frame.save(os.path.join(FRAME_DIR, f"frame_{i:04d}.png"))
        for mark in list(preview_times):
            if abs(t - mark) < 0.5 / FPS:
                frame.save(os.path.join(OUT_DIR, f"preview_{mark:.1f}s.png"))
                preview_times.remove(mark)
        if i % 60 == 0:
            print(f"frame {i}/{n_frames}", flush=True)
    out = os.path.join(OUT_DIR, "binary_search_why_9x16.mp4")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            os.path.join(FRAME_DIR, "frame_%04d.png"),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "18",
            "-movflags",
            "+faststart",
            out,
        ],
        check=True,
    )
    print(out)


if __name__ == "__main__":
    main()
