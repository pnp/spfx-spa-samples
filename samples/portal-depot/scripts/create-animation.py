from pathlib import Path
from PIL import Image, ImageDraw

destination = Path(__file__).resolve().parents[1] / "src" / "assets"
frames = []
for tick in range(16):
    frame = Image.new("RGB", (240, 150), "#eae7d9")
    draw = ImageDraw.Draw(frame)
    draw.rectangle((0, 0, 6, 149), fill="#ff864a")
    draw.rounded_rectangle((62, 16, 179, 137), radius=3, fill="#293328")
    draw.rectangle((70, 27, 171, 126), fill="#ff864a")
    draw.rectangle((103, 13, 138, 23), fill="#808b78")
    for row in range(4):
        y = 44 + row * 20
        active = (tick // 2) % 4 == row
        draw.rectangle((82, y, 92, y + 9), outline="#293328", width=1)
        if active:
            draw.line((84, y + 4, 87, y + 7, 91, y + 2), fill="#293328", width=2)
        draw.rectangle((101, y + 2, 158 if active else 146, y + 5), fill="#293328")
    frames.append(frame)
frames[0].save(destination / "provisioning.gif", save_all=True, append_images=frames[1:],
               duration=140, loop=0, optimize=True)
