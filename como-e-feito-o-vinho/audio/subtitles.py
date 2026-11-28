"""Legendas (SRT + ASS com palavras-chave em amarelo) a partir da narração.
Uso: python3 subtitles.py <saida_prefixo>
Os tempos de cada frase vêm de narration.json (cada frase foi sintetizada separadamente, então são exatos);
dentro de uma frase, cada trecho de legenda recebe tempo proporcional ao número de sílabas."""
import sys, json, re, wave
import numpy as np

out = sys.argv[1]
here = __file__.rsplit('/', 1)[0]
meta = json.load(open(f'{here}/narration.json'))
STARTS = [1.5, 14.0, 33.0, 51.0, 74.5, 97.5, 117.5]
KEY = ['vinhos', 'vinho', 'uvas', 'uva', 'vinhedos', 'videiras', 'maturação', 'colhidos', 'selecionados', 'vinícola',
       'esmagadas', 'mosto', 'fermentação', 'leveduras', 'açúcares', 'álcool', 'gás carbônico', 'aroma', 'aromas', 'sabor',
       'personalidade', 'barris de carvalho', 'complexidade', 'clarificação', 'filtragem', 'engarrafado', 'rolha', 'rótulo',
       'natureza', 'tecnologia', 'tradição', 'ciência', 'transformação extraordinária']

def chunks(phrase, maxc=26):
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

def syl(c): return max(1, len(re.findall(r'[aeiouáéíóúâêôãõà]+', c, re.I)))

cues = []
for m, t0 in zip(meta, STARTS):
    for ph in m['phrases']:
        cs = chunks(ph['text']); tot = sum(syl(c) for c in cs); acc = ph['start']
        for c in cs:
            dur = (ph['end'] - ph['start']) * syl(c) / tot
            cues.append([t0 + acc, t0 + acc + dur, c]); acc += dur
# cada legenda fica na tela até a próxima começar (se a pausa for curta)
for i in range(len(cues)):
    nxt = cues[i + 1][0] if i + 1 < len(cues) else cues[i][1] + 1
    cues[i][1] = nxt if nxt - cues[i][1] < 0.6 else cues[i][1] + 0.3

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
        f.write(f'Dialogue: 0,{ts_ass(a)},{ts_ass(b)},Narr,,0,0,0,,{{\\fad(40,40)}}{highlight(c)}\n')
print(len(cues), 'legendas')
