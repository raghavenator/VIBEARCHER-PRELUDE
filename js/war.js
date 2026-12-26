'use strict';
// War mode: the camp, skirmish setup and battle controls. The fighting itself lives in game.js.
(() => {
  const { $, show, play, tip, tiles, result, fmt, clock, slot } = VA.ui, { save, persist, audio, art, game, G, TROOPS, KINGDOMS } = VA;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), W = () => save.war;
  let tab = 'army', ask = null; // ask: the troop whose sale is waiting for a yes

  // ---- Shared unit card with a stepper ----
  const unit = (id, icon, name, note, n, less, more, price = '') => `<div class="unit" data-id="${id}"><img src="${icon}" alt=""><div><strong>${name}</strong>${note ? `<small>${note}</small>` : ''}${price}</div><div class="step"><button data-d="-1" aria-label="Fewer ${name}" ${less ? '' : 'disabled'}>−</button><b>${n}</b><button data-d="1" aria-label="More ${name}" ${more ? '' : 'disabled'}>+</button></div></div>`;
  const coin = (v, ok) => `<span class="price ${ok ? '' : 'short'}"><i></i>${fmt(v)}</span>`;
  // Hold a stepper to keep going
  function stepper(box, fn) {
    let t, held; const stop = () => { clearTimeout(t); held = null; };
    const go = (wait) => { if (!held || !fn(held.id, held.d)) return stop(); t = setTimeout(() => go(70), wait); };
    box.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-d]'); if (!b || b.disabled || e.button > 0) return; held = { id: b.closest('.unit').dataset.id, d: +b.dataset.d, side: b.closest('.unit').parentNode.id }; go(380); });
    for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, stop);
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b && e.detail === 0) fn(b.closest('.unit').dataset.id, +b.dataset.d); }); // keyboard
  }

  // ---- Conquest: war camp ----
  function foesNow() { const w = W(); if (w.foesFor !== w.battle || !w.foes) { w.foes = VA.warFoes(w.battle); w.foesFor = w.battle; persist(); } return w.foes; }
  const upCost = (k) => { const u = VA.WAR_UPS[k]; return Math.round(u.base * Math.pow(u.grow, W().up[k] || 0) / 5) * 5; };
  function drawCamp() {
    const w = W(), i = VA.warInfo(w.battle), foes = foesNow(), k = KINGDOMS[i.kingdom], cap = VA.warCap(), n = sum(w.army), top = $('campGoods').scrollTop;
    $('campGold').textContent = fmt(w.gold); $('campCrest').src = art.icon('crest', i.kingdom); $('campNext').textContent = `Battle ${w.battle}: ${i.name}`; $('campTrait').textContent = `${k.name}. ${i.siege ? 'Beat their warlord and break the keep.' : k.trait}`;
    $('campFoes').innerHTML = Object.keys(foes).sort((a, b) => VA.FOES[b].w - VA.FOES[a].w).slice(0, 7).map((t) => `<span title="${VA.FOE_NAMES[i.kingdom][t]}"><img src="${art.icon('foe', i.kingdom + ':' + t)}" alt="${VA.FOE_NAMES[i.kingdom][t]}"><b>${foes[t]}</b></span>`).join('');
    $('road').innerHTML = VA.KINGDOM_ORDER.map((id, a) => `<div class="${w.battle > a * 3 + 3 ? 'won' : i.kingdom === id && w.battle <= VA.WAR_LAST ? 'now' : ''}"><img src="${art.icon('crest', id)}" alt="${KINGDOMS[id].name}"><p>${[1, 2, 3].map((b) => `<i class="${w.battle > a * 3 + b ? 'f' : w.battle === a * 3 + b ? 'n' : ''}"></i>`).join('')}</p></div>`).join('');
    $('campTabs').innerHTML = [['army', `Army ${n}/${cap}`], ['up', 'Upgrades']].map(([id, l]) => `<button data-t="${id}" class="${id === tab ? 'on' : ''}">${l}</button>`).join('');
    $('campGoods').innerHTML = tab === 'army'
      ? VA.TROOP_ORDER.map((id) => { const t = TROOPS[id], c = w.army[id] || 0, nw = w.fresh[id] || 0, half = Math.floor(t.price / 2); if (ask === id) return `<div class="unit sell" data-id="${id}"><img src="${art.icon('troop', id)}" alt=""><div role="alert"><strong>Sell a ${t.name} for ${half}?</strong><small>A new one costs ${t.price}, so you'd be ${t.price - half} gold down.</small></div><div class="step"><button data-a="no">Keep</button><button data-a="yes">Sell</button></div></div>`; return unit(id, art.icon('troop', id), t.name, t.best, c, c > 0 && n > 1, n < cap && w.gold >= t.price, coin(t.price, w.gold >= t.price) + (nw ? `<small class="new">${nw} new, full refund</small>` : '')); }).join('')
      : Object.entries(VA.WAR_UPS).map(([id, u]) => { const l = w.up[id] || 0, mx = l >= u.max, p = upCost(id); return `<button class="good ${mx ? 'own' : p > w.gold ? 'no' : ''}" data-id="${id}"><img src="${art.icon('up', { arms: 'might', armour: 'walls', command: 'garrison', medics: 'mason', supply: 'bounty' }[id])}" alt=""><strong><span class="price">${mx ? 'Maxed' : `<i></i>${fmt(p)}`}</span>${u.name}</strong><p>${u.desc}</p><div class="pips">${Array.from({ length: u.max }, (_, q) => `<i class="${q < l ? 'f' : ''}"></i>`).join('')}</div></button>`; }).join('');
    $('campGoods').scrollTop = top; $('campGo').textContent = 'March to battle'; $('campGo').disabled = n < 1;
  }
  stepper($('campGoods'), (id, d) => {
    const w = W(), p = TROOPS[id].price, n = sum(w.army);
    if (d > 0) { if (n >= VA.warCap() || w.gold < p) return false; w.gold -= p; ask = null; w.army[id] = (w.army[id] || 0) + 1; w.fresh[id] = (w.fresh[id] || 0) + 1; audio.play('buy'); }
    else { if (!w.army[id] || n <= 1) return false; audio.play('click'); if (!w.fresh[id]) { ask = id; drawCamp(); return false; } ask = null; w.fresh[id]--; w.army[id]--; w.gold += p; } // new recruits refund in full, veterans need a yes
    persist(); drawCamp(); return true;
  });
  $('campGoods').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const w = W(), id = ask; ask = null; if (b.dataset.a === 'yes' && id && w.army[id] > 0 && sum(w.army) > 1) { w.army[id]--; w.gold += Math.floor(TROOPS[id].price / 2); persist(); } audio.play('click'); drawCamp(); });
  $('campGoods').addEventListener('click', (e) => { const el = e.target.closest('.good'); if (!el) return; const w = W(), id = el.dataset.id, p = upCost(id); if ((w.up[id] || 0) >= VA.WAR_UPS[id].max || w.gold < p) return; w.gold -= p; w.up[id] = (w.up[id] || 0) + 1; audio.play('buy'); persist(); drawCamp(); });
  $('campTabs').onclick = (e) => { const t = e.target.dataset.t; if (t) { tab = t; ask = null; audio.play('click'); $('campGoods').scrollTop = 0; drawCamp(); } };
  function toCamp(title, text) { ask = null; $('campTitle').textContent = title || 'War camp'; $('campSum').textContent = text || 'Recruit, upgrade, then march.'; if (G.mode !== 'demo') game.startDemo(); show('camp'); }
  function march() { const w = W(), i = VA.warInfo(w.battle); play(() => game.startWar({ free: false, n: w.battle, kingdom: i.kingdom, mine: { ...w.army }, foes: { ...foesNow() }, siege: i.siege, formation: w.formation })); }

  // Work out who comes home and what was earned. how: 'win', 'lose' or 'retreat'
  function settle(how) {
    const g = G.war, w = W(), n = g.n; w.fresh = {}; const share = .4 + .1 * (w.up.medics || 0); let lost = 0, back = 0; // after a battle everyone is a veteran
    for (const id in g.lost) { const l = g.lost[id], b = Math.round(l * share); lost += l; back += b; w.army[id] = Math.max(0, (w.army[id] || 0) - l + b); }
    const gold = how === 'retreat' ? 0 : VA.warLoot(n, how === 'win'); w.gold += gold; save.stats.gold += gold;
    let fresh = 0; while (sum(w.army) < 6) { w.army.footman = (w.army.footman || 0) + 1; fresh++; } // never leave the player without an army
    if (how === 'win') { save.stats.battlesWon++; w.battle = n + 1; } else save.stats.battlesLost++;
    const t = [[fmt(G.run.kills), 'enemies beaten'], [fmt(lost), 'soldiers fallen'], [fmt(back), 'of them recovered'], [fmt(gold), 'gold earned'], [fmt(sum(w.army)), 'in your army'], [clock(g.t), 'battle time']], i = VA.warInfo(n), first = how === 'win' && n === VA.WAR_LAST && !w.won; if (first) w.won = true; persist();
    const extra = fresh ? ` ${fresh} volunteer${fresh > 1 ? 's' : ''} joined you.` : '', camp = () => toCamp();
    if (first) result('All five kingdoms are yours', 'The war is won. Their heirs will be back, so you can fight on for as long as you like.', 'To the war camp', camp, t);
    else if (how === 'win') result(i.siege ? `${KINGDOMS[i.kingdom].name} defeated` : 'Victory', i.siege ? 'Their keep has fallen. On to the next kingdom.' : 'The field is yours.', 'To the war camp', camp, t);
    else result(how === 'lose' ? 'Defeat' : 'You pulled back', (how === 'lose' ? 'Regroup, recruit and try a different formation.' : 'Your survivors made it home.') + extra, 'To the war camp', camp, t);
  }

  // ---- Skirmish: build both armies ----
  const MAXES = { mine: 120, foes: 200 };
  const PRESETS = {
    even:   ['Even fight', { footman: 15, guard: 6, ranger: 10, cleric: 2, knight: 5, champion: 2 }, { grunt: 13, runner: 4, shield: 7, archer: 9, rider: 6, brute: 8, shaman: 2 }],
    horde:  ["You're outnumbered", { footman: 9, guard: 8, ranger: 11, cleric: 3, knight: 3, champion: 2 }, { grunt: 90, runner: 50, shield: 10, archer: 15 }],
    swarm:  ["They're outnumbered", { footman: 70, guard: 10, ranger: 25, knight: 5 }, { shield: 10, archer: 10, shaman: 4, rider: 8, brute: 12, boss: 1 }],
    giants: ['Clash of giants', { champion: 14, cleric: 4 }, { brute: 14, shaman: 3, boss: 1 }],
    cav:    ['Cavalry charge', { knight: 30 }, { rider: 41, flyer: 6 }],
  };
  const FOE_IDS = ['grunt', 'runner', 'shield', 'archer', 'shaman', 'rider', 'flyer', 'brute', 'siege', 'boss'];
  function drawSkirm() {
    const s = save.skirmish, m = sum(s.mine), f = sum(s.foes), tops = [$('skMine').scrollTop, $('skFoes').scrollTop];
    $('skPresets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button data-k="${k}">${p[0]}<small>${sum(p[1])} v ${sum(p[2])}</small></button>`).join('');
    $('skKingdom').innerHTML = VA.KINGDOM_ORDER.map((k) => `<button data-k="${k}" class="${s.kingdom === k ? 'on' : ''}" aria-label="${KINGDOMS[k].name}" title="${KINGDOMS[k].name}"><img src="${art.icon('crest', k)}" alt=""></button>`).join('');
    $('skMineN').textContent = `${m} of ${MAXES.mine}`; $('skFoesN').textContent = `${f} of ${MAXES.foes}`; $('skFoeName').textContent = KINGDOMS[s.kingdom].name;
    $('skMine').innerHTML = VA.TROOP_ORDER.map((id) => unit(id, art.icon('troop', id), TROOPS[id].name, TROOPS[id].tag, s.mine[id] || 0, s.mine[id] > 0, m < MAXES.mine)).join('');
    $('skFoes').innerHTML = FOE_IDS.map((id) => unit(id, art.icon('foe', s.kingdom + ':' + id), VA.FOE_NAMES[s.kingdom][id], id === 'boss' ? 'Warlord' : '', s.foes[id] || 0, s.foes[id] > 0, f < MAXES.foes && !(id === 'boss' && s.foes.boss >= 5))).join('');
    $('skMine').scrollTop = tops[0]; $('skFoes').scrollTop = tops[1]; $('skGo').disabled = !m || !f;
  }
  for (const side of ['mine', 'foes']) stepper($(side === 'mine' ? 'skMine' : 'skFoes'), (id, d) => { const o = save.skirmish[side], n = (o[id] || 0) + d; if (n < 0 || (d > 0 && sum(o) >= MAXES[side]) || (id === 'boss' && n > 5)) return false; o[id] = n; audio.play('click'); persist(); drawSkirm(); return true; });
  $('skPresets').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const p = PRESETS[b.dataset.k]; save.skirmish.mine = { ...p[1] }; save.skirmish.foes = { ...p[2] }; audio.play('click'); persist(); drawSkirm(); };
  $('skKingdom').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { save.skirmish.kingdom = b.dataset.k; audio.play('click'); persist(); drawSkirm(); } };
  function skirmish() { const s = save.skirmish; play(() => game.startWar({ free: true, n: 1, kingdom: s.kingdom, mine: { ...s.mine }, foes: { ...s.foes }, siege: false, formation: s.formation })); }
  function skirmishOver(win) {
    const g = G.war, t = [[fmt(G.run.kills), 'enemies beaten'], [fmt(sum(g.lost)), 'soldiers fallen'], [fmt(G.allies.length), 'still standing'], [clock(g.t), 'battle time']]; persist();
    result(win === null ? 'Battle over' : win ? 'Victory' : 'Defeat', win === null ? 'You called it off.' : win ? 'The field is yours.' : 'They hold the field. This time.', 'Change armies', () => { game.startDemo(); show('skirm'); }, t);
  }
  game.on.warEnd = (win) => { audio.play(win ? 'win' : 'lose'); if (G.war.free) skirmishOver(win); else settle(win ? 'win' : 'lose'); };

  // ---- Battle controls ----
  const ORDERS = { advance: ['Advance', 'M4 12h14M12 5l7 7-7 7'], hold: ['Hold', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'], back: ['Fall back', 'M20 12H6M12 5l-7 7 7 7'] };
  function build() {
    $('orders').innerHTML = Object.entries(VA.GROUPS).map(([g, d], i) => `<div class="squad" data-g="${g}"><div class="who"><img src="${art.icon('troop', d.icon)}" alt=""><b></b><span>${d.name}</span><kbd>${i + 1}</kbd></div><div class="cmds">${Object.entries(ORDERS).map(([o, [n, p]]) => `<button data-o="${o}" aria-label="${d.name}: ${n}" title="${n}"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></button>`).join('')}</div></div>`).join('');
    $('forms').innerHTML = Object.entries(VA.FORMATIONS).map(([k, f]) => `<button data-k="${k}">${f.name}</button>`).join(''); speed(1); sync();
  }
  function sync() {
    if (!G.war) return; const ready = G.war.phase === 'ready'; document.body.classList.toggle('muster', ready);
    for (const s of $('orders').children) for (const b of s.querySelectorAll('[data-o]')) b.classList.toggle('on', G.orders[s.dataset.g] === b.dataset.o);
    for (const b of $('forms').children) b.classList.toggle('on', b.dataset.k === G.war.formation); $('formNote').textContent = VA.FORMATIONS[G.war.formation].desc;
  }
  function command(g, o) { game.command(g, o); audio.play(o === 'advance' ? 'horn' : 'click'); sync(); }
  function cycle(i) { const g = Object.keys(VA.GROUPS)[i], l = Object.keys(ORDERS); if (g) command(g, l[(l.indexOf(G.orders[g]) + 1) % 3]); }
  function speed(v) { G.speed = v; $('speedBtn').textContent = `${v}×`; }
  function fight() { if (G.war.phase !== 'ready') return; game.begin(); sync(); tip('Give each group its own orders: advance, hold or fall back.'); }
  $('orders').onclick = (e) => { const b = e.target.closest('[data-o]'); if (b) { command(b.closest('.squad').dataset.g, b.dataset.o); b.blur(); } };
  $('forms').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; game.form(b.dataset.k); (G.war.free ? save.skirmish : W()).formation = b.dataset.k; persist(); audio.play('click'); sync(); };
  $('fightBtn').onclick = (e) => { e.currentTarget.blur(); fight(); }; $('speedBtn').onclick = (e) => { speed(G.speed % 3 + 1); e.currentTarget.blur(); };

  let seen = {};
  function hud(set, fill) {
    const g = G.war, n = G.allies.length, e = G.enemies.length, c = { inf: 0, rng: 0, cav: 0 }; for (const a of G.allies) c[VA.groupOf(a.id)]++;
    fill('hpFill', game.sumHp(G.allies) / g.startHp); set('hpText', `${n} soldier${n === 1 ? '' : 's'}`); set('waveName', `${KINGDOMS[g.kingdom].name}: ${e}`); fill('waveFill', game.sumHp(G.enemies) / g.foeHp);
    set('kills', fmt(G.run.kills)); set('lost', fmt(sum(g.lost)));
    for (const s of $('orders').children) { const v = c[s.dataset.g]; if (seen[s.dataset.g] !== v || s._v !== v) { seen[s.dataset.g] = s._v = v; s.querySelector('b').textContent = v; s.classList.toggle('none', !v); } }
  }
  function key(k) {
    if (k === ' ' || k === 'enter') fight(); else if (k >= '1' && k <= '3') cycle(k - 1); else if (k === 'v') speed(G.speed % 3 + 1);
    else if (k === 'r') { const o = Object.values(G.orders).every((q) => q === 'advance') ? 'hold' : 'advance'; for (const g in VA.GROUPS) game.command(g, o); audio.play(o === 'advance' ? 'horn' : 'click'); sync(); }
    else return false; return true;
  }
  function quit() { const g = G.war; G.running = false; if (g.free) return skirmishOver(null); if (g.phase === 'ready') return toCamp(); settle('retreat'); }

  $('goWar').onclick = () => show('warpick'); $('goConquest').onclick = () => toCamp(); $('goSkirm').onclick = () => show('skirm');
  $('campQuit').onclick = () => show('warpick'); $('campGo').onclick = march; $('skGo').onclick = skirmish;
  function drawPick() { const w = W(); $('warIcon1').src = art.icon('troop', 'champion'); $('warIcon2').src = art.icon('troop', 'knight'); $('conqNote').textContent = w.battle > 1 ? `Continue at battle ${w.battle} with ${sum(w.army)} soldiers.` : 'Start small, recruit and conquer five kingdoms.'; }
  VA.war = { build, hud, key, quit, drawCamp, drawSkirm, drawPick };
})();
