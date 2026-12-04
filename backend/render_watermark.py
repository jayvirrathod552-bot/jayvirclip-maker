import os
import sys
from PIL import Image, ImageDraw, ImageFont


def find_font(size: int):
    for p in [
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def main():
    if len(sys.argv) < 3:
        sys.exit(1)
    out_png = sys.argv[1]
    width = int(sys.argv[2])
    text = sys.argv[3] if len(sys.argv) > 3 else "@Beast Blast"

    scale = width / 1080.0
    strip_h = int(round(130 * scale))
    if strip_h % 2 != 0:
        strip_h += 1

    img = Image.new("RGBA", (width, strip_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    font = find_font(int(round(42 * scale)))

    b = draw.textbbox((0, 0), text, font=font)
    tw, th = b[2] - b[0], b[3] - b[1]
    pad_x = int(round(34 * scale))
    pad_y = int(round(14 * scale))
    pw = tw + 2 * pad_x
    ph = th + 2 * pad_y
    px = (width - pw) // 2
    py = (strip_h - ph) // 2

    draw.rounded_rectangle(
        [px, py, px + pw, py + ph],
        radius=ph // 2,
        fill=(10, 10, 18, 170),
        outline=(250, 204, 21, 170),
        width=max(2, int(round(2.5 * scale))),
    )
    tx = px + (pw - tw) // 2 - b[0]
    ty = py + (ph - th) // 2 - b[1]
    draw.text((tx, ty), text, font=font, fill=(255, 255, 255, 245))
    img.save(out_png, "PNG")
    print("WM_OK")


if __name__ == "__main__":
    main()
