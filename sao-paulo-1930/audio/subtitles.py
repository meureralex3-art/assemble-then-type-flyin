"""Build subtitles (SRT, WebVTT, ASS) from the narration, snapping cue boundaries to pauses in the voice.
Usage: python3 subtitles.py <dir with n1..n6.wav + narration.json> <out_prefix>"""
import sys, json, re, wave
import numpy as np

d, out = sys.argv[1], sys.argv[2]
meta = json.load(open(f'{d}/narration.json'))

def chunks(text, maxc=100):
    # one or more cues per sentence, never across sentences; long sentences split at commas
    out = []
    for sent in re.findall(r'[^.:]+[.:]?', text):
        sent = sent.strip()
        if not sent: continue
        if len(sent) <= maxc: out.append(sent); continue
        parts = [p.strip() for p in re.findall(r'[^,;]+[,;]?', sent) if p.strip()]
        # choose the split into 2 (or 3) groups with the most balanced lengths
        best = None
        for i in range(1, len(parts)):
            a, b = ' '.join(parts[:i]), ' '.join(parts[i:])
            if len(a) <= maxc and len(b) <= maxc:
                sc = abs(len(a) - len(b))
                if best is None or sc < best[0]: best = (sc, [a, b])
        if best is None:
            for i in range(1, len(parts)):
                for j in range(i + 1, len(parts)):
                    g = [' '.join(parts[:i]), ' '.join(parts[i:j]), ' '.join(parts[j:])]
                    if max(map(len, g)) <= maxc:
                        sc = max(map(len, g)) - min(map(len, g))
                        if best is None or sc < best[0]: best = (sc, g)
        out += best[1] if best else [sent]
    return out

def pauses(path):
    w = wave.open(path); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    hop = int(sr * 0.01)
    e = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a) - hop, hop)])
    quiet = e < max(0.01, e.max() * 0.04)
    gaps, i = [], 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if (j - i) * 0.01 >= 0.12: gaps.append(((i + j) / 2) * 0.01)
            i = j
        else: i += 1
    # speech start / end
    voiced = np.where(~quiet)[0]
    return gaps, voiced[0] * 0.01, voiced[-1] * 0.01 + 0.01

cues = []
for i, m in enumerate(meta):
    cs = chunks(m['text'])
    gaps, s0, s1 = pauses(f'{d}/n{i + 1}.wav')
    total = sum(len(c) for c in cs)
    acc, bounds = 0, []
    for c in cs[:-1]:
        acc += len(c)
        est = s0 + (s1 - s0) * acc / total
        near = min(gaps, key=lambda g: abs(g - est)) if gaps else est
        bounds.append(near if abs(near - est) < 1.2 else est)
    edges = [s0] + bounds + [s1]
    for k, c in enumerate(cs):
        a, b = m['start'] + edges[k], m['start'] + edges[k + 1]
        cues.append([a, b, c])
YEARS = {'mil novecentos e trinta': '1930', 'mil novecentos e onze': '1911', 'mil oitocentos e noventa e um': '1891'}
for c in cues:
    for k, v in YEARS.items(): c[2] = c[2].replace(k, v)
# small lead-in / hold, no overlaps
for k, c in enumerate(cues):
    c[0] = max(0, c[0] - 0.15)
    c[1] = c[1] + 0.35
    if k + 1 < len(cues): c[1] = min(c[1], cues[k + 1][0] - 0.15 - 0.05)

def wrap(t, n=54):
    if len(t) <= n: return [t]
    words = t.split(); best = None
    for i in range(1, len(words)):
        a, b = ' '.join(words[:i]), ' '.join(words[i:])
        score = max(len(a), len(b))
        if best is None or score < best[0]: best = (score, a, b)
    return [best[1], best[2]]

def ts(x, sep=','):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{int(s):02d}{sep}{int(round((s - int(s)) * 1000)) % 1000:03d}'

with open(out + '.srt', 'w') as f:
    for k, (a, b, t) in enumerate(cues, 1):
        f.write(f'{k}\n{ts(a)} --> {ts(b)}\n' + '\n'.join(wrap(t)) + '\n\n')
with open(out + '.vtt', 'w') as f:
    f.write('WEBVTT\n\n')
    for a, b, t in cues:
        f.write(f'{ts(a, ".")} --> {ts(b, ".")}\n' + '\n'.join(wrap(t)) + '\n\n')
def assts(x):
    return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
with open(out + '.ass', 'w') as f:
    f.write('[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\n\n'
            '[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'
            'Style: Narr,Liberation Serif,50,&H00DDEBF2,&H00DDEBF2,&H00101010,&H80000000,0,0,0,0,100,100,0.5,0,1,2.4,1.2,2,160,160,70,1\n\n'
            '[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n')
    for a, b, t in cues:
        f.write(f'Dialogue: 0,{assts(a)},{assts(b)},Narr,,0,0,0,,{{\\fad(180,220)}}' + '\\N'.join(wrap(t)) + '\n')
print(len(cues), 'cues')
for a, b, t in cues: print(f'{a:6.2f} {b:6.2f} {t}')
