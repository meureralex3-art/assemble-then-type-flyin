"""São Paulo 1930 - soundtrack synthesized in code: waltz score, period sound effects, narration mix.
Usage: python3 audio.py <narration_dir with n1..n6.wav + narration.json> <out.wav>
"""
import sys, json, wave
import numpy as np
from scipy import signal

SR = 48000
DUR = 150.0
N = int(SR * DUR)
rng = np.random.default_rng(1930)


def t_axis(d):
    return np.arange(int(SR * d)) / SR


def place(track, clip, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= track.shape[1]:
        return
    j = min(track.shape[1], i + clip.shape[-1])
    c = clip[..., : j - i]
    if c.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        track[0, i:j] += c * gain * l * 1.414
        track[1, i:j] += c * gain * r * 1.414
    else:
        track[:, i:j] += c * gain


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype='band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype='high', fs=SR, output='sos'), x)


def env_ar(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def reverb(x, secs=1.8, mix=0.25, seed=0):
    r = np.random.default_rng(seed)
    n = int(secs * SR)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / secs)
    ir = lp(ir, 5000)
    ir /= np.sqrt((ir ** 2).sum())
    irx = ir if x.ndim == 1 else ir[None, :]
    wet = signal.fftconvolve(x, irx, axes=-1)[..., : x.shape[-1]]
    return x * (1 - mix) + wet * mix


def noise(d):
    return rng.standard_normal(int(SR * d))


# ------------------------------------------------------------------ music: a slow waltz
def piano_note(f, d, vel=0.6):
    t = t_axis(d + 1.8)
    out = np.zeros_like(t)
    B = 0.0004
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 9000: break
        amp = vel / (k ** 1.25)
        dec = 1.4 + 2.5 / k
        out += amp * np.sin(2 * np.pi * fk * t + rng.random() * 6) * np.exp(-t * dec / (1 + f / 900))
    out *= np.minimum(1, t / 0.004)
    rel = np.clip(1 - (t - d) / 0.35, 0, 1)
    out *= np.where(t > d, rel, 1)
    hammer = lp(rng.standard_normal(len(t)) * np.exp(-t * 90), 2500) * 0.05 * vel
    return out + hammer


def string_pad(freqs, d, vol=0.12):
    t = t_axis(d)
    out = np.zeros_like(t)
    for f in freqs:
        for det in (-0.25, 0.0, 0.25):
            ph = 2 * np.pi * (f + det) * t + 0.002 * np.sin(2 * np.pi * 5.2 * t) * f
            for k in range(1, 7):
                out += np.sin(ph * k) / k * 0.33
    out = lp(out, 2200)
    return out * env_ar(len(t), min(1.2, d / 3), min(1.0, d / 3)) * vol / max(1, len(freqs))


NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}


def hz(name, octave):
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


CHORDS = {
    'Am': ['A', 'C', 'E'], 'Dm': ['D', 'F', 'A'], 'G': ['G', 'B', 'D'], 'C': ['C', 'E', 'G'], 'F': ['F', 'A', 'C'],
    'E': ['E', 'G#', 'B'], 'E7': ['E', 'G#', 'D'], 'G7': ['G', 'B', 'F'], 'A7': ['A', 'C#', 'G'], 'Fm': ['F', 'G#', 'C'],
}
PROG_A = ['Am', 'Dm', 'G7', 'C', 'F', 'Dm', 'E7', 'Am']
PROG_B = ['C', 'A7', 'Dm', 'G7', 'C', 'F', 'Fm', 'C']


