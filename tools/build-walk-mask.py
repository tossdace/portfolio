#!/usr/bin/env python3
"""Regenerates public/game/town-walk.png from the town artwork.

Walkable = cobblestone road pixels detected by colour in public/game/town.webp,
plus explicit WALK patches (bridge, door steps), minus explicit BLOCK shapes
(building bodies, the title sign, lamp/banner pole cores). Only the region
connected to the spawn point survives, so no stray islands are walkable.

Coordinates below are measured on a 1456 px wide preview of the artwork, the same
convention src/game/config.ts uses.

Usage: python3 tools/build-walk-mask.py [--debug]   (needs numpy, scipy, opencv)
"""
import sys
import cv2
import numpy as np
from scipy import ndimage as ndi

W, H = 1672, 941
K = W / 1456.0
SPAWN = (869, 656)

# (x0, y0, x1, y1) in preview coordinates
WALK = [
    (697, 662, 822, 819),   # wooden bridge and the path south of it
    (495, 240, 600, 272),   # museum steps
    (1005, 232, 1135, 262), # laboratory steps
    (250, 452, 335, 482),   # library steps
    (1205, 448, 1315, 478), # town hall steps
    (1030, 628, 1122, 664), # post office door
    (368, 628, 475, 662),   # chess pavilion floor
    # Junction connectors where props split the artwork's cobblestone
    (598, 482, 700, 546),   # plaza <-> west ring road, beside the west banner post
    (850, 482, 950, 546),   # plaza <-> east ring road, beside the east banner post
    (640, 645, 700, 692),   # south lane under the chess pavilion <-> bridge
    (822, 655, 905, 700),   # south lane under the post office <-> bridge
    (788, 150, 830, 232),   # northern road tip where it narrows (Sana's post)
    (170, 472, 525, 500),   # lane along the top of the chess pavilion
    (940, 468, 1362, 503),  # lane along the top of the post office to the town hall
]
BLOCK = [
    (385, 0, 715, 232),     # museum body
    (940, 0, 1265, 226),    # laboratory body
    (180, 240, 445, 446),   # library body
    (1128, 205, 1398, 440), # town hall body
    (322, 500, 520, 622),   # chess pavilion roof/walls
    (958, 503, 1182, 626),  # post office body
    (606, 312, 938, 462),   # central garden island and statue
    (50, 35, 285, 160),     # title sign
    (638, 532, 652, 582),   # banner pole, west
    (872, 532, 886, 582),   # banner pole, east
    (876, 595, 892, 680),   # lamp/notice props beside post office
    (892, 570, 955, 650),   # notice board
]


def rect(mask, r, value):
    x0, y0, x1, y1 = [int(round(v * K)) for v in r]
    mask[max(0, y0):min(H, y1), max(0, x0):min(W, x1)] = value


def main():
    bgr = cv2.imread('public/game/town.webp')
    blur = cv2.blur(cv2.bilateralFilter(bgr, 9, 40, 9), (5, 5))
    hsv = cv2.cvtColor(blur, cv2.COLOR_BGR2HSV).astype(float)
    h, s, v = hsv[..., 0] / 180, hsv[..., 1] / 255, hsv[..., 2] / 255
    road = ((h < 0.085) | (h > 0.95)) & (s > 0.15) & (s < 0.60) & (v > 0.55)
    road = ndi.binary_closing(road, iterations=3)
    road = ndi.binary_opening(road, iterations=1)
    lab, n = ndi.label(road)
    sizes = ndi.sum(road, lab, range(1, n + 1))
    road = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz > 1500])

    walk = road.copy()
    for r in WALK:
        rect(walk, r, True)
    for r in BLOCK:
        rect(walk, r, False)

    # Smooth ragged edges, then keep what the player can actually reach.
    walk = ndi.binary_closing(walk, iterations=2)
    walk = ndi.binary_opening(walk, iterations=1)
    walk = ndi.binary_fill_holes(walk)
    for r in BLOCK:
        rect(walk, r, False)
    lab, _ = ndi.label(walk)
    sp = lab[SPAWN[1], SPAWN[0]]
    if sp == 0:
        sys.exit('spawn point is not walkable')
    unreached = (lab > 0) & (lab != sp)
    walk = lab == sp

    cv2.imwrite('public/game/town-walk.png', (walk * 255).astype(np.uint8))
    print('walkable fraction: %.3f' % walk.mean())

    if '--debug' in sys.argv:
        a = bgr.astype(float)
        green = np.array([0, 255, 0], float)
        red = np.array([0, 0, 255], float)
        ov = np.where(walk[..., None], a * 0.55 + green * 0.45, a * 0.7 + red * 0.3)
        ov = np.where(unreached[..., None], a * 0.4 + np.array([0, 255, 255], float) * 0.6, ov)
        cv2.imwrite('/tmp/walk-debug.png', ov.astype(np.uint8))


if __name__ == '__main__':
    main()
