"""Paints the site's original landscape backdrops (Pillow only).
Usage: python3 paint.py <dawn|dusk> <output.png>
"""
import math, random, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H = 2000, 1250
PALETTES = {
    "dawn": dict(top=(126, 139, 148), mid=(176, 176, 170), low=(226, 190, 158), glow=(240, 176, 128),
                 ridges=[(158, 162, 162), (128, 138, 140), (98, 112, 113), (66, 80, 78)],
                 mist=(214, 198, 180), water=(118, 128, 130), shore=(58, 66, 56), reed=(120, 98, 62), sun=.62),
    "dusk": dict(top=(44, 54, 64), mid=(78, 88, 96), low=(168, 122, 94), glow=(206, 118, 74),
                 ridges=[(92, 98, 104), (70, 78, 84), (50, 59, 62), (34, 42, 43)],
                 mist=(130, 112, 102), water=(56, 66, 72), shore=(28, 33, 30), reed=(84, 64, 42), sun=.34),
}

def mix(a, b, t):
    return tuple(int(x + (y - x) * t) for x, y in zip(a, b))

def ridge(rng, base, amp):
    waves = [(rng.uniform(.6, 1.4) * k, rng.uniform(0, 6.28), amp / k ** 1.05) for k in (1, 2, 3, 5, 8, 13, 21, 34)]
    return [base - sum(a * math.sin(f * x / W * 6.28 + p) for f, p, a in waves) for x in range(W)]

def scene(p, rng):
    horizon = int(H * .64)
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(horizon):
        t = y / horizon
        d.line([(0, y), (W, y)], mix(p["top"], p["mid"], t / .55) if t < .55 else mix(p["mid"], p["low"], (t - .55) / .45))
    glow = Image.new("L", (W, H), 0)
    cx, cy = int(W * p["sun"]), int(H * .5)
    ImageDraw.Draw(glow).ellipse([cx - 480, cy - 210, cx + 480, cy + 210], fill=190)
    img.paste(Image.new("RGB", (W, H), p["glow"]), mask=glow.filter(ImageFilter.GaussianBlur(150)))
    clouds = Image.new("L", (W, H))
    for size, weight in (((7, 15), .5), ((15, 34), .35)):
        band = Image.effect_noise(size, 70).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(26))
        clouds = Image.blend(clouds, band, weight)
    clouds = clouds.point(lambda v: max(0, min(82, int((v - 46) * 1.5))))
    img.paste(Image.new("RGB", (W, H), mix(p["low"], (255, 250, 240), .35)), mask=clouds)
    for i, color in enumerate(p["ridges"]):
        base = H * (.43 + i * .062)
        line = ridge(rng, base, H * (.062 - i * .008))
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).polygon([(0, horizon)] + list(enumerate(line)) + [(W, horizon)], fill=255)
        layer = Image.new("RGB", (W, H))
        ld = ImageDraw.Draw(layer)
        top = int(min(line))
        for y in range(H):
            t = max(0, min(1, (y - top) / max(1, horizon - top)))
            ld.line([(0, y), (W, y)], mix(color, p["mist"], (t ** 1.4) * (.75 - i * .13)))
        img.paste(layer, mask=mask.filter(ImageFilter.GaussianBlur(2)))
    reflection = img.crop((0, 2 * horizon - H, W, horizon)).transpose(Image.FLIP_TOP_BOTTOM)
    reflection = Image.blend(reflection.filter(ImageFilter.GaussianBlur(9)), Image.new("RGB", reflection.size, p["water"]), .38)
    img.paste(reflection, (0, horizon))
    d = ImageDraw.Draw(img)
    for side, reach in ((0, .36), (1, .27)):
        pts = []
        for k in range(61):
            t = k / 60
            x = t * reach * W if side == 0 else W - t * reach * W
            pts.append((x, H - (1 - t) ** 1.5 * H * .2 - rng.uniform(0, 14)))
        d.polygon(pts + [(0 if side == 0 else W, H)], fill=p["shore"])
        for _ in range(520):
            t = rng.random() ** 1.5
            x = t * reach * W if side == 0 else W - t * reach * W
            y = H - (1 - t) ** 1.5 * H * .17 + rng.uniform(-10, 40)
            h = rng.uniform(30, 120) * (1 - t * .6)
            d.line([(x, y), (x + rng.uniform(-16, 22), y - h)], mix(p["reed"], p["shore"], rng.uniform(0, .8)), rng.choice((2, 3, 4)))
    return img, horizon

def paint(source, horizon, rng):
    canvas = source.filter(ImageFilter.GaussianBlur(14))
    turn = Image.effect_noise((18, 12), 80).resize((W, H), Image.BICUBIC).load()
    for width, length, count, blur, jitter in ((46, 170, 2600, 12, 9), (24, 105, 8500, 6, 10), (12, 58, 24000, 3, 11), (5, 30, 42000, 1, 12)):
        ref = source.filter(ImageFilter.GaussianBlur(blur)).load()
        done = canvas.load()
        d = ImageDraw.Draw(canvas)
        for _ in range(count):
            x, y = rng.randrange(W), rng.randrange(H)
            c = ref[x, y]
            if width < 24 and sum(abs(a - b) for a, b in zip(c, done[x, y])) < (16 if width == 12 else 30) and rng.random() < .72:
                continue
            swing = (turn[x, y] - 128) / 128
            angle = swing * (.16 if y > horizon else .95)
            edge = min(x / (W * .36), (W - x) / (W * .27))
            if edge < 1 and y > H - (1 - edge) ** 1.5 * H * .2 - 40:
                angle = 1.45 + swing * .5
            tone = rng.gauss(0, jitter)
            color = tuple(max(0, min(255, int(v + tone + rng.gauss(0, 3)))) for v in c)
            half = length * rng.uniform(.5, 1.1) / 2
            dx, dy = math.cos(angle) * half, math.sin(angle) * half
            nx, ny = -math.sin(angle), math.cos(angle)
            bristles = max(1, width // 5)
            for b in range(bristles):
                o = (b - (bristles - 1) / 2) * width / bristles
                s, e = rng.uniform(.72, 1), rng.uniform(.72, 1)
                shade = int(rng.gauss(0, 5))
                d.line([(x - dx * s + nx * o, y - dy * s + ny * o), (x + dx * e + nx * o, y + dy * e + ny * o)],
                       tuple(max(0, min(255, v + shade)) for v in color), max(2, width // bristles + 1))
    canvas = canvas.filter(ImageFilter.GaussianBlur(.9))
    relief = canvas.convert("L").filter(ImageFilter.EMBOSS)
    weave = Image.effect_noise((W, H), 16).filter(ImageFilter.GaussianBlur(.8))
    texture = Image.blend(relief, weave, .45)
    lit = ImageChops.overlay(canvas, Image.merge("RGB", (texture,) * 3))
    return Image.blend(canvas, lit, .5)

if __name__ == "__main__":
    name, out = sys.argv[1:3]
    rng = random.Random(7 if name == "dawn" else 23)
    picture, horizon = scene(PALETTES[name], rng)
    paint(picture, horizon, rng).save(out)