def compose():
    bpm = 132  # quarter notes; one 3/4 bar = 1.36 s
    beat = 60 / bpm
    bar = 3 * beat
    form = PROG_A + PROG_A + PROG_B + PROG_A + PROG_B + PROG_B + PROG_A + PROG_A + PROG_B + PROG_A + ['Am', 'Am', 'Am']
    mus = np.zeros((2, N + SR * 4))
    mel_prev = hz('E', 5)
    t = 1.0
    for bi, ch in enumerate(form):
        if t > DUR - 1: break
        tones = CHORDS[ch]
        root = hz(tones[0], 2)
        # waltz left hand: bass on 1, chord on 2 and 3
        place(mus, piano_note(root, beat * 0.95, 0.55), t, 0.9, -0.25)
        for b in (1, 2):
            for nm in tones:
                place(mus, piano_note(hz(nm, 4) if NOTE[nm] < 7 else hz(nm, 3), beat * 0.6, 0.18), t + b * beat, 0.8, -0.1)
        # melody: chord tones with passing notes, a dotted rhythm every other bar
        cands = [hz(nm, o) for nm in tones for o in (4, 5)]
        cands = [c for c in cands if 300 < c < 1050]
        rhythm = [(0, 2), (2, 1)] if bi % 2 == 0 else [(0, 1), (1, 1), (2, 1)]
        for (on, ln) in rhythm:
            target = min(cands, key=lambda c: abs(np.log(c / mel_prev)) + rng.random() * 0.35)
            mel_prev = target
            place(mus, piano_note(target, beat * ln * 0.95, 0.5), t + on * beat + rng.normal(0, 0.008), 1.0, 0.15)
        # strings swell in B sections and in the finale
        if ch in PROG_B or bi > 50:
            place(mus, np.stack([string_pad([hz(n, 3) for n in tones], bar * 1.05, 0.5)] * 2), t, 0.7)
        t += bar * (1.0 if bi < len(form) - 4 else 1.25)  # ritardando at the end
    mus = mus[:, :N]
    mus = reverb(mus, 2.2, 0.3, 7)
    # gramophone colour: band-limit, gentle saturation, surface noise
    mus = bp(mus, 110, 5200, 2)
    mus = np.tanh(mus * 1.4) / 1.4
    hiss = bp(rng.standard_normal((2, N)), 1500, 7000) * 0.004
    crackle = np.zeros((2, N))
    idx = rng.integers(0, N, 1800)
    crackle[:, idx] = rng.normal(0, 0.12, (2, 1800))
    crackle = hp(crackle, 1200)
    return mus + hiss + crackle * 0.5


# ------------------------------------------------------------------ sound effects
def bell(f, d=6.0, vol=0.5):
    t = t_axis(d)
    ratios = [0.5, 1.0, 1.183, 1.506, 2.0, 2.514, 2.662, 3.011, 4.166]
    out = np.zeros_like(t)
    for i, r in enumerate(ratios):
        out += np.sin(2 * np.pi * f * r * t) * np.exp(-t * (0.6 + i * 0.35)) / (1 + i * 0.4)
    out *= np.minimum(1, t / 0.002)
    return out * vol


def tram_bell():
    t = t_axis(1.4)
    out = np.zeros_like(t)
    for st in (0.0, 0.28):
        tt = np.clip(t - st, 0, None)
        g = (t >= st).astype(float)
        for r, a in ((1.0, 1), (2.76, 0.5), (5.4, 0.25), (8.9, 0.12)):
            out += g * a * np.sin(2 * np.pi * 1320 * r * tt) * np.exp(-tt * (5 + r))
    return out * 0.35


def tram_pass(d=9.0, vol=0.5):
    t = t_axis(d)
    motor = (np.sin(2 * np.pi * 68 * t) + 0.5 * np.sin(2 * np.pi * 136 * t) + 0.3 * np.sin(2 * np.pi * 204 * t + 1))
    motor *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.3 * t) ** 2
    rumble = lp(rng.standard_normal(len(t)), 260) * 1.6
    clack = np.zeros_like(t)
    for k in np.arange(0.2, d, 0.62):
        for dt in (0.0, 0.11):
            i = int((k + dt) * SR)
            if i < len(t) - 2000:
                clack[i:i + 2000] += np.exp(-np.arange(2000) / 220) * rng.standard_normal(2000)
    clack = bp(clack, 300, 3000)
    squeal = np.sin(2 * np.pi * (2800 + 80 * np.sin(2 * np.pi * 3 * t)) * t) * 0.03 * (rng.random() < 0.5)
    shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return (motor * 0.12 + rumble * 0.25 + clack * 0.45 + squeal) * shape * vol


