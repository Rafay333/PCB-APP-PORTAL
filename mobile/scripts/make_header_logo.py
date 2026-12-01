from PIL import Image
import os

assets = r'C:\Users\a.rafay\pcb-smart-employee\mobile\assets\images'
src = Image.open(os.path.join(assets, 'pcb-logo-transparent.png')).convert('RGBA')
pixels = src.load()
w, h = src.size
out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
op = out.load()

for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]
        if a == 0:
            continue
        # Recolor deep-green PCB letters/lines to white for dark header
        is_green_ink = g > r + 10 and g >= b and g > 40 and r < 120
        if is_green_ink:
            op[x, y] = (255, 255, 255, a)
        else:
            op[x, y] = (r, g, b, a)

path = os.path.join(assets, 'pcb-logo-header.png')
out.save(path)
print('saved', path, out.size)
