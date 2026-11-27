import json
from tts import say
N = [
 (2.5, "São Paulo, mil novecentos e trinta. Vista do alto, a cidade ainda é baixa: telhados de barro, torres de igrejas e, no horizonte, as chaminés das fábricas. Quase um milhão de pessoas vivem aqui, e esse número não para de crescer."),
 (22.0, "No centro, os bondes elétricos da Light deslizam sobre os trilhos, dividindo as ruas com automóveis, carroças e bicicletas. Há apenas dois anos, a cidade mudou a mão de direção: os veículos agora circulam pela direita. Nenhum homem sai sem chapéu."),
 (47.0, "Este é o coração da cidade. O Viaduto do Chá, ainda de ferro, atravessa o Vale do Anhangabaú, transformado em parque, com jardins e alamedas. Ao fundo, o Theatro Municipal, inaugurado em mil novecentos e onze. E ali perto, o Edifício Martinelli, o prédio mais alto do país."),
 (72.0, "Na Avenida Paulista, no alto do espigão, a paisagem é outra. Aberta em mil oitocentos e noventa e um, ela reúne os palacetes dos barões do café e dos grandes industriais, cercados de jardins. No Belvedere do Trianon, as famílias passeiam e admiram a cidade lá embaixo."),
 (97.0, "A vida começa cedo. Comerciantes abrem as portas, os mercados se enchem, e milhares de operários seguem para as fábricas do Brás e da Mooca. Italianos, espanhóis, portugueses, japoneses, sírios e libaneses dividem a cidade com brasileiros negros e migrantes do interior, que a construíram enfrentando exclusão e preconceito."),
 (123.0, "O café, que fez a riqueza paulista, vive a crise da quebra da Bolsa de Nova York, e mil novecentos e trinta é ano de revolução. Mas a indústria avança, e a cidade se transforma a cada dia. Esta São Paulo de garoa e bondes não existe mais. Foi dela, porém, que nasceu a metrópole de hoje."),
]
out=[]
for i,(t,txt) in enumerate(N):
    d=say(txt,f'n{i+1}.wav')
    out.append({'start':t,'dur':round(d,2),'end':round(t+d,2),'text':txt}); print(i+1,t,round(d,2),round(t+d,2))
json.dump(out,open('narration.json','w'),ensure_ascii=False,indent=1)
