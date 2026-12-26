'use strict';
// All artwork is drawn in code. Troops are baked into sprite frames once, so big hordes stay cheap.
VA.art = (() => {
  const INK = '#17131c', TAU = Math.PI * 2;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16), g = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
    return `rgb(${g(n >> 16)},${g((n >> 8) & 255)},${g(n & 255)})`;
  };
  function poly(c, pts, fill, lw = 1.8) {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
  }
  function disc(c, x, y, r, fill, lw = 1.8) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
  function oval(c, x, y, rx, ry, fill, rot = 0, lw = 1.8) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
  function limb(c, x1, y1, x2, y2, w, col) {
    c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = w + 3; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }

  // ---- Heads: each kingdom reads at a glance from its silhouette ----
  function head(c, k, x, y, r, boss) {
    const glow = k.head === 'skull' ? '#7fffb0' : k.head === 'cog' ? '#ffcf5a' : INK;
    disc(c, x, y, r, k.skin);
    if (k.head === 'skull') { poly(c, [[x - r * .6, y + r * .6], [x + r * .7, y + r * .6], [x + r * .5, y + r * 1.3], [x - r * .3, y + r * 1.3]], k.skin, 1.4); }
    c.fillStyle = k.head === 'skull' ? INK : glow;
    c.beginPath(); c.arc(x + r * .45, y - r * .02, r * (k.head === 'skull' ? .3 : .17), 0, TAU); c.fill();
    if (k.head === 'skull') { c.fillStyle = glow; c.beginPath(); c.arc(x + r * .48, y, r * .13, 0, TAU); c.fill(); }
    if (k.head === 'horn') {
      c.beginPath(); c.arc(x, y - r * .15, r * 1.08, Math.PI, TAU); c.closePath(); c.fillStyle = k.metal; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      for (const s of [-1, 1]) poly(c, [[x + s * r * .75, y - r * .75], [x + s * r * 1.75, y - r * 1.7], [x + s * r * 1.05, y - r * .3]], '#f0e4c4', 1.6);
    } else if (k.head === 'fur') {
      c.beginPath(); c.arc(x, y - r * .1, r * 1.12, Math.PI, TAU); c.closePath(); c.fillStyle = k.main; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      for (let i = -2; i <= 2; i++) disc(c, x + i * r * .5, y - r * .2, r * .36, k.trim, 1);
      poly(c, [[x + r * .9, y + r * .3], [x + r * .5, y + r * 1.7], [x - r * .3, y + r * .7]], '#c98a4c', 1.4);
    } else if (k.head === 'wrap') {
      oval(c, x - r * .05, y - r * .6, r * 1.25, r * .72, k.trim);
      oval(c, x + r * .1, y - r * .95, r * .8, r * .5, shade(k.trim, .25), 0, 1.4);
      poly(c, [[x + r * .2, y + r * .25], [x + r * 1.05, y + r * .2], [x + r * .5, y + r * 1.2], [x - r * .9, y + r * .9], [x - r * .9, y]], k.trim, 1.4);
      disc(c, x + r * .75, y - r * .75, r * .24, '#e9543b', 1);
    } else if (k.head === 'cog') {
      poly(c, [[x - r, y - r * .2], [x - r * .8, y - r * 1.15], [x + r * .8, y - r * 1.15], [x + r, y - r * .2]], k.metal);
      limb(c, x - r * .1, y - r * 1.2, x - r * .1, y - r * 1.8, 1.5, k.trim); disc(c, x - r * .1, y - r * 1.95, r * .28, '#e9543b', 1);
      c.fillStyle = INK; for (let i = 0; i < 3; i++) c.fillRect(x + r * (.05 + i * .28), y + r * .45, r * .12, r * .4);
    }
    if (boss) {
      const cy = y - r * 1.15;
      poly(c, [[x - r, cy], [x - r * 1.1, cy - r * 1.1], [x - r * .45, cy - r * .5], [x, cy - r * 1.4], [x + r * .45, cy - r * .5], [x + r * 1.1, cy - r * 1.1], [x + r, cy]], '#f4c542', 1.4);
      disc(c, x, cy - r * .35, r * .2, '#e9543b', .8);
    }
  }

  // Everyone is drawn facing right in ~58 unit tall space, then mirrored when baked.
  function human(c, k, type, ph, o = {}) {
    const sw = Math.sin(ph) * 9, bob = Math.abs(Math.cos(ph)) * 2.2, bone = k.head === 'skull', leg = bone ? k.skin : k.dark, lw = bone ? 3 : 5.5;
    const fat = type === 'brute' ? 1.45 : type === 'boss' ? 1.2 : 1;
    c.save(); c.translate(0, -bob);
    if (type === 'boss') poly(c, [[-4, -42], [6, -42], [-8 - sw * .4, -4], [-26 - sw * .5, -8]], k.dark);
    if (type === 'shaman') poly(c, [[-3, -40], [5, -40], [13 + sw * .2, -3], [-13 + sw * .2, -3]], k.main);
    if (!o.mounted && type !== 'shaman') { limb(c, -2, -20, -2 - sw, bob, lw, leg); limb(c, 3, -20, 3 + sw, bob, lw, leg); }
    if (o.mounted) limb(c, 1, -20, 7, -6, lw, leg);
    limb(c, -4 * fat, -36, -9 - sw * .5, -24, bone ? 2.5 : 4.5, bone ? k.skin : shade(k.main, -.2));
    if (type !== 'shaman') {
      poly(c, [[-8 * fat, -40], [8 * fat, -40], [8.5 * fat, -19], [-7.5 * fat, -19]], k.main, 2);
      c.fillStyle = k.trim; c.fillRect(-7.2 * fat, -24, 15 * fat, 3.4);
      if (bone) { c.strokeStyle = k.skin; c.lineWidth = 1.8; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-5, -37 + i * 4); c.lineTo(6, -37 + i * 4); c.stroke(); } }
      if (type === 'brute' || type === 'boss') { disc(c, -8 * fat, -39, 5.5, k.metal); disc(c, 8 * fat, -39, 5.5, k.metal); }
    }
    const small = type === 'brute' || type === 'boss';
    head(c, k, 2, small ? -47 : -48, small ? 6.6 : 7.6, type === 'boss');
    const hx = 13 + sw * .35, hy = -27; // front hand
    const arm = () => limb(c, 5 * fat, -36, hx, hy, bone ? 2.5 : 4.5, bone ? k.skin : k.main);
    if (type === 'archer') {
      c.beginPath(); c.arc(hx - 5, hy, 15, -1.15, 1.15); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#a8713c'; c.stroke();
      c.beginPath(); c.moveTo(hx + 1, hy - 13.6); c.lineTo(hx + 1, hy + 13.6); c.lineWidth = 1; c.strokeStyle = '#f0e8d8'; c.stroke(); arm();
    } else if (type === 'shaman') {
      limb(c, hx, -4, hx + 2, -56, 2.4, '#8a5f36'); disc(c, hx + 2, -60, 5.5, k.trim); disc(c, hx + 1, -61, 2, '#fff', 0); arm();
    } else if (o.mounted) {
      limb(c, -12, -22, 36, -30, 2.2, '#8a5f36'); poly(c, [[34, -34], [46, -31], [35, -27]], k.metal, 1.4); arm();
    } else if (type === 'brute' || type === 'boss') {
      c.save(); c.translate(hx, hy); c.rotate(.35 + sw * .02); limb(c, 0, 10, 0, -26, 3, '#7a5230');
      if (type === 'boss') { poly(c, [[0, -30], [15, -38], [18, -22], [12, -12], [0, -17]], k.metal); poly(c, [[0, -30], [-9, -34], [-9, -14], [0, -17]], k.metal); }
      else { oval(c, 0, -26, 6.5, 10, k.metal); for (const [a, b] of [[7, -30], [7, -22], [-7, -26]]) disc(c, a, b, 1.8, '#e8e0cc', .8); }
      c.restore(); arm();
    } else if (type === 'runner') {
      c.save(); c.translate(hx, hy); c.rotate(.9); poly(c, [[-1.6, 2], [1.6, 2], [1.8, -14], [0, -18], [-1.8, -14]], '#dfe5e8', 1.3); c.restore(); arm();
    } else {
      c.save(); c.translate(hx, hy); c.rotate(.45 + sw * .025);
      if (k.head === 'wrap') { limb(c, 0, 14, 0, -34, 2, '#8a5f36'); poly(c, [[-3.4, -33], [0, -45], [3.4, -33]], '#dfe5e8', 1.3); }
      else if (k.head === 'horn' || k.head === 'fur') { limb(c, 0, 8, 0, -21, 2.4, '#8a5f36'); poly(c, [[0, -24], [11, -29], [12, -13], [0, -16]], '#ccd3d8', 1.5); }
      else { poly(c, [[-2, 0], [2, 0], [2.4, -24], [0, -30], [-2.4, -24]], '#dfe5e8', 1.4); limb(c, -5, 0, 5, 0, 1.6, k.trim); }
      c.restore(); arm();
    }
    c.restore();
  }
  function shieldArt(c, k, broken) {
    if (broken) return;
    poly(c, [[11, -45], [21, -45], [22, -22], [16, -9], [10, -22]], k.trim, 2.2); poly(c, [[13.5, -41], [18.7, -41], [19, -23], [16, -15], [13, -23]], k.main, 0);
    disc(c, 16, -30, 2.8, k.metal, 1.2);
  }
  function mount(c, k, ph) {
    const s = Math.sin(ph) * 11, s2 = Math.cos(ph) * 11, m = k.mount, d = shade(m, -.25), bob = Math.sin(ph * 2) * 2;
    limb(c, -17, -24, -19 + s2, 0, 5, d); limb(c, 15, -24, 17 - s2, 0, 5, d);
    c.save(); c.translate(0, bob);
    limb(c, -24, -32, -35, -24 + s * .3, 4, d); oval(c, 0, -30, 26, 12, m);
    poly(c, [[14, -38], [27, -57], [36, -52], [26, -26]], m); oval(c, 35, -53, 10, 6, m, .35); disc(c, 34, -55, 1.6, k.head === 'skull' ? '#7fffb0' : INK, 0);
    if (k.head === 'fur') { limb(c, 28, -59, 21, -76, 2, '#a88a62'); limb(c, 25, -68, 33, -77, 2, '#a88a62'); limb(c, 24, -70, 14, -75, 2, '#a88a62'); }
    else poly(c, [[26, -58], [28, -67], [32, -58]], m, 1.4);
    poly(c, [[-12, -42], [10, -42], [12, -24], [-14, -24]], k.main, 1.6);
    c.save(); c.translate(-2, -20); human(c, k, 'grunt', 0, { mounted: true }); c.restore();
    c.restore();
    limb(c, -14, -24, -16 + s, 0, 5, m); limb(c, 18, -24, 20 - s, 0, 5, m);
  }
  function flyer(c, k, ph) {
    if (k.head === 'cog') {
      oval(c, 0, -34, 20, 23, k.main); oval(c, 0, -34, 8, 23, k.trim, 0, 1.4); limb(c, -10, -14, -7, -4, 1, '#ddd'); limb(c, 10, -14, 7, -4, 1, '#ddd');
      poly(c, [[-10, -5], [10, -5], [7, 7], [-7, 7]], '#8a5f36'); disc(c, 0, 10, 4.5, '#333'); return;
    }
    const f = Math.sin(ph) * 20, m = k.head === 'fur' ? '#eef4f7' : k.head === 'skull' ? '#5c4f86' : k.head === 'wrap' ? '#6e4a30' : '#57424c';
    poly(c, [[-3, -20], [-12, -34 - f], [-34, -24 - f], [-24, -18 - f * .4], [-14, -14]], shade(m, -.25)); oval(c, 0, -17, 15, 8.5, m, -.1);
    poly(c, [[-13, -18], [-26, -22], [-24, -12]], m); disc(c, 15, -22, 7, m); poly(c, [[20, -24], [29, -20], [20, -18]], k.trim, 1.3);
    disc(c, 17, -24, 1.7, k.head === 'skull' ? '#7fffb0' : '#fff', 0.8); poly(c, [[4, -20], [-4, -38 - f], [-26, -32 - f], [-16, -20 - f * .4], [-7, -14]], m);
  }
  function siege(c, k, ph) {
    const steam = k.head === 'cog', wood = k.head === 'skull' ? '#d3cfbd' : k.head === 'fur' ? '#8296a3' : '#8a5f36';
    if (steam) { c.save(); c.translate(-2, -34); c.rotate(-.35); poly(c, [[-26, -12], [30, -9], [30, 9], [-26, 12]], k.metal, 2.2); poly(c, [[28, -12], [37, -12], [37, 12], [28, 12]], k.trim, 2); c.restore(); limb(c, -24, -44, -24, -64, 6, k.mount); }
    else { limb(c, -14, -20, 4, -56, 5, wood); limb(c, 14, -20, 4, -56, 5, wood); c.save(); c.translate(4, -44); c.rotate(-.75); limb(c, 22, 0, -36, 0, 4.5, wood); disc(c, -38, -5, 8.5, k.head === 'fur' ? '#bfeaff' : '#8b8791', 2); c.restore(); }
    poly(c, [[-36, -24], [34, -24], [38, -13], [-38, -13]], wood, 2.2); c.fillStyle = k.trim; c.fillRect(-30, -20, 60, 3);
    limb(c, -30, -24, -30, -72, 2, wood); poly(c, [[-31, -73], [-52, -67], [-31, -58]], k.main, 1.6);
    for (const x of [-24, 24]) { disc(c, x, -10, 11, shade('#8a5f36', -.3), 2.2); c.lineWidth = 2; c.strokeStyle = k.trim; for (let i = 0; i < 3; i++) { const a = ph / 2 + i * TAU / 6; c.beginPath(); c.moveTo(x - Math.cos(a) * 8, -10 - Math.sin(a) * 8); c.lineTo(x + Math.cos(a) * 8, -10 + Math.sin(a) * 8); c.stroke(); } disc(c, x, -10, 2.6, k.metal, 1); }
  }
  function drawFoe(c, kid, type, ph, broken) {
    const k = VA.KINGDOMS[kid], s = VA.FOES[type].s;
    c.save(); c.scale(s, s); c.lineJoin = 'round';
    if (type === 'rider') mount(c, k, ph); else if (type === 'flyer') flyer(c, k, ph); else if (type === 'siege') siege(c, k, ph);
    else { human(c, k, type, ph); if (type === 'shield') shieldArt(c, k, broken); }
    c.restore();
  }

  // ---- Sprite cache ----
  const cache = new Map(), FR = 8; let res = 1.6;
  const BOX = { rider: [62, 96, 14], flyer: [44, 64, 22], siege: [62, 88, 10], boss: [48, 84, 8], brute: [40, 78, 8] };
  function sprite(kid, type, broken) {
    const key = kid + type + (broken ? 1 : 0); let sp = cache.get(key);
    if (!sp) {
      const s = VA.FOES[type].s, [bw, bh, bd] = BOX[type] || [42, 80, 8], W = bw * s, U = bh * s, D = bd * s, frames = [], white = [];
      for (let i = 0; i < FR; i++) {
        const cv = mk(W * 2 * res, (U + D) * res), c = cv.getContext('2d');
        c.setTransform(-res, 0, 0, res, W * res, U * res); drawFoe(c, kid, type, (i / FR) * TAU, broken); frames.push(cv);
        const w = mk(cv.width, cv.height), wc = w.getContext('2d'); wc.drawImage(cv, 0, 0); wc.globalCompositeOperation = 'source-atop'; wc.fillStyle = '#fff'; wc.fillRect(0, 0, w.width, w.height); white.push(w);
      }
      sp = { frames, white, W, U, w: W * 2, h: U + D }; cache.set(key, sp);
    }
    return sp;
  }
  function setRes(r) { r = Math.max(1, Math.min(2.4, r)); if (Math.abs(r - res) > .2) { res = r; cache.clear(); } }

  // ---- Arrows ----
  function arrow(c, type, len = 46, simple) {
    const a = VA.ARROWS[type], col = a.color;
    c.lineCap = 'round';
    if (!simple) { c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-4, 0); c.stroke(); }
    c.strokeStyle = '#a8743f'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-4, 0); c.stroke();
    const f = type === 'iron' ? '#e9e2d0' : col;
    poly(c, [[-len - 4, -5], [-len + 9, -1], [-len + 13, -1], [-len + 4, -5]], f, 1); poly(c, [[-len - 4, 5], [-len + 9, 1], [-len + 13, 1], [-len + 4, 5]], f, 1);
    if (type === 'powder') { disc(c, -7, 0, 7, '#4b4650', 1.6); disc(c, -9, -2, 2, col, 0); limb(c, -1, 0, 4, -3, 1.4, col); }
    else if (type === 'bodkin') poly(c, [[-14, -2.6], [8, 0], [-14, 2.6]], col, 1.3);
    else if (type === 'split') for (const y of [-4, 0, 4]) poly(c, [[-9, y - 2.4], [3 - Math.abs(y) * .6, y], [-9, y + 2.4]], col, 1);
    else if (type === 'volt') poly(c, [[-13, -5], [-3, -3], [-5, 0], [7, 0], [-4, 5], [-2, 1], [-13, 3]], col, 1.2);
    else if (type === 'void') { disc(c, -5, 0, 6.5, '#241038', 1.4); disc(c, -5, 0, 3.4, col, 0); }
    else if (type === 'venom') { poly(c, [[-10, -5.5], [4, 0], [-10, 5.5]], col, 1.3); disc(c, -9, 6, 2, col, .8); }
    else if (type === 'frost') poly(c, [[-13, 0], [-6, -6], [6, 0], [-6, 6]], col, 1.3);
    else poly(c, [[-10, -5], [4, 0], [-10, 5], [-7, 0]], type === 'iron' ? '#e4eaee' : col, 1.3);
    if (type === 'fire') { poly(c, [[2, -4], [-8, -9], [-6, -5], [-18, -7], [-12, 0], [-18, 6], [-6, 5], [-8, 9], [2, 4]], '#ff7a2f', 0); poly(c, [[1, -2], [-10, -4], [-10, 4], [1, 2]], '#ffe07a', 0); }
  }
  const arrowSprites = {};
  function arrowSprite(type) {
    if (!arrowSprites[type]) { const cv = mk(150, 48), c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 124, 24); arrow(c, type); arrowSprites[type] = cv; }
    return arrowSprites[type];
  }

  // Bow drawn pointing along +x with the string pulled back by `pull` (0..1)
  function bow(c, id, pull = 0, spin = 0) {
    const L = id === 'ball' ? 40 : id === 'long' ? 37 : 32, wood = { long: '#9a6234', swift: '#2f8f86', tri: '#3f6fb0', gat: '#8b8f98', ball: '#6d4a2c', dragon: '#c4402f' }[id], str = -4 - pull * 24;
    const limbPath = () => { c.beginPath(); c.moveTo(-5, -L); c.quadraticCurveTo(5, -L * .82, 11 - pull * 3, -L * .42); c.quadraticCurveTo(15, -8, 10, 0); c.quadraticCurveTo(15, 8, 11 - pull * 3, L * .42); c.quadraticCurveTo(5, L * .82, -5, L); };
    if (id === 'gat' || id === 'dragon') {
      poly(c, [[-30, -7], [18, -7], [18, 7], [-30, 7]], '#4a4e58', 2); c.strokeStyle = '#e7b84d'; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const y = Math.sin(spin + i * TAU / 4) * 8; limb(c, 14, y, 40, y, 2.4, i % 2 ? '#a9aeb8' : '#7d828d'); }
      poly(c, [[30, -11], [35, -11], [35, 11], [30, 11]], id === 'dragon' ? '#e7b84d' : '#6b707b', 1.6);
      disc(c, -20, 0, 9, '#8a5f36', 2); disc(c, -20, 0, 3, '#e7b84d', 1);
    }
    if (id === 'ball') { poly(c, [[-34, -5], [22, -5], [22, 5], [-34, 5]], '#8a5f36', 2); disc(c, -24, 0, 7, '#b98d45', 1.6); }
    c.beginPath(); c.moveTo(-5, -L); c.lineTo(str, 0); c.lineTo(-5, L); c.strokeStyle = '#fff6e0'; c.lineWidth = 1.5; c.stroke();
    c.lineJoin = 'round'; c.lineCap = 'round';
    limbPath(); c.strokeStyle = INK; c.lineWidth = id === 'ball' ? 10 : 7.6; c.stroke(); limbPath(); c.strokeStyle = wood; c.lineWidth = id === 'ball' ? 6.4 : 4.2; c.stroke();
    limb(c, 10, -6, 10, 6, 4.5, id === 'dragon' ? '#f4c542' : '#4b3222');
    if (id === 'dragon') for (const s of [-1, 1]) poly(c, [[2, s * L * .8], [13, s * L * .95], [9, s * L * .6]], '#f4c542', 1.4);
    if (id === 'tri') for (const s of [-1, 1]) disc(c, 11, s * 13, 2.8, '#dfe8f4', 1);
  }

  // ---- Icons for buttons (returned as data URLs) ----
  const icons = {};
  function icon(kind, id) {
    const key = kind + id; if (icons[key]) return icons[key];
    const cv = mk(112, 112), c = cv.getContext('2d'); c.translate(56, 56); c.lineJoin = 'round';
    if (kind === 'arrow') { c.rotate(-Math.PI / 4); c.scale(2.15, 2.15); c.translate(21, 0); arrow(c, id, 42); }
    else if (kind === 'bow') { c.rotate(-Math.PI / 4); c.scale(1.22, 1.22); c.translate(-3, 0); bow(c, id, .45, .6); if (id !== 'gat' && id !== 'dragon') { c.save(); c.translate(28, 0); arrow(c, 'iron', 42); c.restore(); } }
    else if (kind === 'foe') { const [kid, t] = id.split(':'), h = t === 'siege' ? 92 : t === 'flyer' ? 66 : t === 'rider' ? 100 : VA.FOES[t].h * 1.18; const s = 104 / h; c.translate(t === 'rider' ? 2 : 0, t === 'flyer' ? 34 : 50); c.scale(-s, s); drawFoe(c, kid, t, .9); }
    else if (kind === 'crest') crest(c, id, 44);
    else if (id === 'storm') { for (const [x, y] of [[-22, -8], [4, 8], [28, -12]]) { c.save(); c.translate(x, y + 26); c.rotate(1.9); c.scale(1.25, 1.25); arrow(c, 'fire', 34); c.restore(); } }
    else if (id === 'freeze') { c.lineCap = 'round'; for (const [w, col] of [[13, INK], [7, '#bff0ff']]) { c.lineWidth = w; c.strokeStyle = col; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -42); c.moveTo(-11, -36); c.lineTo(0, -25); c.lineTo(11, -36); c.stroke(); c.restore(); } } }
    else if (id === 'mend') { poly(c, [[-34, 38], [-34, -16], [-40, -16], [-40, -38], [-24, -38], [-24, -28], [-9, -28], [-9, -38], [9, -38], [9, -28], [24, -28], [24, -38], [40, -38], [40, -16], [34, -16], [34, 38]], '#b9b2a4', 4); poly(c, [[-7, 26], [-7, 10], [-22, 10], [-22, -4], [-7, -4], [-7, -19], [7, -19], [7, -4], [22, -4], [22, 10], [7, 10], [7, 26]], '#5fd07a', 3); }
    else if (kind === 'up') upIcon(c, id);
    return (icons[key] = cv.toDataURL());
  }
  function upIcon(c, id) {
    if (id === 'might') { c.rotate(.7); poly(c, [[-7, 18], [-7, -30], [0, -46], [7, -30], [7, 18]], '#dfe5e8', 4); limb(c, -20, 20, 20, 20, 7, '#f0a13a'); limb(c, 0, 24, 0, 42, 7, '#8a5f36'); }
    else if (id === 'quick') for (const x of [-26, 0, 26]) poly(c, [[x - 14, -28], [x + 8, 0], [x - 14, 28], [x - 2, 28], [x + 20, 0], [x - 2, -28]], x === 26 ? '#ffd23f' : '#ff8a3c', 3.5);
    else if (id === 'walls') { for (let r = 0; r < 4; r++) for (let i = -1; i < 2; i++) { const x = i * 28 + (r % 2 ? 7 : -7); poly(c, [[x - 13, -36 + r * 18], [x + 13, -36 + r * 18], [x + 13, -20 + r * 18], [x - 13, -20 + r * 18]], (r + i) % 2 ? '#b9b2a4' : '#958e82', 3); } }
    else if (id === 'focus') { poly(c, [[0, -44], [30, -8], [0, 44], [-30, -8]], '#3fb8d5', 4); poly(c, [[0, -34], [14, -8], [0, 28], [-10, -8]], '#a8f0ff', 0); }
    else if (id === 'garrison') { c.scale(1.7, 1.7); c.translate(-4, 30); human(c, { main: '#2c7a78', dark: '#1d4f50', trim: '#f3e3bd', skin: '#e8bd9b', metal: '#aab', head: 'none' }, 'archer', 0); }
    else if (id === 'eagle') { oval(c, 0, 0, 44, 27, '#f3ead6', 0, 4); disc(c, 0, 0, 19, '#ff8a3c', 3); disc(c, 0, 0, 8, INK, 0); disc(c, 7, -7, 4, '#fff', 0); }
    else if (id === 'mason') { c.rotate(-.6); limb(c, 0, -14, 0, 42, 8, '#8a5f36'); poly(c, [[-28, -36], [22, -36], [32, -24], [22, -12], [-28, -12]], '#a9aeb8', 4); }
    else for (const [x, y] of [[-14, 18], [16, 20], [0, -4]]) { disc(c, x, y, 21, '#f4c542', 4); disc(c, x, y, 12, '#e09a24', 0); }
  }
  function crest(c, kid, r) {
    const k = kid === 'you' ? { main: '#2c7a78', trim: '#f3e3bd' } : VA.KINGDOMS[kid];
    poly(c, [[-r * .8, -r], [r * .8, -r], [r * .8, r * .1], [0, r], [-r * .8, r * .1]], k.trim, r * .09); poly(c, [[-r * .62, -r * .82], [r * .62, -r * .82], [r * .62, 0], [0, r * .74], [-r * .62, 0]], k.main, 0);
    if (kid === 'you') { c.save(); c.scale(r / 62, r / 62); c.translate(-6, -8); bow(c, 'long', .5); c.translate(26, 0); arrow(c, 'iron', 42); c.restore(); }
    else head(c, k, 0, -r * .1, r * .32);
  }

  // ---- Scenery (baked per kingdom and per screen size) ----
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
  function ridge(c, W, base, amp, seed, fill, bottom, jag) {
    const r = rng(seed), p = [r() * 9, r() * 9, r() * 9]; c.beginPath(); c.moveTo(0, bottom);
    for (let x = 0; x <= W; x += jag ? 26 : 10) { let y = Math.sin(x * .0041 + p[0]) * .6 + Math.sin(x * .0093 + p[1]) * .3 + Math.sin(x * .0021 + p[2]) * .5; if (jag) y += (r() - .5) * .9; c.lineTo(x, base - (y * .5 + .5) * amp); }
    c.lineTo(W, bottom); c.closePath(); c.fillStyle = fill; c.fill();
  }
  function tree(c, x, y, s, kid) {
    const k = VA.KINGDOMS[kid]; c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 1, 26, 5, 0, 0, TAU); c.fill();
    if (kid === 'frost') { limb(c, 0, 0, 0, -16, 5, '#4a382c'); for (let i = 0; i < 3; i++) { poly(c, [[-26 + i * 6, -14 - i * 19], [26 - i * 6, -14 - i * 19], [0, -48 - i * 19]], k.tree, 2); poly(c, [[-9 + i, -36 - i * 19], [9 - i, -36 - i * 19], [0, -48 - i * 19]], '#fff', 0); } }
    else if (kid === 'dune') { limb(c, 0, 0, 7, -58, 5, '#8a5f36'); for (const a of [-2.8, -2.2, -1.2, -.4, .2]) { c.beginPath(); c.moveTo(7, -58); c.quadraticCurveTo(7 + Math.cos(a) * 24, -64 + Math.sin(a) * 26, 7 + Math.cos(a) * 40, -48 + Math.sin(a) * 18); c.lineWidth = 6; c.strokeStyle = k.tree; c.stroke(); } }
    else if (kid === 'grave' || kid === 'cog') { limb(c, 0, 0, 2, -40, 5, k.tree); limb(c, 1, -24, -17, -46, 3, k.tree); limb(c, 2, -34, 18, -60, 3, k.tree); limb(c, 2, -40, -4, -64, 2.5, k.tree); }
    else { limb(c, 0, 0, 0, -26, 6, '#4a3022'); for (const [a, b, q] of [[-15, -36, 15], [15, -38, 16], [0, -52, 20]]) disc(c, a, b, q, k.tree, 2); disc(c, 4, -58, 9, shade(k.tree, .15), 0); }
    c.restore();
  }
  function enemyKeep(c, x, y, kid) {
    const k = VA.KINGDOMS[kid], st = shade(k.hills[2], .12), st2 = shade(k.hills[2], -.2); c.save(); c.translate(x, y);
    const tower = (tx, w, h) => { poly(c, [[tx - w, 0], [tx - w, -h], [tx + w, -h], [tx + w, 0]], st, 2.5); poly(c, [[tx - w - 5, -h], [tx - w - 5, -h - 14], [tx + w + 5, -h - 14], [tx + w + 5, -h]], st2, 2.5); poly(c, [[tx - w - 4, -h - 14], [tx, -h - 62], [tx + w + 4, -h - 14]], k.main, 2.5); c.fillStyle = k.trim; c.fillRect(tx - 3, -h + 14, 6, 15); limb(c, tx, -h - 62, tx, -h - 84, 1.4, '#ccc'); poly(c, [[tx, -h - 84], [tx - 20, -h - 77], [tx, -h - 70]], k.trim, 1.3); };
    tower(-62, 17, 100); tower(62, 17, 100); poly(c, [[-62, 0], [-62, -72], [62, -72], [62, 0]], st, 2.5); tower(0, 24, 136);
    poly(c, [[-18, 0], [-18, -30], [0, -44], [18, -30], [18, 0]], '#120d14', 2.5); c.strokeStyle = k.trim; c.lineWidth = 2; for (let i = -10; i < 14; i += 7) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, -32); c.stroke(); }
    c.restore();
  }
  function scenery(W, H, gy, kid, scale) {
    const k = VA.KINGDOMS[kid], cv = mk(W * scale, H * scale), c = cv.getContext('2d'), r = rng(77 + kid.length * 31); c.scale(scale, scale);
    const top = Math.max(0, gy - 900), g = c.createLinearGradient(0, top, 0, gy); g.addColorStop(0, k.sky[0]); g.addColorStop(.6, k.sky[1]); g.addColorStop(1, k.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (kid === 'grave') { c.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { c.globalAlpha = r() * .7; c.fillRect(r() * W, r() * (gy - 250), 2.2, 2.2); } c.globalAlpha = 1; }
    const sx = W * .68, sy = gy - (kid === 'dune' ? 400 : 270), gl = c.createRadialGradient(sx, sy, 20, sx, sy, 420); gl.addColorStop(0, k.sun); gl.addColorStop(.14, k.sun + '88'); gl.addColorStop(1, k.sun + '00'); c.fillStyle = gl; c.fillRect(0, 0, W, H); disc(c, sx, sy, 62, k.sun, 0);
    if (kid === 'grave') disc(c, sx + 22, sy - 12, 50, 'rgba(42,53,82,.35)', 0);
    c.fillStyle = 'rgba(255,255,255,.17)'; for (let i = 0; i < 7; i++) { const x = r() * W, y = gy - 330 - r() * 330, w = 90 + r() * 150; c.beginPath(); for (let j = 0; j < 5; j++) { const cx = x + (j - 2) * w * .22, q = w * (.1 + .07 * (2 - Math.abs(j - 2))) + r() * 5; c.moveTo(cx + q, y); c.arc(cx, y, q, 0, Math.PI, true); } c.fill(); }
    ridge(c, W, gy - 90, 190, 11, k.hills[0], H, true); ridge(c, W, gy - 45, 150, 23, k.hills[1], H); 
    ridge(c, W, gy - 12, 100, 37, k.hills[2], H);
    enemyKeep(c, W - 95, gy + 4, kid);
    for (let i = 0; i < 9; i++) tree(c, 380 + r() * (W - 620), gy - 2 + r() * 5, .7 + r() * .6, kid);
    const gg = c.createLinearGradient(0, gy, 0, H); gg.addColorStop(0, k.ground[0]); gg.addColorStop(Math.min(1, 150 / (H - gy)), k.ground[1]); gg.addColorStop(1, shade(k.ground[1], -.35)); c.fillStyle = gg; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(0, gy, W, 2.5);
    for (let i = 0; i < W / 9; i++) { const x = r() * W, y = gy + 4 + r() * r() * (H - gy); c.globalAlpha = .4; c.strokeStyle = r() > .5 ? k.ground[1] : shade(k.ground[0], .2); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - 7); c.moveTo(x + 4, y); c.lineTo(x + 8, y - 5); c.stroke(); } c.globalAlpha = 1;
    return cv;
  }

  // The player's castle. x = tower centre; the wall front sits at x + 95.
  function castle(scale, ph) {
    const w = 330, h = 460, cv = mk(w * scale, h * scale), c = cv.getContext('2d'); c.scale(scale, scale); c.translate(170, 420); c.lineJoin = 'round';
    const S = '#a79f93', D = '#857d73', L = '#c4bcae';
    const block = (x0, x1, y0, y1, seed) => { poly(c, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], S, 3); const r = rng(seed); for (let y = y1 + 6; y < y0 - 8; y += 16) for (let x = x0 + 5; x < x1 - 16; x += 26) if (r() > .5) { c.fillStyle = r() > .5 ? D : L; c.fillRect(x + r() * 5, y, 17, 9); } c.fillStyle = 'rgba(30,22,40,.2)'; c.fillRect(x0 + 1, y1, (x1 - x0) * .28, y0 - y1); };
    const merlons = (x0, x1, y, n) => { poly(c, [[x0, y], [x0, y - 12], [x1, y - 12], [x1, y]], L, 3); const s = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n; i++) poly(c, [[x0 + i * 2 * s, y - 12], [x0 + i * 2 * s, y - 28], [x0 + (i * 2 + 1) * s, y - 28], [x0 + (i * 2 + 1) * s, y - 12]], L, 3); };
    block(-160, -78, 0, -190, 5); merlons(-166, -72, -190, 4);
    block(-90, 90, 0, -118, 9); merlons(-96, 98, -118, 7);
    block(-42, 42, 0, -262, 13); poly(c, [[-42, -246], [-56, -266], [56, -266], [42, -246]], D, 3); merlons(-58, 58, -262, 5);
    poly(c, [[44, 0], [44, -46], [64, -64], [84, -46], [84, 0]], '#4b3222', 3); c.strokeStyle = INK; c.lineWidth = 2; for (const x of [54, 64, 74]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -52); c.stroke(); }
    for (const [x, y] of [[0, -190], [-118, -130]]) { poly(c, [[x - 6, y], [x - 6, y - 24], [x, y - 32], [x + 6, y - 24], [x + 6, y]], '#241a26', 2); }
    c.save(); c.translate(0, -120); poly(c, [[-20, -40], [20, -40], [20, 14], [0, 28], [-20, 14]], '#2c7a78', 2.5); c.scale(.42, .42); c.translate(-8, -30); bow(c, 'long', .4); c.restore();
    return { cv, w, h, ox: 170, oy: 420 };
  }
  function hero(c, bowId, ang, pull, spin, loaded) {
    // The archer on the tower. Origin = shoulder / bow pivot.
    c.lineJoin = 'round';
    poly(c, [[-9, -8], [-3, -10], [-24, 34], [-30 , 30]], '#1d5553', 2);
    poly(c, [[-9, -9], [8, -9], [9, 30], [-10, 30]], '#2c7a78', 2.4); c.fillStyle = '#f3e3bd'; c.fillRect(-9, 12, 18, 4);
    disc(c, 1, -19, 9.5, '#e8bd9b', 2); poly(c, [[-11, -14], [-12, -28], [-1, -35], [11, -25], [6, -23], [-3, -20], [-5, -10]], '#226866', 2.2); disc(c, 6, -19, 1.4, INK, 0);
    c.save(); c.rotate(ang); const str = 16 - pull * 24; c.translate(20, 0);
    bow(c, bowId, pull, spin); if (loaded) { c.translate(str + 6 + (bowId === 'ball' ? 10 : 0), 0); if (bowId !== 'gat' && bowId !== 'dragon') arrow(c, loaded, 40); }
    c.restore();
    limb(c, 2, -3, Math.cos(ang) * 27, Math.sin(ang) * 27, 5, '#2c7a78'); limb(c, -4, -3, Math.cos(ang) * (14 - pull * 22), Math.sin(ang) * (14 - pull * 22), 5, '#226866');
  }
  const guardK = { main: '#2c7a78', dark: '#1d4f50', trim: '#f3e3bd', skin: '#e8bd9b', metal: '#aab', head: 'none' };
  return { sprite, setRes, arrow, arrowSprite, bow, icon, scenery, castle, hero, disc, poly, FR, INK, guard: (c) => human(c, guardK, 'archer', 0) };
})();
