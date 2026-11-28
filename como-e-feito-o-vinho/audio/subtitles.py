"""Legendas (SRT + ASS com palavras-chave em amarelo) a partir da narração.
Uso: python3 subtitles.py <pasta com n1..n7.wav> <saida_prefixo>
Frases separadas por pontuação são alinhadas às pausas detectadas na voz; dentro de cada frase, o tempo é proporcional ao número de letras."""
import sys, json, re, wave
import numpy as np

d, out = sys.argv[1], sys.argv[2]
here = __file__.rsplit('/', 1)[0]
meta = json.load(open(f'{here}/narration.json'))
STARTS = [1.5, 14.0, 33.0, 51.0, 74.5, 97.5, 117.5]
KEY = ['vinhos', 'vinho', 'uvas', 'uva', 'vinhedos', 'videiras', 'maturação', 'colhidos', 'selecionados', 'vinícola',
       'esmagadas', 'mosto', 'fermentação', 'leveduras', 'açúcares', 'álcool', 'gás carbônico', 'aroma', 'aromas', 'sabor',
       'personalidade', 'barris de carvalho', 'complexidade', 'clarificação', 'filtragem', 'engarrafado', 'rolha', 'rótulo',
       'natureza', 'tecnologia', 'tradição', 'ciência', 'transformação extraordinária']

def pauses(path):
    w = wave.open(path); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    hop = int(sr * 0.01); e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    quiet = e < max(0.01, 0.06 * e.max())
    segs, i = [], 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if i > 0 and j < len(quiet): segs.append((i * 0.01, j * 0.01))
            i = j
        else: i += 1
    first = np.argmax(~quiet) * 0.01; last = (len(quiet) - np.argmax(~quiet[::-1])) * 0.01
    return segs, first, last

def chunks(phrase, maxc=34):
    # divide a frase no menor número de linhas <= maxc, com tamanhos equilibrados
    words = phrase.split(); n = len(words)
    import itertools, math
    for parts in range(max(1, math.ceil(len(phrase) / maxc)), n + 1):
        best = None
        for cut in itertools.combinations(range(1, n), parts - 1):
            g = [' '.join(words[a:b]) for a, b in zip((0,) + cut, cut + (n,))]
            if max(map(len, g)) <= maxc:
                sc = max(map(len, g)) - min(map(len, g))
                if best is None or sc < best[0]: best = (sc, g)
        if best: return best[1]
    return [phrase]

cues = []
for n, (m, t0) in enumerate(zip(meta, STARTS)):
    segs, first, last = pauses(f'{d}/n{n + 1}.wav')
    phrases = [p.strip() for p in re.findall(r'[^,.?:]+[,.?:]?', m['text']) if p.strip()]
    gaps = sorted(sorted(segs, key=lambda s: s[1] - s[0], reverse=True)[:len(phrases) - 1])
    if len(gaps) != len(phrases) - 1:
        print('aviso: pausas insuficientes em', n + 1)
    bounds = [first] + [x for g in gaps for x in g] + [last]
    spans = [[ph, bounds[2 * k], bounds[2 * k + 1]] for k, ph in enumerate(phrases)]
    merged = []
    for sp in spans:  # frases curtas ("tradição,") juntam-se à vizinha
        if merged and (len(merged[-1][0]) < 16 or len(sp[0]) < 16) and len(merged[-1][0]) + len(sp[0]) < 44:
            merged[-1] = [merged[-1][0] + ' ' + sp[0], merged[-1][1], sp[2]]
        else: merged.append(sp)
    for ph, a, b in merged:
        cs = chunks(ph); tot = sum(len(c) for c in cs); acc = a
        for c in cs:
            dur = (b - a) * len(c) / tot
            cues.append([t0 + acc, t0 + acc + dur, c]); acc += dur
# junta cues muito curtos ao seguinte quando forem da mesma frase seguida
for i in range(len(cues) - 1):
    if cues[i + 1][0] - cues[i][1] < 0.35: cues[i][1] = cues[i + 1][0]
    else: cues[i][1] += 0.25

def ts_srt(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f'{h:02}:{m:02}:{int(s):02},{int(round((s % 1) * 1000)):03}'.replace(',1000', ',999')
def ts_ass(t): return f'{int(t // 3600)}:{int(t % 3600 // 60):02}:{t % 60:05.2f}'
with open(out + '.srt', 'w') as f:
    for i, (a, b, c) in enumerate(cues, 1): f.write(f'{i}\n{ts_srt(a)} --> {ts_srt(b)}\n{c}\n\n')

def highlight(c):
    keys = sorted(KEY, key=len, reverse=True)
    pat = re.compile(r'(?<!\w)(' + '|'.join(re.escape(k) for k in keys) + r')(?!\w)', re.I)
    return pat.sub(lambda mm: r'{\c&H00D2FF&}' + mm.group(1) + r'{\c&HFFFFFF&}', c)

hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Narr,Inter ExtraBold,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,5,3,2,90,90,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open(out + '.ass', 'w') as f:
    f.write(hdr)
    for a, b, c in cues:
        f.write(f'Dialogue: 0,{ts_ass(a)},{ts_ass(b)},Narr,,0,0,0,,{{\\fad(90,90)\\t(0,120,\\fscx104\\fscy104)\\t(120,220,\\fscx100\\fscy100)}}{highlight(c)}\n')
print(len(cues), 'legendas')
