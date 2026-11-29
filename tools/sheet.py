"""Contact sheet of screenshots: python tools/sheet.py out.png a.png b.png ... [--w 360] [--crop x0,y0,x1,y1]"""
import sys
from PIL import Image
args = sys.argv[1:]
w = 360; crop = None
if '--w' in args: i = args.index('--w'); w = int(args[i + 1]); del args[i:i + 2]
if '--crop' in args: i = args.index('--crop'); crop = tuple(int(v) for v in args[i + 1].split(',')); del args[i:i + 2]
out, files = args[0], args[1:]
ims = []
for f in files:
    im = Image.open(f).convert('RGB')
    if crop: im = im.crop(crop)
    ims.append(im.resize((w, int(im.height * w / im.width)), Image.LANCZOS))
cols = min(len(ims), 4)
rows = (len(ims) + cols - 1) // cols
h = max(i.height for i in ims)
sheet = Image.new('RGB', (cols * w, rows * h), (40, 40, 40))
for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * w, (k // cols) * h))
sheet.save(out)
print(out, sheet.size)
