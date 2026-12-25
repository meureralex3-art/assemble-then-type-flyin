"""Corta 'Jascon quatro' da narração e gera timeline.json. Uso: tempos.py <voz48k.wav> <saida.wav>"""
import sys,json,os,re,wave
import numpy as np
SR=48000; H=os.path.dirname(os.path.abspath(__file__))
w=wave.open(sys.argv[1]); x=np.frombuffer(w.readframes(-1),'<i2').astype(float)/32768
# 'a sala' -> 'o banheiro' (palavras da própria narração); a pausa seguinte absorve a diferença de duração
def zc(t):
    i=int(t*SR); k=np.arange(i-300,i+300); z=k[np.where(np.diff(np.sign(x[k]))>0)[0]]; return int(z[np.argmin(abs(z-i))])
def troca(a,b,c,d,g=1.0,p=42.62):
    global x
    a,b,c,d=map(zc,(a,b,c,d)); xf=int(.010*SR); r=np.linspace(0,1,xf); seg=x[c:d].copy()
    rm=lambda v: np.sqrt((v**2).mean()); seg*=g*rm(x[a:b])/rm(seg)
    m=np.concatenate([x[:a-xf],x[a-xf:a]*(1-r)+seg[:xf]*r,seg[xf:-xf],seg[-xf:]*(1-r)+x[b:b+xf]*r,x[b+xf:]])
    dl=len(m)-len(x); q=int(p*SR)+dl; print('diferenca',dl/SR)
    x=np.concatenate([m[:q-dl],m[q:]]) if dl>0 else np.concatenate([m[:q],np.zeros(-dl),m[q:]])
A=dict(v.split('=') for v in sys.argv[3:]); troca(float(A.get('a',41.07)),float(A.get('b',41.44)),float(A.get('c',29.80)),float(A.get('d',30.28)))
CUT=[(22.83,23.735),(34.02,34.845)]; XF=int(.012*SR)
def snap(t):
    i=int(t*SR); k=np.arange(i-240,i+240); z=k[np.where(np.diff(np.sign(x[k]))>0)[0]]; return int(z[np.argmin(abs(z-i))]) if len(z) else i
out=x[:0]; p=0
C=[(snap(a),snap(b)) for a,b in CUT]
out=x[:C[0][0]]
for n,(a,b) in enumerate(C):
    nx=x[b:(C[n+1][0] if n+1<len(C) else len(x))]; r=np.linspace(0,1,XF); out=np.concatenate([out[:-XF],out[-XF:]*(1-r)+nx[:XF]*r,nx[XF:]])
def mp(t):
    d=0
    for a,b in C:
        if t*SR>=b-10: d+=(b-a+XF)/SR
    return t-d
P=[('mao',0,3.995,'Um mergulhador procurava corpos dentro de um navio afundado.'),('mao',4.66,6.74,'Ele viu uma mão na água e segurou.'),('mao',7.23,8.26,'E a mão se mexeu.'),
('nome',8.85,10.04,'Era Harrison Okene,'),('nome',10.25,11.36,'o cozinheiro do navio.'),('fundo',11.685,15.01,'Ele estava no fundo do mar havia cerca de 60 horas.'),('vivo',15.33,16.43,'E estava vivo.'),
('data',17.03,19.23,'26 de maio de 2013.'),('mapa',19.76,22.0,'A uns 30 quilômetros da costa da Nigéria,'),('reboque',22.18,25.45,'o rebocador ajudava a estabilizar um petroleiro,'),('doze',25.63,27.03,'com 12 pessoas a bordo.'),
('hora',27.42,28.75,'Eram quase 5 da manhã,'),('hora',28.94,31.17,'e Harrison estava no banheiro, só de cueca.'),('vira',31.57,33.71,'De repente, o mar virou o barco.'),('desce',34.845,36.44,'Foi parar de ponta-cabeça,'),('desce',36.63,38.17,'a 30 metros de profundidade.'),
('corrente',38.59,42.60,'No escuro, a água empurrou Harrison até o banheiro de um dos oficiais.'),('bolsa',42.77,46.04,'Ali restava uma bolsa de ar, de 1,20 m de altura.'),('bolsa',46.37,47.565,'Era tudo que ele tinha.'),
('colchao',47.97,50.155,'Ele usou colchões para ficar acima da água.'),('coca',50.52,51.085,'De comida,'),('coca',51.31,51.72,'nada.'),('coca',52.0,53.545,'Só uma garrafa de Coca-Cola.'),
('ar',54.845,56.587,'E, a cada respiração,'),('ar',56.77,57.94,'o ar ficava pior.'),('luz',58.38,60.19,'Até que uma luz atravessou a água.'),('luz',60.54,61.76,'Eram os mergulhadores.'),('passa',62.03,63.29,'O primeiro passou direto.'),('toque',63.63,65.56,'O segundo encontrou a mão dele.'),
('subir',65.99,68.12,'Mas Harrison não podia simplesmente subir.'),('subir',68.40,72.65,'Depois de tanto tempo naquela pressão, ir direto para a superfície poderia matá-lo.'),('camara',73.04,76.04,'Foram dois dias e meio numa câmara de descompressão.'),
('so',76.41,79.11,'Das 12 pessoas a bordo, só ele sobreviveu.'),('volta',79.56,82.77,'E, anos depois, Harrison voltou para o fundo do mar.'),('volta',83.07,85.42,'Dessa vez, como mergulhador profissional.')]
W8={'60':8,'2013.':17,'30':6,'1,20':16,'12':5,'26':10,'m':1,'5':5}
L=[]
for k,a,b,t in P:
    a,b=mp(a),mp(b); ws=t.split(); q=[W8.get(z,len(z))+1.2 for z in ws]; ac=0; W=[]
    for z,g in zip(ws,q): W.append([z,round(a+ac/sum(q)*(b-a),3)]); ac+=g
    L.append(dict(id=k,t0=round(a,3),t1=round(b,3),words=W))
tot=len(out)/SR+2.2
for i,l in enumerate(L): l['start']=0 if i==0 else L[i-1]['end']; l['end']=round((l['t1']+L[i+1]['t0'])/2+.06 if i+1<len(L) else tot,3)
json.dump(L,open(H+'/timeline.json','w'),ensure_ascii=False)
with wave.open(sys.argv[2],'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
print('duracao',tot,C); S={}
for l in L: S.setdefault(l['id'],[l['start'],0])[1]=l['end']
print(' '.join(f'{k}:{b-a:.1f}' for k,(a,b) in S.items()))
