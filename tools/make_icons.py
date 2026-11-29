"""App icons and splash from a close-up of Puff on the emulator (main.ts iconShot).
    tools/emu.sh js "__game.iconShot(); 1"; tools/emu.sh shot captures/icon_scene.png; python tools/make_icons.py
Writes the launcher icons (square, round, adaptive foreground), every splash.png in android/app/src/main/res and the
web app's icons in public/icons."""
import glob
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
src = Image.open(os.path.join(ROOT, "captures", "icon_scene.png")).convert("RGB")
# the middle of the screen: her face in her halo
w, h = src.size
s = int(w * 0.92)
cx, cy = w // 2, int(h * 0.5)
art = src.crop((cx - s // 2, cy - s // 2, cx + s // 2, cy + s // 2)).resize((512, 512), Image.LANCZOS)
CREAM = (255, 244, 214)


def rounded(img: Image.Image, r: float) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.width - 1, img.height - 1), radius=int(img.width * r), fill=255)
    out = Image.new("RGBA", img.size)
    out.paste(img, (0, 0), m)
    return out


for d, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    folder = os.path.join(RES, f"mipmap-{d}")
    a = art.resize((px, px), Image.LANCZOS)
    rounded(a, 0.22).save(os.path.join(folder, "ic_launcher.png"))
    rounded(a, 0.5).save(os.path.join(folder, "ic_launcher_round.png"))
    fg = art.resize((px * 108 // 48, px * 108 // 48), Image.LANCZOS)
    fg.save(os.path.join(folder, "ic_launcher_foreground.png"))

for f in glob.glob(os.path.join(RES, "drawable*", "splash.png")):
    sw, sh = Image.open(f).size
    img = Image.new("RGB", (sw, sh), CREAM)
    side = int(min(sw, sh) * 0.42)
    icon = rounded(art.resize((side, side), Image.LANCZOS), 0.24)
    img.paste(icon, ((sw - side) // 2, (sh - side) // 2), icon)
    img.save(f)

bg = os.path.join(RES, "values", "ic_launcher_background.xml")
open(bg, "w", encoding="utf-8").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFF4D6</color>\n</resources>\n')

out = os.path.join(ROOT, "public", "icons")
os.makedirs(out, exist_ok=True)
for px in (192, 512):
    art.resize((px, px), Image.LANCZOS).save(os.path.join(out, f"icon-{px}.png"))
art.resize((180, 180), Image.LANCZOS).save(os.path.join(out, "apple-touch-icon.png"))
art.save(os.path.join(ROOT, "docs", "icon.png"))
print("icons, splash and web icons written")
