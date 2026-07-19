"""Generate UI mock screenshots for Week 4 documentation (Pillow)."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

DOCS = pathlib.Path(__file__).resolve().parent
W, H = 1200, 780


def font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/calibri.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]
    bold_candidates = [
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/calibrib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ]
    paths = bold_candidates if bold else candidates
    for p in paths:
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def gradient(draw, size, c1, c2):
    w, h = size
    for y in range(h):
        t = y / max(h - 1, 1)
        r = int(c1[0] + (c2[0] - c1[0]) * t)
        g = int(c1[1] + (c2[1] - c1[1]) * t)
        b = int(c1[2] + (c2[2] - c1[2]) * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b))


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def card_shadow(img, box, radius=24):
    # soft rectangle behind card
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    x0, y0, x1, y1 = box
    d.rounded_rectangle((x0 + 6, y0 + 10, x1 + 6, y1 + 10), radius=radius, fill=(11, 31, 51, 40))
    return Image.alpha_composite(img.convert("RGBA"), overlay)


def draw_sun(draw, cx, cy, r=36):
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(245, 166, 35))
    draw.ellipse((cx - r + 8, cy - r + 8, cx + r - 10, cy + r - 10), fill=(255, 224, 138))


def draw_cloud(draw, x, y, scale=1.0):
    w, h = int(90 * scale), int(42 * scale)
    draw.ellipse((x, y, x + w, y + h), fill=(230, 238, 246))
    draw.ellipse((x + int(20 * scale), y - int(18 * scale), x + int(70 * scale), y + int(28 * scale)), fill=(247, 250, 252))


def base_frame(title_sub="New York, US"):
    img = Image.new("RGB", (W, H), (232, 241, 248))
    draw = ImageDraw.Draw(img)
    gradient(draw, (W, H), (210, 230, 245), (244, 248, 252))
    # ambient blobs
    draw.ellipse((-120, -160, 420, 280), fill=(61, 142, 189, ))
    # soften by overlaying light rect — redraw soft tint
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((-120, -160, 420, 280), fill=(61, 142, 189, 70))
    od.ellipse((850, -80, 1300, 320), fill=(232, 168, 56, 55))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(img)

    # brand
    draw.rounded_rectangle((48, 36, 100, 88), radius=14, fill=(26, 74, 110))
    draw.ellipse((60, 48, 88, 76), fill=(245, 166, 35))
    draw.text((118, 38), "SkyCast", font=font(36, True), fill=(18, 32, 51))
    draw.text((120, 78), "Weather Dashboard", font=font(16), fill=(90, 111, 134))

    # unit toggle
    rounded(draw, (980, 48, 1148, 92), 20, (255, 255, 255), (18, 52, 80, 40))
    rounded(draw, (988, 54, 1060, 86), 16, (26, 74, 110))
    draw.text((1008, 60), "°C", font=font(16, True), fill=(255, 255, 255))
    draw.text((1085, 60), "°F", font=font(16, True), fill=(90, 111, 134))

    # search
    rounded(draw, (48, 120, 900, 178), 18, (255, 255, 255), (18, 52, 80, 35))
    draw.text((70, 138), f"Search city…  {title_sub}", font=font(20), fill=(90, 111, 134))
    rounded(draw, (920, 128, 1148, 170), 16, (255, 255, 255), (18, 52, 80, 35))
    draw.text((945, 140), "📍 Use my location", font=font(15, True), fill=(18, 32, 51))

    return img, draw


def screenshot_dashboard():
    img, draw = base_frame()
    img = card_shadow(img, (48, 210, 640, 560), 24).convert("RGB")
    draw = ImageDraw.Draw(img)

    rounded(draw, (48, 210, 640, 560), 24, (255, 255, 255))
    draw.text((72, 230), "CURRENT WEATHER", font=font(12, True), fill=(90, 111, 134))
    draw.text((72, 252), "New York, US", font=font(32, True), fill=(18, 32, 51))
    draw.text((72, 295), "Updated Jan 25, 2024, 2:30 PM", font=font(14), fill=(90, 111, 134))
    draw.text((580, 240), "★", font=font(28, True), fill=(232, 168, 56))

    draw_sun(draw, 130, 390, 40)
    draw_cloud(draw, 150, 400, 0.85)
    draw.text((250, 350), "12°C", font=font(64, True), fill=(18, 32, 51))
    draw.text((250, 430), "Few clouds", font=font(22), fill=(18, 32, 51))
    draw.text((250, 462), "Feels like 10°C", font=font(16), fill=(90, 111, 134))

    details = [
        ("Humidity", "65%"),
        ("Wind", "15 km/h NW"),
        ("Pressure", "1013 hPa"),
        ("Visibility", "10.0 km"),
    ]
    x0, y0 = 72, 500
    for i, (lab, val) in enumerate(details):
        x = x0 + (i % 2) * 270
        y = y0 + (i // 2) * 28
        draw.text((x, y), lab, font=font(14), fill=(90, 111, 134))
        draw.text((x + 120, y), val, font=font(14, True), fill=(18, 32, 51))

    # forecast panel
    rounded(draw, (668, 210, 1152, 430), 24, (255, 255, 255))
    draw.text((692, 228), "5-Day Forecast", font=font(22, True), fill=(18, 32, 51))
    days = [
        ("Thu", "14°", "8°", True),
        ("Fri", "13°", "7°", False),
        ("Sat", "11°", "6°", False),
        ("Sun", "12°", "7°", False),
        ("Mon", "15°", "9°", True),
    ]
    for i, (d, hi, lo, sunny) in enumerate(days):
        x = 692 + i * 88
        draw.text((x + 18, 275), d, font=font(15, True), fill=(18, 32, 51))
        if sunny:
            draw_sun(draw, x + 30, 325, 14)
        else:
            draw_cloud(draw, x + 8, 318, 0.45)
        draw.text((x + 12, 355), hi, font=font(15, True), fill=(18, 32, 51))
        draw.text((x + 42, 355), lo, font=font(15), fill=(90, 111, 134))

    # favorites
    rounded(draw, (668, 450, 1152, 560), 24, (255, 255, 255))
    draw.text((692, 468), "Favorite Cities", font=font(20, True), fill=(18, 32, 51))
    for i, name in enumerate(["London", "Tokyo", "Mumbai"]):
        x = 692 + i * 140
        rounded(draw, (x, 510, x + 120, 542), 16, (232, 241, 248), (18, 52, 80, 30))
        draw.text((x + 28, 516), name, font=font(14, True), fill=(18, 32, 51))

    # footer strip
    draw.text((48, 600), "Data from OpenWeatherMap  ·  Week 4 Frontend Integration", font=font(14), fill=(90, 111, 134))
    draw.text((48, 640), "SkyCast dashboard — current weather, forecast, favorites, °C/°F toggle", font=font(16), fill=(26, 74, 110))

    out = DOCS / "screenshot-dashboard.png"
    img.save(out, "PNG")
    print("Saved", out)


def screenshot_search():
    img, draw = base_frame("Lon")
    # suggestions dropdown
    rounded(draw, (48, 190, 900, 430), 18, (255, 255, 255), (18, 52, 80, 35))
    items = [
        ("London", "GB"),
        ("Long Beach", "CA, US"),
        ("Lonavala", "MH, IN"),
        ("Londrina", "BR"),
    ]
    for i, (name, meta) in enumerate(items):
        y = 210 + i * 50
        if i == 0:
            rounded(draw, (60, y - 8, 888, y + 36), 10, (61, 142, 189, 35) if False else (230, 240, 248))
        draw.text((80, y), name, font=font(18, True), fill=(18, 32, 51))
        # highlight Lon
        draw.rectangle((80, y + 22, 80 + 34, y + 24), fill=(232, 168, 56))
        draw.text((780, y), meta, font=font(15), fill=(90, 111, 134))

    draw.text((48, 470), "City search autocomplete (Geocoding API / demo suggestions)", font=font(18, True), fill=(26, 74, 110))
    draw.text((48, 510), "Debounced input · keyboard ↑↓/Enter · click to select", font=font(15), fill=(90, 111, 134))

    out = DOCS / "screenshot-search.png"
    img.save(out, "PNG")
    print("Saved", out)


def screenshot_error():
    img = Image.new("RGB", (W, H), (232, 241, 248))
    draw = ImageDraw.Draw(img)
    gradient(draw, (W, H), (210, 230, 245), (244, 248, 252))
    draw.text((48, 40), "SkyCast", font=font(32, True), fill=(18, 32, 51))
    rounded(draw, (220, 180, 980, 520), 24, (255, 255, 255))
    # spinner-like ring as error icon
    draw.ellipse((540, 230, 640, 330), outline=(74, 163, 223), width=6)
    draw.arc((540, 230, 640, 330), start=0, end=270, fill=(180, 195, 210), width=6)
    draw.text((430, 360), "Something went wrong", font=font(28, True), fill=(18, 32, 51))
    draw.text((300, 410), "City not found. Check the spelling and try again.", font=font(16), fill=(90, 111, 134))
    rounded(draw, (520, 455, 680, 500), 20, (26, 74, 110))
    draw.text((548, 466), "Try Again", font=font(16, True), fill=(255, 255, 255))
    draw.text((48, 580), "Error handling UI — 404 / 401 / network failures show clear recovery actions", font=font(16), fill=(26, 74, 110))

    out = DOCS / "screenshot-error.png"
    img.save(out, "PNG")
    print("Saved", out)


def screenshot_units():
    img, draw = base_frame()
    # highlight Fahrenheit
    rounded(draw, (980, 48, 1148, 92), 20, (255, 255, 255), (18, 52, 80, 40))
    draw.text((1008, 60), "°C", font=font(16, True), fill=(90, 111, 134))
    rounded(draw, (1065, 54, 1140, 86), 16, (26, 74, 110))
    draw.text((1085, 60), "°F", font=font(16, True), fill=(255, 255, 255))

    rounded(draw, (200, 220, 1000, 520), 24, (255, 255, 255))
    draw.text((250, 260), "New York, US", font=font(28, True), fill=(18, 32, 51))
    draw.text((250, 320), "54°F", font=font(72, True), fill=(18, 32, 51))
    draw.text((250, 420), "Feels like 50°F  ·  Few clouds", font=font(20), fill=(90, 111, 134))
    draw.text((250, 460), "Same metric API data — converted client-side: °F = °C × 9/5 + 32", font=font(15), fill=(26, 74, 110))

    out = DOCS / "screenshot-units.png"
    img.save(out, "PNG")
    print("Saved", out)


def screenshot_mobile():
    # phone frame
    img = Image.new("RGB", (720, 1280), (7, 17, 28))
    draw = ImageDraw.Draw(img)
    gradient(draw, (720, 1280), (11, 26, 40), (7, 17, 28))
    # status
    draw.text((40, 36), "SkyCast", font=font(28, True), fill=(232, 241, 248))
    draw.text((40, 72), "Weather Dashboard", font=font(14), fill=(155, 176, 196))
    rounded(draw, (520, 40, 680, 78), 16, (18, 32, 51))
    draw.text((540, 50), "°C  |  °F", font=font(13, True), fill=(232, 241, 248))

    rounded(draw, (40, 110, 680, 168), 16, (18, 32, 51))
    draw.text((60, 128), "Search city…", font=font(16), fill=(155, 176, 196))

    rounded(draw, (40, 200, 680, 560), 22, (18, 32, 51))
    draw.text((64, 224), "CURRENT WEATHER", font=font(11, True), fill=(155, 176, 196))
    draw.text((64, 248), "Mumbai, IN", font=font(26, True), fill=(232, 241, 248))
    draw_sun(draw, 120, 360, 34)
    draw.text((200, 320), "31°C", font=font(56, True), fill=(232, 241, 248))
    draw.text((200, 400), "Clear sky", font=font(18), fill=(232, 241, 248))
    draw.text((200, 432), "Feels like 34°C", font=font(14), fill=(155, 176, 196))

    # forecast chips stacked 2-col
    days = [("Thu", "32°"), ("Fri", "30°"), ("Sat", "29°"), ("Sun", "31°")]
    for i, (d, t) in enumerate(days):
        x = 40 + (i % 2) * 340
        y = 600 + (i // 2) * 160
        rounded(draw, (x, y, x + 300, y + 140), 18, (18, 32, 51))
        draw.text((x + 30, y + 30), d, font=font(18, True), fill=(232, 241, 248))
        draw.text((x + 30, y + 70), t, font=font(28, True), fill=(240, 184, 74))

    draw.text((40, 960), "Responsive mobile layout", font=font(18, True), fill=(61, 142, 189))
    draw.text((40, 1000), "Single column · touch-friendly controls · dark theme", font=font(14), fill=(155, 176, 196))

    out = DOCS / "screenshot-mobile.png"
    img.save(out, "PNG")
    print("Saved", out)


def screenshot_architecture():
    img = Image.new("RGB", (W, 700), (244, 248, 252))
    draw = ImageDraw.Draw(img)
    draw.text((48, 36), "Component architecture & data flow", font=font(28, True), fill=(18, 32, 51))

    boxes = [
        (80, 120, 280, 200, "index.html\nUI shell"),
        (360, 120, 560, 200, "app.js\nController"),
        (640, 120, 880, 200, "ui.js\nRender / units"),
        (200, 280, 440, 360, "weatherService.js\nFetch + cache"),
        (520, 280, 760, 360, "storage.js\nlocalStorage"),
        (360, 440, 700, 540, "OpenWeatherMap API\nweather · forecast · geo"),
    ]
    for x0, y0, x1, y1, label in boxes:
        rounded(draw, (x0, y0, x1, y1), 16, (255, 255, 255), (26, 74, 110))
        lines = label.split("\n")
        draw.text((x0 + 24, y0 + 22), lines[0], font=font(16, True), fill=(18, 32, 51))
        if len(lines) > 1:
            draw.text((x0 + 24, y0 + 48), lines[1], font=font(14), fill=(90, 111, 134))

    # arrows (simple lines)
    def arrow(a, b):
        draw.line([a, b], fill=(61, 142, 189), width=3)

    arrow((280, 160), (360, 160))
    arrow((560, 160), (640, 160))
    arrow((460, 200), (420, 280))
    arrow((720, 200), (640, 280))
    arrow((420, 360), (500, 440))
    arrow((640, 360), (560, 440))

    draw.text((80, 590), "User action → app.js → weatherService (cache miss → fetch) → ui.js render → storage persist", font=font(15), fill=(26, 74, 110))

    out = DOCS / "screenshot-architecture.png"
    img.save(out, "PNG")
    print("Saved", out)


if __name__ == "__main__":
    screenshot_dashboard()
    screenshot_search()
    screenshot_error()
    screenshot_units()
    screenshot_mobile()
    screenshot_architecture()
    print("All screenshots generated.")
