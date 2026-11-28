"""Trilha do vídeo "Como é feito o vinho?": música instrumental, efeitos discretos e narração (com ducking).
Uso: python3 audio.py <pasta com n1..n7.wav> <saida.wav>"""
import sys, wave
import numpy as np
from scipy import signal

SR = 48000; DUR = 135.0; N = int(SR * DUR)
rng = np.random.default_rng(2026)
STARTS = [1.5, 14.0, 33.0, 51.0, 74.5, 97.5, 117.5]

def T(d): return np.arange(int(SR * d)) / SR
def filt(x, kind, f, order=2): return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output='sos'), x)
def env(n, a, r):
    e = np.ones(n); ai, ri = int(a * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, ai); e[n - ri:] *= np.linspace(1, 0, ri); return e
def add(tr, clip, t0, g=1.0, pan=0.0):
    i = int(t0 * SR); j = min(N, i + len(clip))
    if j <= i: return
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    tr[0, i:j] += clip[:j - i] * g * l; tr[1, i:j] += clip[:j - i] * g * r
def readwav(p):
    w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    return signal.resample_poly(x, SR, sr)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

# ---------- música: piano suave + cordas/pad, ré menor -> fá maior ----------
music = np.zeros((2, N))
BPM = 66; beat = 60 / BPM; bar = 4 * beat
prog = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64]]  # Dm Bb F C
def piano(f, d):
    t = T(d); y = sum((0.6 / k ** 1.3) * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.2 + 0.9 * k)) for k in range(1, 7))
    return y * env(len(t), 0.004, 0.2)
def pad(freqs, d):
    t = T(d); y = np.zeros(len(t))
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ph = rng.uniform(0, 6.28); ff = f * 2 ** (det / 12)
            y += signal.sawtooth(2 * np.pi * ff * t + ph) * 0.12
    y = filt(y, 'low', 900, 2)
    return y * env(len(t), d * 0.35, d * 0.35)
nbars = int(DUR / bar) + 1
arp = [0, 2, 3, 1, 2, 3, 1, 2]
for b in range(nbars):
    ch = prog[b % 4]; t0 = b * bar
    # pad (cordas)
    p = pad([mtof(n) for n in ch[:3]] + [mtof(ch[0] - 12)], bar * 1.4)
    add(music, p, t0, 0.22, 0.0)
    # piano em arpejo (entra após a introdução)
    if t0 > 5:
        for k, i in enumerate(arp):
            n = ch[i] + 12; add(music, piano(mtof(n), 2.2), t0 + k * beat / 2, 0.16 * (0.85 if k % 2 else 1), pan=0.3 * np.sin(k))
    add(music, piano(mtof(ch[0] - 12), 4.0), t0, 0.22, -0.2)  # baixo
# reverb simples (convolução com ruído decaindo)
ir = rng.normal(0, 1, int(SR * 2.4)) * np.exp(-np.arange(int(SR * 2.4)) / (SR * 0.55)); ir = filt(ir, 'low', 5000) / 40
for c in range(2): music[c] = music[c] + signal.fftconvolve(music[c], np.roll(ir, c * 37))[:N] * 0.9
music /= np.abs(music).max()

# ---------- efeitos ----------
fx = np.zeros((2, N))
def noise(d): return rng.normal(0, 1, int(SR * d))
# vento e pássaros (vinhedo)
for a, b in [(0, 26.5), (116, 135)]:
    w = filt(noise(b - a), 'band', [150, 900]); w *= (0.6 + 0.4 * np.sin(2 * np.pi * T(b - a) / 7)) * env(len(w), 2, 2.5)
    add(fx, w, a, 0.05)
    for _ in range(int((b - a) * 0.8)):
        t = T(rr := rng.uniform(0.08, 0.2)); f0 = rng.uniform(2800, 4800)
        chirp = np.sin(2 * np.pi * (f0 * t + rng.uniform(-6000, 6000) * t * t)) * np.sin(np.pi * t / rr) ** 2
        add(fx, chirp, a + rng.uniform(1, b - a - 1), 0.025, rng.uniform(-0.8, 0.8))