def model_a_car(d=6.0, vol=0.4):
    t = t_axis(d)
    rate = 16 + 6 * np.clip(t / d, 0, 1)
    ph = np.cumsum(rate) / SR
    pulses = (np.sin(2 * np.pi * ph) > 0.82).astype(float)
    eng = lp(pulses * rng.standard_normal(len(t)), 600) * 2 + 0.3 * np.sin(2 * np.pi * ph * 2)
    shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return lp(eng, 900) * shape * vol


def klaxon():
    t = t_axis(1.1)
    f = 330 + 160 * np.clip(t / 0.35, 0, 1) - 60 * np.clip((t - 0.6) / 0.5, 0, 1)
    ph = np.cumsum(f) / SR
    s = signal.sawtooth(2 * np.pi * ph) * (1 + 0.6 * np.sin(2 * np.pi * 34 * t))
    return bp(s, 250, 2500) * env_ar(len(t), 0.02, 0.2) * 0.35


def hooves(d=6.0, step=0.36, vol=0.4):
    t = t_axis(d)
    out = np.zeros_like(t)
    k = 0.0
    while k < d - 0.1:
        for dt in (0, 0.09):
            i = int((k + dt) * SR)
            n = 1600
            if i + n < len(out):
                out[i:i + n] += np.exp(-np.arange(n) / 160) * (np.sin(2 * np.pi * (700 + rng.random() * 300) * np.arange(n) / SR) + 0.6 * rng.standard_normal(n))
        k += step * (1 + rng.normal(0, 0.04))
    return bp(out, 300, 4000) * vol


def footsteps(d, density=6, vol=0.25, gravel=False):
    out = np.zeros(int(SR * d))
    times = np.sort(rng.random(int(d * density)) * d)
    for k in times:
        i = int(k * SR); n = 2400
        if i + n < len(out):
            out[i:i + n] += np.exp(-np.arange(n) / (500 if gravel else 260)) * rng.standard_normal(n) * rng.uniform(0.4, 1)
    return (bp(out, 500, 6000) if gravel else bp(out, 200, 3000)) * vol


def murmur(d, vol=0.2, busy=1.0):
    n = int(SR * d)
    out = np.zeros(n)
    for v in range(int(10 * busy)):
        src = rng.standard_normal(n)
        f1 = rng.uniform(350, 800)
        voice = bp(src, f1, f1 * 2.2)
        syl = lp(np.abs(rng.standard_normal(n)), 4.5)
        syl = syl / (syl.max() + 1e-9)
        talk = (lp(rng.random(n) < 0.5, 0.25) > 0.5)
        out += voice * syl * (0.4 + talk)
    out = lp(out, 2500)
    return out / (np.abs(out).max() + 1e-9) * vol


def birds(d, n=8, vol=0.08):
    out = np.zeros(int(SR * d))
    for _ in range(n):
        st = rng.random() * (d - 1)
        for c in range(rng.integers(2, 6)):
            t = t_axis(0.09)
            f0 = rng.uniform(2800, 4800)
            ch = np.sin(2 * np.pi * (f0 + 1800 * np.sin(np.pi * t / 0.09)) * t) * np.sin(np.pi * t / 0.09)
            i = int((st + c * 0.13) * SR)
            if i + len(ch) < len(out): out[i:i + len(ch)] += ch
    return out * vol


def wind(d, vol=0.15):
    x = lp(rng.standard_normal(int(SR * d)), 500)
    g = 0.6 + 0.4 * lp(rng.standard_normal(len(x)), 0.4) * 8
    return x * np.clip(g, 0.1, 1.5) * vol


