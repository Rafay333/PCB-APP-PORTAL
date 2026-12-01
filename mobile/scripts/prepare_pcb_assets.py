from collections import deque
import os

from PIL import Image, ImageDraw

SRC = r'C:\Users\a.rafay\.cursor\projects\c-Users-a-rafay-pcb-smart-employee\assets'
DST = r'C:\Users\a.rafay\pcb-smart-employee\mobile\assets\images\pcb'
os.makedirs(DST, exist_ok=True)


def src(name):
    return Image.open(os.path.join(SRC, name)).convert('RGB')


def clear_white_from_edges(im, threshold=232):
    """Flood-fill near-white pixels connected to the border into transparency."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h:
            continue
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        r, g, b, _ = px[x, y]
        if min(r, g, b) < threshold:
            continue
        px[x, y] = (r, g, b, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return im


# Header / card / banner backgrounds
src('pcb-header-bg.jpg').save(os.path.join(DST, 'header-bg.jpg'), quality=90)
src('pcb-hr-card-bg.jpg').save(os.path.join(DST, 'hr-card-bg.jpg'), quality=90)
src('pcb-face-banner-bg.jpg').save(os.path.join(DST, 'face-banner-bg.jpg'), quality=90)

# Avatar -> circular transparent PNG
av = src('pcb-employee-avatar.jpg')
cx, cy, r = 512, 507, 440
av = av.crop((cx - r, cy - r, cx + r, cy + r)).resize((360, 360), Image.LANCZOS)
mask = Image.new('L', av.size, 0)
ImageDraw.Draw(mask).ellipse((0, 0, 359, 359), fill=255)
av_rgba = av.convert('RGBA')
av_rgba.putalpha(mask)
av_rgba.save(os.path.join(DST, 'employee-avatar.png'))

# HR face-scan tile -> transparent surroundings, trimmed
tile = clear_white_from_edges(src('pcb-hr-face-scan.jpg'))
tile = tile.crop(tile.getbbox()).resize((360, int(360 * tile.getbbox()[3] / tile.getbbox()[2])), Image.LANCZOS) if False else tile.crop(tile.getbbox())
tile.thumbnail((420, 420), Image.LANCZOS)
tile.save(os.path.join(DST, 'hr-face-scan.png'))
print('tile', tile.size)

# Banner face icon -> trimmed square
icon = src('pcb-face-banner-icon.jpg').crop((150, 150, 910, 910)).resize((300, 300), Image.LANCZOS)
icon.save(os.path.join(DST, 'face-banner-icon.jpg'), quality=92)

# Footer: batsman + waves on the right, waves on the left
footer = src('pcb-footer-bg.jpg')
for stale in ('footer-right.jpg', 'footer-left.jpg'):
    p = os.path.join(DST, stale)
    if os.path.exists(p):
        os.remove(p)
def fade_edge(im, side, fraction):
    """Ramp alpha to 0 toward one horizontal edge so overlapping strips blend."""
    w, h = im.size
    ramp = int(w * fraction)
    px = im.load()
    for x in range(ramp):
        k = x / ramp
        col = x if side == 'left' else w - 1 - x
        for y in range(h):
            r, g, b, a = px[col, y]
            px[col, y] = (r, g, b, int(a * k))
    return im


right = clear_white_from_edges(footer.crop((852, 140, 1280, 720)), threshold=236)
fade_edge(right, 'left', 0.35).save(os.path.join(DST, 'footer-right.png'))
left = clear_white_from_edges(footer.crop((0, 470, 432, 720)), threshold=236)
left.save(os.path.join(DST, 'footer-waves.png'))
fade_edge(left, 'right', 0.3).save(os.path.join(DST, 'footer-left.png'))

for f in sorted(os.listdir(DST)):
    p = os.path.join(DST, f)
    print(f, Image.open(p).size, os.path.getsize(p))
