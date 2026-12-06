"""Generate original, ₹0-licensed store artwork for Aegis Pulse: Grid Defense using Pillow."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ASSETS_DIR = Path(__file__).resolve().parents[1] / "game" / "assets"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)


def _load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def _draw_cyber_backdrop(w: int, h: int, title_scale: float = 1.0, show_subtitle: bool = True) -> Image.Image:
    img = Image.new("RGB", (w, h), (6, 11, 22))
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle radial glow
    cx, cy = int(w * 0.68), int(h * 0.52)
    for r in range(min(w, h) // 2, 10, -18):
        alpha = int(14 * (1 - r / (min(w, h) / 2)))
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(56, 189, 248, max(2, alpha)))

    # Tactical grid
    step = max(32, int(48 * title_scale))
    for x in range(0, w, step):
        draw.line([(x, 0), (x, h)], fill=(56, 189, 248, 22), width=1)
    for y in range(0, h, step):
        draw.line([(0, y), (w, y)], fill=(56, 189, 248, 22), width=1)

    # Energy corridor path
    pts = [
        (int(w * 0.05), int(h * 0.72)),
        (int(w * 0.35), int(h * 0.72)),
        (int(w * 0.35), int(h * 0.35)),
        (int(w * 0.68), int(h * 0.35)),
        (int(w * 0.68), int(h * 0.62)),
        (int(w * 0.90), int(h * 0.62)),
    ]
    draw.line(pts, fill=(30, 41, 59, 230), width=max(16, int(36 * title_scale)), joint="curve")
    draw.line(pts, fill=(56, 189, 248, 160), width=max(2, int(4 * title_scale)), joint="curve")

    # Quantum Core node
    core_x, core_y = pts[-1]
    cr = max(16, int(28 * title_scale))
    draw.ellipse((core_x - cr * 1.6, core_y - cr * 1.6, core_x + cr * 1.6, core_y + cr * 1.6), fill=(56, 189, 248, 45))
    draw.ellipse((core_x - cr, core_y - cr, core_x + cr, core_y + cr), fill=(56, 189, 248, 255), outline=(186, 230, 253, 255), width=3)

    # Stylized Turrets & Arc Lightning
    t1 = (int(w * 0.25), int(h * 0.52))
    t2 = (int(w * 0.52), int(h * 0.56))
    t3 = (int(w * 0.55), int(h * 0.18))
    for (tx, ty), col in [(t1, (56, 189, 248, 255)), (t2, (168, 85, 247, 255)), (t3, (245, 158, 11, 255))]:
        sz = max(14, int(22 * title_scale))
        draw.rounded_rectangle((tx - sz, ty - sz, tx + sz, ty + sz), radius=8, fill=(15, 23, 42, 255), outline=col, width=3)
        draw.ellipse((tx - sz // 2, ty - sz // 2, tx + sz // 2, ty + sz // 2), fill=col)

    # Laser & Arc beams
    draw.line([t2, (int(w * 0.48), int(h * 0.35)), (int(w * 0.58), int(h * 0.35))], fill=(192, 132, 252, 230), width=max(2, int(4 * title_scale)))
    draw.line([t3, (int(w * 0.68), int(h * 0.48))], fill=(251, 191, 36, 230), width=max(3, int(5 * title_scale)))

    # Enemy Drones
    for ex, ey in [(int(w * 0.48), int(h * 0.35)), (int(w * 0.58), int(h * 0.35)), (int(w * 0.68), int(h * 0.48))]:
        er = max(8, int(13 * title_scale))
        draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=(244, 63, 94, 255), outline=(254, 205, 211, 255), width=2)

    # Title typography
    f_title = _load_font(max(26, int(56 * title_scale)), bold=True)
    f_sub = _load_font(max(14, int(24 * title_scale)), bold=False)
    pad_x = int(w * 0.06)
    pad_y = int(h * 0.09)
    draw.text((pad_x, pad_y), "AEGIS PULSE", font=f_title, fill=(248, 250, 252, 255))
    draw.text((pad_x, pad_y + int(62 * title_scale)), "GRID DEFENSE", font=f_title, fill=(56, 189, 248, 255))
    if show_subtitle:
        draw.text((pad_x, pad_y + int(134 * title_scale)), "ROGUELITE TOWER DEFENSE", font=f_sub, fill=(148, 163, 184, 255))

    return img


def generate_all() -> list[Path]:
    outputs: list[Path] = []

    # 1. Square icon 512x512
    icon = Image.new("RGB", (512, 512), (6, 11, 22))
    d = ImageDraw.Draw(icon, "RGBA")
    for r in range(210, 20, -25):
        d.ellipse((256 - r, 256 - r, 256 + r, 256 + r), fill=(56, 189, 248, 12))
    # Hexagonal shield + core
    hex_pts = [(256 + int(170 * math.cos(math.radians(60 * k - 30))), 256 + int(170 * math.sin(math.radians(60 * k - 30)))) for k in range(6)]
    d.polygon(hex_pts, fill=(15, 23, 42, 255), outline=(56, 189, 248, 255), width=14)
    d.ellipse((196, 196, 316, 316), fill=(168, 85, 247, 255), outline=(224, 242, 254, 255), width=8)
    icon_path = ASSETS_DIR / "icon_512.png"
    icon.save(icon_path)
    outputs.append(icon_path)

    # 2. itch.io cover (630x500)
    cover = _draw_cyber_backdrop(630, 500, title_scale=0.68, show_subtitle=True)
    cover_path = ASSETS_DIR / "cover_630x500.png"
    cover.save(cover_path)
    outputs.append(cover_path)

    # 3. Landscape banner (1280x720)
    banner = _draw_cyber_backdrop(1280, 720, title_scale=1.15, show_subtitle=True)
    banner_path = ASSETS_DIR / "banner_1280x720.png"
    banner.save(banner_path)
    outputs.append(banner_path)

    # 4. Portrait capsule (600x800)
    portrait = _draw_cyber_backdrop(600, 800, title_scale=0.72, show_subtitle=True)
    portrait_path = ASSETS_DIR / "portrait_600x800.png"
    portrait.save(portrait_path)
    outputs.append(portrait_path)

    return outputs


if __name__ == "__main__":
    for p in generate_all():
        print(f"Generated {p} ({p.stat().st_size} bytes)")