def shutter(d=3.0, vol=0.5):
    out = np.zeros(int(SR * d))
    k = 0.0
    while k < d - 0.05:
        i = int(k * SR); n = 900
        if i + n < len(out): out[i:i + n] += np.exp(-np.arange(n) / 120) * rng.standard_normal(n)
        k += 0.045 + rng.random() * 0.02
    rattle = bp(out, 800, 6000) + lp(rng.standard_normal(len(out)), 300) * 0.15
    return rattle * env_ar(len(out), 0.05, 0.3) * vol


def factory_whistle(d=3.2, vol=0.35):
    t = t_axis(d)
    f = np.array([440, 554, 659]) * 0.75
    out = sum(np.sin(2 * np.pi * fi * t * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))) for fi in f)
    breath = bp(rng.standard_normal(len(t)), 800, 3000) * 0.3
    return (out + breath) * env_ar(len(t), 0.25, 0.9) * vol


def cups(d, n=9, vol=0.12):
    out = np.zeros(int(SR * d))
    for _ in range(n):
        t = t_axis(0.5); f = rng.uniform(2200, 3600)
        c = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 18)
        i = int(rng.random() * (d - 0.6) * SR); out[i:i + len(c)] += c
    return out * vol


def hammering(d, vol=0.3):
    out = np.zeros(int(SR * d))
    k = 0.3
    while k < d - 0.3:
        t = t_axis(0.25)
        hit = (np.sin(2 * np.pi * 180 * t) * 0.8 + rng.standard_normal(len(t)) * 0.5) * np.exp(-t * 30)
        clang = np.sin(2 * np.pi * 1450 * t) * np.exp(-t * 14) * 0.25
        i = int(k * SR); out[i:i + len(t)] += hit + clang * (rng.random() < 0.5)
        k += rng.choice([0.45, 0.5, 0.9, 1.4])
    return lp(out, 4000) * vol


def projector():
    t = t_axis(DUR)
    whir = bp(rng.standard_normal(len(t)), 300, 2500) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t) ** 8)
    return whir * 0.006


