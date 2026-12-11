# Generates simple demo product/banner images (no third-party assets).
import sys
from PIL import Image, ImageDraw
out = sys.argv[1]
colors = ["#0f766e","#b45309","#7c3aed","#be123c","#1d4ed8","#15803d","#a16207","#0e7490","#9d174d","#4338ca","#047857","#c2410c"]
for i, c in enumerate(colors, 1):
    img = Image.new("RGB", (800, 800), c)
    d = ImageDraw.Draw(img)
    d.ellipse((200, 200, 600, 600), fill="#ffffff")
    d.rectangle((330, 330, 470, 470), fill=c)
    img.save(f"{out}/p{i}.webp", "WEBP", quality=70)
for i, c in enumerate(["#0f766e", "#7c3aed", "#be123c"], 1):
    img = Image.new("RGB", (1600, 500), c)
    d = ImageDraw.Draw(img)
    for k in range(6):
        d.ellipse((900 + k*90, 60 + k*40, 1300 + k*90, 460 + k*40), outline="#ffffff", width=6)
    img.save(f"{out}/banner{i}.webp", "WEBP", quality=70)
for i, c in enumerate(["#f59e0b", "#0ea5e9"], 1):
    img = Image.new("RGB", (1000, 500), c)
    img.save(f"{out}/promo{i}.webp", "WEBP", quality=70)
