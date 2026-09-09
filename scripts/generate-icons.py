"""Generate deterministic bundled icons from the same three-stroke Still mark."""
import math
import struct
import zlib
from pathlib import Path


def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)


def pixel(x, y):
    # Rotate the local coordinates of the mark; rounded vertical strokes.
    angle = math.radians(23)
    x, y = ((x - .5) * math.cos(angle) - (y - .5) * math.sin(angle),
            (x - .5) * math.sin(angle) + (y - .5) * math.cos(angle))
    for cx, length in [(-.17, .24), (0, .43), (.17, .32)]:
        dx = max(abs(x - cx) - .028, 0)
        dy = max(abs(y) - length / 2 + .033, 0)
        if dx * dx + dy * dy <= .033 ** 2:
            return (197, 215, 181, 255)
    return (23, 29, 25, 255)


for size in [16, 32, 48, 128]:
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            samples = [pixel((x + (sx + .5) / 4) / size, (y + (sy + .5) / 4) / size)
                       for sy in range(4) for sx in range(4)]
            rows.extend(round(sum(p[c] for p in samples) / 16) for c in range(4))
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')
    Path(f'public/icons/icon-{size}.png').write_bytes(png)
