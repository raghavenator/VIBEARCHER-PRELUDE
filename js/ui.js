'use strict';
// Menus, HUD, input and progression.
(() => {
  const $ = (id) => document.getElementById(id), { save, persist, audio, art, game, G, TROOPS, BOWS, ARROWS, ABILITIES, UPGRADES, KINGDOMS } = VA;
  const fmt = (n) => Math.round(n).toLocaleString('en-US'), pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0) + '%';
  const clock = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`);
  let screen = 'menu', back = 'menu', pending = null, tab = 'bows', tipT;

  const isFree = () => G.mode === 'sandbox' || !!(G.war && G.war.free), powers = () => (G.mode === 'war' ? VA.WAR_POWERS : ABILITIES);
  function show(s) {
    screen = s; document.body.dataset.screen = s; hideInfo(); game.setPaused(s !== 'play' && G.mode !== 'demo');
    document.body.classList.toggle('sandbox', isFree()); document.body.classList.toggle('war', G.mode === 'war'); document.body.classList.toggle('reticle', G.mode !== 'war' && !game.isDrag());
    if (s === 'menu') drawMenu(); if (s === 'stats') drawStats(); if (s === 'controls') drawControls(); if (s === 'setup') drawSetup(); if (s === 'shop') drawShop(); if (s === 'warpick') VA.war.drawPick(); if (s === 'camp') VA.war.drawCamp(); if (s === 'skirm') VA.war.drawSkirm();
    if (s === 'pause') $('quit').textContent = G.mode === 'sandbox' ? 'End and see stats' : G.war ? (G.war.free ? 'End battle' : G.war.phase === 'ready' ? 'Back to camp' : 'Retreat to camp') : 'Quit to menu';
  }

  // ---- Logo: carved strokes, with a drawn bow standing in for the B ----
  (() => {
    const g = { V: 'M0 0L20 66L40 0', I: 'M4 0V66', E: 'M36 0H4V66H36M4 33H29', A: 'M0 66L20 0L40 66M8 44H32', R: 'M4 66V0H24L36 16L24 34H4M20 34L38 66', C: 'M38 8L24 0L4 18V48L24 66L38 58', H: 'M4 0V66M36 0V66M4 33H36' };
    let x = 0, d = ''; const put = (ch, w) => { d += `<path d="${g[ch]}" transform="translate(${x} 0)"/>`; x += w; };
    put('V', 52); put('I', 24); const bx = x + 14; x += 72; for (const [c, w] of [['E', 52], ['A', 54], ['R', 54], ['C', 54], ['H', 54], ['E', 52], ['R', 40]]) put(c, w);
    const bow = `M${bx} -14Q${bx + 34} -4 ${bx + 30} 16Q${bx + 28} 27 ${bx + 16} 33Q${bx + 28} 39 ${bx + 30} 50Q${bx + 34} 70 ${bx} 80`, left = (640 - x) / 2;
    $('logo').innerHTML = `<defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="66" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3cf"/><stop offset=".5" stop-color="#ffc65c"/><stop offset="1" stop-color="#ea6b2f"/></linearGradient></defs>
    <g transform="translate(${left} 30)" fill="none" stroke-linejoin="miter" stroke-linecap="square"><g stroke="#17131c" stroke-width="20">${d}<path d="${bow}"/></g><g stroke="url(#lg)" stroke-width="9.5">${d}</g>
    <path d="M${bx} -14V80" stroke="#17131c" stroke-width="15"/><path d="M${bx} -10V76" stroke="#fff6e0" stroke-width="6"/><path d="${bow}" stroke="#46c0b6" stroke-width="9.5" stroke-linecap="round"/></g>
    <g transform="translate(${left} 63)"><path d="M${bx - 20} 0H${bx + 48}" stroke="#17131c" stroke-width="9"/><path d="M${bx - 20} 0H${bx + 48}" stroke="#fff6e0" stroke-width="4"/><path d="M${bx + 44} -9L${bx + 62} 0L${bx + 44} 9Z" fill="#fff6e0" stroke="#17131c" stroke-width="3"/></g>
    <text x="320" y="156" text-anchor="middle" font-family="Palatino Linotype,Palatino,Georgia,serif" font-style="italic" font-weight="700" font-size="38" letter-spacing="14" fill="#ffe3a3" stroke="#17131c" stroke-width="7" paint-order="stroke">Prelude</text>`;
  })();

  function drawMenu() {
    const c = save.campaign; $('campIcon').src = art.icon('crest', 'you'); $('freeIcon').src = art.icon('bow', 'dragon'); $('warIcon').src = art.icon('troop', 'knight');
    $('campNote').textContent = c.wave > 1 ? `Continue at wave ${c.wave} with ${fmt(c.gold)} gold.` : 'Earn gold, build your arsenal, hold for 25 waves.';
    for (const b of document.querySelectorAll('[data-mute]')) b.textContent = save.settings.mute ? 'Sound: off' : 'Sound: on';
  }

  // ---- Starting and ending runs ----
  function begin(fn) { if (!save.settings.seen) { pending = fn; back = 'go'; show('controls'); } else fn(); }
  const TIPS = { auto: 'Point at an enemy and hold to shoot. The arc is handled for you.', point: 'Hold to shoot straight at your pointer. Aim high: arrows drop.', pull: 'Drag back from the ring on your tower, then let go. Fast bows keep firing while held.', drag: 'Drag back anywhere, then let go. Fast bows keep firing while held.' };
  function play(fn) { fn(); buildBar(); show('play'); game.resize(); clearTimeout(tipT); $('tip').classList.remove('on'); tipT = setTimeout(() => { if (screen === 'play' && !G.war) tip(TIPS[save.settings.scheme]); }, 2300); }
  function tip(s) { const t = $('tip'); t.textContent = s; t.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => t.classList.remove('on'), 5500); }
  const startCampaign = () => play(() => game.startWave(save.campaign.wave));
  const startFree = () => play(() => game.startSandbox(save.sandbox));
  // Gold is paid out as it is earned. Surviving soldiers return to the barracks.
  function bank() { const c = save.campaign, R = G.run; if (G.mode === 'campaign') { R.banked = R.gold; const f = game.fieldCounts(); for (const k in f) c.army[k] = (c.army[k] || 0) + f[k]; G.allies.length = 0; delete c.field; c.bow = G.bow; c.arrow = G.arrow; } if (R) save.stats.bestRun = Math.max(save.stats.bestRun, R.kills); persist(); }
  function toMenu() { game.startDemo(); show('menu'); }

  game.on.waveClear = () => {
    const c = save.campaign, n = G.wave.n, bonus = G.wave.bonus; G.run.gold += bonus; c.gold += bonus; save.stats.gold += bonus; const home = G.allies.length; bank(); G.home = home; save.stats.waves++; c.wave = n + 1; persist(); audio.play('win');
    if (n === VA.LAST_WAVE && !c.won) { c.won = true; persist(); result('The castle stands', 'Five kingdoms came. Five kingdoms went home. You can keep going for as long as you like.', 'To the armory', () => { shopSum(n); show('shop'); }); return; }
    shopSum(n); show('shop');
  };
  function shopSum(n) { const R = G.run; $('shopTitle').textContent = `Wave ${n} held`; $('shopSum').textContent = `${fmt(R.kills)} kills, ${pct(R.hits, R.shots)} accuracy, ${fmt(R.banked)} gold earned${G.home ? `, ${G.home} soldier${G.home > 1 ? 's' : ''} home safe` : ''}`; }
  game.on.fallen = () => {
    bank(); audio.play('lose');
    if (G.mode === 'sandbox') result('The walls gave out', `You held for ${clock(G.run.time)}.`, 'Go again', () => startFree());
    else result('The castle fell', `You keep the ${fmt(G.run.banked)} gold you earned. Spend it and try wave ${G.wave.n} again.`, 'To the armory', () => { $('shopTitle').textContent = 'Armory'; $('shopSum').textContent = 'Rebuild, rearm, try again.'; show('shop'); });
  };
  let again;
  function result(t, p, btn, fn, own) {
    const R = G.run; $('resTitle').textContent = t; $('resText').textContent = p; $('resAgain').textContent = btn; again = fn;
    $('resTiles').innerHTML = tiles(own || [[fmt(R.kills), 'kills'], [pct(R.hits, R.shots), 'accuracy'], [fmt(R.heads), 'headshots'], [fmt(R.combo), 'best streak'], [fmt(R.shots), 'arrows loosed'], [fmt(R.longest) + ' m', 'longest shot'], [fmt(R.damage), 'damage'], [clock(R.time), 'time']]); show('result');
  }
  const tiles = (a) => a.map(([b, s]) => `<div class="tile"><b>${b}</b><small>${s}</small></div>`).join('');

  // ---- Action bar ----
  const slot = (cls, img, key, label) => `<button class="slot ${cls}" aria-label="${label}"><img src="${img}" alt="">${key ? `<kbd>${key}</kbd>` : ''}</button>`;
  function buildBar() {
    const bows = VA.BOW_ORDER.filter((b) => G.bows.includes(b)), arrows = VA.ARROW_ORDER.filter((a) => G.arrowsOwned.includes(a));
    $('bows').innerHTML = bows.map((b) => slot('', art.icon('bow', b), '', BOWS[b].name)).join(''); $('arrows').innerHTML = arrows.map((a, i) => slot('', art.icon('arrow', a), i + 1, `${ARROWS[a].name}: ${ARROWS[a].desc}`)).join('');
    $('abils').innerHTML = Object.entries(powers()).map(([k, a]) => slot('', art.icon('abil', k), a.key, `${a.name}: ${a.desc}`).replace('</button>', '<span></span></button>')).join('');
    [...$('bows').children].forEach((el, i) => { el.dataset.id = bows[i]; el.onclick = () => { if (el.classList.contains('on')) $('bows').classList.toggle('open'); else { setBow(bows[i]); $('bows').classList.remove('open'); } el.blur(); }; });
    [...$('arrows').children].forEach((el, i) => { el.dataset.id = arrows[i]; el.onclick = () => { setArrow(arrows[i]); el.blur(); }; });
    [...$('abils').children].forEach((el, i) => { el.dataset.id = Object.keys(powers())[i]; el.onclick = () => { game.ability(el.dataset.id); el.blur(); }; });
    $('army').innerHTML = VA.TROOP_ORDER.map((k) => slot('troop', art.icon('troop', k), TROOPS[k].key, `Deploy ${TROOPS[k].name}: ${TROOPS[k].desc}`).replace('</button>', '<em></em></button>')).join('') + slot('stance', '', 'R', 'Army orders').replace('</button>', '<em></em></button>');
    [...$('army').children].forEach((el, i) => { const id = VA.TROOP_ORDER[i] || 'stance'; el.dataset.id = id; el.onclick = () => { id === 'stance' ? order() : send(id); el.blur(); }; });
    memo.stance = ''; mark(); if (G.war) VA.war.build();
  }
  function send(id) {
    const why = game.deploy(id); if (!why || why === 'no') return; const el = [...$('army').children].find((q) => q.dataset.id === id); el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny');
    tip(why === 'full' ? `Your army is full at ${game.armyCap()} soldiers.` : `Not enough gold for a ${TROOPS[id].name}.`);
  }
  function order() { G.stance = G.stance === 'hold' ? 'charge' : 'hold'; audio.play(G.stance === 'charge' ? 'horn' : 'click'); if (infoFor && infoFor.dataset.id === 'stance') showInfo('stance', 'stance'); else tip(G.stance === 'charge' ? 'Charge! Your troops push forward.' : 'Hold the line. Your troops stay near the wall.'); }
  function armyHud(sand) {
    const n = G.allies.length, cap = game.armyCap(), c = save.campaign, kids = $('army').children; if (!kids.length) return;
    for (let i = 0; i < 6; i++) { const el = kids[i], id = el.dataset.id, have = c.army[id] || 0, s = sand ? 'Free' : have ? `×${have}` : `${TROOPS[id].price}g`, st = `${s}|${n >= cap || (!sand && !have && c.gold < TROOPS[id].price)}`; if (el._s !== st) { el._s = st; el.lastElementChild.textContent = s; el.classList.toggle('stock', !sand && have > 0); el.classList.toggle('poor', st.endsWith('true')); } }
    const k = `${G.stance}|${n}`; if (memo.stance !== k) { memo.stance = k; const el = kids[6]; el.firstElementChild.src = art.icon('stance', G.stance); el.lastElementChild.textContent = `${n}/${cap}`; }
  }
  function mark() { for (const el of $('bows').children) el.classList.toggle('on', el.dataset.id === G.bow); for (const el of $('arrows').children) el.classList.toggle('on', el.dataset.id === G.arrow); }
  function setBow(b) { G.bow = b; G.cd = Math.min(G.cd, .15); G.queued = null; audio.play('click'); mark(); flash('bow', b); }
  function setArrow(a) { G.arrow = a; audio.play('click'); mark(); flash('arrow', a); }
  function cycleBow(d) { const l = VA.BOW_ORDER.filter((b) => G.bows.includes(b)); if (l.length > 1) { setBow(l[(l.indexOf(G.bow) + d + l.length) % l.length]); } }

  // ---- Tooltips for the action bar ----
  // Full card on hover, keyboard focus or long press. A short label flashes when you switch by key or tap.
  const info = $('info'); let infoFor = null, infoT, pressT, pressed = false;
  const meter = (label, v, max, text) => `<div class="mt"><span>${label}</span><div>${Array.from({ length: 6 }, (_, i) => `<i class="${i < Math.max(1, Math.round((v / max) * 6)) ? 'f' : ''}"></i>`).join('')}</div><b>${text}</b></div>`;
  function infoHtml(kind, id, short) {
    if (kind === 'stance') { const go = G.stance === 'charge'; return `<div class="it"><img class="big" src="${art.icon('stance', G.stance)}" alt=""><div><div class="ih"><strong>${go ? 'Charge' : 'Hold the line'}</strong><kbd>R</kbd></div><span class="tag">Current order</span></div></div><p>${go ? 'Troops push out towards the enemy keep.' : 'Troops guard the ground in front of your wall.'} Click to switch.</p><div class="fact"><span>In the field</span><b>${G.allies.length} of ${game.armyCap()}</b></div>`; }
    const D = (kind === 'troop' ? TROOPS : kind === 'arrow' ? ARROWS : kind === 'bow' ? BOWS : powers())[id], sym = kind === 'abil' || kind === 'troop' ? '' : `<img src="${art.icon('glyph', id)}" alt="">`, tag = `<span class="tag">${sym}${D.tag}</span>`;
    if (short) return `<div class="ih"><strong>${D.name}</strong>${tag}</div>`;
    const key = kind === 'arrow' ? VA.ARROW_ORDER.filter((a) => G.arrowsOwned.includes(a)).indexOf(id) + 1 : kind === 'bow' ? 'Q / E' : D.key; let rows = '';
    if (kind === 'troop') { const have = save.campaign.army[id] || 0; rows = meter('Health', Math.sqrt(D.hp), Math.sqrt(420), D.hp) + (D.heal ? meter('Healing', D.heal, 20, `${D.heal} / sec`) : meter('Damage', Math.sqrt(D.dmg), Math.sqrt(36), D.dmg)) + `<div class="fact"><span>Cost</span><b>${G.war ? 'Free in Skirmish' : G.mode === 'sandbox' ? 'Free in Free Fire' : have ? `${have} in reserve, then ${D.price} gold` : `${D.price} gold`}</b></div>`; }
    else if (kind === 'bow') { const per = D.dmg * D.shots, rt = D.rate * D.shots; rows = meter('Damage', Math.sqrt(per), Math.sqrt(135), D.shots > 1 ? `${D.dmg} × ${D.shots}` : D.dmg) + meter('Fire rate', Math.sqrt(rt), Math.sqrt(30), `${rt.toFixed(rt < 10 ? 1 : 0)} / sec`); }
    else if (kind === 'arrow') { const c = G.mode === 'sandbox' ? 0 : D.focus * Math.max(.3, Math.min(2.2, BOWS[G.bow].dmg * BOWS[G.bow].shots / 34)); rows = `<div class="fact"><span>Focus</span><b>${c ? `${c.toFixed(c < 10 ? 1 : 0)} per shot with this bow` : D.focus ? 'Unlimited in Free Fire' : 'None, always free'}</b></div>`; }
    else { const cd = D.cd * (G.mode === 'sandbox' ? .3 : 1); rows = `<div class="fact"><span>Recharge</span><b>${Math.round(cd)} seconds</b></div>`; }
    return `<div class="it"><img class="big" src="${art.icon(kind, id)}" alt=""><div><div class="ih"><strong>${D.name}</strong><kbd>${key}</kbd></div>${tag}</div></div><p>${D.desc}${kind === 'abil' ? '.' : ''}</p>${rows}${D.best ? `<div class="fact"><span>Best for</span><b>${D.best}</b></div>` : ''}`;
  }
  function showInfo(kind, id, short) {
    const el = [...$(kind === 'arrow' ? 'arrows' : kind === 'bow' ? 'bows' : kind === 'abil' ? 'abils' : 'army').children].find((q) => q.dataset.id === id); if (!el || screen !== 'play') return;
    clearTimeout(infoT); infoFor = short ? null : el; info.innerHTML = infoHtml(kind, id, short); info.style.setProperty('--c', art.tint(kind, id)); info.className = short ? 'short on' : 'on';
    const r = el.getBoundingClientRect(), w = info.offsetWidth, cx = r.left + r.width / 2, x = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)); info.style.left = x + 'px'; const up = r.top > innerHeight / 2; info.style.bottom = up ? innerHeight - r.top + 13 + 'px' : 'auto'; info.style.top = up ? 'auto' : r.bottom + 13 + 'px'; info.classList.toggle('below', !up); info.style.setProperty('--tip', Math.max(16, Math.min(w - 16, cx - x)) + 'px');
    if (short) infoT = setTimeout(hideInfo, 1300);
  }
  function hideInfo() { clearTimeout(infoT); infoFor = null; info.classList.remove('on'); }
  function flash(kind, id) { if (!infoFor && screen === 'play') showInfo(kind, id, true); }
  for (const [box, kind] of [['bows', 'bow'], ['arrows', 'arrow'], ['abils', 'abil'], ['army', 'troop']]) {
    const b = $(box), at = (e) => e.target.closest('.slot');
    b.addEventListener('pointerover', (e) => { const el = at(e); if (el && e.pointerType === 'mouse' && el !== infoFor) showInfo(el.dataset.id === 'stance' ? 'stance' : kind, el.dataset.id); });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideInfo(); });
    b.addEventListener('focusin', (e) => { const el = at(e); if (el && el.matches(':focus-visible')) showInfo(el.dataset.id === 'stance' ? 'stance' : kind, el.dataset.id); }); b.addEventListener('focusout', () => { if (infoFor && !infoFor.matches(':hover')) hideInfo(); });
    b.addEventListener('pointerdown', (e) => { const el = at(e); pressed = false; if (el && e.pointerType !== 'mouse') { clearTimeout(pressT); pressT = setTimeout(() => { pressed = true; showInfo(el.dataset.id === 'stance' ? 'stance' : kind, el.dataset.id); }, 320); } });
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, (e) => { if (e.pointerType !== 'mouse') { clearTimeout(pressT); if (pressed) hideInfo(); } });
    b.addEventListener('click', (e) => { if (pressed) { pressed = false; e.stopPropagation(); e.preventDefault(); } }, true); // a long press only reads, it does not select
  }

  // ---- HUD (writes to the DOM only when a value changes) ----
  const memo = {};
  const set = (id, v) => { if (memo[id] !== v) { memo[id] = v; $(id).textContent = v; } }, fill = (id, v) => { v = Math.max(0, Math.min(1, v)).toFixed(3); if (memo[id] !== v) { memo[id] = v; $(id).style.transform = `scaleX(${v})`; } }, img = (id, s) => { if (memo[id] !== s) { memo[id] = s; $(id).src = s; } };
  let lastCombo = 0;
  game.on.hud = () => {
    if (screen !== 'play') return; const R = G.run, sand = isFree(), war = G.war;
    img('hudCrest', art.icon('crest', 'you')); img('foeCrest', art.icon('crest', G.kingdom)); $('lostBox').style.display = war ? '' : 'none'; if (war) { VA.war.hud(set, fill); if (sand) armyHud(true); $('goldBox').style.display = $('kpmBox').style.display = $('fpFill').parentNode.style.display = 'none'; bossHud(); powerHud(false); return; }
    fill('hpFill', G.hp / G.maxHp); set('hpText', G.unbreakable ? 'Unbreakable' : `${fmt(G.hp)} / ${fmt(G.maxHp)}`);
    $('fpFill').parentNode.style.display = sand ? 'none' : ''; fill('fpFill', G.focus / G.maxFocus); $('fpFill').parentNode.classList.toggle('dry', G.dryT > 0);
    set('waveName', sand ? KINGDOMS[G.kingdom].name : `Wave ${G.wave.n}: ${KINGDOMS[G.kingdom].name}`);
    fill('waveFill', sand ? (G.opt.kingdom === 'mixed' ? G.kT / 45 : 1) : 1 - (G.total - G.qi + G.enemies.length) / G.total);
    set('kills', fmt(R.kills)); set('gold', fmt(save.campaign.gold)); armyHud(sand); set('kpm', R.time < 60 ? fmt(R.kills / Math.max(R.time, 8) * 60) : fmt(R.recent.length)); set('acc', pct(R.hits, R.shots)); $('goldBox').style.display = sand ? 'none' : ''; $('kpmBox').style.display = sand ? '' : 'none';
    const cb = $('combo'); cb.classList.toggle('on', G.combo >= 5); if (G.combo !== lastCombo) { if (G.combo > lastCombo && G.combo >= 5) { cb.firstElementChild.textContent = G.combo; cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop'); } lastCombo = G.combo; }
    bossHud(); powerHud(sand);
    if (!sand) { const b = BOWS[G.bow]; for (const el of $('arrows').children) el.classList.toggle('poor', G.focus < ARROWS[el.dataset.id].focus * Math.max(.3, Math.min(2.2, b.dmg * b.shots / 34))); }
  };
  function bossHud() { const boss = G.enemies.find((e) => e.type === 'boss'); $('bossBar').classList.toggle('on', !!boss); if (boss) { set('bossName', VA.FOE_NAMES[boss.kid].boss); fill('bossFill', boss.hp / boss.max); } }
  function powerHud(sand) { for (const el of $('abils').children) { const id = el.dataset.id, t = G.abil[id], full = powers()[id].cd * (sand ? .3 : 1), key = Math.ceil(t * 5); if (el._k !== key) { el._k = key; el.style.setProperty('--cd', t / full); el.lastElementChild.textContent = t > 0 ? Math.ceil(t) : ''; el.classList.toggle('ready', t <= 0); } } }
  game.on.callout = (a, b, minor) => { const c = $('callout'); if (minor && c.classList.contains('on') && !c.classList.contains('minor') && performance.now() - (c._t || 0) < 2300) return; c._t = performance.now(); c.children[0].textContent = a; c.children[1].textContent = b; c.className = minor ? 'minor' : ''; void c.offsetWidth; c.classList.add('on'); };

  // ---- Armory ----
  const upCost = (k) => Math.round(UPGRADES[k].base * Math.pow(UPGRADES[k].grow, save.campaign.up[k] || 0) / 5) * 5;
  function drawShop() {
    const c = save.campaign, n = c.wave, k = VA.kingdomForWave(n); $('shopGold').textContent = fmt(c.gold); $('nextCrest').src = art.icon('crest', k); $('nextName').textContent = `Next, wave ${n}: ${KINGDOMS[k].name}`; $('nextTrait').textContent = KINGDOMS[k].trait; $('shopGo').textContent = `Start wave ${n}`;
    const m = VA.mixFor(n, k); $('nextFoes').innerHTML = [...(n % 5 === 0 ? ['boss'] : []), ...Object.keys(m).reverse()].slice(0, 6).map((t) => `<img src="${art.icon('foe', k + ':' + t)}" alt="${VA.FOE_NAMES[k][t]}" title="${VA.FOE_NAMES[k][t]}">`).join('');
    $('shopTabs').innerHTML = [['bows', 'Bows'], ['arrows', 'Arrows'], ['army', 'Army'], ['up', 'Upgrades']].map(([id, l]) => `<button data-t="${id}" class="${id === tab ? 'on' : ''}">${l}</button>`).join('');
    const card = (id, icon, name, desc, price, cls, pips = '') => `<button class="good ${cls}" data-id="${id}"><img src="${icon}" alt=""><strong><span class="price">${price}</span>${name}</strong><p>${desc}</p>${pips}</button>`, chip = (id, D) => `<span class="tag" style="--c:${art.tint(tab === 'bows' ? 'bow' : 'arrow', id)}"><img src="${art.icon('glyph', id)}" alt="">${D[id].tag}</span>`, coin = (v) => `<i></i>${fmt(v)}`;
    if (tab === 'up') $('goods').innerHTML = Object.entries(UPGRADES).map(([id, u]) => { const l = c.up[id] || 0, mx = l >= u.max, p = upCost(id); return card(id, art.icon('up', id), u.name, u.desc, mx ? 'Maxed' : coin(p), mx ? 'own' : p > c.gold ? 'no' : '', `<div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'f' : ''}"></i>`).join('')}</div>`); }).join('');
    else if (tab === 'army') $('goods').innerHTML = VA.TROOP_ORDER.map((id) => { const t = TROOPS[id], n = c.army[id] || 0; return card(id, art.icon('troop', id), t.name, `<span class="tag" style="--c:#6fd3c9">${t.tag}</span>${t.desc}`, coin(t.price), t.price > c.gold ? 'no' : '', `<div class="stockline">${n ? `${n} ready to deploy` : 'None in reserve'}</div>`); }).join('');
    else { const D = tab === 'bows' ? BOWS : ARROWS, own = c[tab], eq = tab === 'bows' ? c.bow : c.arrow; $('goods').innerHTML = (tab === 'bows' ? VA.BOW_ORDER : VA.ARROW_ORDER).map((id) => { const o = own.includes(id); return card(id, art.icon(tab === 'bows' ? 'bow' : 'arrow', id), D[id].name, `${chip(id, D)}${D[id].desc}`, o ? (eq === id ? 'Equipped' : 'Owned') : coin(D[id].cost), o ? 'own' + (eq === id ? ' eq' : '') : D[id].cost > c.gold ? 'no' : ''); }).join(''); }
  }
  $('shopTabs').onclick = (e) => { const t = e.target.dataset.t; if (t) { tab = t; audio.play('click'); drawShop(); $('goods').scrollTop = 0; } };
  $('goods').onclick = (e) => {
    const el = e.target.closest('.good'); if (!el) return; const id = el.dataset.id, c = save.campaign, top = $('goods').scrollTop, buy = (p) => { if (c.gold < p) return false; c.gold -= p; audio.play('buy'); return true; };
    if (tab === 'army') { if (!buy(TROOPS[id].price)) return; c.army[id] = (c.army[id] || 0) + 1; }
    else if (tab === 'up') { if ((c.up[id] || 0) < UPGRADES[id].max && buy(upCost(id))) c.up[id] = (c.up[id] || 0) + 1; }
    else { const D = tab === 'bows' ? BOWS : ARROWS; if (c[tab].includes(id)) audio.play('click'); else if (buy(D[id].cost)) c[tab].push(id); else return; c[tab === 'bows' ? 'bow' : 'arrow'] = id; }
    persist(); drawShop(); $('goods').scrollTop = top;
  };

  // ---- Free Fire setup ----
  function drawSetup() {
    const s = save.sandbox; $('pickKingdom').innerHTML = ['mixed', ...VA.KINGDOM_ORDER].map((k) => `<button class="pick ${s.kingdom === k ? 'on' : ''}" data-k="${k}"><img src="${k === 'mixed' ? art.icon('bow', 'tri') : art.icon('crest', k)}" alt="">${k === 'mixed' ? 'All of them' : KINGDOMS[k].name}</button>`).join('');
    $('pickIntensity').innerHTML = Object.entries(VA.INTENSITY).map(([k, v]) => `<button data-k="${k}" class="${s.intensity === k ? 'on' : ''}">${v.name}</button>`).join(''); $('pickWalls').checked = s.unbreakable;
  }
  for (const [el, key] of [['pickKingdom', 'kingdom'], ['pickIntensity', 'intensity']]) $(el).onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { save.sandbox[key] = b.dataset.k; persist(); audio.play('click'); drawSetup(); } };
  $('pickWalls').onchange = (e) => { save.sandbox.unbreakable = e.target.checked; persist(); };

  // ---- Controls ----
  const scene = (inner) => `<svg viewBox="0 0 118 78" aria-hidden="true"><path d="M0 60Q40 50 118 58V78H0Z" fill="#4d5a33"/><path d="M8 64V30h20v34z" fill="#a79f93" stroke="#17131c" stroke-width="2"/>${inner}</svg>`, dot = '<circle r="7" fill="#fff6de" stroke="#17131c" stroke-width="2"/>', foe = '<g transform="translate(94 48)" stroke="#17131c" stroke-width="2"><path d="M-5 0h10v14h-10z" fill="#b5392b"/><circle cy="-5" r="5" fill="#86a05a"/></g>';
  const SCHEMES = {
    auto: ['Aim and Shoot', 'Point at the target and hold. Arrows arc to that exact spot. The easiest way to play.', scene(`<path d="M22 24Q62 4 92 44" stroke="#fff6de" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/>${foe}<circle cx="94" cy="46" r="13" fill="none" stroke="#ff8a3c" stroke-width="3"/>`)],
    point: ['Straight Point', 'Arrows leave towards your pointer and drop with gravity, so you aim above the target.', scene(`<path d="M22 24L82 14" stroke="#ff8a3c" stroke-width="2.5"/><path d="M22 24Q66 12 92 44" stroke="#fff6de" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/>${foe}<circle cx="86" cy="13" r="8" fill="none" stroke="#ff8a3c" stroke-width="3"/>`)],
    pull: ['Pull the String', 'Grab the ring on your tower and drag back. The further you pull, the harder it flies.', scene(`<circle cx="26" cy="24" r="12" fill="none" stroke="#ffd25e" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M34 21Q74 8 92 44" stroke="#fff6de" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/>${foe}<g transform="translate(26 24)"><g class="finger" style="--to:translate(-17px,7px)">${dot}</g></g>`)],
    drag: ['Drag Anywhere', 'Same pull, but start your drag anywhere on the screen. Great for thumbs.', scene(`<path d="M28 22Q74 6 92 44" stroke="#fff6de" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/>${foe}<path d="M76 62L50 70" stroke="#ff8a3c" stroke-width="3"/><g transform="translate(76 62)"><g class="finger" style="--to:translate(-26px,8px)">${dot}</g></g>`)],
  };
  function drawControls() { $('schemes').innerHTML = Object.entries(SCHEMES).map(([k, [n, d, s]]) => `<button class="scheme ${save.settings.scheme === k ? 'on' : ''}" data-k="${k}">${s}<strong>${n}</strong><p>${d}</p></button>`).join(''); $('optGuide').checked = save.settings.guide; $('optShake').checked = save.settings.shake; $('ctlDone').textContent = back === 'go' ? 'Start shooting' : 'Done'; }
  $('schemes').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { save.settings.scheme = b.dataset.k; persist(); audio.play('click'); drawControls(); } };
  $('optGuide').onchange = (e) => { save.settings.guide = e.target.checked; persist(); }; $('optShake').onchange = (e) => { save.settings.shake = e.target.checked; persist(); };
  $('ctlDone').onclick = () => { save.settings.seen = true; persist(); if (back === 'go') { const f = pending; back = 'menu'; f(); } else show(back); };
  $('ctlClose').onclick = () => show(back === 'go' ? (back = 'menu') : back);

  // ---- Stats ----
  function drawStats() {
    const S = save.stats; $('statTiles').innerHTML = tiles([[fmt(S.kills), 'kills'], [pct(S.hits, S.shots), 'accuracy'], [fmt(S.heads), 'headshots'], [fmt(S.combo), 'best streak'], [fmt(S.bestRun), 'most kills in one run'], [fmt(S.longest) + ' m', 'longest shot'], [fmt(S.shots), 'arrows loosed'], [fmt(S.damage), 'damage dealt'], [fmt(S.waves), 'waves held'], [fmt(S.bosses), 'bosses beaten'], [fmt(S.battlesWon), 'battles won'], [fmt(S.army), 'kills by your army'], [fmt(S.deployed), 'soldiers deployed'], [fmt(S.gold), 'gold earned'], [clock(S.time), 'time played']]);
    const bars = (ids, src, name, ic) => { const mx = Math.max(1, ...ids.map((i) => src[i] || 0)); return ids.map((i) => `<div class="hb"><img src="${ic(i)}" alt=""><span>${name(i)}</span><div><i style="width:${((src[i] || 0) / mx) * 100}%"></i></div><b>${fmt(src[i] || 0)}</b></div>`).join(''); };
    $('chArrow').innerHTML = bars(VA.ARROW_ORDER, S.byArrow, (i) => ARROWS[i].name, (i) => art.icon('arrow', i)); $('chKing').innerHTML = bars(VA.KINGDOM_ORDER, S.byKingdom, (i) => KINGDOMS[i].name.split(' ')[0], (i) => art.icon('crest', i)); $('wipe').textContent = 'Reset progress'; wipeArm = false;
  }
  let wipeArm = false; $('wipe').onclick = () => { if (!wipeArm) { wipeArm = true; $('wipe').textContent = 'Tap again to erase campaign and stats'; return; } save.campaign = VA.freshCampaign(); save.war = VA.freshWar(); save.stats = VA.freshStats(); persist(); drawStats(); };

  // ---- Buttons ----
  $('goCampaign').onclick = () => { const c = save.campaign; if (c.wave > 1) { $('shopTitle').textContent = 'Armory'; $('shopSum').textContent = 'Stock up before the next wave.'; show('shop'); } else begin(startCampaign); };
  $('goFree').onclick = () => show('setup'); $('startFree').onclick = () => begin(startFree); $('shopGo').onclick = () => begin(startCampaign); $('shopQuit').onclick = $('resMenu').onclick = toMenu; $('resAgain').onclick = () => again();
  $('pauseBtn').onclick = () => show('pause'); $('resume').onclick = () => show('play'); $('quit').onclick = () => { if (G.war) return VA.war.quit(); bank(); if (G.mode === 'sandbox') { G.running = false; result('Battle over', `You held for ${clock(G.run.time)}.`, 'Go again', () => startFree()); } else toMenu(); };
  $('hordeBtn').onclick = (e) => { game.horde(40); e.currentTarget.blur(); }; $('bossBtn').onclick = (e) => { game.spawnBoss(); e.currentTarget.blur(); };
  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { if (b.dataset.go === 'controls') back = screen; show(b.dataset.go); });
  function mute() { save.settings.mute = !save.settings.mute; persist(); drawMenu(); } for (const b of document.querySelectorAll('[data-mute]')) b.onclick = mute;
  document.addEventListener('click', (e) => { if (e.target.closest('.btn, .mode, .sq')) audio.play('click'); });
  const root = document.documentElement; if (!root.requestFullscreen) $('fsBtn').hidden = true; $('fsBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); };

  // ---- Pointer and keyboard ----
  const stage = $('stage'), I = game.input; let pid = null;
  const move = (e) => { const p = game.toWorld(e.clientX, e.clientY); I.x = p.x; I.y = p.y; };
  stage.addEventListener('pointerdown', (e) => {
    if (screen !== 'play' || pid !== null || e.button > 0) return; e.preventDefault(); $('bows').classList.remove('open'); pid = e.pointerId; try { stage.setPointerCapture(pid); } catch (x) { /* pointer already gone */ }
    move(e); I.sx = I.x; I.sy = I.y; const a = game.archer(), ring = Math.max(95, 58 / game.view().scale); I.ringOk = save.settings.scheme !== 'pull' || Math.hypot(I.x - a.x, I.y - a.y) < ring; if (!I.ringOk) tip('Start your pull from the ring on the tower.'); I.down = I.tap = true;
  });
  stage.addEventListener('pointermove', (e) => { if (pid === null ? e.pointerType === 'mouse' : e.pointerId === pid) move(e); });
  stage.addEventListener('pointerup', (e) => { if (e.pointerId === pid) { move(e); pid = null; game.release(); } }); stage.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) { pid = null; I.down = false; } });
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, audio.unlock, { passive: true }); addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener('wheel', (e) => { if (screen === 'play' && !G.war) cycleBow(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'm') return mute();
    if (k === 'p' || k === 'escape') { if (screen === 'play') show('pause'); else if (screen === 'pause') show('play'); else if (k === 'escape' && (screen === 'setup' || screen === 'stats' || screen === 'warpick')) show('menu'); else if (k === 'escape' && (screen === 'camp' || screen === 'skirm')) show('warpick'); return; }
    if (screen !== 'play') return; if (G.war) { if (VA.war.key(k)) { e.preventDefault(); return; } if ('123456789qe'.includes(k)) return; }
    if (k >= '1' && k <= '9') { const el = $('arrows').children[k - 1]; if (el) setArrow(el.dataset.id); }
    else if (k === 'q') cycleBow(-1); else if (k === 'e') cycleBow(1); else if (k === ' ') { if (!game.isDrag()) { I.down = true; e.preventDefault(); } } else if (k === 'r') order(); else if (VA.TROOP_ORDER.some((t) => TROOPS[t].key.toLowerCase() === k)) send(VA.TROOP_ORDER.find((t) => TROOPS[t].key.toLowerCase() === k)); else for (const id in powers()) if (powers()[id].key.toLowerCase() === k) game.ability(id);
  });
  addEventListener('keyup', (e) => { if (e.key === ' ' && pid === null) I.down = false; });
  addEventListener('resize', game.resize); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'play') show('pause'); keep(); } }); addEventListener('pagehide', keep);

  function keep() { if (G.mode === 'campaign') save.campaign.field = game.fieldCounts(); persist(); delete save.campaign.field; } // remember troops in the field if the page is closed

  VA.ui = { $, show, play, tip, tiles, result, fmt, clock, slot };
  game.start(); toMenu();
})();
