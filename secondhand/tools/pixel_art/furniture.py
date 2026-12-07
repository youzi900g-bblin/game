"""家具與裝飾：每件輸出一張和小套房同大小（104×96 格，放大 8 倍）的透明圖，直接疊在小套房圖上。
位置寫在各自的函式裡，彼此與房間既有的家具不重疊。色碼皆為佔位色。"""
import os
from PIL import Image, ImageDraw
from engine import H, dk
W, HH, S = 104, 96, 8
OUT = H('#302430')

def _canvas():
    im = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

def _R(d, x0, y0, x1, y1, f, outline=True):
    d.rectangle([x0, y0, x1, y1], fill=f + (255,), outline=(dk(f, 0.7) if outline else None) + (255,) if outline else None)

def frame():   # 掛畫：牆上，小套房的海報與窗簾之間
    im, d = _canvas()
    _R(d, 24, 12, 31, 21, H('#c8a878')); _R(d, 25, 13, 30, 20, H('#f4ecdc'), False)
    _R(d, 26, 17, 29, 19, H('#7ab070'), False); _R(d, 27, 14, 28, 15, H('#f8d878'), False)   # 小山與太陽
    return im

def lamp():    # 落地燈：燈罩、細桿、底座
    im, d = _canvas()
    _R(d, 24, 56, 29, 62, H('#f8e8a8')); _R(d, 25, 57, 28, 59, H('#fff4c8'), False)
    _R(d, 26, 63, 27, 80, H('#6c4a50'), False)
    _R(d, 23, 81, 30, 83, H('#6c4a50'))
    return im

def beanbag():  # 懶骨頭：圓圓的一團，上亮下暗
    im, d = _canvas()
    d.ellipse([4, 72, 20, 86], fill=H('#88c0f0') + (255,), outline=dk(H('#88c0f0'), 0.7) + (255,))
    d.ellipse([7, 74, 15, 79], fill=H('#b0d8f8') + (255,))
    return im

def table():   # 小圓桌：桌面、單腳、杯子
    im, d = _canvas()
    d.ellipse([44, 76, 60, 80], fill=H('#d8aa70') + (255,), outline=dk(H('#d8aa70'), 0.7) + (255,))
    _R(d, 51, 81, 53, 90, H('#a87840'), False); _R(d, 47, 91, 57, 92, H('#a87840'))
    _R(d, 50, 73, 53, 77, H('#f4f0ec')); _R(d, 54, 74, 54, 75, H('#f4f0ec'), False)
    return im

def shelf():   # 書架：三層，書本色塊
    im, d = _canvas()
    _R(d, 84, 70, 100, 94, H('#6c4a50'))
    for y in (77, 85): _R(d, 85, y, 99, y, H('#85606a'), False)
    cols = [H('#f080b0'), H('#88c0f0'), H('#f8e060'), H('#7ab070'), H('#c85088'), H('#e8e0d0')]
    for row, y0 in enumerate((72, 79, 87)):
        x = 86
        for n in range(6):
            _R(d, x, y0 + (n % 2), x + 1, y0 + 4, cols[(n + row) % 6]); x += 2 if n % 3 else 3
    return im

ITEMS = {'frame': frame, 'lamp': lamp, 'beanbag': beanbag, 'table': table, 'shelf': shelf}

def build_furniture(out_dir):
    for k, f in ITEMS.items():
        f().resize((W * S, HH * S), Image.NEAREST).save(os.path.join(out_dir, f'家具_{k}.png'))
