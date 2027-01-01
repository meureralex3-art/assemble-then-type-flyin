// Veículos, loja, moedas e o que está equipado. Fica salvo no navegador.
const KINDS = [
  { name: 'Carro', top: 1, acc: 1, grip: 1, w: .14, len: 640, mass: 1, cam: [6.4, 2.35, 1.05], shot: 1, gap: 950, pitch: 1, lean: .045 },
  { name: 'Moto', top: 1.05, acc: 1.25, grip: 1.05, w: .06, len: 340, mass: .9, cam: [5.2, 2.15, 1.1], shot: .66, gap: 760, pitch: 1.55, lean: .62 },
  { name: 'Caminhão', top: .86, acc: .74, grip: .93, w: .18, len: 980, mass: 1.8, cam: [10.6, 4, 1.9], shot: 2.05, gap: 1350, pitch: .58, lean: .03 },
];
// Cada categoria: um item por vez (one) ou vários ligados (acc). Preço 0 = já vem com o veículo.
const SHOP = {
  color: { name: 'Cores', items: [['red', 'Vermelho', 0, '#e8322f'], ['yellow', 'Amarelo', 0, '#f5a800'], ['teal', 'Turquesa', 0, '#0fa3a0'], ['white', 'Branco', 0, '#f2f0ea'], ['blue', 'Azul', 80, '#1d4fd8'], ['green', 'Verde', 80, '#2f9e3f'], ['orange', 'Laranja', 120, '#ff6a13'], ['pink', 'Rosa', 120, '#ff3f92'], ['purple', 'Roxo', 160, '#6b2bd6'], ['black', 'Preto', 200, '#101014'], ['silver', 'Prata', 250, '#a9b0ba'], ['gold', 'Dourado', 400, '#d99a1c']].map(([id, name, price, hex]) => ({ id, name, price, hex })) },
  tire: { name: 'Pneus', items: [{ id: 'std', name: 'De rua', price: 0, text: 'Padrão' }, { id: 'slick', name: 'Lisos', price: 180, text: 'Mais curva no asfalto' }, { id: 'mud', name: 'De barro', price: 180, text: 'Mais curva na terra' }, { id: 'sport', name: 'Aro dourado', price: 450, text: 'Mais curva e arranque' }] },
  engine: { name: 'Motor', items: [{ id: 'e0', name: 'Original', price: 0, text: 'Padrão' }, { id: 'e1', name: 'Estágio 1', price: 200, text: '+1,5% de velocidade' }, { id: 'e2', name: 'Estágio 2', price: 450, text: '+3% de velocidade' }, { id: 'e3', name: 'Estágio 3', price: 900, text: '+4,5% de velocidade' }] },
  acc: { name: 'Acessórios', many: true, items: [{ id: 'stripe', name: 'Faixas', price: 60, text: 'Só visual' }, { id: 'wing', name: 'Aerofólio', price: 150, text: 'Mais curva' }, { id: 'pipe', name: 'Escapamento', price: 180, text: 'Mais arranque' }, { id: 'neon', name: 'Néon no chão', price: 250, text: 'Só visual' }, { id: 'turbo', name: 'Nitro extra', price: 320, text: 'Nitro dura 30% mais' }] },
};
const PRIZE = [100, 70, 50, 35, 25, 20, 15, 10], PRIZEX = [1, 1.25, 1.5];
const START = () => ({ color: 'red', tire: 'std', engine: 'e0', acc: [] });
const Garage = {
  coins: 0, own: {}, eq: [START(), START(), START()], tab: 'color', trial: null,
  load() {
    const s = store.get('garage', null); if (!s) return; this.coins = Math.max(0, s.coins | 0); this.own = s.own || {};
    this.eq = KINDS.map((_, k) => { const e = { ...START(), ...(s.eq?.[k] || {}) }; for (const c of ['color', 'tire', 'engine']) if (!this.item(c, e[c]) || !this.has(c, e[c], k)) e[c] = START()[c]; e.acc = (e.acc || []).filter(a => this.item('acc', a) && this.has('acc', a, k)); return e; });
  },
  save() { store.set('garage', { coins: this.coins, own: this.own, eq: this.eq }); },
  item: (c, id) => SHOP[c].items.find(i => i.id === id),
  // cores valem para os três veículos; peças, só para aquele em que foram compradas
  key: (c, id, k) => c === 'color' ? 'color-' + id : `${k}-${c}-${id}`,
  has(c, id, k = cfg.kind) { return !this.item(c, id).price || !!this.own[this.key(c, id, k)]; },
  add(n) { this.coins += n; this.dirty = true; }, // gravar custa caro: fica para a pausa, a chegada ou a saída
  flush() { if (this.dirty) { this.dirty = false; this.save(); } },
  gear() { const e = this.eq[cfg.kind], t = this.trial, g = { ...e, acc: [...e.acc] }; if (t) { if (t.c === 'acc') g.acc.push(t.id); else g[t.c] = t.id; } return g; },
  spec() {
    const K = KINDS[cfg.kind], g = this.gear(), on = a => g.acc.includes(a), lv = +g.engine[1], dirt = !!track?.dirt;
    const tire = { std: 1, slick: dirt ? .97 : 1.07, mud: dirt ? 1.1 : .98, sport: 1.06 }[g.tire];
    return { ...K, gear: g, color: this.item('color', g.color).hex, top: K.top * (1 + lv * .015), acc: K.acc * (1 + lv * .05) * (on('pipe') ? 1.08 : 1) * (g.tire === 'sport' ? 1.05 : 1), grip: K.grip * tire * (on('wing') ? 1.04 : 1), tank: on('turbo') ? 1.3 : 1, off: g.tire === 'mud' ? .5 : 1 };
  },
  pick(c, id) { // toca no item: equipa se já é seu, senão mostra como fica
    const e = this.eq[cfg.kind];
    if (!this.has(c, id)) this.trial = this.trial?.id === id && this.trial.c === c ? null : { c, id };
    else { this.trial = null; if (c === 'acc') e.acc = e.acc.includes(id) ? e.acc.filter(a => a !== id) : [...e.acc, id]; else e[c] = id; this.save(); }
    this.show();
  },
  buy() {
    const t = this.trial; if (!t) return; const it = this.item(t.c, t.id); if (this.coins < it.price) return;
    this.coins -= it.price; this.own[this.key(t.c, t.id, cfg.kind)] = 1; const e = this.eq[cfg.kind]; if (t.c === 'acc') e.acc.push(t.id); else e[t.c] = t.id;
    this.trial = null; this.save(); this.show();
  },
  show() {
    P.car = this.spec(); const at = document.activeElement?.id, g = this.gear(), S = P.car, t = this.trial, it = t && this.item(t.c, t.id), cat = SHOP[this.tab];
    const bar = (n, v) => `<i>${n}<u style="transform:scaleX(${clamp(v, .04, 1)})"></u></i>`;
    $('stats').innerHTML = bar('Velocidade', (S.top - .78) * 2.9) + bar('Arranque', (S.acc - .5) * .87) + bar('Curva', (S.grip - .78) * 2);
    $('cats').innerHTML = Object.entries(SHOP).map(([k, c]) => `<button id="cat-${k}" aria-pressed="${k === this.tab}">${c.name}</button>`).join('');
    $('items').className = this.tab === 'color' ? 'dots' : '';
    $('items').innerHTML = cat.items.map(i => { const own = this.has(this.tab, i.id), on = cat.many ? g.acc.includes(i.id) : g[this.tab] === i.id, tag = own ? (on ? 'Em uso' : 'Seu') : `<b class="c">${i.price}</b>`; return `<button id="it-${i.id}" aria-pressed="${on}" aria-label="${i.name}, ${own ? 'seu' : i.price + ' moedas'}">${i.hex ? `<em style="background:${i.hex}"></em><small>${own ? i.name : tag}</small>` : `<strong>${i.name}</strong><small>${i.text}</small><small>${tag}</small>`}</button>`; }).join('');
    $('buy').hidden = !t; if (t) { const miss = it.price - this.coins; $('buy').disabled = miss > 0; $('buy').innerHTML = miss > 0 ? `${it.name}: faltam ${miss} moedas` : `Comprar ${it.name} por <b class="c">${it.price}</b>`; }
    document.querySelectorAll('.bal').forEach(b => b.textContent = this.coins); document.querySelectorAll('#kind button').forEach((b, i) => b.setAttribute('aria-checked', i === cfg.kind));
    if (at && /^(it|cat)-/.test(at)) $(at)?.focus({ preventScroll: true });
  },
  wire() {
    $('kind').innerHTML = KINDS.map((k, i) => `<button role="radio" id="kind${i}">${k.name}</button>`).join('');
    [...$('kind').children].forEach((b, i) => b.onclick = () => { if (i === cfg.kind) return; cfg.kind = i; this.trial = null; store.set('cfg', cfg); World.cars(i); reset('menu'); this.show(); });
    $('cats').onclick = e => { const b = e.target.closest('button'); if (b) { this.tab = b.id.slice(4); this.trial = null; this.show(); } };
    $('items').onclick = e => { const b = e.target.closest('button'); if (b) this.pick(this.tab, b.id.slice(3)); };
    $('buy').onclick = () => { this.buy(); Sound.tone(880, .2, 'triangle', .4, 1320); };
  },
};
