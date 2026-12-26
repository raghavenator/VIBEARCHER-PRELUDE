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

  // ---- Body parts ----
  // Fill plus a lit right edge and shaded left edge, clipped to the shape
  function solid(c, pts, fill, lw = 2) {
    poly(c, pts, fill, 0); c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
    const xs = pts.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs), g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, 'rgba(20,8,40,.42)'); g.addColorStop(.45, 'rgba(20,8,40,0)'); g.addColorStop(.7, 'rgba(255,245,215,0)'); g.addColorStop(1, 'rgba(255,245,215,.35)'); c.fillStyle = g; c.fillRect(a, -120, b - a, 240); c.restore();
    poly(c, pts, null, lw);
  }
  function joint(c, pts, w, col) { // bent limb through several points, one outline
    c.lineCap = c.lineJoin = 'round'; const go = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    c.lineWidth = w + 3; c.strokeStyle = INK; go(); c.lineWidth = w; c.strokeStyle = col; go();
  }
  function leg(c, x, y, ph, L, w, col, boot) {
    const a = Math.sin(ph) * .6, b = Math.max(0, Math.cos(ph)) * .95, h = L / 2, kx = x + Math.sin(a) * h, ky = y + Math.cos(a) * h, fx = kx + Math.sin(a - b) * h, fy = ky + Math.cos(a - b) * h;
    joint(c, [[x, y], [kx, ky], [fx, fy]], w, col);
    if (boot) { joint(c, [[(kx + fx * 2) / 3, (ky + fy * 2) / 3], [fx, fy]], w + .6, boot); poly(c, [[fx - w * .6, fy - w * .7], [fx + w * .5, fy - w * .6], [fx + w * 1.4, fy + 1.4], [fx - w * .7, fy + 1.4]], boot, 1.5); }
  }
  function arm(c, x, y, hx, hy, w, col, hand, cuff) {
    const ex = (x + hx) / 2 - 2.5, ey = (y + hy) / 2 + 4.5; joint(c, [[x, y], [ex, ey], [hx, hy]], w, col);
    if (cuff) joint(c, [[ex + (hx - ex) * .45, ey + (hy - ey) * .45], [hx, hy]], w, cuff); disc(c, hx, hy, w * .62 + .6, hand, 1.4);
  }
  function blade(c, pts, tint = '#dde5ea') { solid(c, pts, tint, 1.6); }

  // ---- Heads: each kingdom reads at a glance from its silhouette ----
  function head(c, k, x, y, r, boss) {
    const P = (a) => a.map(([u, v]) => [x + u * r, y + v * r]);
    if (k.head === 'horn') {
      poly(c, P([[-.7, -.1], [-1.7, -.5], [-.8, .4]]), k.skin, 1.4);
      solid(c, P([[-.9, -.4], [.8, -.5], [1.1, .1], [1, .8], [.4, 1.1], [-.5, .95], [-1, .3]]), k.skin, 1.8);
      poly(c, P([[.45, .75], [.55, .2], [.75, .72]]), '#fff6dc', 1); poly(c, P([[.85, .7], [1, .25], [1.1, .65]]), '#fff6dc', 1);
      disc(c, x + r * .55, y - r * .05, r * .2, '#ffdf5a', .8); disc(c, x + r * .62, y - r * .03, r * .09, INK, 0); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x + r * .2, y - r * .4); c.lineTo(x + r * .9, y - r * .15); c.stroke();
      solid(c, P([[-1.1, -.15], [-1, -.8], [-.5, -1.2], [.2, -1.25], [.8, -.95], [1.05, -.3]]), k.metal, 1.8); poly(c, P([[-1.1, -.15], [1.1, -.3], [1.1, -.52], [-1.05, -.4]]), k.trim, 1.2);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * .65, y - r * .95); c.quadraticCurveTo(x + s * r * 1.75, y - r * .95, x + s * r * 1.75, y - r * 2); c.quadraticCurveTo(x + s * r * 1.2, y - r * 1.45, x + s * r * .55, y - r * 1.35); c.closePath(); c.fillStyle = '#f3e7c8'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); }
    } else if (k.head === 'fur') {
      disc(c, x, y, r, k.skin); poly(c, P([[.8, -.05], [1.35, .3], [.85, .4]]), shade(k.skin, -.1), 1.2);
      solid(c, P([[-.7, .25], [.3, .35], [1.05, .45], [.95, 1.1], [.35, 1.95], [-.25, 1.35], [-.75, 1]]), '#c8803e', 1.6); c.lineWidth = 1; c.beginPath(); c.moveTo(x + r * .1, y + r * .7); c.lineTo(x + r * .3, y + r * 1.4); c.stroke();
      disc(c, x + r * .5, y - r * .05, r * .14, INK, 0); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + r * .2, y - r * .32); c.lineTo(x + r * .8, y - r * .25); c.stroke();
      solid(c, P([[-1.05, -.2], [-.85, -.95], [0, -1.45], [.8, -1], [1.05, -.3]]), k.main, 1.8); limb(c, x, y - r * 1.4, x + r * .1, y - r * .4, 1.2, k.metal);
      for (let i = -2; i <= 2; i++) disc(c, x + i * r * .46, y - r * .56, r * .32, i % 2 ? k.trim : '#fff', 1);
    } else if (k.head === 'wrap') {
      disc(c, x, y, r, k.skin); poly(c, P([[-.9, .1], [-1.9, .9 ], [-1.5, 1.5], [-.5, .9]]), shade(k.trim, -.25), 1.4);
      solid(c, P([[-1, .05], [.2, .3], [1.1, .22], [.9, .95], [.3, 1.25], [-.8, 1]]), k.trim, 1.6); disc(c, x + r * .55, y - r * .05, r * .15, INK, 0); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + r * .3, y - r * .28); c.lineTo(x + r * .85, y - r * .2); c.stroke();
      oval(c, x - r * .05, y - r * .62, r * 1.3, r * .62, k.trim, -.08); oval(c, x, y - r * 1.02, r * .95, r * .52, shade(k.trim, .2), .1, 1.5); c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 1.1, y - r * .6); c.quadraticCurveTo(x, y - r * 1, x + r * 1.1, y - r * .75); c.stroke();
      poly(c, P([[.55, -1], [.75, -2.1], [1.05, -1]]), '#fff1c8', 1.2); disc(c, x + r * .75, y - r * .8, r * .25, '#e9543b', 1.2);
    } else if (k.head === 'skull') {
      solid(c, P([[-1, -.2], [-.7, -.9], [0, -1.15], [.75, -.9], [1.05, -.15], [.9, .45], [.8, 1.2], [-.1, 1.2], [-.25, .65], [-.85, .45]]), k.skin, 1.8);
      disc(c, x + r * .45, y - r * .02, r * .34, INK, 0); disc(c, x + r * .5, y, r * .16, '#7fffb0', 0); poly(c, P([[.9, .2], [1.02, .48], [.8, .45]]), INK, 0); c.lineWidth = 1; for (const u of [.15, .38, .6]) { c.beginPath(); c.moveTo(x + r * u, y + r * .72); c.lineTo(x + r * u, y + r * 1.12); c.stroke(); } c.beginPath(); c.moveTo(x - r * .1, y + r * .7); c.lineTo(x + r * .85, y + r * .7); c.stroke();
      solid(c, P([[-1.15, .2], [-1.2, -.6], [-.7, -1.25], [.1, -1.4], [.75, -1.1], [.3, -.85], [-.35, -.6], [-.55, .1]]), k.main, 1.6);
    } else if (k.head === 'cog') {
      solid(c, P([[-.95, .8], [-1, -.6], [-.6, -1.15], [.7, -1.15], [1, -.6], [1, .5], [.6, 1], [-.5, 1]]), k.skin, 1.8); poly(c, P([[-1.1, -.55], [1.12, -.55], [1.12, -.85], [-1.1, -.85]]), k.metal, 1.4);
      poly(c, P([[.05, -.25], [1.05, -.25], [1.05, .12], [.05, .12]]), INK, 1); c.fillStyle = '#ffcf5a'; c.fillRect(x + r * .45, y - r * .17, r * .5, r * .22); c.fillStyle = INK; for (let i = 0; i < 3; i++) c.fillRect(x + r * (.2 + i * .25), y + r * .42, r * .12, r * .4);
      disc(c, x - r * .5, y + r * .1, r * .3, k.metal, 1.2); limb(c, x - r * .1, y - r * 1.2, x - r * .1, y - r * 1.75, 1.4, k.trim); disc(c, x - r * .1, y - r * 1.9, r * .28, '#ff6a45', 1);
    } else if (k.head === 'helm') { // our armoured troops
      disc(c, x, y, r, k.skin); disc(c, x + r * .52, y + r * .08, r * .14, INK, 0); solid(c, P([[-1.05, .75], [-1.12, -.3], [-.7, -1.05], [.15, -1.25], [.9, -.85], [1.12, -.25], [.3, -.2], [.1, .15], [-.1, .8]]), k.metal, 1.8); poly(c, P([[-1.1, -.2], [1.25, -.2], [1.2, -.45], [-1.1, -.45]]), '#e2ab4a', 1.2);
      c.beginPath(); c.moveTo(x + r * .5, y - r * 1.05); c.quadraticCurveTo(x, y - r * 2.2, x - r * 1.5, y - r * 1.5); c.quadraticCurveTo(x - r * 1.9, y - r * .7, x - r * 1.5, y - r * .1); c.quadraticCurveTo(x - r * 1.1, y - r * 1.1, x - r * .2, y - r * 1.1); c.closePath(); c.fillStyle = '#e8622f'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
    } else { // our own garrison
      disc(c, x, y, r, k.skin); disc(c, x + r * .5, y, r * .14, INK, 0); solid(c, P([[-1.1, .9], [-1.25, -.4], [-.6, -1.25], [.3, -1.3], [1, -.7], [.5, -.4], [-.2, -.3], [-.4, .7]]), k.main, 1.7);
    }
    if (boss) { const cy = y - r * 1.12; solid(c, [[x - r, cy], [x - r * 1.15, cy - r * 1.1], [x - r * .5, cy - r * .5], [x, cy - r * 1.5], [x + r * .5, cy - r * .5], [x + r * 1.15, cy - r * 1.1], [x + r, cy]], '#f4c542', 1.5); disc(c, x, cy - r * .35, r * .22, '#e9543b', .9); for (const s of [-1, 1]) disc(c, x + s * r * 1.12, cy - r * 1.1, r * .15, '#fff3cf', .8); }
  }

  // Kingdom-specific clothing over the torso. f = body width factor.
  function outfit(c, k, f, big) {
    const kind = k.head;
    if (kind === 'skull') { poly(c, [[-5 * f, -38], [7 * f, -38], [6 * f, -26], [-4 * f, -26]], '#1c1628', 1.2); c.lineCap = 'round'; c.strokeStyle = k.skin; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-3.6 * f, -36 + i * 4); c.quadraticCurveTo(2 * f, -34 + i * 4, 5.8 * f, -36.5 + i * 4); c.stroke(); } if (big) disc(c, 1, -32, 2.2, '#7fffb0', 0); }
    if (kind === 'horn') { joint(c, [[-6 * f, -39], [7 * f, -25]], 2, '#4a2f22'); disc(c, 0, -32, 1.7, k.metal, .8); }
    if (kind === 'wrap') { poly(c, [[-8 * f, -40], [-3 * f, -40], [8 * f, -25], [6 * f, -21]], k.trim, 1.3); disc(c, 4 * f, -37, 1.9, '#ffe08a', .9); }
    if (kind === 'cog') { for (const [x, y] of [[-6, -38], [6.4, -38], [6.4, -26]]) disc(c, x * f, y, 1, k.trim, 0); disc(c, 2 * f, -32, 4.2, k.metal, 1.4); disc(c, 2 * f, -32, 2.3, '#ff9b3d', 0); disc(c, 2 * f, -32, 1, '#fff2b8', 0); }
    if (kind === 'none' || kind === 'helm') { poly(c, [[-2, -40], [5, -40], [5, -18], [1.5, -14], [-2, -18]], k.trim, 1.2); }
    poly(c, [[-8 * f, -24.5], [8.6 * f, -24.5], [8.8 * f, -20.8], [-8 * f, -20.8]], kind === 'cog' ? k.dark : k.trim, 1.2); disc(c, 3 * f, -22.6, 2, '#ffe08a', .9);
    if (kind === 'fur') for (let i = -2; i <= 2; i++) disc(c, i * 4 * f, -39 + Math.abs(i) * .7, 3.7, i % 2 ? k.trim : '#fff', 1.1);
    else if (kind !== 'none') { // shoulder guard
      const m = kind === 'wrap' ? '#e8c46a' : k.metal, s = big ? 1.5 : 1; oval(c, 5.5 * f, -38, 4.6 * s, 3.8 * s, m, .3, 1.5); if (kind === 'horn') poly(c, [[4 * f, -41 * 1], [6.5 * f + 2, -41 - 6 * s], [8.6 * f, -39]], '#f3e7c8', 1.2); disc(c, 4.6 * f, -39.3, 1.1 * s, 'rgba(255,255,255,.55)', 0);
    }
  }
  function weapon(c, k, type) { // drawn at the hand, pointing up
    const wood = '#8a5f36', kind = k.head;
    if (type === 'runner') { blade(c, [[-1.8, 0], [1.8, 0], [2.6, -13], [0, -20], [-1.8, -14]]); joint(c, [[-3.6, 0], [3.6, 0]], 1.6, k.trim); return; }
    if (type === 'boss') {
      limb(c, 0, 14, 0, -34, 3, kind === 'skull' ? '#d9d2bb' : '#7a5230'); joint(c, [[0, 4], [0, 8]], 3.4, k.trim);
      if (kind === 'horn') { blade(c, [[0, -36], [9, -42], [19, -40], [22, -26], [17, -13], [9, -14], [0, -19]], '#c9d0d6'); blade(c, [[0, -34], [-11, -39], [-13, -24], [-10, -15], [0, -20]], '#a4adb6'); }
      else if (kind === 'fur') { solid(c, [[-15, -42], [15, -42], [18, -37], [18, -24], [15, -19], [-15, -19], [-18, -24], [-18, -37]], '#a8dcf3', 2); poly(c, [[-5, -43], [5, -43], [5, -18], [-5, -18]], k.metal, 1.4); }
      else if (kind === 'wrap') { blade(c, [[-3, -32], [3, -32], [15, -44], [13, -58], [3, -50], [-2, -42]], '#ffe9a8'); poly(c, [[-3, -32], [-11, -26], [-2, -27]], '#e9543b', 1.2); }
      else if (kind === 'skull') { c.beginPath(); c.moveTo(-3, -34); c.quadraticCurveTo(16, -48, 32, -24); c.quadraticCurveTo(16, -34, 1, -26); c.closePath(); c.fillStyle = '#c9f0d8'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); disc(c, 0, -31, 4, k.skin, 1.4); }
      else { disc(c, 0, -34, 12, k.metal, 2); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; poly(c, [[Math.cos(a - .2) * 11, -34 + Math.sin(a - .2) * 11], [Math.cos(a - .14) * 16, -34 + Math.sin(a - .14) * 16], [Math.cos(a + .14) * 16, -34 + Math.sin(a + .14) * 16], [Math.cos(a + .2) * 11, -34 + Math.sin(a + .2) * 11]], k.trim, 1.3); } disc(c, 0, -34, 5, '#ff9b3d', 1.4); }
      return;
    }
    if (type === 'brute' && kind === 'helm') { limb(c, 0, 9, 0, -2, 3, '#4b3222'); blade(c, [[-4, -4], [4, -4], [4.6, -36], [0, -46], [-4.6, -36]], '#e3ebf0'); c.strokeStyle = '#8fa0ab'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -7); c.lineTo(0, -36); c.stroke(); joint(c, [[-9, -4], [9, -4]], 2.6, '#e2ab4a'); disc(c, 0, 11, 2.6, '#e2ab4a', 1.2); return; }
    if (type === 'brute') {
      const col = kind === 'fur' ? '#a8dcf3' : kind === 'skull' ? '#d9d2bb' : kind === 'cog' ? k.metal : '#7b5433'; limb(c, 0, 10, 0, -14, 3.4, '#5e3f28'); solid(c, [[-4, -10], [4, -10], [8, -26], [6, -38], [-5, -39], [-8, -27]], col, 2);
      for (const [a, b, s] of [[7.5, -30, 1], [7, -20, 1], [-7.5, -31, -1], [-6, -19, -1]]) poly(c, [[a - s, b - 2.4], [a + s * 5.5, b], [a - s, b + 2.4]], '#ece5d2', 1.1); return;
    }
    if (kind === 'wrap') { limb(c, 0, 15, 0, -33, 2, wood); blade(c, [[-3.8, -33], [0, -47], [3.8, -33], [0, -30]], '#ffe9a8'); poly(c, [[0, -31], [-7, -25], [-1, -26]], '#e9543b', 1); }
    else if (kind === 'horn') { limb(c, 0, 9, 0, -23, 2.4, wood); c.beginPath(); c.moveTo(-1, -25); c.quadraticCurveTo(8, -26, 13, -32); c.quadraticCurveTo(17, -20, 12, -10); c.quadraticCurveTo(7, -16, -1, -16); c.closePath(); c.fillStyle = '#cfd6db'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(12.6, -28); c.quadraticCurveTo(14.6, -20, 11.6, -13); c.stroke(); }
    else if (kind === 'fur') { limb(c, 0, 9, 0, -20, 2.4, wood); solid(c, [[-7, -28], [8, -28], [9, -18], [-7, -18]], k.metal, 1.6); poly(c, [[8, -28], [13, -23], [9, -18]], '#dbe7ee', 1.2); }
    else if (kind === 'cog') { limb(c, 0, 6, 0, -18, 2.6, k.mount); poly(c, [[-3, -17], [-7, -23], [-6, -30], [-2, -26], [2, -26], [6, -30], [7, -23], [3, -17]], '#c4cbd0', 1.5); }
    else { blade(c, [[-2.2, -1], [2.2, -1], [3, -24], [0, -32], [-2.8, -23], [-1.6, -15]], '#c9d6d2'); joint(c, [[-5.5, 0], [5.5, 0]], 1.7, k.trim); limb(c, 0, 1, 0, 5, 1.8, '#4b3222'); }
  }

  // Everyone is drawn facing right in ~58 unit tall space, then mirrored when baked.
  function human(c, k, type, ph, o = {}) {
    const sw = Math.sin(ph) * 9, bob = Math.abs(Math.cos(ph)) * 2, bone = k.head === 'skull', cog = k.head === 'cog', big = type === 'brute' || type === 'boss';
    const f = type === 'brute' ? 1.5 : type === 'boss' ? 1.25 : type === 'runner' ? .85 : 1, lw = bone ? (big ? 4.5 : 3) : big ? 7 : 5.2, legC = bone ? k.skin : cog ? k.mount : k.dark, boot = bone ? null : cog ? k.metal : k.head === 'fur' ? '#6d4a33' : '#3b2820';
    const aw = bone ? (big ? 4 : 2.6) : big ? 6.4 : 4.4, sleeve = bone ? k.skin : cog ? k.mount : k.main, hand = bone ? k.skin : cog ? k.metal : k.skin, cuff = bone ? null : cog ? k.metal : k.dark;
    c.save(); c.translate(0, -bob); c.lineJoin = 'round'; if (type === 'runner') { c.translate(-5, 2); c.rotate(.13); }
    if (type === 'boss' || (type === 'brute' && k.head === 'helm')) solid(c, [[-7, -43], [8, -43], [2, -20], [-7 - sw * .3, -3], [-14 - sw * .4, -6], [-19 - sw * .4, -2], [-28 - sw * .5, -7]], k.head === 'helm' ? '#c4502e' : shade(k.main, -.45));
    else if (type === 'runner' || type === 'archer') solid(c, [[-3, -40], [3, -40], [-6, -22], [-17 - sw * .4, -16], [-14 - sw * .2, -26]], k.dark, 1.6);
    if (type === 'archer') { c.save(); c.translate(-8, -33); c.rotate(-.35); solid(c, [[-3.5, -8], [3.5, -8], [3, 12], [-3, 12]], '#7a5230', 1.5); for (const x of [-2, .4, 2.6]) { limb(c, x, -8, x, -13, .8, '#e8dcc0'); poly(c, [[x - 1.6, -12], [x, -17], [x + 1.6, -12]], k.trim, .8); } c.restore(); }
    arm(c, -5 * f, -37, -8 * f - sw * .55, -23, aw, shade(sleeve, -.25), hand, cuff && shade(cuff, -.2));
    if (type === 'shaman') { solid(c, [[-7, -40], [7, -40], [10, -20], [15 + sw * .25, -1], [5, -4], [-4, -1], [-15 + sw * .25, -2], [-9, -20]], k.main, 2); poly(c, [[-1, -40], [5, -40], [7, -5], [1, -5]], k.trim, 1.2); for (const y of [-32, -22, -12]) disc(c, 3 + (y + 32) * .06, y, 1.7, k.dark, .7); }
    else {
      if (o.mounted) leg(c, 1, -20, .9, 17, lw, legC, boot); else { leg(c, -3 * f, -21, ph + Math.PI, 21, lw, shade(legC, -.2), boot && shade(boot, -.2)); leg(c, 3 * f, -21, ph, 21, lw, legC, boot); }
      const hem = bone ? [[9 * f, -14], [5 * f, -18], [1, -13], [-3 * f, -18], [-8.5 * f, -13]] : [[10 * f + sw * .1, -14], [1, -15.5], [-9 * f + sw * .1, -14]];
      solid(c, [[-7 * f, -41], [7 * f, -41], [9 * f, -33], [8 * f, -22], ...hem, [-7.4 * f, -22], [-8.6 * f, -34]], cog ? k.skin : k.main, 2);
      if (type === 'brute' && !bone && !cog && k.head !== 'helm') { oval(c, 3, -29, 9, 7.5, k.skin, 0, 1.6); disc(c, 7, -27, 1, INK, 0); }
      outfit(c, k, f, big);
    }
    head(c, k, big ? 4 : 2, big ? -48 : -49, big ? 7 : 7.8, type === 'boss');
    const hx = (big ? 16 : 13) + sw * .35, hy = -27, front = () => arm(c, 6 * f, -36.5, hx, hy, aw, sleeve, hand, cuff);
    if (type === 'archer') {
      c.strokeStyle = '#f0e8d8'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + 1, hy - 15); c.lineTo(hx - 6, hy); c.lineTo(hx + 1, hy + 15); c.stroke(); limb(c, hx - 7, hy, hx + 11, hy, 1.1, '#e8dcc0'); poly(c, [[hx + 9, hy - 2.6], [hx + 15, hy], [hx + 9, hy + 2.6]], '#dde5ea', 1.1);
      const bw = () => { c.beginPath(); c.moveTo(hx + 1, hy - 15); c.quadraticCurveTo(hx + 12, hy - 8, hx + 7, hy); c.quadraticCurveTo(hx + 12, hy + 8, hx + 1, hy + 15); c.stroke(); }; c.lineWidth = 5; c.strokeStyle = INK; bw(); c.lineWidth = 2.5; c.strokeStyle = cog ? k.metal : bone ? k.skin : '#b0733a'; bw(); front();
    } else if (type === 'shaman') {
      limb(c, hx, 0, hx + 2, -54, 2.6, bone ? '#d9d2bb' : '#8a5f36'); c.fillStyle = k.trim; c.globalAlpha = .28; c.beginPath(); c.arc(hx + 2, -61, 12, 0, TAU); c.fill(); c.globalAlpha = 1; for (const s of [-1, 1]) joint(c, [[hx + 2, -53], [hx + 2 + s * 6.5, -59], [hx + 2 + s * 4.5, -67]], 1.8, '#8a5f36'); disc(c, hx + 2, -61, 5.2, k.trim, 1.6); disc(c, hx + .6, -62.6, 1.8, '#fff', 0); front();
    } else if (o.mounted) { limb(c, -16, -20, 38, -31, 2.4, '#8a5f36'); blade(c, [[36, -35], [51, -34], [37, -27]]); poly(c, [[33, -32], [24, -42], [19, -36], [23, -28]], k.trim, 1.2); front(); }
    else { c.save(); c.translate(hx, hy); c.rotate(type === 'runner' ? .95 : (big ? .3 : .45) + sw * .025); weapon(c, k, type); c.restore(); front(); }
    c.restore();
  }
  function shieldArt(c, k, broken) {
    if (broken) return;
    if (k.head === 'fur') { disc(c, 16, -28, 14.5, k.metal, 2.4); disc(c, 16, -28, 11.5, k.main, 1.2); c.strokeStyle = k.trim; c.lineWidth = 2.6; c.beginPath(); c.moveTo(16, -39); c.lineTo(16, -17); c.moveTo(5, -28); c.lineTo(27, -28); c.stroke(); }
    else { solid(c, [[8, -47], [24, -47], [25, -22], [16.5, -7], [7, -22]], k.trim, 2.4); solid(c, [[11, -43.5], [21.4, -43.5], [22, -23.5], [16.5, -13], [10.4, -23.5]], k.main, 1.2); c.strokeStyle = k.trim; c.lineWidth = 2; c.beginPath(); c.moveTo(16.4, -43); c.lineTo(16.4, -15); c.stroke(); }
    disc(c, 16.4, -29, 3.8, k.metal, 1.5); disc(c, 15.4, -30.2, 1.2, '#fff', 0);
  }
  function mount(c, k, ph) {
    const m = k.mount, d = shade(m, -.3), bob = Math.sin(ph * 2) * 2, wolf = k.head === 'horn', bone = k.head === 'skull', cog = k.head === 'cog', hoof = wolf ? d : cog ? k.metal : '#2c2220', w = bone ? 3.4 : 5;
    c.lineJoin = 'round'; leg(c, -16, -25, ph + 2.2, 25, w, d, hoof); leg(c, 15, -25, ph + 3.8, 25, w, d, hoof);
    c.save(); c.translate(0, bob);
    if (wolf) solid(c, [[-22, -36], [-40, -40], [-46, -30], [-36, -27], [-22, -28]], d); else joint(c, [[-24, -35], [-33, -31], [-35, -16]], cog ? 2.6 : 5, k.head === 'fur' ? '#a99a86' : d);
    c.beginPath(); c.moveTo(-25, -34); c.quadraticCurveTo(-22, -43, -8, -40); c.quadraticCurveTo(6, -38, 15, -42); c.quadraticCurveTo(28, -38, 25, -27); c.quadraticCurveTo(18, -18, 4, -20); c.quadraticCurveTo(-10, -22, -18, -20); c.quadraticCurveTo(-28, -23, -25, -34); c.fillStyle = m; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    if (bone) { c.strokeStyle = '#4b4558'; c.lineWidth = 1.6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-17 + i * 5, -36); c.quadraticCurveTo(-14 + i * 5, -28, -17 + i * 5, -23); c.stroke(); } }
    if (cog) { disc(c, -16, -30, 6, k.metal, 1.5); disc(c, -16, -30, 2.6, '#ff9b3d', 1); }
    if (wolf) {
      solid(c, [[12, -40], [22, -53], [34, -50], [30, -34], [22, -26]], m); for (let i = 0; i < 3; i++) poly(c, [[12 + i * 4, -41 - i * 4], [8 + i * 4, -49 - i * 4], [18 + i * 4, -46 - i * 3]], d, 1.2);
      solid(c, [[24, -54], [34, -55], [49, -46], [47, -41], [34, -40], [25, -44]], m); poly(c, [[26, -53], [25, -63], [32, -55]], d, 1.4); poly(c, [[38, -41], [40, -36], [42, -41]], '#fff6dc', .9); poly(c, [[43, -42], [44.5, -37], [46.5, -42]], '#fff6dc', .9); disc(c, 49, -45, 1.8, INK, 0); disc(c, 36, -49, 1.7, '#ffdf5a', .8);
    } else {
      solid(c, [[11, -40], [25, -60], [35, -56], [29, -38], [24, -27]], m); if (!cog && !bone) for (let i = 0; i < 4; i++) poly(c, [[12 + i * 4, -42 - i * 5], [5 + i * 4, -45 - i * 5], [15 + i * 4, -49 - i * 5]], k.head === 'fur' ? '#a99a86' : '#3a251a', 1.1);
      solid(c, [[25, -62], [34, -62], [47, -51], [45, -45], [37, -46], [27, -52]], m); poly(c, [[26, -61], [27, -70], [32, -62]], d, 1.3); disc(c, 34.5, -56.5, 1.7, bone ? '#7fffb0' : cog ? '#ffcf5a' : INK, bone || cog ? .9 : 0); disc(c, 44, -49, .9, INK, 0); joint(c, [[37, -58], [36, -48]], 1.1, k.trim); joint(c, [[36, -49], [14, -40]], .9, k.trim);
      if (k.head === 'fur') { joint(c, [[29, -62], [23, -73], [26, -84]], 2, '#a88a62'); joint(c, [[24, -73], [14, -77]], 2, '#a88a62'); joint(c, [[32, -62], [34, -74], [31, -83]], 2, '#c4a578'); joint(c, [[34, -74], [42, -79]], 2, '#c4a578'); }
      if (k.head === 'wrap') { poly(c, [[33, -62], [47, -51], [45, -57], [36, -64]], '#e8c46a', 1.2); }
    }
    solid(c, [[-14, -41], [10, -40], [13, -24], [8, -20], [3, -24], [-3, -20], [-9, -24], [-15, -22]], k.main, 1.6); c.strokeStyle = k.trim; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-13, -27); c.lineTo(11, -28); c.stroke();
    c.save(); c.translate(-3, -20); human(c, k, 'grunt', 0, { mounted: true }); c.restore(); c.restore();
    leg(c, -14, -25, ph, 25, w, m, hoof); leg(c, 18, -25, ph + 1.6, 25, w, m, hoof);
  }
  function wing(c, f, m, feather, s) { // s: -1 far wing, 1 near wing
    const x = s > 0 ? 2 : -3, tip = [x - 30, -30 - f], el = [x - 9, -38 - f * .8];
    if (feather) { poly(c, [[x + 3, -20], el, tip, [tip[0] + 2, tip[1] + 6], [tip[0] + 8, tip[1] + 6], [tip[0] + 9, tip[1] + 11], [tip[0] + 15, tip[1] + 9 + f * .2], [x - 10, -15]], m); c.lineWidth = 1; for (const q of [.35, .6, .82]) { c.beginPath(); c.moveTo(el[0] + (tip[0] - el[0]) * q, el[1] + (tip[1] - el[1]) * q); c.lineTo(x - 6 - q * 12, -18 - f * q * .6); c.stroke(); } }
    else { c.beginPath(); c.moveTo(x + 4, -20); c.lineTo(...el); c.lineTo(...tip); c.quadraticCurveTo(x - 21, -26 - f * .6, x - 20, -17 - f * .5); c.quadraticCurveTo(x - 14, -22 - f * .3, x - 10, -13); c.closePath(); c.fillStyle = m; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(...el); c.lineTo(x - 20, -17 - f * .5); c.moveTo(...el); c.lineTo(x - 10, -13); c.stroke(); }
  }
  function flyer(c, k, ph) {
    if (k.head === 'cog') {
      oval(c, 0, -35, 20, 23, k.main, 0, 2); c.save(); c.beginPath(); c.ellipse(0, -35, 20, 23, 0, 0, TAU); c.clip(); for (const x of [-14, 0, 14]) { c.fillStyle = x ? k.trim : '#e9543b'; c.beginPath(); c.ellipse(x, -35, 4.4, 24, 0, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(8, -45, 5, 8, .5, 0, TAU); c.fill(); c.restore(); oval(c, 0, -35, 20, 23, 'rgba(0,0,0,0)', 0, 2); poly(c, [[-8, -14], [8, -14], [6, -10], [-6, -10]], k.metal, 1.3);
      for (const x of [-7, 7]) limb(c, x, -11, x, -3, .9, '#e8dcc0'); solid(c, [[-11, -4], [11, -4], [8, 7], [-8, 7]], '#8a5f36'); c.strokeStyle = '#5e3f28'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, 1); c.lineTo(10, 1); c.stroke(); disc(c, 0, 11, 5, '#35323c', 1.6); disc(c, -1.6, 9.4, 1.4, '#fff', 0); const a = Math.sin(ph * 2) * 7; poly(c, [[-12, 1], [-17, 1 - a], [-15, 1], [-17, 1 + a]], k.trim, 1.1); return;
    }
    const f = Math.sin(ph) * 19, kind = k.head, feather = kind === 'fur' || kind === 'wrap', m = kind === 'fur' ? '#f0f5f7' : kind === 'skull' ? '#5c4f86' : kind === 'wrap' ? '#7a5232' : '#5e4650', d = shade(m, -.25);
    wing(c, f, d, feather, -1); if (feather) poly(c, [[-11, -18], [-25, -21], [-27, -16], [-23, -11], [-10, -13]], d); else joint(c, [[-10, -15], [-19, -12], [-25, -16]], 1.8, m);
    oval(c, 0, -17, 14.5, 8.6, m, -.12); if (feather) oval(c, 3, -14, 9, 4.6, shade(m, .3), -.12, 0);
    if (kind === 'wrap') { joint(c, [[11, -20], [18, -25]], 4, '#d9907a'); for (let i = 0; i < 3; i++) disc(c, 10 + i * 1.6, -23 + i * 3, 2.6, '#f4e8d0', .9); disc(c, 20, -27, 5.2, '#d9907a', 1.7); poly(c, [[23, -30], [32, -26], [29, -21], [23, -24]], '#e8c46a', 1.3); disc(c, 21.4, -28.4, 1.3, INK, 0); }
    else if (kind === 'fur') { disc(c, 14, -23, 8, m, 1.8); oval(c, 17, -23, 5, 5.6, '#fff', 0, 1); disc(c, 17.4, -24, 2.4, '#ffb52e', .9); disc(c, 18, -24, 1.1, INK, 0); poly(c, [[20.6, -23], [24, -20], [20, -19]], '#e09a3a', 1); poly(c, [[9, -29], [9, -35], [14, -30]], m, 1.3); }
    else { disc(c, 14, -22, 7, m, 1.8); for (const x of [10, 16]) poly(c, [[x - 2, -27], [x - 1, -37], [x + 4, -27]], d, 1.3); poly(c, [[17, -18], [18, -13.6], [19.6, -18]], '#fff6dc', .8); disc(c, 17, -23.5, 2, kind === 'skull' ? '#7fffb0' : '#ffdf5a', .9); disc(c, 17.6, -23.4, .9, INK, 0); }
    for (const x of [-2, 5]) joint(c, [[x, -10], [x + 1, -5], [x + 4, -5]], 1.2, '#c99a4a'); wing(c, f, m, feather, 1);
  }
  function siege(c, k, ph) {
    const steam = k.head === 'cog', wood = k.head === 'skull' ? '#d3cfbd' : k.head === 'fur' ? '#8a9fae' : '#94663b', wd = shade(wood, -.3);
    if (steam) { limb(c, -24, -26, -24, -62, 6.5, k.mount); poly(c, [[-30, -62], [-18, -62], [-20, -68], [-28, -68]], k.metal, 1.6); c.save(); c.translate(-2, -36); c.rotate(-.35); solid(c, [[-26, -13], [30, -9], [30, 9], [-26, 13]], k.metal, 2.2); for (const x of [-16, 4]) poly(c, [[x, -13], [x + 5, -12.4], [x + 5, 12.4], [x, 13]], k.trim, 1.3); solid(c, [[28, -13], [38, -13], [38, 13], [28, 13]], k.trim, 2); poly(c, [[37, -8], [39, -8], [39, 8], [37, 8]], INK, 0); disc(c, -26, 0, 8, k.mount, 1.8); disc(c, -26, 0, 4, '#ff9b3d', 1.2); c.restore(); }
    else { joint(c, [[-16, -20], [4, -58]], 5, wd); c.save(); c.translate(4, -46); c.rotate(-.75); limb(c, 24, 0, -36, 0, 5, wood); solid(c, [[18, -7], [30, -7], [30, 8], [18, 8]], '#5b5660', 1.8); poly(c, [[-30, -3], [-47, -3], [-44, 5], [-33, 5]], wd, 1.6); disc(c, -38.5, -7, 8.5, k.head === 'fur' ? '#bfeaff' : k.head === 'skull' ? '#efe9d6' : k.head === 'wrap' ? '#ffb13d' : '#8b8791', 2); disc(c, -41, -10, 2.2, 'rgba(255,255,255,.7)', 0); c.restore(); joint(c, [[16, -20], [4, -58]], 5, wood); disc(c, 4, -47, 4, k.metal, 1.6); }
    solid(c, [[-37, -25], [35, -25], [39, -13], [-39, -13]], wood, 2.2); poly(c, [[-31, -21.5], [31, -21.5], [32, -17.5], [-32, -17.5]], k.trim, 1); for (const x of [-26, 0, 26]) disc(c, x, -19.5, 1.5, INK, 0);
    limb(c, -31, -25, -31, -74, 2, wd); poly(c, [[-32, -75], [-53, -71], [-47, -66], [-53, -60], [-32, -59]], k.main, 1.6); disc(c, -39, -67, 2.6, k.trim, .8);
    for (const x of [-24, 24]) { disc(c, x, -11, 11.5, '#5e3f28', 2.2); disc(c, x, -11, 8, '#94663b', 1.2); c.lineWidth = 2.2; c.strokeStyle = '#4a3020'; for (let i = 0; i < 3; i++) { const a = ph / 2 + i * TAU / 6; c.beginPath(); c.moveTo(x - Math.cos(a) * 8, -11 - Math.sin(a) * 8); c.lineTo(x + Math.cos(a) * 8, -11 + Math.sin(a) * 8); c.stroke(); } disc(c, x, -11, 3.2, k.metal, 1.2); }
  }
  function drawFoe(c, kid, type, ph, broken) {
    let k = VA.KINGDOMS[kid]; const s = VA.FOES[type].s; if (kid === 'you' && type !== 'archer' && type !== 'shaman') k = { ...k, head: 'helm' };
    c.save(); c.scale(s, s); c.lineJoin = 'round';
    if (type === 'rider') mount(c, k, ph); else if (type === 'flyer') flyer(c, k, ph); else if (type === 'siege') siege(c, k, ph);
    else { human(c, k, type, ph); if (type === 'shield') shieldArt(c, k, broken); }
    c.restore();
  }

  // ---- Sprite cache ----
  const cache = new Map(), FR = 8; let res = 1.6;
  const BOX = { rider: [62, 110, 10], flyer: [44, 64, 22], siege: [62, 88, 10], boss: [54, 90, 8], brute: [44, 80, 8] };
  function sprite(kid, type, broken) {
    const key = kid + type + (broken ? 1 : 0); let sp = cache.get(key);
    if (!sp) {
      const s = VA.FOES[type].s, [bw, bh, bd] = BOX[type] || [46, 84, 8], W = bw * s, U = bh * s, D = bd * s, frames = [], white = [];
      for (let i = 0; i < FR; i++) {
        const cv = mk(W * 2 * res, (U + D) * res), c = cv.getContext('2d');
        c.setTransform(-res, 0, 0, res, W * res, U * res); drawFoe(c, kid, type, (i / FR) * TAU, broken); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const lg = c.createLinearGradient(0, cv.height * .15, 0, U * res); lg.addColorStop(0, 'rgba(255,240,200,.2)'); lg.addColorStop(.5, 'rgba(255,240,200,0)'); lg.addColorStop(1, 'rgba(20,8,44,.34)'); c.fillStyle = lg; c.fillRect(0, 0, cv.width, cv.height); frames.push(cv);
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
    c.strokeStyle = '#a8743f'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-len, 0); c.lineTo(-4, 0); c.stroke(); c.strokeStyle = '#dcae74'; c.lineWidth = .8; c.beginPath(); c.moveTo(-len + 8, -.6); c.lineTo(-10, -.6); c.stroke();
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
    limbPath(); c.strokeStyle = INK; c.lineWidth = id === 'ball' ? 10 : 7.6; c.stroke(); limbPath(); c.strokeStyle = wood; c.lineWidth = id === 'ball' ? 6.4 : 4.2; c.stroke(); c.save(); c.translate(.9, 0); limbPath(); c.strokeStyle = shade(wood, .45); c.lineWidth = 1.3; c.stroke(); c.restore();
    if (id !== 'dragon') for (const s of [-1, 1]) limb(c, 9.5 - pull * 2, s * L * .5, 12 - pull * 2.4, s * L * .4, 3.6, '#f3e3bd');
    limb(c, 10, -6, 10, 6, 4.5, id === 'dragon' ? '#f4c542' : '#4b3222');
    if (id === 'dragon') for (const s of [-1, 1]) poly(c, [[2, s * L * .8], [13, s * L * .95], [9, s * L * .6]], '#f4c542', 1.4);
    if (id === 'tri') for (const s of [-1, 1]) disc(c, 11, s * 13, 2.8, '#dfe8f4', 1);
  }

  // ---- Effect symbols: one small shape that says what a weapon does ----
  const GLYPH = { iron: 'free', fire: 'flame', frost: 'snow', bodkin: 'breach', powder: 'burst', venom: 'drop', volt: 'bolt', split: 'fork', void: 'swirl', long: 'target', swift: 'fast', tri: 'fan', gat: 'stream', ball: 'pierce', dragon: 'fastest' };
  function glyph(c, g, col) { // drawn in a -10..10 box
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = col; c.lineWidth = 2.8;
    const L = (...p) => { c.beginPath(); for (const s of p) s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }, F = (p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
    if (g === 'free') { c.beginPath(); c.arc(-4.4, 0, 4, 0, TAU); c.moveTo(8.4, 0); c.arc(4.4, 0, 4, 0, TAU); c.stroke(); }
    else if (g === 'flame') { c.beginPath(); c.moveTo(1, -10); c.quadraticCurveTo(8, -3, 7, 3); c.quadraticCurveTo(6, 9, 0, 9); c.quadraticCurveTo(-7, 9, -7, 2); c.quadraticCurveTo(-6, -2, -3, -4); c.quadraticCurveTo(-2, -1, 0, -1); c.quadraticCurveTo(2, -4, 1, -10); c.fill(); c.fillStyle = '#fff1b0'; c.beginPath(); c.ellipse(0, 5, 2.6, 3.4, 0, 0, TAU); c.fill(); }
    else if (g === 'snow') for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.lineWidth = 2.4; L([[0, -9], [0, 9]], [[-3, -8], [0, -5], [3, -8]], [[-3, 8], [0, 5], [3, 8]]); c.restore(); }
    else if (g === 'breach') { L([[2, -9], [-7, -7], [-7, 1], [-1, 8]], [[5, -8], [7, -7], [7, 1], [3, 6]]); c.lineWidth = 2.4; L([[3, -9], [-1, -3], [3, 0], [-1, 8]]); }
    else if (g === 'burst') { const p = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 4.6 : 10; p.push([Math.cos(a) * r, Math.sin(a) * r]); } F(p); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 0, 2.8, 0, TAU); c.fill(); }
    else if (g === 'drop') { c.beginPath(); c.moveTo(-1, -9); c.quadraticCurveTo(6, 0, 5, 4); c.arc(-1, 3.4, 6, 0, Math.PI); c.quadraticCurveTo(-8, 0, -1, -9); c.fill(); c.beginPath(); c.arc(7, -5, 2.3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(-3.4, 3.6, 1.7, 0, TAU); c.fill(); }
    else if (g === 'bolt') F([[3, -10], [-7, 2], [-1, 2], [-4, 10], [7, -3], [1, -3]]);
    else if (g === 'fan') for (const y of [-7, 0, 7]) { c.lineWidth = 2.2; L([[-9, y], [2, y]]); F([[2, y - 3.6], [9.5, y], [2, y + 3.6]]); }
    else if (g === 'fork') { c.lineWidth = 2.4; L([[-10, 0], [3, 0]], [[-4, 0], [2, -5.5]], [[-4, 0], [2, 5.5]]); F([[3, -3.2], [10, 0], [3, 3.2]]); F([[-1, -7], [7.6, -9.6], [4, -2.6]]); F([[-1, 7], [7.6, 9.6], [4, 2.6]]); }
    else if (g === 'swirl') { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * .3, r = 9.5 - i * .22; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
    else if (g === 'target') { c.beginPath(); c.arc(0, 0, 7.6, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 2.8, 0, TAU); c.fill(); }
    else if (g === 'fast' || g === 'fastest') { const n = g === 'fast' ? [-6, 1] : [-9, -3, 3]; for (const x of n) L([[x, -6.5], [x + 6, 0], [x, 6.5]]); }
    else if (g === 'stream') L([[-9, -6], [2, -6]], [[-4, 0], [9, 0]], [[-9, 6], [2, 6]]);
    else if (g === 'pierce') { c.lineWidth = 2.4; L([[-3, -8], [-3, 8]], [[2.6, -8], [2.6, 8]]); c.lineWidth = 2.8; L([[-10, 0], [9, 0]], [[6, -3.4], [9.6, 0], [6, 3.4]]); }
  }
  const BOWTINT = { long: '#e0a468', swift: '#4fd0c2', tri: '#7fb2ff', gat: '#cfd4de', ball: '#e2ab4a', dragon: '#ff7a5c' };
  const tint = (kind, id) => (kind === 'arrow' ? VA.ARROWS[id].color : kind === 'bow' ? BOWTINT[id] : kind === 'troop' ? '#6fd3c9' : kind === 'stance' ? '#e2ab4a' : (VA.ABILITIES[id] || VA.WAR_POWERS[id]).color);

  // ---- Icons for buttons (returned as data URLs) ----
  const icons = {};
  function icon(kind, id) {
    const key = kind + id; if (icons[key]) return icons[key];
    const cv = mk(168, 168), c = cv.getContext('2d'); c.scale(1.5, 1.5); c.translate(56, 56); c.lineJoin = 'round';
    if (kind === 'arrow' || kind === 'bow') {
      const t = tint(kind, id), g = c.createRadialGradient(10, -10, 2, 6, -6, 56); g.addColorStop(0, t + 'aa'); g.addColorStop(.55, t + '33'); g.addColorStop(1, t + '00'); c.fillStyle = g; c.fillRect(-56, -56, 112, 112);
      c.save(); c.rotate(-Math.PI / 4);
      if (kind === 'arrow') { c.translate(33, 0); c.scale(3.35, 3.35); arrow(c, id, 21); }
      else { c.scale(1.3, 1.3); c.translate(-1, 0); bow(c, id, .5, .6); if (id === 'tri') for (const a of [-.24, 0, .24]) { c.save(); c.translate(-10, 0); c.rotate(a); c.translate(42, 0); arrow(c, 'iron', 36); c.restore(); } else if (id !== 'gat' && id !== 'dragon') { c.save(); c.translate(id === 'ball' ? 32 : 30, 0); if (id === 'ball') c.scale(1.35, 1.35); arrow(c, 'iron', id === 'ball' ? 34 : 44); c.restore(); } }
      c.restore();
      c.save(); c.translate(-33, -33); disc(c, 0, 0, 20, '#17131c', 0); disc(c, 0, 0, 17.5, '#2b2533', 0); c.lineWidth = 2.6; c.strokeStyle = t; c.beginPath(); c.arc(0, 0, 18.6, 0, TAU); c.stroke(); c.scale(1.18, 1.18); glyph(c, GLYPH[id], t); c.restore();
    }
    else if (kind === 'glyph') { c.scale(4.6, 4.6); glyph(c, GLYPH[id], tint(VA.BOWS[id] ? 'bow' : 'arrow', id)); }
    else if (kind === 'foe') { const [kid, t] = id.split(':'), h = t === 'siege' ? 92 : t === 'flyer' ? 66 : t === 'rider' ? 100 : VA.FOES[t].h * 1.18; const s = 104 / h; c.translate(t === 'rider' ? 2 : 0, t === 'flyer' ? 34 : 50); c.scale(-s, s); drawFoe(c, kid, t, .9); }
    else if (kind === 'troop') { const t = VA.TROOPS[id].look, g = c.createRadialGradient(0, 4, 4, 0, 4, 56); g.addColorStop(0, '#46c0b699'); g.addColorStop(1, '#46c0b600'); c.fillStyle = g; c.fillRect(-56, -56, 112, 112); const s = t === 'rider' ? 1.02 : t === 'brute' ? .98 : 1.5; c.translate(t === 'rider' ? -4 : t === 'brute' ? -8 : -6, 48); c.scale(s, s); drawFoe(c, 'you', t, .9); }
    else if (kind === 'stance') { const go = id === 'charge', col = go ? '#ff8a3c' : '#6fd3c9'; limb(c, -24, 42, -24, -40, 5, '#8a5f36'); solid(c, [[-22, -40], [36, -34], [24, -18], [36, 0], [-22, -4]], col, 4); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = INK; const l = () => { c.beginPath(); if (go) { c.moveTo(-6, 24); c.lineTo(34, 24); c.moveTo(22, 12); c.lineTo(35, 24); c.lineTo(22, 36); } else { c.moveTo(2, 12); c.lineTo(2, 38); c.moveTo(18, 12); c.lineTo(18, 38); c.moveTo(34, 12); c.lineTo(34, 38); } c.stroke(); }; l(); c.lineWidth = 5; c.strokeStyle = '#fff3d6'; l(); }
    else if (kind === 'crest') crest(c, id, 44);
    else if (id === 'storm') { const g = c.createRadialGradient(0, 0, 4, 0, 0, 56); g.addColorStop(0, '#ff8a3c88'); g.addColorStop(1, '#ff8a3c00'); c.fillStyle = g; c.fillRect(-56, -56, 112, 112); for (const [x, y, s] of [[-24, 8, 1.7], [30, 2, 1.7], [4, 30, 2.2]]) { c.save(); c.translate(x, y); c.rotate(1.9); c.scale(s, s); arrow(c, 'fire', 24); c.restore(); } }
    else if (id === 'freeze') { const g = c.createRadialGradient(0, 0, 4, 0, 0, 56); g.addColorStop(0, '#8fe3ffaa'); g.addColorStop(1, '#8fe3ff00'); c.fillStyle = g; c.fillRect(-56, -56, 112, 112); c.lineCap = 'round'; for (const [w, col] of [[14, INK], [8, '#8fdcf8'], [3, '#fff']]) { c.lineWidth = w; c.strokeStyle = col; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.moveTo(-11, -36); c.lineTo(0, -25); c.lineTo(11, -36); c.stroke(); c.restore(); } } }
    else if (id === 'rally') { c.save(); c.rotate(-.25); c.beginPath(); c.moveTo(-40, 14); c.quadraticCurveTo(-6, 40, 14, 2); c.quadraticCurveTo(22, -16, 20, -30); c.lineTo(46, -20); c.quadraticCurveTo(44, 18, 18, 34); c.quadraticCurveTo(-14, 48, -44, 24); c.closePath(); c.fillStyle = '#f3e3bd'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); oval(c, 33, -26, 15, 6.5, '#8a5f36', .38, 3.5); joint(c, [[-20, 21], [-17, 34]], 6, '#e2ab4a'); joint(c, [[11, 6], [26, 20]], 6, '#e2ab4a'); c.restore(); c.lineCap = 'round'; c.strokeStyle = '#ffd25e'; c.lineWidth = 5; for (const [a, b, d, e] of [[-4, -22, -16, -34], [8, -36, 2, -48], [-10, -6, -26, -10]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } }
    else if (id === 'medic') { c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(-60, 0, -40, -46, 0, -20); c.bezierCurveTo(40, -46, 60, 0, 0, 40); c.fillStyle = '#e4574a'; c.fill(); c.lineWidth = 4.5; c.strokeStyle = INK; c.stroke(); solid(c, [[-7, 20], [-7, 7], [-20, 7], [-20, -6], [-7, -6], [-7, -19], [7, -19], [7, -6], [20, -6], [20, 7], [7, 7], [7, 20]], '#fff6e4', 3); }
    else if (id === 'mend') { const wall = [[-34, 38], [-34, -14], [-40, -14], [-40, -36], [-24, -36], [-24, -26], [-9, -26], [-9, -36], [9, -36], [9, -26], [24, -26], [24, -36], [40, -36], [40, -14], [34, -14], [34, 38]]; solid(c, wall, '#b9b2a4', 4); c.fillStyle = '#8d8579'; for (const [x, y] of [[-28, -8], [16, -10], [-29, 22], [18, 24]]) c.fillRect(x, y, 13, 7); solid(c, [[-8, 30], [-8, 13], [-24, 13], [-24, -3], [-8, -3], [-8, -19], [8, -19], [8, -3], [24, -3], [24, 13], [8, 13], [8, 30]], '#5fd07a', 3.5); }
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
    else if (id === 'drill') { for (const s of [-1, 1]) { c.save(); c.rotate(s * .75); solid(c, [[-5, 20], [-6, -30], [0, -44], [6, -30], [5, 20]], '#dfe5e8', 3.5); limb(c, -13, 20, 13, 20, 6, '#46c0b6'); limb(c, 0, 24, 0, 40, 6, '#8a5f36'); c.restore(); } }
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
    c.lineJoin = 'round'; const wv = Math.sin(performance.now() / 420) * 3;
    solid(c, [[-8, -10], [2, -10], [-8, 14], [-17, 33 + wv * .4], [-22, 28], [-29 - wv, 32], [-27 - wv, 24], [-18, 6]], '#c4502e', 2);
    c.save(); c.translate(-11, 0); c.rotate(-.4); solid(c, [[-4.5, -9], [4.5, -9], [4, 17], [-4, 17]], '#7a5230', 1.8); poly(c, [[-4.6, -9], [4.6, -9], [4.5, -5.5], [-4.5, -5.5]], '#e2ab4a', 1.1); for (const x of [-3, 0, 3]) { limb(c, x, -10, x, -16, 1, '#e8dcc0'); poly(c, [[x - 2, -15], [x, -21], [x + 2, -15]], x ? '#f3e3bd' : '#ff8a3c', 1); } c.restore();
    solid(c, [[-8, -10], [7, -10], [9.5, 2], [8, 14], [10, 30], [-10, 30], [-8, 14], [-9.5, 2]], '#2c7a78', 2.4); poly(c, [[-2, -10], [4, -10], [5, 30], [-1, 30]], '#f3e3bd', 1.3);
    joint(c, [[-7, -8], [7, 11]], 2.4, '#6d4527'); poly(c, [[-8.6, 11], [8.6, 11], [8.8, 15.5], [-8.8, 15.5]], '#6d4527', 1.5); disc(c, 2, 13.2, 2.5, '#ffe08a', 1.1);
    disc(c, 1, -19, 9.2, '#e8bd9b', 2); poly(c, [[9, -20], [13, -17], [9, -15.5]], '#dcab87', 1.3); disc(c, 6, -20, 1.5, INK, 0); c.lineWidth = 1.7; c.strokeStyle = INK; c.beginPath(); c.moveTo(3.4, -23.4); c.lineTo(9, -22.6); c.stroke();
    solid(c, [[-10, -9], [-13, -22], [-9, -31], [1, -36], [11, -28], [9, -24.6], [0, -25], [-4, -20], [-3, -11]], '#226866', 2.2); joint(c, [[-9, -9], [6, -9]], 3, '#c4502e'); limb(c, -3, -33, -13, -42, 1.2, '#ff8a3c');
    c.save(); c.rotate(ang); const str = 16 - pull * 24; c.translate(20, 0);
    bow(c, bowId, pull, spin); if (loaded) { c.translate(str + 6 + (bowId === 'ball' ? 10 : 0), 0); if (bowId !== 'gat' && bowId !== 'dragon') arrow(c, loaded, 40); }
    c.restore();
    arm(c, 3, -4, Math.cos(ang) * 29, Math.sin(ang) * 29, 4.8, '#2c7a78', '#e8bd9b', '#6d4527'); arm(c, -4, -4, Math.cos(ang) * (16 - pull * 22), Math.sin(ang) * (16 - pull * 22), 4.8, '#226866', '#e8bd9b', '#6d4527');
  }
  const guardK = { main: '#2c7a78', dark: '#1d4f50', trim: '#f3e3bd', skin: '#e8bd9b', metal: '#aab', head: 'none' };
  return { sprite, setRes, arrow, arrowSprite, bow, icon, scenery, castle, tint, drawFoe, hero, disc, poly, FR, INK, guard: (c) => human(c, guardK, 'archer', 0) };
})();
