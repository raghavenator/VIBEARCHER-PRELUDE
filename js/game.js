'use strict';
// Simulation and canvas rendering. ui.js feeds it input and listens through VA.game.on.
VA.game = (() => {
  const { BOWS, ARROWS, FOES, KINGDOMS } = VA, A = VA.art, TAU = Math.PI * 2, GRAV = 900;
  const TX = 175, WALL = TX + 95, ARCH_H = 316; // tower x, wall front, bow height above ground
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cv = document.getElementById('stage'), ctx = cv.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 1600, H = 900, gy = 760, scale = 1, dpr = 1, quality = 1, bg = null, cast = null, bgKey = '';
  const on = { warEnd() {}, waveClear() {}, fallen() {}, hud() {}, callout() {} };
  const input = { down: false, x: 900, y: 500, sx: 0, sy: 0, ringOk: false };
  const G = { war: null, orders: { inf: 'hold', rng: 'hold', cav: 'hold' }, speed: 1, rallyT: 0, allies: [], stance: 'hold', running: false, mode: 'menu', kingdom: 'ash', enemies: [], arrows: [], stuck: [], parts: [], texts: [], clouds: [], wells: [], bolts: [], shots: [], dead: [], revive: [],
    bow: 'long', arrow: 'iron', bows: ['long'], arrowsOwned: ['iron'], up: {}, hp: 1, maxHp: 1, focus: 100, maxFocus: 100, cd: 0, kick: 0, spin: 0, spinV: 0, ang: -0.2, pull: 0, queued: null,
    abil: { storm: 0, freeze: 0, mend: 0 }, freezeT: 0, stormT: 0, stormAcc: 0, shake: 0, t: 0, combo: 0, comboT: 0, run: null, hurt: 0, dryT: 0, over: false };
  VA.G = G;

  // ---- View ----
  function resize() {
    const oldW = W, oldGy = gy, cw = innerWidth, ch = innerHeight, bar = document.getElementById('bar');
    dpr = Math.max(1, Math.min(2, devicePixelRatio || 1) * quality); W = cw < ch ? 1000 : 1600; scale = cw / W; H = ch / scale;
    cv.width = cw * dpr; cv.height = ch * dpr;
    const barH = (bar && bar.offsetHeight ? bar.offsetHeight : ch < 480 ? 62 : 92) / scale;
    gy = cw < ch ? Math.min(H - barH - 90, H * .72) : H - barH - 62;
    // Rotating or resizing mid-battle: carry everything over to the new field
    const kx = (W - WALL) / (oldW - WALL), dy = gy - oldGy, sp = (oldW < 1200) === (W < 1200) ? 1 : W < 1200 ? .6 : 1 / .6, mx = (x) => (x > WALL ? WALL + (x - WALL) * kx : x);
    if (kx !== 1 || dy) {
      for (const l of [G.enemies, G.allies, G.arrows, G.stuck, G.parts, G.texts, G.clouds, G.wells, G.bolts, G.shots, G.dead, G.revive]) for (const o of l) { o.x = mx(o.x); if (o.y !== undefined) o.y += dy; if (o.x2 !== undefined) { o.x2 = mx(o.x2); o.y2 += dy; } if (o.land !== undefined) o.land += dy; if (o.ground !== undefined) o.ground += dy; }
      for (const a of G.allies) { a.spd *= sp; if (a.fx !== undefined) a.fx = mx(a.fx); }
      for (const e of G.enemies) { e.spd *= sp; if (e.f.range) e.stop = mx(e.stop); }
    }
    A.setRes(scale * dpr); bgKey = ''; cast = A.castle(Math.min(2, scale * dpr), 0);
  }
  const archer = () => ({ x: TX, y: gy - ARCH_H });
  const speedK = () => (W < 1200 ? 0.6 : 1); // shorter field on portrait phones, so troops walk slower

  // ---- Runs ----
  const lvl = (k) => G.up[k] || 0;
  function reset(mode) {
    for (const k of ['enemies', 'allies', 'arrows', 'stuck', 'parts', 'texts', 'clouds', 'wells', 'bolts', 'shots', 'dead', 'revive']) G[k].length = 0;
    Object.assign(G, { mode, t: 0, cd: 0, combo: 0, comboT: 0, freezeT: 0, stormT: 0, shake: 0, hurt: 0, queued: null, over: false, clearT: 0, abil: mode === 'war' ? { storm: 0, rally: 0, medic: 0 } : { storm: 0, freeze: 0, mend: 0 }, wave: null, war: null, speed: 1, rallyT: 0, qi: 0, spawnAcc: 0, unbreakable: false });
    G.headT = 0; input.tap = false; G.run = { kills: 0, shots: 0, hits: 0, heads: 0, damage: 0, gold: 0, longest: 0, combo: 0, time: 0, bosses: 0, recent: [] };
    input.down = false;
  }
  function startWave(n) {
    const c = VA.save.campaign; reset('campaign');
    G.up = c.up; G.bows = c.bows; G.arrowsOwned = c.arrows; G.bow = c.bows.includes(c.bow) ? c.bow : 'long'; G.arrow = c.arrows.includes(c.arrow) ? c.arrow : 'iron';
    G.wave = VA.buildWave(n); G.kingdom = G.wave.kingdom; G.total = G.wave.queue.length;
    G.maxHp = G.hp = Math.round(500 * (1 + .25 * lvl('walls'))); G.maxFocus = G.focus = 100 + 20 * lvl('focus'); G.running = true;
    VA.audio.play('horn'); on.callout(`Wave ${n}`, KINGDOMS[G.kingdom].name);
  }
  function startSandbox(o) {
    reset('sandbox'); G.opt = { ...o }; G.up = { might: 6, quick: 3, garrison: 3, eagle: 3, mason: 2 }; G.bows = VA.BOW_ORDER; G.arrowsOwned = VA.ARROW_ORDER; G.bow = 'gat'; G.arrow = 'fire';
    G.kingdom = o.kingdom === 'mixed' ? VA.KINGDOM_ORDER[Math.floor(Math.random() * 5)] : o.kingdom; G.maxHp = G.hp = 2500; G.maxFocus = G.focus = 100; G.kT = 45; G.running = true; G.spawnAcc = 5; G.unbreakable = o.unbreakable;
    VA.audio.play('horn'); on.callout('Free Fire', KINGDOMS[G.kingdom].name);
  }
  // ---- War: army against army ----
  // o: { free, n, kingdom, mine: {id: n}, foes: {type: n}, siege, formation }
  function startWar(o) {
    reset('war'); G.up = {}; G.bow = 'long'; G.arrow = 'iron'; G.kingdom = o.kingdom; G.maxHp = G.hp = 1; G.ang = -.12; G.pull = 0;
    G.war = { ...o, phase: 'ready', t: 0, endT: 0, lost: {}, slain: {}, startHp: 1, foeHp: 1, keep: null, waveT: 14, waves: 0 }; G.orders = { inf: 'advance', rng: 'advance', cav: 'advance' };
    if (o.siege) { const hp = 500 + o.n * 170; G.war.keep = { hp, max: hp, flash: 0 }; G.war.waves = 3; }
    for (const id of VA.TROOP_ORDER) for (let i = 0; i < (o.mine[id] || 0); i++) addAlly(id, WALL);
    const span = W - WALL, back = { archer: 1, shaman: 1, siege: 1.5, rider: .45, flyer: .7, boss: .6, brute: .3 };
    for (const t in o.foes) for (let i = 0; i < o.foes[t]; i++) { const e = spawn(t, { x: W - span * (.3 - .16 * (back[t] || 0)) + rand(0, span * .1), hpScale: foeScale(), quiet: true }); e.healT = rand(0, 1); }
    form(o.formation, true); G.war.startHp = Math.max(1, sumHp(G.allies)); G.war.foeHp = Math.max(1, sumHp(G.enemies)); G.war.mineN = G.allies.length; G.war.foeN = G.enemies.length; G.running = true;
    on.callout(o.free ? 'Skirmish' : VA.warInfo(o.n).name, KINGDOMS[o.kingdom].name); VA.audio.play('horn');
  }
  const sumHp = (l) => { let s = 0; for (const e of l) if (!e.gone) s += Math.max(0, e.hp); return s; };
  const foeScale = () => (G.war && !G.war.free ? 1.3 + .055 * (G.war.n - 1) : 1.2);
  // Give every soldier a place in the formation
  function form(kind, snap) {
    const w = G.war; w.formation = kind; const span = W - WALL, tight = kind === 'wall' ? .55 : kind === 'loose' ? 1.6 : 1, front = WALL + span * (kind === 'wedge' ? .3 : .27);
    const rank = kind === 'wedge' ? { champion: 0, knight: .15, footman: .4, guard: .55, cleric: .85, ranger: 1 } : kind === 'wall' ? { guard: 0, footman: .25, champion: .45, knight: .7, cleric: .85, ranger: 1 } : { footman: 0, guard: .1, champion: .3, knight: .55, ranger: .85, cleric: 1 };
    for (const a of G.allies) { const lead = kind === 'wedge' ? (.5 - Math.abs(a.lane - .5)) * span * .1 : 0; a.fx = Math.max(WALL + 12, front + lead - rank[a.id] * span * .2 * Math.min(tight, 1.15) - a.post * span * .075 * tight); if (snap) a.x = a.fx; }
  }
  function begin() { if (!G.war || G.war.phase !== 'ready') return; G.war.phase = 'fight'; VA.audio.play('horn'); on.callout('Battle!', 'For the castle', true); }
  function command(g, o) { G.orders[g] = o; if (o === 'hold' && G.war && G.war.phase === 'fight') for (const a of G.allies) if (VA.groupOf(a.id) === g) a.fx = a.x; }
  const mightK = () => (G.war ? (1 + .12 * (G.war.free ? 0 : VA.save.war.up.arms || 0)) * (G.rallyT > 0 ? 1.4 : 1) * (G.war.formation === 'wedge' && G.war.t < 12 ? 1.3 : 1) : troopScale());
  function warStep(dt) {
    const w = G.war; if (w.phase === 'ready') return; w.t += dt; G.rallyT = Math.max(0, G.rallyT - dt);
    if (w.keep) {
      w.keep.flash = Math.max(0, w.keep.flash - dt);
      if (w.keep.hp > 0 && w.waves > 0 && (w.waveT -= dt) <= 0) { w.waves--; w.waveT = 16; const m = VA.mixFor(Math.min(18, 2 + w.n), w.kingdom); for (let b = 4 + w.n * 1.6; b > 0;) { const t = VA.pickFrom(m); b -= FOES[t].w; spawn(t, { x: W - 95 + rand(-20, 40), hpScale: foeScale() }); w.foeN++; } on.callout('The gates open', 'Reinforcements from the keep', true); VA.audio.play('horn'); }
      if (!w.waves && !G.enemies.length && !G.revive.length && G.allies.length && G.allies.every((q) => q.t.heal)) w.keep.hp = 0; // an empty keep surrenders to clerics
      if (w.keep.hp <= 0 && !w.fell) { w.fell = true; for (let i = 0; i < 7; i++) boomFx(W - 95 + rand(-90, 70), gy - rand(20, 190), 90); for (const e of G.enemies) hurt(e, 1e9, 'army', {}); }
    }
    const mine = G.allies.length, theirs = G.enemies.length + G.revive.length, over = !mine || (!theirs && (!w.keep || w.keep.hp <= 0));
    if (over) { w.endT += dt; if (w.endT > 1.7) { G.running = false; on.warEnd(mine > 0 && !theirs); } } else w.endT = 0;
  }
  // Enemy soldier in a pitched battle: find someone, close in, fight
  function warFoe(e, dt, k) {
    if (G.war.phase !== 'fight') { if (e.f.fly) e.ph += dt * 9; return; }
    if ((e.look = (e.look || 0) - dt) <= 0 || !e.foe || e.foe.gone) { e.look = rand(.2, .35); let bd = 1e9; e.foe = null; for (const a of G.allies) { if (a.gone) continue; const d = Math.abs(a.x - e.x) + Math.abs(a.lane - e.lane) * 26; if (d < bd) { bd = d; e.foe = a; } } }
    const a = e.foe; if (!a) return; const d = a.x - e.x, gap = Math.abs(d) - (e.f.fly ? 0 : e.f.hw + a.f.hw), reach = e.f.range ? e.f.range * (W < 1200 ? .5 : .85) : e.f.fly ? 16 : 10 + e.lane * 6; e.dir = d > 0 ? 1 : -1;
    if (e.f.fly) { e.alt0 ??= e.alt; const low = gap <= 60 ? 42 : e.alt0; e.alt += clamp(low - e.alt, -200 * dt, 120 * dt); e.ph += dt * 10; }
    if (gap > reach) { e.x += Math.min(Math.abs(d), e.spd * k * dt) * e.dir; e.ph += e.spd * k * dt * .115 / Math.sqrt(e.f.s); return; }
    if ((e.atk -= dt * k) > 0) return; e.lunge = 1; e.atk = e.f.rate || 1.15; const dm = e.f.dmg * 1.6 * (1 + .03 * ((G.war.free ? 1 : G.war.n) - 1));
    if (e.f.range) { const T = e.type === 'siege' ? 1.3 : .8, x = e.x + 14 * e.dir, y = e.y - e.f.h * .8, tx = a.x, ty = a.y - a.f.h * .5; G.shots.push({ mark: a, x, y, vx: (tx - x) / T, vy: (ty - y) / T - GRAV * T / 2, t: T, d: dm, big: e.type === 'siege', kid: e.kid, magic: e.type === 'shaman' }); }
    else { hitAlly(a, dm); if (e.type === 'boss' || e.type === 'brute') for (const q of G.allies) if (q !== a && Math.abs(q.x - a.x) < (e.type === 'boss' ? 95 : 45)) hitAlly(q, dm * .55); VA.audio.play('clank'); }
  }
  // Healers tire in long battles, so two stubborn groups can never lock each other up for good
  const healK = () => (G.war ? clamp(1 - (G.war.t - 45) / 45, 0, 1) : 1);
  const warAllies = () => { const n = {}; for (const a of G.allies) if (!a.gone) n[a.id] = (n[a.id] || 0) + 1; return n; };

  function startDemo() { reset('demo'); G.kingdom = VA.KINGDOM_ORDER[Math.floor(Math.random() * 5)]; G.up = { might: 6 }; G.bow = 'swift'; G.arrow = 'fire'; G.maxHp = G.hp = 1e9; G.running = true; }

  function spawn(type, o = {}) {
    const f = FOES[type], kid = G.kingdom, hs = (o.hpScale || 1) * (kid === 'frost' ? 1.18 : 1);
    const boost = type === 'boss' && G.wave ? .55 + .16 * (G.wave.n / 5 - 1) : 1;
    const e = { type, kid, f, x: o.x ?? W + rand(20, 90), lane: rand(0, 1), hp: f.hp * hs * boost, shield: (f.shield || 0) * hs, ph: rand(0, 6), spd: f.speed * rand(.88, 1.12) * (kid === 'dune' ? 1.18 : 1) * (G.wave ? 1 + .014 * (G.wave.n - 1) : 1) * speedK(), stop: f.range ? WALL + f.range * (W < 1200 ? .55 : 1) * rand(.75, 1) : WALL + f.hw * .6 + rand(0, 34), atk: rand(.4, 1), alt: f.fly ? rand(130, 290) : 0, burn: 0, burnD: 0, slow: 0, flash: 0, lunge: 0, stuckA: [], healT: 1, raised: !!o.raised, armor: kid === 'cog' ? 5 : 0 };
    e.max = e.hp; e.y = gy + 6 + e.lane * 40; if (f.fly) e.stop = WALL - 40 + rand(0, 60);
    e.shield0 = e.shield;
    let i = G.enemies.length; while (i > 0 && G.enemies[i - 1].lane > e.lane) i--; G.enemies.splice(i, 0, e);
    if (type === 'boss' && !o.quiet) { on.callout(VA.FOE_NAMES[kid].boss, 'approaches your walls'); VA.audio.play('horn'); }
    return e;
  }
  function horde(n) { const m = VA.mixFor(16, G.kingdom); for (let i = 0; i < n && G.enemies.length < 330; i++) { const e = spawn(VA.pickFrom(m), { x: W + rand(20, 480), hpScale: G.war ? 1 : sandScale() }); if (G.war) { G.war.foeN++; G.war.foeHp += e.max; } } VA.audio.play('horn'); }
  const sandScale = () => 1 + G.t / 300;

  // ---- Shooting ----
  // Angle that lands an arrow of speed v on the target. Falls back to max range when out of reach.
  function solve(v, tx, ty) {
    const a = archer(), dx = Math.max(tx - a.x, 4), dy = a.y - ty, v2 = v * v, d = v2 * v2 - GRAV * (GRAV * dx * dx + 2 * dy * v2);
    if (d < 0) return -Math.PI / 4.3;
    return -Math.atan((v2 - Math.sqrt(d)) / (GRAV * dx));
  }
  // Aim at a moving enemy: lead by the real flight time, and never past the spot where it stops
  function aimAt(v, e) {
    const a = archer(), ty = e.y - e.alt - e.f.h * .55, room = Math.max(0, e.x - e.stop); let tx = e.x, ang = 0;
    for (let i = 0; i < 3; i++) { ang = solve(v, tx, ty); const T = (tx - a.x) / Math.max(60, v * Math.cos(ang)), fall = Math.abs(ty - a.y) / v; tx = e.x - Math.min(room, e.spd * (e.slow > 0 ? .45 : 1) * Math.max(T, fall)); }
    return ang;
  }
  const PULL = () => (VA.save.settings.scheme === 'pull' ? 125 : 190);
  function updateAim() {
    const s = VA.save.settings.scheme, a = archer(), b = BOWS[G.bow];
    if (G.mode === 'demo') return;
    if (s === 'auto') { G.ang = solve(b.speed, input.x, input.y); G.pull = 1; }
    else if (s === 'point') { G.ang = Math.atan2(input.y - a.y, Math.max(input.x - a.x, 1)); G.pull = 1; }
    else if (input.down && input.ringOk) {
      const ox = s === 'pull' ? a.x : input.sx, oy = s === 'pull' ? a.y : input.sy, dx = ox - input.x, dy = oy - input.y, d = Math.hypot(dx, dy);
      G.pull = Math.min(1, d / PULL()); if (d > 8) G.ang = Math.atan2(dy, dx);
    } else G.pull = 0;
  }
  const isDrag = () => VA.save.settings.scheme === 'pull' || VA.save.settings.scheme === 'drag';
  const shotSpeed = (b, p) => b.speed * (.3 + .7 * p);
  function release() {
    if (isDrag() && input.ringOk && !BOWS[G.bow].auto && G.pull > .12) G.queued = { ang: G.ang, pull: G.pull };
    input.down = false;
  }
  function loose(ang, pull) {
    const b = BOWS[G.bow], a = archer(), pow = clamp(b.dmg / 34, .34, 2.4); let type = G.arrow;
    const free = G.mode !== 'campaign', cost = ARROWS[type].focus * clamp(b.dmg * b.shots / 34, .3, 2.2);
    if (cost && !free) { if (G.focus < cost) { type = 'iron'; G.dryT = .5; } else G.focus -= cost; }
    const v = shotSpeed(b, pull), dmg = b.dmg * (1 + .12 * lvl('might')) * (.45 + .55 * pull), R = G.run;
    for (let i = 0; i < b.shots; i++) {
      const an = ang + (b.fan ? (i - (b.shots - 1) / 2) * b.fan : 0) + rand(-b.spread, b.spread), sp = v * rand(.99, 1.01);
      addArrow({ x: a.x + Math.cos(an) * 34, y: a.y + Math.sin(an) * 34, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, type, dmg, pow, pierce: (b.pierce || 0) + (type === 'bodkin' ? 4 : 0), size: b.big || 1, mine: true });
      R.shots++; if (G.mode !== 'demo') VA.save.stats.shots++;
    }
    G.kick = 1; G.spinV = 26; VA.audio.play(G.bow === 'ball' ? 'heavy' : 'shoot');
  }
  function addArrow(o) { if (G.arrows.length > 420) G.arrows.shift(); o.x0 = o.x; o.age = 0; o.seen = null; o.land = gy + 8 + Math.random() * 38; G.arrows.push(o); }

  function doShooting(dt) {
    const b = BOWS[G.bow], rate = b.rate * (1 + .08 * lvl('quick')); G.cd -= dt;
    let want = null;
    if (G.mode === 'demo') { G.demoT = (G.demoT || 0) - dt; let e = null; for (const q of G.enemies) if (q.x < W - 60 && (!e || q.x < e.x)) e = q; if (e && G.demoT <= 0) { G.demoT = .32; G.ang = aimAt(b.speed, e); G.pull = 1; loose(G.ang, 1); } return; }
    if (!isDrag()) { if (input.down || input.tap) want = { ang: G.ang, pull: 1 }; }
    else if (b.auto) { if (input.down && input.ringOk && G.pull > .2) want = { ang: G.ang, pull: G.pull }; }
    else if (G.queued) want = G.queued;
    if (!want) { G.cd = Math.max(G.cd, 0); return; }
    let n = 0; if (G.cd <= 0) input.tap = false; while (G.cd <= 0 && n++ < 4) { loose(want.ang, want.pull); G.cd += 1 / rate; if (G.queued) { G.queued = null; break; } }
  }

  // ---- Damage ----
  function puff(x, y, col, n, sp = 120, life = .5, r = 3) { if (G.parts.length > 520) n = Math.min(n, 1); for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(.2, 1) * sp; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * .35, t: life * rand(.6, 1), life, r: r * rand(.6, 1.4), col, g: 380 }); } }
  function text(x, y, s, col, size = 20) { if (G.texts.length > 36) G.texts.shift(); G.texts.push({ x, y, s, col, size, t: .9 }); }
  function hurt(e, amt, type, o = {}) {
    if (e.gone) return;
    if (e.armor && !o.ap) amt = Math.max(amt * .35, amt - e.armor);
    const real = Math.min(amt, e.hp); e.hp -= amt; if (!o.quiet) e.flash = .07;
    G.run.damage += real; if (G.mode !== 'demo') VA.save.stats.damage += real;
    if (e.hp <= 0) kill(e, type, o);
  }
  function kill(e, type, o) {
    e.gone = true; const R = G.run, S = VA.save.stats, k = KINGDOMS[e.kid], cy = e.y - e.alt - e.f.h * .5, real = G.mode !== 'demo';
    G.dead.push({ e, x: e.x, y: e.y - e.alt, vx: rand(30, 130) * (o.push || 1), vy: rand(-240, -120), rot: 0, vr: rand(2, 5), t: 1.5, ground: e.y }); if (G.dead.length > 90) G.dead.shift();
    puff(e.x, cy, k.main, 6, 160); puff(e.x, cy, k.trim, 3, 160);
    if (e.type === 'boss' || e.type === 'siege') boomFx(e.x, cy, e.type === 'boss' ? 190 : 100);
    if (!real) return;
    if (G.war) G.war.slain[e.type] = (G.war.slain[e.type] || 0) + 1; else G.combo++; G.comboT = 2.6; R.combo = Math.max(R.combo, G.combo); S.combo = Math.max(S.combo, G.combo);
    const c = { 10: 'On a roll', 25: 'Rampage', 50: 'Unstoppable', 100: 'Legendary', 200: 'Pure vibes', 500: 'One-archer army' }[G.combo]; if (c && !G.war) { on.callout(c, `${G.combo} kill streak`, true); VA.audio.play('combo'); }
    R.kills++; S.kills++; R.recent.push(G.t); if (e.type === 'boss') { R.bosses++; S.bosses++; }
    S.byKingdom[e.kid] = (S.byKingdom[e.kid] || 0) + 1; S.byFoe[e.type] = (S.byFoe[e.type] || 0) + 1;
    if (type === 'army') S.army++; else S.byArrow[type] = (S.byArrow[type] || 0) + 1;
    if (G.mode === 'campaign') { const g = Math.max(1, Math.round(e.f.gold * (1 / (1 + .035 * (G.wave.n - 1))) * (e.raised ? .5 : 1) * (1 + .12 * lvl('bounty')) * (1 + Math.min(G.combo, 50) * .006))); R.gold += g; S.gold += g; VA.save.campaign.gold += g; if (g >= 8) text(e.x, cy - 26, `+${g}`, '#ffd25e', 18); }
    if (e.kid === 'grave' && !e.raised && (e.type === 'grunt' || e.type === 'runner' || e.type === 'shield') && Math.random() < .22) G.revive.push({ t: 1.3, x: e.x, type: e.type, s: e.max / e.f.hp });
  }
  function boomFx(x, y, r) { G.bolts.push({ boom: true, x, y, r, t: .32, life: .32 }); puff(x, y, '#ffb347', 12, r * 3.4, .5, 4); puff(x, y, '#5a5059', 7, r * 1.8, .9, 7); shake(r * .035); VA.audio.play('boom'); }
  function shake(v) { if (VA.save.settings.shake && !reduced.matches) G.shake = Math.min(14, G.shake + v); }
  function explode(x, y, r, dmg, type) {
    boomFx(x, y, r);
    for (const e of G.enemies) { const ey = e.y - e.alt - e.f.h * .45, d = Math.hypot(e.x - x, ey - y) - e.f.hw; if (d < r) { const m = dmg * (1 - .5 * clamp(d / r, 0, 1)); if (e.shield > 0) { e.shield -= m * 1.6; hurt(e, m * .5, type, { push: 2.4 }); } else hurt(e, m, type, { push: 2.4 }); } }
  }
  function special(a, x, y, e) {
    const m = 1 + .12 * lvl('might'), p = a.pow;
    if (a.type === 'powder') explode(x, y, 74 + 26 * Math.min(p, 1.6), 44 * p * m, 'powder');
    else if (a.type === 'venom') { const near = G.clouds.find((c) => Math.abs(c.x - x) < 34); if (near) { near.t = 3.4; near.d = Math.min(near.d + 4 * p * m, 42 * m); } else { G.clouds.push({ x, y: Math.min(y + 14, gy + 24), r: 78, t: 3.4, d: 17 * Math.max(p, .5) * m }); if (G.clouds.length > 14) G.clouds.shift(); } }
    else if (a.type === 'void') { if (!G.wells.some((w) => Math.abs(w.x - x) < 110) && G.wells.length < 4) { G.wells.push({ x, y: gy - 50, t: 1.5, d: 34 * Math.max(p, .6) * m }); VA.audio.play('void'); } }
    else if (a.type === 'volt' && e) {
      let cur = e, cx = x, cy = y; const seen = new Set([e]); VA.audio.play('zap');
      for (let i = 0; i < 4; i++) { let best = null, bd = 190; for (const q of G.enemies) { if (q.gone || seen.has(q)) continue; const d = Math.hypot(q.x - cur.x, (q.y - q.alt) - (cur.y - cur.alt)); if (d < bd) { bd = d; best = q; } } if (!best) break; const ny = best.y - best.alt - best.f.h * .5; G.bolts.push({ x: cx, y: cy, x2: best.x, y2: ny, t: .16, life: .16 }); hurt(best, 24 * Math.max(p, .4) * m, 'volt', { ap: true }); seen.add(best); cur = best; cx = best.x; cy = ny; }
    }
  }
  function strike(a, e) {
    const f = e.f, ey = e.y - e.alt, rel = (ey - a.y) / f.h, head = !f.fly && e.type !== 'siege' && rel > .72; (a.seen ||= new Set()).add(e);
    const R = G.run, S = VA.save.stats, real = G.mode !== 'demo' && a.mine;
    if (a.mine && !a.counted) { a.counted = true; R.hits++; if (real) S.hits++; const d = (a.x - a.x0) / 18; if (d > R.longest) R.longest = d; if (real && d > S.longest) S.longest = d; }
    const steep = a.vy > Math.abs(a.vx) * 1.4;
    if (e.shield > 0 && !head && !steep && a.type !== 'bodkin') {
      e.shield -= a.dmg; VA.audio.play('clank'); puff(a.x, a.y, '#f4e7c0', 3, 120, .25, 2);
      if (e.shield <= 0) { e.lunge = 0; puff(e.x - 14, ey - 30, KINGDOMS[e.kid].trim, 8, 200); }
      if (a.type !== 'iron') special(a, a.x, a.y, e); return a.pierce-- <= 0;
    }
    let d = a.dmg; if (head) { d *= 1.8 + .3 * lvl('eagle'); if (a.mine) { R.heads++; if (real) S.heads++; } VA.audio.play('head'); if (a.mine && G.t - (G.headT || 0) > .45) { G.headT = G.t; text(e.x, ey - f.h - 18, 'Headshot', '#fff3cf', 16); } } else VA.audio.play('hit');
    if (a.type === 'fire') { e.burn = 3; e.burnD = Math.max(e.burnD, 13 * Math.max(a.pow, .45) * (1 + .12 * lvl('might'))); }
    if (a.type === 'frost' && e.kid !== 'frost') e.slow = 2.6; else if (a.type === 'frost') e.slow = 1.2;
    if (e.stuckA.length < (G.enemies.length > 120 ? 1 : 4)) e.stuckA.push({ x: a.x - e.x + rand(-3, 6), y: a.y - ey, r: Math.atan2(a.vy, a.vx), type: a.type });
    if (e.type !== 'boss' && e.type !== 'siege' && e.type !== 'brute') e.x += Math.min(7, a.dmg * .07) * a.size;
    puff(a.x, a.y, KINGDOMS[e.kid].main, 2, 90, .3, 2.4);
    hurt(e, d, a.army ? 'army' : a.type, { ap: a.type === 'bodkin' || a.type === 'volt', push: a.size }); special(a, a.x, a.y, e);
    return a.pierce-- <= 0;
  }
  function castleHit(d, x, y) {
    G.hurt = G.unbreakable ? 0 : .7; puff(x, y, '#a79f93', 4, 130, .5, 3); VA.audio.play('wall'); shake(d * .07);
    if (G.unbreakable || G.mode === 'demo') return; G.hp -= d;
    if (G.hp <= 0 && !G.over) { G.hp = 0; G.over = true; G.overT = 1.8; for (let i = 0; i < 5; i++) boomFx(TX + rand(-120, 90), gy - rand(30, 260), 90); }
  }

  // ---- Abilities ----
  function ability(id) {
    if (!G.running || G.over || G.abil[id] > 0 || G.mode === 'demo') return false;
    if (G.war && G.war.phase !== 'fight') return false;
    G.abil[id] = (G.war ? VA.WAR_POWERS : VA.ABILITIES)[id].cd * (G.mode === 'sandbox' ? .3 : 1);
    if (id === 'storm') { G.stormT = 3.2; VA.audio.play('horn'); }
    if (id === 'rally') { G.rallyT = 7; VA.audio.play('horn'); for (const a of G.allies) puff(a.x, a.y - a.f.h, '#ffd25e', 3, 90, .6, 3); }
    if (id === 'medic') { for (const a of G.allies) { a.hp = Math.min(a.max, a.hp + a.max * .4); puff(a.x, a.y - a.f.h * .7, '#8dffc0', 3, 60, .7, 3); } VA.audio.play('win'); }
    if (id === 'freeze') { G.freezeT = 4; G.flashIce = 1; VA.audio.play('freeze'); }
    if (id === 'mend') { G.hp = Math.min(G.maxHp, G.hp + G.maxHp / 3); puff(TX, gy - 150, '#7fe08a', 26, 260, .9, 4); VA.audio.play('win'); }
    return true;
  }

  // ---- Your army ----
  const armyCap = () => (G.war ? 130 : G.mode === 'sandbox' ? 40 : 20);
  const troopScale = () => (1 + .18 * lvl('drill')) * (G.wave ? 1 + .06 * (G.wave.n - 1) : 1.8 * sandScale());
  // Returns '' when a soldier went out, otherwise why not
  function deploy(id) {
    if (!G.running || G.over || G.mode === 'demo') return 'no'; const t = VA.TROOPS[id], c = VA.save.campaign;
    if (G.war && !G.war.free) return 'no'; if (G.allies.length >= armyCap()) return 'full';
    if (G.mode === 'campaign') { if (c.army[id] > 0) c.army[id]--; else if (c.gold >= t.price) c.gold -= t.price; else return 'poor'; }
    const a = addAlly(id, TX + 66); if (G.war) { a.fx = WALL + 60 + a.post * (W - WALL) * .2; G.war.mineN++; G.war.startHp += a.max; }
    VA.save.stats.deployed++; puff(a.x, a.y - 4, '#d8cbb0', 5, 70, .4, 4); VA.audio.play('deploy'); return '';
  }
  function addAlly(id, x) {
    const t = VA.TROOPS[id], f = FOES[t.look], hp = t.hp * (G.war ? 1 + .12 * (G.war.free ? 0 : VA.save.war.up.armour || 0) : troopScale()), a = { id, t, f, x, lane: rand(0, 1), hp, max: hp, spd: t.speed * rand(.92, 1.08) * speedK(), ph: rand(0, 6), post: Math.random(), atk: rand(.1, .4), flash: 0, lunge: 0, dir: 1, held: 0, look: 0, foe: null, run: 0 };
    a.y = gy + 6 + a.lane * 40; let i = G.allies.length; while (i > 0 && G.allies[i - 1].lane > a.lane) i--; G.allies.splice(i, 0, a); return a;
  }
  function hitAlly(a, d, shot) {
    if (a.gone) return; if (G.war) { const o = G.war.formation; if (o === 'wall' && !shot && G.orders[VA.groupOf(a.id)] === 'hold' && VA.groupOf(a.id) === 'inf') d *= .7; if (o === 'loose' && shot) d *= .5; } a.hp -= d; a.flash = .07; puff(a.x + a.f.hw * .5, a.y - a.f.h * .5, '#f3e3bd', 2, 90, .3, 2.4);
    if (a.hp <= 0) { a.gone = true; if (G.war) G.war.lost[a.id] = (G.war.lost[a.id] || 0) + 1; G.dead.push({ e: { kid: 'you', type: a.t.look }, flip: true, x: a.x, y: a.y, vx: rand(-110, -30), vy: rand(-200, -110), rot: 0, vr: -rand(2, 5), t: 1.5, ground: a.y }); puff(a.x, a.y - a.f.h * .5, '#2c7a78', 7, 150); }
  }
  const postOf = (a) => { const back = a.t.ranged || a.t.heal; return G.stance === 'charge' ? W - (back ? 430 : 250) - a.post * 90 : WALL + (back ? 25 + a.post * 90 : 150 + a.post * 130); };
  // Soldiers look towards the enemy side, and only turn round for a foe that is clearly behind them
  const facing = (a) => (a.foe && !a.foe.gone && a.foe.x < a.x - (a.dir < 0 ? 8 : 30) ? -1 : 1);
  function armyStep(dt) {
    const war = G.war, idle = war && war.phase !== 'fight', rk = war && W < 1200 ? .6 : 1, mk = mightK(), sk = G.rallyT > 0 ? 1.4 : 1, KX = W - 178; let far = G.stance === 'charge' ? W - 60 : WALL + (W - WALL) * .42;
    for (const a of G.allies) {
      if (a.gone) continue; a.flash = Math.max(0, a.flash - dt); a.lunge = Math.max(0, a.lunge - dt * 4); a.atk -= dt; const t = a.t; let goal, ord = null;
      if (war) { ord = G.orders[VA.groupOf(a.id)]; goal = idle || ord === 'hold' ? a.fx : ord === 'back' ? WALL + 20 + a.post * 90 : W - 190 - a.post * 90 - (t.ranged || t.heal ? 160 * rk : 0); far = idle ? -1 : ord === 'advance' ? W : ord === 'hold' ? a.fx + 150 * rk : -1; } else goal = postOf(a);
      if (idle) { a.foe = null; } else if (t.heal) {
        if (a.atk <= 0) { a.atk = t.rate; let any = false; for (const q of G.allies) if (q !== a && !q.gone && q.hp < q.max && Math.abs(q.x - a.x) < t.reach) { q.hp = Math.min(q.max, q.hp + t.heal * (war ? healK() : troopScale())); any = true; G.parts.push({ x: q.x, y: q.y - q.f.h, vx: 0, vy: -40, t: .7, life: .7, r: 3.2, col: '#8dffc0', g: 0 }); } if (any) a.lunge = 1; }
        let front = 0; for (const q of G.allies) if (!q.t.heal && !q.t.ranged && q.x > front) front = q.x; if (front && ord !== 'back') goal = Math.min(goal, front - 60);
      } else {
        if ((a.look -= dt) <= 0 || !a.foe || a.foe.gone) { a.look = .25; let bd = 1e9; a.foe = null; for (const e of G.enemies) { if (e.gone || e.x > W || (e.f.fly && !t.ranged && e.alt > 75)) continue; const d = Math.abs(e.x - a.x) - e.f.hw + (t.charge && e.f.range ? -160 : 0) + (war ? Math.abs(e.lane - a.lane) * 26 : 0); if (d < bd) { bd = d; a.foe = e; } } }
        const e = a.foe, gap = e ? Math.abs(e.x - a.x) - e.f.hw - (t.ranged ? 0 : a.f.hw) : 1e9;
        if (e && gap <= (t.ranged ? t.reach * rk : t.reach + (war ? a.post * 8 : 0))) {
          goal = a.x; a.dir = facing(a);
          if (a.atk <= 0) {
            a.atk = t.rate * rand(.9, 1.1); a.lunge = 1; const d = t.dmg * mk;
            if (t.ranged) { const x = a.x + 12 * a.dir, y = a.y - 34, T = clamp(Math.abs(e.x - x) / 900, .2, .8), tx = e.x - (e.x > e.stop && !e.foe ? e.spd * T : 0), ty = e.y - e.alt - e.f.h * .55; addArrow({ x, y, vx: (tx - x) / T, vy: (ty - y) / T - GRAV * T / 2, type: 'iron', army: true, dmg: d, pow: .4, pierce: 0, size: .8 }); }
            else if (t.sweep) { for (const q of G.enemies) if ((!q.f.fly || q.alt < 75) && Math.abs(q.x - (a.x + a.dir * 40)) < t.sweep) smite(q, d, 1.5); shake(1.5); VA.audio.play('clank'); }
            else { const big = t.charge && a.run > 1.1; smite(e, d * (big ? t.charge : 1), big ? 2.4 : 1); if (big) { puff(e.x, e.y - 30, '#fff3cf', 8, 220, .35, 3); shake(3); } VA.audio.play(big ? 'boom' : 'clank'); }
            a.run = 0;
          }
        } else if (e && !t.ranged && e.x < far) goal = e.x;
        else if (war && war.keep && war.keep.hp > 0 && ord === 'advance' && (!e || a.x > KX - 90)) {
          goal = KX - (t.ranged ? 230 * rk + a.post * 90 : a.f.hw + a.post * 22);
          if (a.x >= goal - 8) { goal = a.x; a.dir = 1; if (a.atk <= 0) { a.atk = t.rate; a.lunge = 1; war.keep.hp -= t.dmg * mk; war.keep.flash = .08; puff(KX + rand(0, 30), gy - rand(15, 80), '#a79f93', 3, 110, .4, 3); VA.audio.play('wall'); if (t.ranged) { const T = .6, tx = KX + 60, ty = gy - rand(40, 110); addArrow({ x: a.x + 12, y: a.y - 34, vx: (tx - a.x) / T, vy: (ty - a.y + 34) / T - GRAV * T / 2, type: 'iron', army: true, dmg: 1, pow: .4, pierce: 0, size: .8 }); } } }
        }
      }
      const dx = goal - a.x; if (Math.abs(dx) > 5) { const way = dx > 0 ? 1 : -1; a.dir = ord === 'back' && dx < -40 ? -1 : facing(a); const v = Math.min(Math.abs(dx), a.spd * sk * dt); a.x += v * way; a.ph += way * a.dir * a.spd * dt * .115 / Math.sqrt(a.f.s); a.run += dt; } else { a.dir = facing(a); a.run = 0; }
      a.held = 0;
    }
    compact(G.allies, (a) => !a.gone);
  }
  function smite(e, d, push) { if (e.shield > 0) { e.shield -= d; d *= .35; } if (e.type !== 'boss' && e.type !== 'siege' && e.type !== 'brute') e.x += 4 * push; hurt(e, d, 'army', { push }); }
  // The soldier standing in this enemy's way, if one still has room to hold it back
  function blocker(e) {
    if (e.f.fly || !G.allies.length) return null; const size = e.type === 'boss' ? 4 : e.type === 'brute' || e.type === 'siege' ? 3 : 1, ok = (a) => a && !a.gone && a.held < a.t.block && Math.abs(e.x - a.x) < e.f.hw + a.f.hw + 14 && e.x > a.x - 14;
    let b = ok(e.foe) ? e.foe : null; if (!b) for (const a of G.allies) if (ok(a) && (!b || a.x > b.x)) b = a;
    if (b) b.held += size; return (e.foe = b);
  }
  function fieldCounts() { const n = {}; if (G.mode === 'campaign') for (const a of G.allies) if (!a.gone) n[a.id] = (n[a.id] || 0) + 1; return n; }

  // ---- Step ----
  function step(dt) {
    G.t += dt; const R = G.run; if (G.mode !== 'demo') { R.time += dt; VA.save.stats.time += dt; }
    if (G.over) { G.overT -= dt; if (G.overT <= 0) { G.running = false; on.fallen(); return; } }
    if (G.war) { warStep(dt); if (!G.running) return; } else { updateAim(); if (!G.over) doShooting(dt); }
    G.kick = Math.max(0, G.kick - dt * 9); G.spinV *= Math.pow(.12, dt); G.spin += G.spinV * dt; G.shake *= Math.pow(.002, dt); G.hurt = Math.max(0, G.hurt - dt * 3); G.dryT = Math.max(0, G.dryT - dt); G.flashIce = Math.max(0, (G.flashIce || 0) - dt * 2);
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
    G.focus = Math.min(G.maxFocus, G.focus + dt * (9 + 2 * lvl('focus'))); if (!G.over && G.hp < G.maxHp) G.hp = Math.min(G.maxHp, G.hp + lvl('mason') * G.maxHp * .0022 * dt);
    for (const k in G.abil) G.abil[k] = Math.max(0, G.abil[k] - dt);
    while (R.recent.length && R.recent[0] < G.t - 60) R.recent.shift();

    // Spawning
    if (G.mode === 'campaign') {
      const q = G.wave.queue; while (G.qi < q.length && q[G.qi].t <= G.t) spawn(q[G.qi++].type, { hpScale: G.wave.hpScale });
      if (G.qi >= q.length && !G.enemies.length && !G.revive.length && !G.over) { G.clearT += dt; if (G.clearT > 1.4) { G.running = false; on.waveClear(); return; } } else G.clearT = 0;
    } else if (G.mode === 'sandbox') {
      const I = VA.INTENSITY[G.opt.intensity]; if (G.enemies.length < I.cap) { G.spawnAcc += dt * I.rate * (1 + Math.min(1, G.t / 300)); const m = VA.mixFor(Math.min(20, 3 + G.t / 9), G.kingdom); while (G.spawnAcc > 0) { const t = VA.pickFrom(m); G.spawnAcc -= FOES[t].w; spawn(t, { hpScale: sandScale() }); } }
      if (G.opt.kingdom === 'mixed' && (G.kT -= dt) <= 0) { G.kT = 45; G.kingdom = VA.KINGDOM_ORDER[(VA.KINGDOM_ORDER.indexOf(G.kingdom) + 1) % 5]; on.callout(KINGDOMS[G.kingdom].name, 'join the siege'); VA.audio.play('horn'); }
    } else if (G.mode === 'demo') { G.spawnAcc += dt * 2.6; while (G.spawnAcc > 0) { const t = VA.pickFrom({ grunt: 4, runner: 2, shield: 1, archer: 1, rider: 1, brute: .4, flyer: 1 }); G.spawnAcc -= FOES[t].w; spawn(t); } }
    for (let i = G.revive.length - 1; i >= 0; i--) { const r = G.revive[i]; if ((r.t -= dt) <= 0) { const e = spawn(r.type, { x: r.x, hpScale: r.s * .5, raised: true }); e.max = e.hp; e.shield = 0; puff(r.x, gy, '#7fe0a0', 9, 120, .7); G.revive.splice(i, 1); } }

    // Storm
    if (G.stormT > 0) { G.stormT -= dt; G.stormAcc += dt * (G.war ? 22 : 46); while (G.stormAcc > 1) { G.stormAcc--; addArrow({ x: rand(WALL - 60, W - 40), y: Math.max(-60, gy - 1000), vx: rand(90, 160), vy: 900, type: Math.random() < .35 ? 'fire' : 'iron', dmg: (G.war ? 26 : 34) * (1 + .12 * lvl('might')), pow: .8, pierce: 1, size: 1.1 }); } }

    // Garrison
    const gn = lvl('garrison'); for (let i = 0; i < gn; i++) { G.gT ||= []; G.gT[i] = (G.gT[i] ?? rand(0, 1.5)) - dt; if (G.gT[i] <= 0 && G.enemies.length) { const e = G.enemies[Math.floor(Math.random() * G.enemies.length)]; if (e.x < W - 40) { const x = TX + 82 - i * 34, y = gy - 175, T = clamp((e.x - x) / 900, .35, 1.3), tx = e.x - (e.x > e.stop ? e.spd * T : 0), ty = e.y - e.alt - e.f.h * .55; addArrow({ x, y, vx: (tx - x) / T, vy: (ty - y) / T - GRAV * T / 2, type: 'iron', dmg: 13 * (1 + .12 * lvl('might')), pow: .4, pierce: 0, size: .8 }); G.gT[i] = rand(1.2, 1.8); } } }

    // Arrows (swept in small sub-steps so fast bolts never tunnel)
    for (let i = G.arrows.length - 1; i >= 0; i--) {
      const a = G.arrows[i]; a.age += dt; if (G.parts.length < 280) trail(a); a.vy += GRAV * dt; const sp = Math.hypot(a.vx, a.vy) * dt, n = Math.max(1, Math.ceil(sp / 14)), hx = a.vx * dt / n, hy = a.vy * dt / n; let done = false;
      if (a.type === 'split' && !a.child && a.age > .1 && (a.vy > 120 || a.age > .55)) { for (let j = 0; j < 6; j++) addArrow({ x: a.x, y: a.y, vx: a.vx * (1 + (j - 2.5) * .075), vy: a.vy + rand(-50, 50), type: 'split', child: true, dmg: a.dmg * .55, pow: a.pow, pierce: 0, size: a.size * .75, mine: a.mine, counted: j > 0 }); puff(a.x, a.y, '#ff9ec4', 6, 160, .3, 2.5); G.arrows.splice(G.arrows.indexOf(a), 1); continue; }
      for (let s = 0; s < n && !done; s++) {
        a.x += hx; a.y += hy;
        if (a.y > gy - 330) for (const e of G.enemies) { if (e.gone || Math.abs(e.x - a.x) > e.f.hw + 4) continue; const ey = e.y - e.alt; if (a.y > ey + 3 || a.y < ey - e.f.h - 4 || (a.seen && a.seen.has(e))) continue; if (strike(a, e)) { done = true; break; } }
        if (!done && a.y >= a.land) { done = true; if (a.type !== 'iron' && a.type !== 'split') special(a, a.x, gy + 10, null); if (a.type !== 'powder') { G.stuck.push({ x: a.x, y: a.land, r: Math.atan2(a.vy, a.vx), type: a.type, t: 7, size: a.size }); if (G.stuck.length > 220) G.stuck.shift(); } puff(a.x, a.land, KINGDOMS[G.kingdom].ground[1], 2, 60, .3, 2.4); }
      }
      if (done || a.x > W + 300 || a.x < -200) { const j = G.arrows.indexOf(a); if (j >= 0) G.arrows.splice(j, 1); }
    }

    armyStep(dt);

    // Enemies
    const frozen = G.freezeT > 0; if (frozen) G.freezeT -= dt;
    for (const w of G.wells) { w.t -= dt; for (const e of G.enemies) { const d = w.x - e.x; if (Math.abs(d) < 260 && e.type !== 'boss') { e.x += clamp(d * 3.2, -260, 260) * dt; if (Math.abs(d) < 90) hurt(e, w.d * dt, 'void', { quiet: true, ap: true }); } } }
    for (const c of G.clouds) { c.t -= dt; for (const e of G.enemies) if (!e.f.fly && Math.abs(e.x - c.x) < c.r) hurt(e, c.d * dt, 'venom', { quiet: true, ap: true }); }
    for (const e of G.enemies) {
      if (e.gone) continue; e.flash = Math.max(0, e.flash - dt); e.slow = Math.max(0, e.slow - dt); e.lunge = Math.max(0, e.lunge - dt * 4);
      if (e.burn > 0) { e.burn -= dt; hurt(e, e.burnD * dt, 'fire', { quiet: true, ap: true }); if (Math.random() < dt * 9) G.parts.push({ x: e.x + rand(-9, 9), y: e.y - e.alt - rand(8, e.f.h), vx: 0, vy: -50, t: .4, life: .4, r: 3.6, col: Math.random() < .5 ? '#ff7a2f' : '#ffd25e', g: -80 }); if (e.gone) continue; } else e.burnD = 0;
      if (frozen) continue;
      const k = e.slow > 0 ? .45 : 1;
      if (e.f.heal && (e.healT -= dt) <= 0) { e.healT = 1; for (const q of G.enemies) if (q !== e && !q.gone && Math.abs(q.x - e.x) < 150 && q.hp < q.max) { q.hp = Math.min(q.max, q.hp + e.f.heal * healK()); G.parts.push({ x: q.x, y: q.y - q.f.h, vx: 0, vy: -40, t: .6, life: .6, r: 3, col: '#9dffb8', g: 0 }); } }
      if (G.war) { warFoe(e, dt, k); continue; }
      const foe = blocker(e), hitK = G.wave ? 1 + .035 * (G.wave.n - 1) : 1.3;
      if (foe) { if ((e.atk -= dt * k) <= 0) { e.lunge = 1; e.atk = 1.15; hitAlly(foe, e.f.dmg * hitK * (e.f.range ? .6 : 1)); if (e.type === 'boss') for (const a of G.allies) if (a !== foe && Math.abs(a.x - e.x) < 110) hitAlly(a, e.f.dmg * .6); } continue; }
      if (e.x > e.stop) { e.x -= e.spd * k * dt; e.ph += e.spd * k * dt * .115 / Math.sqrt(e.f.s); if (e.f.fly) e.ph += dt * 5; }
      else if ((e.atk -= dt * k) <= 0) {
        e.lunge = 1; e.atk = e.f.rate || 1.25; const d = e.f.dmg * (G.wave ? 1 + .035 * (G.wave.n - 1) : 1.3);
        if (e.f.range) { const T = e.type === 'siege' ? 1.5 : .95, x = e.x - 16, y = e.y - e.f.h * .8, mark = Math.random() < .6 ? G.allies.find((a) => !a.gone && e.x - a.x > 0 && e.x - a.x < e.f.range * .75) : null, tx = mark ? mark.x : TX + rand(-40, 80), ty = mark ? mark.y - mark.f.h * .5 : gy - rand(50, 200); G.shots.push({ mark, x, y, vx: (tx - x) / T, vy: (ty - y) / T - GRAV * T / 2, t: T, d, big: e.type === 'siege', kid: e.kid, magic: e.type === 'shaman' }); }
        else castleHit(d, WALL - 4, e.y - e.alt - e.f.h * .5);
      } else if (e.f.fly) e.ph += dt * 10;
    }
    for (let i = G.shots.length - 1; i >= 0; i--) { const s = G.shots[i]; s.vy += GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; if ((s.t -= dt) <= 0) { if (!s.mark) castleHit(s.d, s.x, s.y); else { if (Math.abs(s.mark.x - s.x) < 45) hitAlly(s.mark, s.d, true); if (G.war && s.big) { boomFx(s.x, s.y, 45); for (const a of G.allies) if (a !== s.mark && Math.abs(a.x - s.x) < 52) hitAlly(a, s.d * .6, true); } puff(s.x, s.y, '#a79f93', 3, 90, .3, 2.5); } G.shots.splice(i, 1); } }
    for (let i = G.dead.length - 1; i >= 0; i--) { const d = G.dead[i]; d.t -= dt; if (d.y < d.ground || d.vy < 0) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot = Math.min(1.5, d.rot + d.vr * dt); if (d.y >= d.ground) { d.y = d.ground; d.vy = 0; } } else d.rot = Math.min(1.55, d.rot + dt * 5); if (d.t <= 0) G.dead.splice(i, 1); }
    compact(G.enemies, (e) => !e.gone); compact(G.wells, (w) => w.t > 0); compact(G.clouds, (c) => c.t > 0); compact(G.bolts, (b) => (b.t -= dt) > 0); compact(G.stuck, (s) => (s.t -= dt) > 0); compact(G.texts, (t) => { t.y -= 46 * dt; return (t.t -= dt) > 0; });
    compact(G.parts, (p) => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return (p.t -= dt) > 0; });
  }
  function compact(arr, keep) { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; }

  // ---- Render ----
  function render() {
    const px = scale * dpr, key = `${G.kingdom}|${W}|${H}|${gy}|${px}`; if (key !== bgKey) { bgKey = key; bg = A.scenery(W, H, gy, G.kingdom, px); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
    const sx = (Math.random() - .5) * G.shake, sy = (Math.random() - .5) * G.shake; ctx.setTransform(px, 0, 0, px, sx * px, sy * px);
    const base = ctx.getTransform(), at = (x, y, r, s) => { ctx.setTransform(base); ctx.translate(x, y); if (r) ctx.rotate(r); if (s && s !== 1) ctx.scale(s, s); }, back = () => ctx.setTransform(base);
    drawCastle(at, back);
    // shadows
    ctx.fillStyle = 'rgba(15,10,25,.26)'; ctx.beginPath(); for (const a of G.allies) { const r = a.f.hw * 1.05; ctx.moveTo(a.x + r, a.y + 1); ctx.ellipse(a.x, a.y + 1, r, 4 + r * .1, 0, 0, TAU); } for (const e of G.enemies) { const r = e.f.hw * (e.f.fly ? .6 : 1.05); ctx.moveTo(e.x + r, e.y + 1); ctx.ellipse(e.x, e.y + 1, r, 4 + r * .1, 0, 0, TAU); } ctx.fill();
    for (const s of G.stuck) { ctx.globalAlpha = Math.min(1, s.t); at(s.x, s.y + 4, s.r, s.size * .9); ctx.drawImage(A.arrowSprite(s.type), 0, 0, 124, 48, -62, -12, 62, 24); if (s.type === 'fire' && s.t > 4.2 && G.stuck.length < 90) { at(s.x - Math.cos(s.r) * 22, s.y - Math.sin(s.r) * 22 + 4, 0, Math.min(1, s.t - 4.2) * .8); flame(s.x, 15, 7); } } ctx.globalAlpha = 1;
    for (const d of G.dead) { const sp = A.sprite(d.e.kid, d.e.type, true); ctx.globalAlpha = clamp(d.t * 1.6, 0, 1); at(d.x, d.y, d.rot); if (d.flip) ctx.scale(-1, 1); ctx.drawImage(sp.frames[0], -sp.W, -sp.U, sp.w, sp.h); } ctx.globalAlpha = 1; back();
    for (const a of G.allies) {
      const sp = A.sprite('you', a.t.look), fr = ((Math.floor(a.ph / TAU * A.FR) % A.FR) + A.FR) % A.FR, x = a.x + Math.sin(a.lunge * Math.PI) * 9 * a.dir; at(x, a.y); if (a.dir > 0) ctx.scale(-1, 1); ctx.drawImage(a.flash > 0 ? sp.white[fr] : sp.frames[fr], -sp.W, -sp.U, sp.w, sp.h); back();
      if (a.hp < a.max) { const w = Math.min(54, a.f.hw * 2), hy = a.y - a.f.h - 13; ctx.fillStyle = 'rgba(20,14,24,.75)'; ctx.fillRect(x - w / 2 - 1, hy - 1, w + 2, 6); ctx.fillStyle = '#5fd6ff'; ctx.fillRect(x - w / 2, hy, w * clamp(a.hp / a.max, 0, 1), 4); }
    }
    for (const e of G.enemies) {
      const sp = A.sprite(e.kid, e.type, e.shield0 > 0 && e.shield <= 0), fr = ((Math.floor(e.ph / TAU * A.FR) % A.FR) + A.FR) % A.FR, y = e.y - e.alt + (e.f.fly ? Math.sin(G.t * 3 + e.lane * 9) * 6 : 0); let x = e.x - Math.sin(e.lunge * Math.PI) * 9;
      if (x > W + 150) continue;
      if (G.war && e.dir > 0) { at(x, y); ctx.scale(-1, 1); ctx.drawImage(e.flash > 0 ? sp.white[fr] : sp.frames[fr], -sp.W, -sp.U, sp.w, sp.h); back(); } else ctx.drawImage(e.flash > 0 ? sp.white[fr] : sp.frames[fr], x - sp.W, y - sp.U, sp.w, sp.h);
      if (G.freezeT > 0 || e.slow > 0) { ctx.fillStyle = 'rgba(150,225,255,.5)'; ctx.beginPath(); ctx.ellipse(x, y - 3, e.f.hw * 1.2, 8, 0, 0, TAU); ctx.fill(); if (G.freezeT > 0) { ctx.globalAlpha = .4; ctx.fillStyle = '#c4f1ff'; ctx.beginPath(); const h = e.f.h * 1.05, w = e.f.hw * 1.15; ctx.moveTo(x - w, y); ctx.lineTo(x - w * .8, y - h * .8); ctx.lineTo(x, y - h); ctx.lineTo(x + w * .8, y - h * .75); ctx.lineTo(x + w, y); ctx.fill(); ctx.globalAlpha = 1; } }
      for (const s of e.stuckA) { at(x + s.x, y + s.y, s.r, .8); ctx.drawImage(A.arrowSprite(s.type), 0, 0, 116, 48, -56, -12, 58, 24); } if (e.stuckA.length) back();
      if (e.hp < e.max && e.type !== 'boss') { const w = Math.min(60, e.f.hw * 2), hy = y - e.f.h - 13; ctx.fillStyle = 'rgba(20,14,24,.75)'; ctx.fillRect(x - w / 2 - 1, hy - 1, w + 2, 6); ctx.fillStyle = e.hp / e.max > .5 ? '#8ddb62' : e.hp / e.max > .25 ? '#ffc443' : '#ff5a45'; ctx.fillRect(x - w / 2, hy, w * clamp(e.hp / e.max, 0, 1), 4); }
    }
    for (const c of G.clouds) { ctx.globalAlpha = Math.min(1, c.t) * .3; ctx.fillStyle = '#9be348'; for (let i = 0; i < 6; i++) { const a = G.t * .7 + i * 1.7; ctx.beginPath(); ctx.arc(c.x + Math.sin(a) * c.r * .6, c.y - 18 + Math.cos(a * 1.3) * 13, 26 + (i % 3) * 7, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1;
    for (const w of G.wells) { const s = Math.min(1, w.t * 2); for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#b06cff' : '#e0c4ff'; ctx.globalAlpha = .75 * s; ctx.lineWidth = 4 - i * .7; ctx.beginPath(); ctx.ellipse(w.x, w.y, (24 + i * 17) * s, (15 + i * 11) * s, G.t * 5 + i, 0, 4.4); ctx.stroke(); } ctx.globalAlpha = 1; A.disc(ctx, w.x, w.y, 17 * s, '#160a24', 0); }
    // arrows in flight
    for (const a of G.arrows) { const r = Math.atan2(a.vy, a.vx); at(a.x, a.y, r, a.size); if (a.type !== 'iron') { flightFx(a, G.arrows.length < 170); } ctx.drawImage(A.arrowSprite(a.type), -62, -12, 75, 24); if (a.type === 'volt' || a.type === 'powder') flightTop(a); } back();
    for (const s of G.shots) { if (s.big) A.disc(ctx, s.x, s.y, 10, s.kid === 'frost' ? '#bfeaff' : s.kid === 'cog' ? '#3a3a40' : '#8b8791', 2); else if (s.magic) { A.disc(ctx, s.x, s.y, 6, KINGDOMS[s.kid].trim, 1.5); } else { at(s.x, s.y, Math.atan2(s.vy, s.vx), .75); ctx.drawImage(A.arrowSprite('iron'), -62, -12, 75, 24); back(); } }
    for (const b of G.bolts) { const k = b.t / b.life; if (b.boom) { ctx.globalAlpha = k; A.disc(ctx, b.x, b.y, b.r * (1.05 - k * .5), '#ffb347', 0); A.disc(ctx, b.x, b.y, b.r * (.7 - k * .3), '#fff1c4', 0); } else { ctx.globalAlpha = k; for (const [w, c] of [[7, '#6fa8ff'], [2.5, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(b.x, b.y); for (let i = 1; i < 5; i++) ctx.lineTo(b.x + (b.x2 - b.x) * i / 5 + rand(-9, 9), b.y + (b.y2 - b.y) * i / 5 + rand(-9, 9)); ctx.lineTo(b.x2, b.y2); ctx.stroke(); } } } ctx.globalAlpha = 1;
    for (const p of G.parts) { ctx.globalAlpha = clamp(p.t / p.life, 0, 1); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; for (const t of G.texts) { ctx.globalAlpha = clamp(t.t * 2, 0, 1); ctx.font = `800 ${t.size / Math.min(1, scale * 1.5)}px "Trebuchet MS", system-ui, sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,14,24,.85)'; ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.col; ctx.fillText(t.s, t.x, t.y); } ctx.globalAlpha = 1;
    if (G.war && G.war.keep && G.war.keep.hp > 0) { const kp = G.war.keep, x = W - 95, y = gy - 262, w = 150; ctx.fillStyle = 'rgba(20,14,24,.85)'; ctx.fillRect(x - w / 2 - 3, y - 3, w + 6, 16); ctx.fillStyle = kp.flash > 0 ? '#fff' : '#e4574a'; ctx.fillRect(x - w / 2, y, w * clamp(kp.hp / kp.max, 0, 1), 10); }
    if (G.mode !== 'demo' && !G.war && G.running) drawAim();
    ctx.setTransform(px, 0, 0, px, 0, 0);
    if (G.hurt > 0 && G.mode !== 'demo') { const g = ctx.createLinearGradient(0, 0, W * .35, 0); g.addColorStop(0, `rgba(220,40,30,${.3 * G.hurt})`); g.addColorStop(1, 'rgba(220,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * .35, H); }
    if (G.flashIce > 0) { ctx.fillStyle = `rgba(190,235,255,${G.flashIce * .5})`; ctx.fillRect(0, 0, W, H); }
  }
  // ---- Special arrows in flight ----
  // Embers, drips and sparks left behind (runs in the simulation, so it pauses with the game)
  function trail(a) {
    const r = Math.random(), sp = Math.hypot(a.vx, a.vy) || 1, x = a.x - a.vx / sp * 22 * a.size, y = a.y - a.vy / sp * 22 * a.size, p = (col, rad, life, g, vx = 0, vy = 0) => G.parts.push({ x: x + rand(-3, 3), y: y + rand(-3, 3), vx: vx + rand(-14, 14), vy: vy + rand(-14, 14), t: life, life, r: rad, col, g });
    if (a.type === 'fire') { if (r < .42) p(r < .2 ? '#ffd25e' : '#ff6a2a', rand(1.6, 3.4), rand(.25, .5), -60, a.vx * .12, -18); else if (r < .5) p('rgba(70,55,60,.55)', 5, .55, -50); }
    else if (a.type === 'frost') { if (r < .3) p(r < .15 ? '#ffffff' : '#a9e8ff', rand(1.2, 2.6), rand(.35, .7), 50); }
    else if (a.type === 'venom') { if (r < .3) p(r < .15 ? '#c9ff7a' : '#7cc52f', rand(1.6, 3.2), .55, 420); }
    else if (a.type === 'powder') { if (r < .4) p(r < .22 ? '#fff0a0' : '#ffb02e', rand(1, 2.2), .28, 200, rand(-60, 20), rand(-70, 20)); else if (r < .5) p('rgba(90,84,96,.5)', 4.5, .5, -30); }
    else if (a.type === 'void') { if (r < .25) p(r < .12 ? '#e0c4ff' : '#8a45e0', rand(1.4, 2.8), .45, 0); }
    else if (a.type === 'split' && r < .16) p('#ffc4dc', rand(1.2, 2.2), .3, 0);
  }
  // Flickering flame rising from the origin. seed keeps neighbours out of step.
  function flame(seed, h, w) {
    for (const [col, k, sp] of [['#ff5a1f', 1, 17], ['#ff9a2e', .72, 23], ['#fff0a6', .42, 29]]) { const f = 1 + Math.sin(G.t * sp + seed) * .22, lean = Math.sin(G.t * 11 + seed * 2) * w * .4; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w * k, 0); ctx.quadraticCurveTo(-w * k, -h * k * .55, lean, -h * k * f); ctx.quadraticCurveTo(w * k, -h * k * .5, w * k, 0); ctx.quadraticCurveTo(0, w * k * .6, -w * k, 0); ctx.fill(); }
  }
  function streak(col, len, w, al) { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-6, -w); ctx.lineTo(-len, 0); ctx.lineTo(-6, w); ctx.fill(); ctx.globalAlpha = 1; }
  function flightFx(a, full) { // under the arrow, in its own space (tip at 0, flying along +x)
    const col = ARROWS[a.type].color, t = G.t + a.x0 * .01 + a.land * .37;
    if (!full) return streak(col, 96, 4, .35);
    if (a.type === 'fire') {
      ctx.globalAlpha = .22 + Math.sin(t * 31) * .05; ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.arc(-11, 0, 25, 0, TAU); ctx.fill(); ctx.globalAlpha = .95;
      for (const [c, k, s] of [['#ff4e18', 1, 27], ['#ff9a2e', .7, 35], ['#fff0a6', .4, 43]]) { const L = (64 + Math.sin(t * s) * 12) * k, w = 12 * k, y = Math.sin(t * 19 + k * 4) * 4; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(7 * k, 0); ctx.quadraticCurveTo(-6, -w * 1.5, -L * .55, -w * .7 + y); ctx.lineTo(-L * .5, -w * .1 + y * .5); ctx.lineTo(-L, y); ctx.lineTo(-L * .5, w * .3); ctx.lineTo(-L * .7, w * .9 - y * .5); ctx.quadraticCurveTo(-6, w * 1.4, 7 * k, 0); ctx.fill(); } ctx.globalAlpha = 1;
    } else if (a.type === 'frost') {
      streak('#c9f3ff', 88, 5, .4); ctx.strokeStyle = '#eafaff'; ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const q = (t * 1.9 + i / 3) % 1, x = -12 - q * 58, y = Math.sin(t * 6 + i * 2.1) * 7; ctx.globalAlpha = 1 - q; const r = 5.5 * (1 - q * .5); ctx.beginPath(); for (let j = 0; j < 3; j++) { const b = t * 4 + j * Math.PI / 3; ctx.moveTo(x - Math.cos(b) * r, y - Math.sin(b) * r); ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } ctx.stroke(); } ctx.globalAlpha = 1;
    } else if (a.type === 'void') {
      ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = .85 - i * .22; ctx.strokeStyle = i % 2 ? '#e0c4ff' : '#a45cff'; ctx.lineWidth = 2.6 - i * .5; const r = 11 + i * 5 + Math.sin(t * 9 + i) * 1.5; ctx.beginPath(); ctx.arc(-5 - i * 3, 0, r, t * 13 + i * 2.1, t * 13 + i * 2.1 + 3.4); ctx.stroke(); } ctx.globalAlpha = 1; streak('#8a45e0', 80, 6, .35);
    } else if (a.type === 'venom') { ctx.globalAlpha = .3; ctx.fillStyle = col; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-14 - i * 15, Math.sin(t * 14 + i * 1.4) * 4, 8 - i * 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (a.type === 'bodkin') { streak('#fff', 130, 2.6, .6); streak(col, 90, 5, .3); }
    else if (a.type === 'split') { ctx.save(); for (const r of [-.09, 0, .09]) { ctx.save(); ctx.rotate(r); streak(col, 84, 2.6, .5); ctx.restore(); } ctx.restore(); }
    else streak(col, 96, 4, .35);
  }
  function flightTop(a) { // over the arrow
    const n = Math.floor(G.t * 28), h = (i) => { const v = Math.sin((n + a.land * 7) * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v) - .5; };
    if (a.type === 'volt') { for (const [w, c] of [[3.4, '#5a96ff'], [1.3, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); for (const s of [0, 9]) for (let i = 0; i < 6; i++) { const x = 5 - i * 11, y = h(i + s) * 19; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); } }
    else { const r = 6 + h(1) * 5; ctx.fillStyle = '#fff3b0'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10 + h(2), d = i % 2 ? r * .4 : r; ctx.lineTo(5 + Math.cos(q) * d, -3 + Math.sin(q) * d); } ctx.fill(); }
  }
  function drawCastle(at, back) {
    ctx.fillStyle = 'rgba(15,10,25,.25)'; ctx.beginPath(); ctx.ellipse(TX - 10, gy + 20, 185, 16, 0, 0, TAU); ctx.fill();
    ctx.drawImage(cast.cv, TX - cast.ox, gy + 18 - cast.oy, cast.w, cast.h);
    const wv = Math.sin(G.t * 3) * 5; for (const [x, y] of [[TX - 120, gy - 200], [TX - 50, gy - 272]]) { ctx.strokeStyle = '#2b2230'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 58); ctx.stroke(); A.poly(ctx, [[x, y - 58], [x - 19, y - 54 + wv * .4], [x - 40, y - 56 - wv], [x - 33, y - 44 - wv * .6], [x - 40, y - 34 - wv], [x - 19, y - 32 + wv * .4], [x, y - 34]], '#2c7a78', 2); }
    const f = G.hp / G.maxHp; if (f < .7) { ctx.strokeStyle = 'rgba(25,16,24,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(TX + 80, gy - 90); ctx.lineTo(TX + 60, gy - 66); ctx.lineTo(TX + 70, gy - 50); ctx.moveTo(TX + 30, gy - 150); ctx.lineTo(TX + 12, gy - 132); ctx.lineTo(TX + 22, gy - 108); if (f < .4) { ctx.moveTo(TX - 90, gy - 150); ctx.lineTo(TX - 110, gy - 110); ctx.lineTo(TX - 95, gy - 84); ctx.moveTo(TX - 20, gy - 230); ctx.lineTo(TX, gy - 205); ctx.lineTo(TX - 14, gy - 180); } ctx.stroke(); }
    if (f < .4 && Math.random() < .3 && G.running) G.parts.push({ x: TX + rand(-120, 80), y: gy - rand(110, 200), vx: rand(-10, 10), vy: -70, t: 1.3, life: 1.3, r: 11, col: 'rgba(60,50,60,.6)', g: -20 });
    for (let i = 0; i < lvl('garrison'); i++) { at(TX + 78 - i * 34, gy - 126, 0, .82); A.guard(ctx); } back();
    const a = archer(), b = BOWS[G.bow], drag = isDrag() && G.mode !== 'demo'; at(a.x - Math.cos(G.ang) * G.kick * 4, a.y - Math.sin(G.ang) * G.kick * 4, 0, 1.12);
    const draw = drag ? (input.down ? G.pull : 0) : b.auto ? .35 : clamp(1 - G.cd * b.rate, 0, 1) * (input.down || G.mode === 'demo' ? 1 : .4);
    A.hero(ctx, G.bow, G.ang, draw, G.spin, G.cd <= .12 || b.auto ? G.arrow : null); back();
    // parapet in front of the archer
    ctx.fillStyle = '#c4bcae'; ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(TX - 58, gy - 270, 116, 16); ctx.fill(); ctx.stroke();
  }
  function drawAim() {
    const s = VA.save.settings.scheme, a = archer(), drag = isDrag(), b = BOWS[G.bow];
    if (s === 'pull') { ctx.strokeStyle = input.down && input.ringOk ? '#ffd25e' : 'rgba(255,240,205,.85)'; ctx.lineWidth = 4; ctx.setLineDash([14, 9]); ctx.lineDashOffset = -G.t * 22; ctx.beginPath(); ctx.arc(a.x, a.y, 66 + Math.sin(G.t * 4) * 3, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    if (drag && input.down && input.ringOk) {
      const ox = s === 'pull' ? a.x : input.sx, oy = s === 'pull' ? a.y : input.sy, col = `hsl(${50 - G.pull * 42} 100% 62%)`; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(20,14,24,.6)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(input.x, input.y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke(); A.disc(ctx, input.x, input.y, 13, col, 3); if (s === 'drag') A.disc(ctx, ox, oy, 7, '#fff3cf', 3);
    }
    if (VA.save.settings.guide && (!drag || (input.down && G.pull > .1))) {
      const v = shotSpeed(b, drag ? G.pull : 1); let x = a.x, y = a.y, vx = Math.cos(G.ang) * v, vy = Math.sin(G.ang) * v; const n = drag ? 22 : 40, h = .034; ctx.fillStyle = '#fff6de';
      for (let i = 0; i < n; i++) { x += vx * h; vy += GRAV * h; y += vy * h; if (y > gy + 20) break; if (i < 1) continue; ctx.globalAlpha = .62 * (1 - i / n * .75); ctx.beginPath(); ctx.arc(x, y, 3.6 - i * .04, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    }
    if (!drag) { const { x, y } = input, r = input.down ? 15 : 19; for (const [w, c] of [[6, 'rgba(20,14,24,.65)'], [2.6, input.down ? '#ff8a3c' : '#fff6de']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); for (let i = 0; i < 4; i++) { const q = i * TAU / 4; ctx.moveTo(x + Math.cos(q) * (r - 5), y + Math.sin(q) * (r - 5)); ctx.lineTo(x + Math.cos(q) * (r + 8), y + Math.sin(q) * (r + 8)); } ctx.stroke(); } }
  }

  // ---- Loop ----
  let prev = 0, acc = 0, paused = false, slow = 0;
  function frame(now) {
    requestAnimationFrame(frame); const d = Math.min(.1, (now - prev) / 1000); prev = now;
    // Struggling device: drop canvas resolution a notch
    if (G.running && !paused && dpr > 1) { slow = Math.max(0, slow + (d > .024 ? 1 : -1)); if (slow > 70) { slow = 0; quality *= .75; resize(); } }
    if (G.running && !paused) { acc += d * G.speed; let n = 0; while (acc >= 1 / 60 && n++ < 5 * G.speed) { step(1 / 60); acc -= 1 / 60; if (!G.running) break; } if (n >= 5 * G.speed) acc = 0; }
    render(); on.hud();
  }
  return { startWar, form, begin, command, warAllies, sumHp, deploy, armyCap, fieldCounts, on, input, render, start() { resize(); requestAnimationFrame(frame); }, resize, startWave, startSandbox, startDemo, release, ability, horde, spawnBoss: () => { const e = spawn('boss', { hpScale: G.war ? 1 : sandScale() }); if (G.war) { G.war.foeN++; G.war.foeHp += e.max; } }, step, setPaused: (v) => { paused = v; acc = 0; input.down = false; }, isPaused: () => paused, isDrag, archer, toWorld: (x, y) => ({ x: x / scale, y: y / scale }), view: () => ({ W, H, gy, scale }) };
})();
