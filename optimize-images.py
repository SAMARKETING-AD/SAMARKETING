#!/usr/bin/env python3
"""
تبدیل عکس‌های دانلودشده به WebP بهینه برای سایت.

استفاده:
  1) عکس‌ها را (jpg/png) با همین نام‌ها در پوشهٔ tools/inbox بگذارید:
     hero-team, vision, consulting, digital, graphic, outdoor, content,
     about-team, studio, contact, work-1, work-2, work-3
     (مثلاً hero-team.jpg)
  2) اجرا:  python3 tools/optimize-images.py
  3) خروجی در assets/images/ ساخته می‌شود (پهنای حداکثر ۱۶۰۰ پیکسل، کیفیت ۸۲).
نیازمند: pip install pillow
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "inbox"
DST = ROOT / "assets" / "images"
MAX_W = 1600

SRC.mkdir(exist_ok=True)
files = [p for p in SRC.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}]
if not files:
    print("هیچ عکسی در tools/inbox پیدا نشد.")
for p in files:
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    out = DST / (p.stem + ".webp")
    im.save(out, "WEBP", quality=82, method=6)
    print(f"{p.name} → {out.relative_to(ROOT)}  ({out.stat().st_size // 1024} KB)")