# cacho caindo na caixa (2b, t=19.5+3.2)
thud = filt(noise(0.35), 'low', 400) * np.exp(-T(0.35) * 18)
rattle = filt(noise(0.6), 'band', [1500, 6000]) * np.exp(-T(0.6) * 9) * (rng.random(int(SR * 0.6)) < 0.02)
add(fx, thud, 22.7, 0.5); add(fx, filt(rattle, 'low', 7000), 22.72, 0.6)
# desengaçadeira: motor + uvas rolando (26.5–50)
d = 23.5; t = T(d)
motor = sum(np.sin(2 * np.pi * 49 * k * t) / k for k in range(1, 8)) * 0.3 + filt(noise(d), 'band', [200, 1200]) * 0.5
grapes = filt(noise(d) * (rng.random(len(t)) < 0.01), 'band', [800, 4000])
add(fx, (motor * 0.5 + grapes * 0.8) * env(len(t), 1.5, 2.0), 26.5, 0.12)
# fermentação: borbulhar (50–73)
d = 23; bub = np.zeros(int(SR * d))
for _ in range(1400):
    i = int(rng.uniform(0, d - 0.1) * SR); f0 = rng.uniform(300, 1300); tt = T(0.04)
    bub[i:i + len(tt)] += np.sin(2 * np.pi * f0 * (1 + 4 * tt) * tt) * np.exp(-tt * 120) * rng.uniform(0.3, 1)
hum = sum(np.sin(2 * np.pi * 60 * k * T(d)) / k ** 1.5 for k in range(1, 5)) * 0.15
add(fx, (filt(bub, 'low', 3000) + hum) * env(int(SR * d), 1.5, 2.0), 50, 0.14)
# adega: ambiente e gotas (73–96)
d = 23; room = filt(noise(d), 'low', 300) * 0.4
add(fx, room * env(len(room), 2, 2), 73, 0.08)
for tdrop in [76.3, 80.1, 85.6, 91.2]:
    tt = T(0.12); drop = np.sin(2 * np.pi * 1400 * (1 + 3 * tt) * tt) * np.exp(-tt * 40)
    add(fx, drop, tdrop, 0.05, rng.uniform(-0.5, 0.5))
# linha de engarrafamento (96–116): esteira + toques de vidro + ar comprimido
d = 20; tt = T(d)
conv = filt(noise(d), 'band', [300, 2500]) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * tt)) * 0.4
add(fx, conv * env(len(tt), 1, 1.5), 96, 0.1)
k = 0.0
while k < d - 0.3:
    f0 = rng.uniform(2400, 3600); t2 = T(0.5)
    clink = (np.sin(2 * np.pi * f0 * t2) + 0.5 * np.sin(2 * np.pi * f0 * 2.76 * t2)) * np.exp(-t2 * 14)
    add(fx, clink, 96 + k, 0.035, rng.uniform(-0.6, 0.6)); k += rng.uniform(0.5, 1.6)
for tp in np.arange(97.0, 115, 1.43):
    hiss = filt(noise(0.25), 'high', 3000) * env(int(SR * 0.25), 0.01, 0.15)
    add(fx, hiss, tp, 0.03, 0.3)
# taça (final)
t2 = T(2.5); ring = (np.sin(2 * np.pi * 2650 * t2) + 0.4 * np.sin(2 * np.pi * 6900 * t2)) * np.exp(-t2 * 2.2)
add(fx, ring, 128.0, 0.05, 0.2)

# ---------- narração ----------
narr = np.zeros(N); voice_env = np.zeros(N)
for i, t0 in enumerate(STARTS):
    v = readwav(f'{sys.argv[1]}/n{i + 1}.wav')
    v = filt(v, 'high', 70); v = v / np.abs(v).max() * 0.9
    a = int(t0 * SR); narr[a:a + len(v)] += v; voice_env[a:a + len(v)] = 1
# ducking: música baixa sob a voz
k = int(SR * 0.4); sm = signal.fftconvolve(voice_env, np.ones(k) / k, 'same')
duck = 1 - 0.55 * np.clip(sm * 1.5, 0, 1)
mix = music * 0.16 * duck + fx * duck * 0.9
mix[0] += narr * 0.85; mix[1] += narr * 0.85
fade = np.ones(N); fade[-int(SR * 4):] = np.linspace(1, 0, int(SR * 4)) ** 1.5; fade[:int(SR * 0.6)] = np.linspace(0, 1, int(SR * 0.6))
mix *= fade
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix = mix / np.abs(mix).max() * 0.89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print('ok', DUR)
