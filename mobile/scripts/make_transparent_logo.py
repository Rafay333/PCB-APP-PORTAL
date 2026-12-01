from PIL import Image
import os

assets = r'C:\Users\a.rafay\pcb-smart-employee\mobile\assets\images'

for name in ['pcb-logo.jpg', 'pcb-logo-white.png', 'logo.png']:
    p = os.path.join(assets, name)
    im = Image.open(p)
    print(name, im.mode, im.size)

# 1) pcb-logo.jpg — remove checkerboard / near-white bg
src = Image.open(os.path.join(assets, 'pcb-logo.jpg')).convert('RGBA')
pixels = src.load()
w, h = src.size
out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
op = out.load()

for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]
        brightness = (r + g + b) / 3
        # light checker / pale gray / white
        is_bg = brightness > 200 or (abs(r - g) < 18 and abs(g - b) < 18 and brightness > 155)
        if is_bg:
            continue
        op[x, y] = (r, g, b, 255)

bbox = out.getbbox()
if bbox:
    out = out.crop(bbox)
out_path = os.path.join(assets, 'pcb-logo-transparent.png')
out.save(out_path)
print('saved', out_path, out.size)

# 2) pcb-logo-white.png — remove green background for dark header
src2 = Image.open(os.path.join(assets, 'pcb-logo-white.png')).convert('RGBA')
pixels2 = src2.load()
w2, h2 = src2.size
out2 = Image.new('RGBA', (w2, h2), (0, 0, 0, 0))
op2 = out2.load()
for y in range(h2):
    for x in range(w2):
        r, g, b, a = pixels2[x, y]
        is_green_bg = g > 40 and g > r + 15 and g >= b and (r + b) < 140
        is_dark_green = g > 20 and g >= r and g >= b and r < 55 and b < 55 and (r + g + b) < 170
        if is_green_bg or is_dark_green:
            continue
        op2[x, y] = (r, g, b, 255)

bbox2 = out2.getbbox()
if bbox2:
    out2 = out2.crop(bbox2)
out2_path = os.path.join(assets, 'pcb-logo-on-dark.png')
out2.save(out2_path)
print('saved', out2_path, out2.size)

# 3) logo.png — remove white fill, keep star + PCB
src3 = Image.open(os.path.join(assets, 'logo.png')).convert('RGBA')
pixels3 = src3.load()
w3, h3 = src3.size
out3 = Image.new('RGBA', (w3, h3), (0, 0, 0, 0))
op3 = out3.load()
for y in range(h3):
    for x in range(w3):
        r, g, b, a = pixels3[x, y]
        if r > 230 and g > 230 and b > 230:
            continue
        if r > 210 and g > 210 and b > 210 and abs(r - g) < 10 and abs(g - b) < 10:
            continue
        op3[x, y] = (r, g, b, a if a else 255)

bbox3 = out3.getbbox()
if bbox3:
    out3 = out3.crop(bbox3)
out3_path = os.path.join(assets, 'pcb-logo-clear.png')
out3.save(out3_path)
print('saved', out3_path, out3.size)
