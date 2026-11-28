"""Monta o vídeo: fotos com movimento de câmera, tomadas 3D, fusões, tratamento de cor, grão e vinheta.
Uso: python3 compose.py <pasta quadros 3D> <trilha.wav> <legendas.ass> <saida.mp4>"""
import sys, glob, subprocess, os
import numpy as np, cv2

F3D, AUD, ASS, OUT = (sys.argv[1:5] + [None] * 4)[:4]
W, H, FPS, DUR = 1080, 1920, 30, 135.0
XF = 0.6  # duração das fusões
here = os.path.dirname(os.path.abspath(__file__))
photo = {n: cv2.imread(f'{here}/fotos/{n}.jpg') for n in ['vinhedo', 'desengace', 'fermentacao', 'adega']}

# (início, fim, tipo, parâmetros). Movimento de foto: (cx, cy, altura) inicial -> final, em pixels da foto.
SHOTS = [
 (0, 7, 'photo', ('vinhedo', (330, 420, 839), (900, 430, 790))),
 (7, 13, '3d', 'grapes'),
 (13, 19.5, 'photo', ('vinhedo', (560, 600, 470), (610, 630, 400))),
 (19.5, 26.5, '3d', 'crate'),
 (26.5, 32, 'photo', ('desengace', (330, 250, 460), (640, 240, 440))),
 (32, 41, 'photo', ('desengace', (560, 330, 660), (600, 480, 700))),
 (41, 50, 'photo', ('desengace', (850, 620, 420), (880, 650, 340))),
 (50, 56, '3d', 'tanks'),
 (56, 65, 'photo', ('fermentacao', (634, 420, 839), (620, 430, 700))),
 (65, 73, 'photo', ('fermentacao', (640, 440, 400), (720, 460, 340)), 'bubbles'),
 (73, 83, 'photo', ('adega', (634, 470, 874), (634, 455, 560))),
 (83, 89.5, 'photo', ('adega', (280, 560, 560), (360, 540, 600))),
 (89.5, 96, 'photo', ('adega', (1010, 520, 600), (930, 540, 580))),
 (96, 106, '3d', 'lineWide'),
 (106, 116, '3d', 'lineClose'),
 (116, 135, '3d', 'table'),
]
ease = lambda x: x * x * (3 - 2 * x)

rng = np.random.default_rng(5)
bubbles = [(rng.uniform(470, 1000), rng.uniform(250, 620), rng.uniform(65, 73.5), rng.uniform(2, 6)) for _ in range(260)]

def photo_frame(p, t, a, b):
    img, A, B = photo[p[0]], np.array(p[1], float), np.array(p[2], float)
    k = ease(np.clip((t - a) / (b - a), 0, 1))
    cx, cy, h = A + (B - A) * k
    src = img
    if len(p) > 3 and p[3] == 'bubbles':  # bolhas estourando na superfície do mosto
        ov = np.zeros(img.shape, np.float32)
        for (bx, by, bt, br) in bubbles:
            age = (t - bt) / 0.45
            if 0 <= age <= 1:
                layer = np.zeros(img.shape, np.uint8)
                cv2.circle(layer, (int(bx * 4), int(by * 4)), int(br * (0.6 + 0.6 * age) * 4), (215, 200, 230), 1, cv2.LINE_AA, 2)
                ov += layer.astype(np.float32) * (1 - age) * 0.5
        src = np.clip(img.astype(np.float32) + ov, 0, 255).astype(np.uint8)
    h = min(h, img.shape[0]); w = h * W / H
    cx = np.clip(cx, w / 2, img.shape[1] - w / 2); cy = np.clip(cy, h / 2, img.shape[0] - h / 2)
    s = H / h
    M = np.array([[s, 0, W / 2 - cx * s], [0, s, H / 2 - cy * s]])
    f = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    bl = cv2.GaussianBlur(f, (0, 0), 2.2)
    return cv2.addWeighted(f, 1.55, bl, -0.55, 0)  # nitidez após ampliação

cache = {}
def frame3d(name, t, a, b):
    files = cache.setdefault(name, sorted(glob.glob(f'{F3D}/{name}/*.jpg')))
    i = int(np.clip(round((t - a) * FPS), 0, len(files) - 1))
    f = cv2.imread(files[i])
    return cv2.GaussianBlur(f, (0, 0), 0.6)

def shot_frame(s, t):
    a, b, kind, par = s[0], s[1], s[2], s[3:] if s[2] == 'photo' else s[3]
    if kind == 'photo':
        p = s[3] if len(s) == 4 else s[3] + (s[4],)
        return photo_frame(p, t, a, b)
    return frame3d(par, t, a, b)

yy, xx = np.mgrid[0:H, 0:W]
vig = 1 - 0.42 * (((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
vig = np.clip(vig, 0.45, 1)[..., None].astype(np.float32)
x = np.arange(256) / 255
lut = np.clip(255 * (x + 0.12 * (3 * x * x - 2 * x ** 3 - x)), 0, 255).astype(np.uint8)
def grade(f, n):
    f = cv2.LUT(f, lut).astype(np.float32)
    f[..., 2] *= 1.03; f[..., 0] *= 0.96  # tom levemente quente
    f *= vig
    g = np.random.default_rng(n).normal(0, 4.5, (H // 2, W // 2)).astype(np.float32)
    f += cv2.resize(g, (W, H))[..., None]
    return np.clip(f, 0, 255).astype(np.uint8)

def main():
    cmd = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', AUD, '-vf', f"ass={ASS}:fontsdir=/usr/share/fonts/opentype/inter", '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
           '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', OUT]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    NF = int(DUR * FPS)
    for n in range(NF):
        t = n / FPS
        cur = [s for s in SHOTS if s[0] - XF / 2 <= t < s[1] + XF / 2]
        if len(cur) == 1:
            f = shot_frame(cur[0], t)
        else:
            a_, b_ = cur[0], cur[1]
            k = ease(np.clip((t - (b_[0] - XF / 2)) / XF, 0, 1))
            f = cv2.addWeighted(shot_frame(a_, t), 1 - k, shot_frame(b_, t), k, 0)
        f = grade(f, n)
        if t < 0.8: f = (f * (t / 0.8)).astype(np.uint8)
        if t > DUR - 2.5: f = (f * max(0, (DUR - t) / 2.5)).astype(np.uint8)
        pr.stdin.write(f.tobytes())
        if n % 300 == 0: print(n, '/', NF, flush=True)
    pr.stdin.close(); pr.wait()
    print('ok', OUT)

if __name__ == '__main__':
    main()