def build_sfx():
    fx = np.zeros((2, N + SR * 12))
    # 1 - from above: wind, distant city, church bells
    place(fx, wind(22, 0.12), 0, 1.0, 0)
    place(fx, lp(murmur(22, 0.12, 1.4), 900), 0, 0.6, 0)
    for k, tt in enumerate([3.0, 5.6, 8.2, 10.8]):
        place(fx, lp(bell(196 if k % 2 == 0 else 247, 8, 0.25), 3000), tt, 1.0, -0.4)
    # 2 - streets
    place(fx, murmur(27, 0.18, 1.6), 20.0, 1.0, 0)
    place(fx, footsteps(27, 9, 0.22), 20.0, 1.0, 0.2)
    place(fx, tram_pass(11, 0.55), 21.0, 1.0, -0.3)
    for tt in (22.5, 29.2, 40.6): place(fx, tram_bell(), tt, 1.0, -0.2)
    place(fx, model_a_car(5.5, 0.4), 26.0, 1.0, 0.4)
    place(fx, klaxon(), 37.4, 0.9, 0.5)
    place(fx, hooves(8, 0.38, 0.32), 30.5, 1.0, -0.5)
    place(fx, model_a_car(6, 0.35), 39.0, 1.0, -0.4)
    place(fx, tram_pass(9, 0.4), 36.5, 1.0, 0.3)
    # 3 - Anhangabaú and the viaduct
    place(fx, birds(26, 14, 0.07), 45.0, 1.0, 0.3)
    place(fx, footsteps(26, 6, 0.18, gravel=True), 45.0, 1.0, -0.1)
    place(fx, murmur(26, 0.1, 0.8), 45.0, 1.0, 0)
    place(fx, lp(tram_pass(10, 0.45), 1500), 49.0, 1.0, 0.2)
    place(fx, tram_bell(), 60.5, 0.8, -0.3)
    place(fx, model_a_car(5, 0.3), 63.0, 1.0, 0.3)
    # 4 - Avenida Paulista
    place(fx, wind(26, 0.12), 70.0, 1.0, 0)
    place(fx, birds(26, 18, 0.08), 70.0, 1.0, -0.2)
    place(fx, model_a_car(7, 0.4), 72.5, 1.0, 0.5)
    place(fx, hooves(7, 0.42, 0.25), 78.0, 1.0, -0.4)
    place(fx, lp(tram_bell(), 2500), 81.0, 0.5, 0.4)
    place(fx, footsteps(13, 4, 0.14), 83.5, 1.0, 0.0)
    place(fx, murmur(13, 0.07, 0.6), 83.5, 1.0, 0)
    # 5 - everyday life
    place(fx, murmur(26, 0.13, 1.2), 95.0, 1.0, 0)
    place(fx, shutter(3.0, 0.5), 96.2, 1.0, -0.3)
    place(fx, murmur(8, 0.22, 2.2), 100.5, 1.0, 0)
    place(fx, footsteps(8, 10, 0.2), 100.5, 1.0, 0.2)
    place(fx, factory_whistle(3.4, 0.3), 107.4, 1.0, 0.4)
    place(fx, footsteps(8, 16, 0.25), 106.6, 1.0, 0)
    place(fx, cups(8, 10, 0.12), 113.2, 1.0, -0.2)
    place(fx, murmur(8, 0.16, 1.4), 113.2, 1.0, 0)
    place(fx, tram_pass(8, 0.35), 113.0, 1.0, 0.4)
    # 6 - transformation
    place(fx, hammering(11, 0.28), 120.0, 1.0, -0.3)
    place(fx, lp(murmur(11, 0.08, 1.0), 1500), 120.0, 1.0, 0)
    place(fx, wind(21, 0.14), 129.5, 1.0, 0)
    place(fx, lp(factory_whistle(3.0, 0.18), 1800), 133.0, 1.0, 0.5)
    place(fx, lp(bell(196, 9, 0.2), 2500), 139.0, 1.0, -0.4)
    fx = fx[:, :N]
    fx = reverb(fx, 1.2, 0.18, 3)
    p = projector(); fx[0] += p; fx[1] += p
    return fx


def load_wav(path):
    w = wave.open(path)
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    sr = w.getframerate()
    return signal.resample_poly(a, SR, sr)


def build_narration(d):
    meta = json.load(open(f'{d}/narration.json'))
    nar = np.zeros(N)
    env = np.zeros(N)
    for i, m in enumerate(meta):
        a = load_wav(f'{d}/n{i + 1}.wav')
        a = bp(a, 120, 7000)
        a = np.tanh(a * 2.2) / 2.2   # gentle compression
        s = int(m['start'] * SR)
        e = min(N, s + len(a))
        nar[s:e] += a[: e - s]
        env[max(0, s - SR // 2): min(N, e + SR)] = 1
    env = lp(env, 1.5)
    nar = reverb(nar, 0.9, 0.12, 11)
    return nar, np.clip(env, 0, 1)


def norm_rms(x, db):
    r = np.sqrt(np.mean(x ** 2)) + 1e-12
    return x * (10 ** (db / 20) / r)


if __name__ == '__main__':
    ndir, out = sys.argv[1], sys.argv[2]
    nar, duck = build_narration(ndir)
    mus = compose()
    fx = build_sfx()
    mus = norm_rms(mus, -21)
    fx = norm_rms(fx, -25)
    nar = norm_rms(nar, -17)
    mus_gain = 1.0 - 0.6 * duck
    fx_gain = 1.0 - 0.35 * duck
    mix = mus * mus_gain + fx * fx_gain + np.stack([nar, nar])
    t = np.arange(N) / SR
    fade = np.clip(np.minimum(t / 1.5, (DUR - t) / 3.5), 0, 1)
    mix *= fade
    peak = np.abs(mix).max()
    mix = mix / peak * 0.89
    w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype(np.int16).tobytes()); w.close()
    print('ok', out, 'peak', round(peak, 3))
