"""Contrôle du contraste des paires utilisées dans les quatre palettes Compose."""
from pathlib import Path
import re

s = Path("app/src/main/java/fr/angersloire/carte/Design.kt").read_text()


def luminosity(c):
    rgb = [(c >> shift & 255) / 255 for shift in (16, 8, 0)]
    lin = [u / 12.92 if u <= .04045 else ((u + .055) / 1.055) ** 2.4 for u in rgb]
    return sum(a * b for a, b in zip(lin, (.2126, .7152, .0722)))


def contrast(c1, c2):
    a, b = sorted((luminosity(c1), luminosity(c2)))
    return (b + .05) / (a + .05)


for name in ("regular", "strong", "midnight", "midnightStrong"):
    raw = re.search(r"val " + name + r"=Palette\(([^)]+)\)", s).group(1)
    values = [int(x, 16) for x in re.findall("0xFF([0-9A-F]{6})", raw)]
    fg, sub, brand, base, accent, chip, warn = values[:7]
    surface = values[7] if len(values) > 7 else 0xFFFFFF
    on_brand = 0x052522 if name.startswith("midnight") else 0xFFFFFF
    ratios = [contrast(text, bg) for text in (fg, sub, brand) for bg in (surface, base, chip, accent)]
    ratios.extend((contrast(warn, surface), contrast(warn, base), contrast(brand, on_brand)))
    print(name, len(ratios), f"minimum {min(ratios):.2f}")
    assert min(ratios) >= 4.5, (name, ratios)
