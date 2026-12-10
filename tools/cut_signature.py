#!/usr/bin/env python3
"""Cuts his hand-drawn name for the welcome letter's signature: "I love that... it should have that in the repo"
(Carl, 10 Dec 2026, of signing the letter with his name logo). art/site/cb-main-logo.png is his CARL BAHNER alone in
black on a clear square; this crops it to the name, a few pixels of room round it, and inks it in the cards' charcoal
(#2c2c2a), keeping its own soft edges. Run from the repo root: python3 tools/cut_signature.py

- assets/letter-signature.webp"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
im = Image.open(os.path.join(HERE, '..', 'art', 'site', 'cb-main-logo.png')).convert('RGBA')
a = im.getchannel('A')
l, t, r, b = a.getbbox()
PAD = 6
box = (max(0, l - PAD), max(0, t - PAD), min(im.width, r + PAD), min(im.height, b + PAD))
out = Image.new('RGBA', im.size, (0x2C, 0x2C, 0x2A, 0))
out.putalpha(a)
out = out.crop(box)
out.save(os.path.join(HERE, '..', 'assets', 'letter-signature.webp'), quality=90, method=6)
print(out.size)
