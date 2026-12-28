#!/usr/bin/env python3
"""
Convert high-res scene artwork into authentic 8-bit bitmap-view PNGs:
- Low resolution: 224x126 (16:9)
- 9-bit RGB palette: 8 levels per channel (512 colors total)
- Ordered 4x4 Bayer dithering
"""
import glob
import os
import sys
from PIL import Image

TARGET_W = 224
TARGET_H = 126

# Standard 4x4 Bayer threshold matrix normalized to [-0.5, 0.5)
BAYER_4X4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
]

# 8 discrete levels per RGB channel (0..255) -> 8*8*8 = 512 colors
LEVELS = [round(i * 255 / 7) for i in range(8)]
STEP = 255.0 / 7.0


def quantize_512_bayer(img: Image.Image) -> Image.Image:
    resized = img.convert("RGB").resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)
    src = resized.load()
    out = Image.new("RGB", (TARGET_W, TARGET_H))
    dst = out.load()

    for y in range(TARGET_H):
        row = BAYER_4X4[y & 3]
        for x in range(TARGET_W):
            r, g, b = src[x, y]
            threshold = (row[x & 3] / 16.0 - 0.5) * STEP
            qr = LEVELS[max(0, min(7, int((r + threshold) / STEP + 0.5)))]
            qg = LEVELS[max(0, min(7, int((g + threshold) / STEP + 0.5)))]
            qb = LEVELS[max(0, min(7, int((b + threshold) / STEP + 0.5)))]
            dst[x, y] = (qr, qg, qb)

    return out


def main() -> None:
    assets_dir = sys.argv[1] if len(sys.argv) > 1 else "app/public/assets/kojiki"
    jpg_files = sorted(glob.glob(os.path.join(assets_dir, "scene-*.jpg")))
    if not jpg_files:
        print(f"No scene-*.jpg found in {assets_dir}", file=sys.stderr)
        sys.exit(1)

    for src_path in jpg_files:
        base, _ = os.path.splitext(src_path)
        out_path = f"{base}.png"
        with Image.open(src_path) as im:
            quantized = quantize_512_bayer(im)
            quantized.save(out_path, format="PNG", optimize=True)
            colors = len(quantized.getcolors(maxcolors=1024) or [])
            size_kb = os.path.getsize(out_path) / 1024.0
            print(f"{os.path.basename(out_path)}: {TARGET_W}x{TARGET_H}, {colors} colors used (<=512), {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
