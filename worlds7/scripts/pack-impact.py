"""Pack AE's raw RGBA frames; reject conversions that flatten transparency.
Export impact-alpha_N.png with ae_render_frame(colorManaged='off') first.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
atlas = Image.new('RGBA', (1024, 1024))
for frame in range(16):
    image = Image.open(root / 'motion' / f'impact-alpha_{frame}.png')
    if image.mode != 'RGBA' or image.getchannel('A').getextrema()[0] != 0:
        raise ValueError(f'Frame {frame} must preserve transparent alpha')
    if image.size != (256, 256):
        raise ValueError(f'Unexpected frame size {image.size}')
    atlas.paste(image, (frame % 4 * 256, frame // 4 * 256))
output = root / 'assets' / 'fx' / 'impact-atlas.png'
output.parent.mkdir(exist_ok=True)
atlas.save(output, optimize=True)
print(f'Packed {output.name}: {output.stat().st_size} bytes; RGBA alpha {atlas.getchannel("A").getextrema()}')
