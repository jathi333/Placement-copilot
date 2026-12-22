#!/usr/bin/env python3
"""Generate crisp anti-aliased PNG icons for Placement Copilot Chrome extension."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "extension" / "public" / "icons"
SIZES = [16, 32, 48, 128]


def draw_icon(size: int) -> Image.Image:
    # Draw at 4x resolution for crisp anti-aliasing
    scale = 4
    canvas = size * scale
    img = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded obsidian-to-purple gradient square background
    pad = int(canvas * 0.04)
    radius = int(canvas * 0.24)
    mask = Image.new("L", (canvas, canvas), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([pad, pad, canvas - pad, canvas - pad], radius=radius, fill=255)

    grad = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    gpx = grad.load()
    for y in range(canvas):
        t_y = y / max(1, canvas - 1)
        for x in range(canvas):
            t_x = x / max(1, canvas - 1)
            t = 0.55 * t_x + 0.45 * t_y
            # Deep obsidian purple (#140a28) -> rich violet (#7e22ce) -> bright purple (#a855f7)
            if t < 0.55:
                u = t / 0.55
                r = int(20 + (126 - 20) * u)
                g = int(10 + (34 - 10) * u)
                b = int(40 + (206 - 40) * u)
            else:
                u = (t - 0.55) / 0.45
                r = int(126 + (168 - 126) * u)
                g = int(34 + (85 - 34) * u)
                b = int(206 + (247 - 206) * u)
            gpx[x, y] = (r, g, b, 255)

    img.paste(grad, (0, 0), mask)

    # Subtle glowing inner border (clipped to rounded mask)
    border_layer = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(border_layer)
    border_w = max(2, int(canvas * 0.022))
    bdraw.rounded_rectangle(
        [pad + border_w // 2, pad + border_w // 2, canvas - pad - border_w // 2, canvas - pad - border_w // 2],
        radius=radius,
        outline=(233, 213, 255, 110),
        width=border_w,
    )
    img = Image.alpha_composite(img, border_layer)
    draw = ImageDraw.Draw(img)

    # Stylized resume sheet + sparkle emblem
    cx, cy = canvas / 2, canvas / 2
    doc_w = canvas * 0.40
    doc_h = canvas * 0.52
    dx0 = cx - doc_w / 2 - canvas * 0.04
    dy0 = cy - doc_h / 2 + canvas * 0.02
    dx1 = dx0 + doc_w
    dy1 = dy0 + doc_h

    # White translucent document card
    draw.rounded_rectangle(
        [dx0, dy0, dx1, dy1],
        radius=int(canvas * 0.06),
        fill=(255, 255, 255, 240),
    )

    # Purple accent lines representing resume content
    line_x0 = dx0 + doc_w * 0.18
    line_h = max(3, int(canvas * 0.036))
    for i, frac in enumerate([0.24, 0.42, 0.58, 0.74]):
        ly = dy0 + doc_h * frac
        lw = doc_w * (0.48 if i == 0 else 0.64 if i != 3 else 0.50)
        color = (126, 34, 206, 255) if i == 0 else (168, 85, 247, 195)
        draw.rounded_rectangle([line_x0, ly, line_x0 + lw, ly + line_h], radius=line_h // 2, fill=color)

    # 4-point AI sparkle badge on top-right
    sx = dx1 + canvas * 0.01
    sy = dy0 + canvas * 0.08
    outer = canvas * 0.145
    inner = canvas * 0.045
    pts = [
        (sx, sy - outer),
        (sx + inner, sy - inner),
        (sx + outer, sy),
        (sx + inner, sy + inner),
        (sx, sy + outer),
        (sx - inner, sy + inner),
        (sx - outer, sy),
        (sx - inner, sy - inner),
    ]
    # Dark purple halo behind sparkle
    halo = [(sx + (x - sx) * 1.18, sy + (y - sy) * 1.18) for x, y in pts]
    draw.polygon(halo, fill=(24, 12, 46, 220))
    draw.polygon(pts, fill=(250, 245, 255, 255))

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        icon = draw_icon(size)
        path = OUT_DIR / f"icon-{size}.png"
        icon.save(path, format="PNG")
        print(f"Generated {path.relative_to(ROOT)} ({size}x{size})")


if __name__ == "__main__":
    main()
