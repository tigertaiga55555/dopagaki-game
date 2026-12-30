"""Joins the finished duet of a recording into one wide picture, so that it can be played smoothly at any speed.

  python3 products/darekato-duet/stitch.py <folder of PNG frames> <out.png>   (needs numpy and pillow)

The frames are the finished screen while its seek bar is dragged from start to end and back, first frame at 00:00, 444 pixels wide.
Every column of the result is the median of the recorded columns that show the same moment: nothing is redrawn except the blank
time line behind the end and the name strips, where the app keeps the name at the edge while a part scrolls out.
The picture starts at 00:00 minus LEAD pixels; one second is PER_SECOND pixels (the page uses the same numbers).
"""
import glob
import sys

import numpy as np
from PIL import Image

Y0, Y1, X0, X1 = 245, 476, 72, 436      # time line without the faces on the left and the scroll bar on the right
PLAYHEAD, LEAD, PER_SECOND = 143, 80, 41.75
WIDTH, END = 2050, 1737                  # END: after the last part; blank from here on
ROWS = np.r_[62:122, 162:222]            # where the waveforms are
NAMES = [(136, 153, 780, 1000, 650, 760), (136, 153, 1650, 1690, 1550, 1640)]  # y, y, x, x and a clean stretch of the same strip

frames = [np.asarray(Image.open(f).convert('RGB')).astype(np.float32)[Y0:Y1, X0:X1] for f in sorted(glob.glob(sys.argv[1] + '/*.png'))]
mask = np.ones(X1 - X0, bool)
mask[PLAYHEAD - X0 - 6:PLAYHEAD - X0 + 7] = False  # the playhead is drawn by the page
xs = np.arange(X1 - X0)[mask]
features = lambda a: a[ROWS].mean(2).reshape(12, 10, -1).mean(1)
known, count, columns, offset = np.zeros((12, WIDTH), np.float32), np.zeros(WIDTH), [[] for _ in range(WIDTH)], 0


def difference(f, o):
    t = xs + o + LEAD
    ok = (t >= 0) & (t < WIDTH)
    ok[ok] &= count[t[ok]] > 0
    return np.abs(f[:, xs[ok]] - known[:, t[ok]] / count[t[ok]]).mean() if ok.sum() >= 110 else 1e9


for i, frame in enumerate(frames):
    f = features(frame)
    error, o = min((difference(f, o), o) for o in range(max(-60, offset - 330), offset + 330)) if i else (0, 0)
    if error > 5:
        continue
    offset, t = o, xs + o + LEAD
    ok = (t >= 0) & (t < WIDTH)
    known[:, t[ok]] += f[:, xs[ok]]
    count[t[ok]] += 1
    for x, c in zip(xs[ok], t[ok]):
        if len(columns[c]) < 60:
            columns[c].append(frame[:, x])

out = np.zeros((Y1 - Y0, WIDTH, 3), np.float32)
for c in range(WIDTH):
    if columns[c]:
        out[:, c] = np.median(np.array(columns[c]), 0)
blank, line = np.median(out[:, 92:108], 1), out[:, 111]
out[:, :LEAD] = blank[:, None]
out[:, END:] = blank[:, None]
start = LEAD + PLAYHEAD - X0
for k in range(-4, 60):
    x = round(start + k * PER_SECOND)
    if 0 <= x < LEAD or END <= x < WIDTH:
        out[:, x] = line
for y0, y1, x0, x1, a, b in NAMES:
    out[y0:y1, x0:x1] = np.median(out[y0:y1, a:b], 1)[:, None]
Image.fromarray(out.astype(np.uint8)).save(sys.argv[2])
print(sys.argv[2], 'gaps:', [c for c in range(LEAD, END) if not columns[c]])
