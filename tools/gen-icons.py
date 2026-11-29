from PIL import Image, ImageDraw
from pathlib import Path
import math

OUT = Path('public/icons')
OUT.mkdir(parents=True, exist_ok=True)
BG = '#F7F4EF'
INK = '#C45C26'

def make(size, maskable=False):
    scale = 4
    S = size * scale
    img = Image.new('RGB', (S, S), BG)
    d = ImageDraw.Draw(img)
    cx = cy = S / 2
    factor = 0.76 if maskable else 0.84
    def r(v): return int(v * S / 512 * factor)
    # faint halo
    d.ellipse((cx-r(245), cy-r(245), cx+r(245), cy+r(245)), fill='#F1E8DD')
    # outer ring
    d.ellipse((cx-r(188), cy-r(188), cx+r(188), cy+r(188)), outline=INK, width=max(2, int(7*S/512)))
    # dashed inner ring
    radius = r(126)
    width = max(2, int(5*S/512))
    for start in range(0, 360, 24):
        d.arc((cx-radius, cy-radius, cx+radius, cy+radius), start=start, end=start+12, fill=INK, width=width)
    # center dot
    radius = r(56)
    d.ellipse((cx-radius, cy-radius, cx+radius, cy+radius), fill=INK)
    # cardinal ticks
    tick = max(2, int(6*S/512))
    for angle in (0, 90, 180, 270):
        a = math.radians(angle)
        x1, y1 = cx + math.cos(a)*r(206), cy + math.sin(a)*r(206)
        x2, y2 = cx + math.cos(a)*r(232), cy + math.sin(a)*r(232)
        d.line((x1, y1, x2, y2), fill=INK, width=tick)
    img = img.resize((size, size), Image.Resampling.LANCZOS)
    return img

for size, name in [(192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png')]:
    make(size).save(OUT / name, optimize=True)
make(512, maskable=True).save(OUT / 'icon-maskable-512.png', optimize=True)
print('generated', [p.name for p in OUT.iterdir()])
