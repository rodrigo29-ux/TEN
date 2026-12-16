/* ============================================================
   DONKEY KONG para TEN ARCADE  (canvas + JS puro, sin librerias)
   Todo encapsulado en una IIFE. Unica salida: window.DKArcade
   - abrir() / cerrar()
   - _t : ganchos de prueba (logica pura, sin DOM)
   Sin onSnapshot: solo guarda el puntaje al terminar la partida.
   ============================================================ */
(function () {
  'use strict';
  if (window.DKArcade) return;

  var W = 224, H = 256, SC = 3;
  var GRAV = 0.15, JUMP_V = -2.8, WALK = 0.9, CLIMB = 0.8, FALL_MAX = 40;
  var HAMMER_FRAMES = 600, STEP = 1000 / 60;
  var JUEGO_ID = 'donkeykong';

  var C = {
    red: '#e8242c', skin: '#f8b878', blue: '#2c4cf0', brown: '#b8581c', dkb: '#7a3c10', yel: '#f8d818',
    pink: '#f870b8', cyan: '#38d8f8', white: '#ffffff', gird: '#e0502c', girdD: '#8a2410', blueG: '#3c6cf8',
    orange: '#f89828', gray: '#b0b0b8', dgray: '#505058', black: '#000000', green: '#38d848'
  };

  /* ---------------------------------------------------------- *
   *  NIVELES
   * ---------------------------------------------------------- */
  function P(x1, y1, x2, y2, conv) { return { x1: x1, y1: y1, x2: x2, y2: y2, conv: conv || 0 }; }
  function surf(p, x) { return p.x2 === p.x1 ? p.y1 : p.y1 + (p.y2 - p.y1) * (x - p.x1) / (p.x2 - p.x1); }
  function mkLad(L, x, up, lo, o) {
    o = o || {};
    L.ladders.push({
      x: x, up: up, lo: lo, top: surf(L.plats[up], x), bot: surf(L.plats[lo], x),
      broken: !!o.broken, retract: !!o.retract, ext: true, t: o.t || 0
    });
  }

  function defLevel(i) {
    var L = {
      idx: i, plats: [], ladders: [], lanes: [], hammers: [], items: [], rivets: [], fires: [],
      start: { x: 30, plat: 0 }, paul: { x: 112, plat: 6 }, dk: { x: 28, plat: 5 }, name: '25m', oil: false
    };
    var pl = L.plats, k;
    if (i === 0) {
      L.name = '25m'; L.oil = true;
      pl.push(P(0, 248, 224, 240), P(0, 208, 214, 216), P(10, 184, 224, 176), P(0, 144, 214, 152),
        P(10, 120, 224, 112), P(0, 88, 200, 88), P(88, 56, 136, 56));
      mkLad(L, 180, 1, 0); mkLad(L, 80, 1, 0, { broken: 1 });
      mkLad(L, 40, 2, 1); mkLad(L, 110, 2, 1, { broken: 1 });
      mkLad(L, 170, 3, 2); mkLad(L, 90, 3, 2, { broken: 1 });
      mkLad(L, 50, 4, 3); mkLad(L, 120, 4, 3, { broken: 1 });
      mkLad(L, 170, 5, 4); mkLad(L, 60, 5, 4, { broken: 1 });
      mkLad(L, 112, 6, 5);
      L.start = { x: 40, plat: 0 }; L.dk = { x: 28, plat: 5 }; L.paul = { x: 112, plat: 6 };
      L.hammers = [{ plat: 2, x: 70 }, { plat: 4, x: 80 }];
      L.items = [{ plat: 1, x: 150, type: 'brolly' }, { plat: 3, x: 60, type: 'bag' }, { plat: 4, x: 150, type: 'hat' }];
    } else if (i === 1) {
      L.name = '50m'; L.oil = true;
      pl.push(P(0, 248, 224, 248), P(16, 208, 208, 208, 1), P(24, 168, 200, 168, -1), P(0, 128, 224, 128, 1),
        P(0, 88, 224, 88), P(88, 56, 136, 56));
      mkLad(L, 30, 1, 0); mkLad(L, 180, 2, 1); mkLad(L, 40, 3, 2);
      mkLad(L, 112, 3, 2, { retract: 1, t: 0 }); mkLad(L, 180, 4, 3);
      mkLad(L, 70, 4, 3, { retract: 1, t: 150 }); mkLad(L, 120, 5, 4);
      L.start = { x: 60, plat: 0 }; L.dk = { x: 40, plat: 4 }; L.paul = { x: 112, plat: 5 };
      L.hammers = [{ plat: 1, x: 60 }, { plat: 3, x: 170 }];
      L.items = [{ plat: 2, x: 60, type: 'bag' }, { plat: 1, x: 170, type: 'hat' }, { plat: 3, x: 50, type: 'brolly' }];
      L.fires = [{ plat: 2, x: 100 }, { plat: 0, x: 140 }];
    } else if (i === 2) {
      L.name = '75m';
      pl.push(P(0, 248, 56, 248), P(88, 128, 148, 128), P(100, 176, 130, 176), P(178, 232, 224, 232),
        P(176, 184, 224, 184), P(176, 136, 224, 136), P(88, 88, 224, 88), P(192, 56, 224, 56));
      mkLad(L, 210, 4, 3); mkLad(L, 190, 5, 4); mkLad(L, 210, 6, 5);
      L.lanes = [{ x1: 64, x2: 80, v: -0.6, ys: [270, 204, 138] }, { x1: 156, x2: 172, v: 0.6, ys: [72, 138, 204] }];
      L.start = { x: 30, plat: 0 }; L.dk = { x: 210, plat: 7 }; L.paul = { x: 100, plat: 6 };
      L.items = [{ plat: 2, x: 115, type: 'bag' }, { plat: 1, x: 118, type: 'hat' }, { plat: 4, x: 195, type: 'brolly' }];
    } else {
      L.name = '100m';
      pl.push(P(0, 248, 224, 248), P(16, 192, 208, 192), P(16, 136, 208, 136), P(16, 80, 208, 80), P(76, 48, 148, 48));
      for (k = 1; k <= 3; k++) { mkLad(L, 72, k, k - 1); mkLad(L, 152, k, k - 1); }
      for (k = 0; k <= 3; k++) { L.rivets.push({ plat: k, x: 24 }); L.rivets.push({ plat: k, x: 200 }); }
      L.start = { x: 112, plat: 0 }; L.dk = { x: 100, plat: 4 }; L.paul = { x: 134, plat: 4 };
      L.hammers = [{ plat: 1, x: 110 }, { plat: 3, x: 110 }];
      L.items = [{ plat: 0, x: 150, type: 'hat' }, { plat: 1, x: 40, type: 'brolly' }, { plat: 2, x: 170, type: 'bag' }];
      L.fires = [{ plat: 1, x: 60 }, { plat: 2, x: 160 }];
    }
    return L;
  }

  /* ---------------------------------------------------------- *
   *  ESTADO
   * ---------------------------------------------------------- */
  var S = null;                    // estado de la partida
  var keys = { l: 0, r: 0, u: 0, d: 0 };
  var touch = { l: 0, r: 0, u: 0, d: 0 };
  var jumpReq = 0;
  var paused = false, muted = false;
  var root = null, cv = null, cx = null, raf = 0, listeners = [], actx = null;
  var last = 0, acc = 0, scoreSaved = false, bestLocal = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ovl(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }

  function newState(mode) {
    return {
      mode: mode, t: 0, frame: 0, lvl: 0, loop: 0, score: 0, hi: S ? S.hi : bestLocal, lives: 3,
      extra: false, bonus: 5000, bonusT: 0, L: null, p: null, dk: null,
      barrels: [], fires: [], pies: [], springs: [], items: [], hammers: [], rivets: [], elevs: [], pops: [],
      spawnT: 120, spawnN: 0, convT: 500, fireQ: [], mus: 0, rivetsLeft: 0
    };
  }

  function loadLevel(i) {
    var L = defLevel(i), pl = L.plats;
    S.L = L; S.lvl = i;
    S.barrels = []; S.fires = []; S.pies = []; S.springs = []; S.pops = []; S.fireQ = [];
    S.items = L.items.map(function (o) { return { x: o.x, y: surf(pl[o.plat], o.x), type: o.type, taken: false }; });
    S.hammers = L.hammers.map(function (o) { return { x: o.x, y: surf(pl[o.plat], o.x), taken: false }; });
    S.rivets = L.rivets.map(function (r) { return { x: r.x, plat: r.plat, y: surf(pl[r.plat], r.x), gone: false }; });
    S.rivetsLeft = S.rivets.length;
    S.elevs = [];
    L.lanes.forEach(function (ln) {
      ln.ys.forEach(function (y) { S.elevs.push({ x1: ln.x1, x2: ln.x2, y: y, py: y, v: ln.v, elev: true }); });
    });
    var d = S.loop;
    S.fires = L.fires.map(function (f) { return mkFire(f.x, pl[f.plat], d); });
    var sp = pl[L.start.plat];
    S.p = {
      x: L.start.x, y: surf(sp, L.start.x), on: sp, vy: 0, jvx: 0, dir: 1, state: 'ground', lad: null,
      hammer: 0, peak: 0, combo: 0, fr: 0, dead: 0, walkT: 0
    };
    var dp = pl[L.dk.plat];
    S.dk = { x: L.dk.x, y: surf(dp, L.dk.x), fr: 0, v: 0.3, state: 'idle', st: 0 };
    S.spawnT = 110; S.spawnN = 0; S.convT = rnd(420, 700); S.bonusT = 0;
    S.bonus = [5000, 5000, 6000, 7000][i] + 1000 * Math.min(S.loop, 3);
  }

  function mkFire(x, plat, d) {
    return { x: x, y: surf(plat, x), on: plat, dir: Math.random() < 0.5 ? -1 : 1, state: 'walk', lad: null, cd: 60, spd: 0.35 + 0.05 * Math.min(d, 6), fr: 0 };
  }

  function startGame() {
    S = newState('intro'); S.t = 170; scoreSaved = false;
    S.lvl = 0; S.loop = 0; jumpReq = 0;
    sfx('start');
  }

  function beginLevel() { loadLevel(S.lvl); S.mode = 'ready'; S.t = 90; }

  function nextLevel() {
    S.lvl++;
    if (S.lvl > 3) { S.lvl = 0; S.loop++; }
    if (S.lvl === 0) { S.mode = 'intro'; S.t = 170; } else beginLevel();
  }

  function addScore(n, x, y) {
    S.score += n;
    if (S.score > S.hi) S.hi = S.score;
    if (!S.extra && S.score >= 7000) { S.extra = true; S.lives++; sfx('item'); }
    if (x !== undefined) S.pops.push({ x: x, y: y, t: 0, txt: String(n) });
  }

  function killPlayer() {
    var p = S.p;
    if (S.mode !== 'play') return;
    S.mode = 'dying'; p.state = 'dead'; p.dead = 0; p.hammer = 0; p.lad = null;
    sfx('die');
  }

  /* ---------------------------------------------------------- *
   *  FISICA / LOGICA
   * ---------------------------------------------------------- */
  function surfOn(o, x) { return o.elev ? o.y : surf(o, x); }

  function findLanding(x, py, y) {
    var best = null, by = 1e9, i, o, sy, L = S.L;
    for (i = 0; i < L.plats.length; i++) {
      o = L.plats[i];
      if (x >= o.x1 && x <= o.x2) {
        sy = surf(o, x);
        if (py <= sy + 2 && y >= sy && sy < by) { best = o; by = sy; }
      }
    }
    for (i = 0; i < S.elevs.length; i++) {
      o = S.elevs[i];
      if (x >= o.x1 && x <= o.x2 && py <= o.py + 2 && y >= o.y && o.y < by) { best = o; by = o.y; }
    }
    return best;
  }

  function slopeDir(pl, cur) {
    if (Math.abs(pl.y2 - pl.y1) < 0.5) return cur;
    return pl.y2 > pl.y1 ? 1 : -1;
  }

  function grabLadder(up) {
    var p = S.p, L = S.L, i, l;
    for (i = 0; i < L.ladders.length; i++) {
      l = L.ladders[i];
      if (l.broken || !l.ext || Math.abs(p.x - l.x) > 4) continue;
      if (up ? Math.abs(p.y - l.bot) <= 2.5 : Math.abs(p.y - l.top) <= 2.5) {
        p.state = 'ladder'; p.lad = l; p.x = l.x; p.on = null; p.vy = 0;
        if (!up) p.y = l.top + 0.01;
        return true;
      }
    }
    return false;
  }

  function stepPlayer(inp) {
    var p = S.p, L = S.L, vx, nx, o, hit;
    if (p.hammer > 0) p.hammer--;
    if (p.state === 'ladder') {
      var l = p.lad, dy = inp.u ? -CLIMB : (inp.d ? CLIMB : 0);
      p.y += dy; if (dy) { p.fr += 1; if (p.fr % 10 === 0) sfx('step'); }
      if (p.y <= l.top) { p.y = l.top; p.on = L.plats[l.up]; p.state = 'ground'; p.lad = null; }
      else if (p.y >= l.bot) { p.y = l.bot; p.on = L.plats[l.lo]; p.state = 'ground'; p.lad = null; }
      return;
    }
    if (p.state === 'ground') {
      var hm = p.hammer > 0;
      if (!hm && (inp.u || inp.d) && grabLadder(!!inp.u)) return;
      vx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
      if (vx) p.dir = vx;
      vx *= hm ? WALK * 0.75 : WALK;
      if (inp.j && !hm) {
        p.state = 'air'; p.vy = JUMP_V; p.jvx = vx; p.on = null; p.peak = p.y; p.combo = 0; jumpReq = 0;
        sfx('jump'); return;
      }
      o = p.on;
      nx = p.x + vx + (o.conv ? o.conv * 0.35 : 0);
      if (vx) { p.fr++; p.walkT++; if (p.walkT % 9 === 0) sfx('walk'); }
      if (nx < o.x1 || nx > o.x2) {           // se cae por el borde
        p.x = Math.max(5, Math.min(219, nx)); p.on = null; p.state = 'air'; p.vy = 0; p.jvx = 0; p.peak = p.y; p.combo = 0;
      } else { p.x = Math.max(5, Math.min(219, nx)); p.y = surfOn(o, p.x); }
      return;
    }
    if (p.state === 'air') {
      var py = p.y;
      p.vy += GRAV; p.y += p.vy;
      p.x = Math.max(5, Math.min(219, p.x + p.jvx + (((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * 0.4)));   // leve control en el aire
      if (p.y < p.peak) p.peak = p.y;
      if (p.vy > 0) {
        hit = findLanding(p.x, py, p.y);
        if (hit) {
          p.y = surfOn(hit, p.x); p.on = hit; p.state = 'ground'; p.vy = 0; p.combo = 0;
          if (p.y - p.peak > FALL_MAX) { killPlayer(); return; }
        }
      }
      if (p.y > 268) killPlayer();
    }
  }

  function updateElevators() {
    var i, e, p = S.p;
    for (i = 0; i < S.elevs.length; i++) {
      e = S.elevs[i]; e.py = e.y; e.y += e.v;
      if (e.v < 0 && e.y < 72) { e.y += 200; e.py = e.y; if (p.on === e) { killPlayer(); } }
      else if (e.v > 0 && e.y > 272) { e.y -= 200; e.py = e.y; if (p.on === e) { killPlayer(); } }
    }
  }

  function updateConveyors() {
    if (S.lvl !== 1) return;
    S.convT--;
    if (S.convT <= 0) {
      S.L.plats.forEach(function (o) { if (o.conv) o.conv = -o.conv; });
      S.convT = rnd(420, 720); sfx('flip');
    }
    S.L.ladders.forEach(function (l) {
      if (!l.retract) return;
      l.t++;
      if (l.t >= 300 && !(S.p.state === 'ladder' && S.p.lad === l)) { l.ext = !l.ext; l.t = 0; }
    });
  }

  function barrelSpeed() { return Math.min(1.5, 0.85 + 0.1 * S.loop); }

  function stepDK() {
    var dk = S.dk, d = S.loop;
    dk.fr++;
    if (S.lvl === 0) {
      S.spawnT--;
      dk.state = S.spawnT < 28 && S.spawnT > 0 ? 'grab' : (dk.st > 0 ? 'throw' : 'idle');
      if (dk.st > 0) dk.st--;
      if (S.spawnT <= 0) {
        var blue = (S.spawnN % 4 === 3);
        S.barrels.push({ x: dk.x + 22, y: dk.y, on: S.L.plats[5], dir: 1, state: 'roll', blue: blue, spd: barrelSpeed(), ang: 0, seen: {}, jumped: false, lad: null, vy: 0 });
        S.spawnN++; dk.st = 14; sfx('throw');
        S.spawnT = Math.max(75, Math.round(rnd(130, 190) - 18 * d));
      }
    } else if (S.lvl === 1) {
      dk.x += dk.v; if (dk.x > 70) dk.v = -Math.abs(dk.v); if (dk.x < 10) dk.v = Math.abs(dk.v);
      S.spawnT--;
      if (S.spawnT <= 0) {
        var on = S.L.plats[S.spawnN % 2 ? 3 : 1];
        S.pies.push({ x: 112, y: surf(on, 112), on: on, vy: 0, state: 'on', jumped: false });
        S.spawnN++; S.spawnT = Math.max(70, Math.round(rnd(95, 140) - 10 * d));
      }
    } else if (S.lvl === 2) {
      S.spawnT--; dk.state = S.spawnT < 25 ? 'grab' : 'idle';
      if (S.spawnT <= 0) {
        S.springs.push({ x: 188, y: 60, vy: 0, jumped: false, spd: Math.min(1.3, 0.8 + 0.08 * d), landed: false });
        S.spawnT = Math.max(70, Math.round(rnd(100, 150) - 12 * d)); sfx('throw');
      }
    }
  }

  function stepBarrels() {
    var L = S.L, i, b, pl, j, ld, py;
    for (i = S.barrels.length - 1; i >= 0; i--) {
      b = S.barrels[i];
      if (b.state === 'roll') {
        pl = b.on; b.dir = slopeDir(pl, b.dir); b.x += b.dir * b.spd; b.ang += b.dir * b.spd * 0.9;
        if (b.x < pl.x1 || b.x > pl.x2) { b.state = 'fall'; b.vy = 0.4; b.on = null; }
        else {
          b.y = surf(pl, b.x);
          if (pl === L.plats[0] && b.x <= 22 && L.oil) {              // cae al tambor OIL
            if (b.blue && S.fires.length < Math.min(5, 2 + S.loop)) S.fires.push(mkFire(26, L.plats[0], S.loop));
            S.barrels.splice(i, 1); continue;
          }
          for (j = 0; j < L.ladders.length; j++) {
            ld = L.ladders[j];
            if (ld.broken || L.plats[ld.up] !== pl || b.seen[j] || Math.abs(b.x - ld.x) > b.spd) continue;
            b.seen[j] = 1;
            if (Math.random() < (b.blue ? 0.45 : 0.1)) { b.state = 'ladder'; b.lad = ld; b.x = ld.x; b.y = ld.top; }
            break;
          }
        }
      } else if (b.state === 'ladder') {
        b.y += 0.9; b.ang += 0.5;
        if (b.y >= b.lad.bot) { b.y = b.lad.bot; b.on = L.plats[b.lad.lo]; b.state = 'roll'; b.seen = {}; }
      } else {
        py = b.y; b.vy += GRAV; b.y += b.vy;
        var hit = null, by = 1e9, k, o, sy;
        for (k = 0; k < L.plats.length; k++) {
          o = L.plats[k];
          if (b.x >= o.x1 && b.x <= o.x2) { sy = surf(o, b.x); if (py <= sy + 2 && b.y >= sy && sy < by) { hit = o; by = sy; } }
        }
        if (hit) { b.on = hit; b.y = by; b.state = 'roll'; b.seen = {}; b.dir = slopeDir(hit, b.dir); }
        else if (b.y > 272) { S.barrels.splice(i, 1); }
      }
    }
  }

  function stepFires() {
    var L = S.L, p = S.p, i, f, j, ld, o;
    for (i = 0; i < S.fires.length; i++) {
      f = S.fires[i]; f.fr++; if (f.cd > 0) f.cd--;
      if (f.state === 'walk') {
        o = f.on;
        if (Math.random() < 0.006) f.dir = -f.dir;
        f.x += f.dir * f.spd;
        if (f.x < o.x1 + 3) { f.x = o.x1 + 3; f.dir = 1; }
        if (f.x > o.x2 - 3) { f.x = o.x2 - 3; f.dir = -1; }
        f.y = surf(o, f.x);
        if (f.cd <= 0) {
          for (j = 0; j < L.ladders.length; j++) {
            ld = L.ladders[j];
            if (ld.broken || !ld.ext || Math.abs(f.x - ld.x) > 1.2) continue;
            if (L.plats[ld.lo] === o && p.y < f.y - 8 && Math.random() < 0.35) { f.state = 'climb'; f.lad = ld; f.cdir = -1; f.x = ld.x; break; }
            if (L.plats[ld.up] === o && p.y > f.y + 8 && Math.random() < 0.35) { f.state = 'climb'; f.lad = ld; f.cdir = 1; f.x = ld.x; break; }
          }
          if (f.state === 'walk') f.cd = 40;
        }
      } else {
        f.y += f.cdir * 0.5;
        if (f.cdir < 0 && f.y <= f.lad.top) { f.y = f.lad.top; f.on = L.plats[f.lad.up]; f.state = 'walk'; f.cd = 90; }
        else if (f.cdir > 0 && f.y >= f.lad.bot) { f.y = f.lad.bot; f.on = L.plats[f.lad.lo]; f.state = 'walk'; f.cd = 90; }
      }
    }
    // reaparicion de fuegos (50m y 100m)
    for (i = S.fireQ.length - 1; i >= 0; i--) {
      S.fireQ[i]--;
      if (S.fireQ[i] <= 0) {
        S.fireQ.splice(i, 1);
        var pl = S.lvl === 1 ? L.plats[0] : L.plats[1];
        S.fires.push(mkFire(S.lvl === 1 ? 26 : 150, pl, S.loop));
      }
    }
  }

  function stepPies() {
    var L = S.L, i, e, k, o, sy, py, hit, by;
    for (i = S.pies.length - 1; i >= 0; i--) {
      e = S.pies[i];
      if (e.state === 'on') {
        e.x += (e.on.conv || 1) * 0.6;
        if (e.x < e.on.x1 || e.x > e.on.x2) { e.state = 'fall'; e.vy = 0.3; e.on = null; } else e.y = surf(e.on, e.x);
      } else {
        py = e.y; e.vy += GRAV; e.y += e.vy; hit = null; by = 1e9;
        for (k = 0; k < L.plats.length; k++) {
          o = L.plats[k];
          if (e.x >= o.x1 && e.x <= o.x2) { sy = surf(o, e.x); if (py <= sy + 2 && e.y >= sy && sy < by) { hit = o; by = sy; } }
        }
        if (hit) { e.on = hit; e.y = by; e.state = 'on'; }
        else if (e.y > 272) S.pies.splice(i, 1);
      }
    }
  }

  function stepSprings() {
    var L = S.L, T = L.plats[6], i, s, py, sy;
    for (i = S.springs.length - 1; i >= 0; i--) {
      s = S.springs[i]; py = s.y;
      if (s.landed) s.x -= s.spd;
      s.vy += GRAV; s.y += s.vy;
      sy = surf(T, s.x);
      if (s.x >= T.x1 && s.x <= T.x2 && s.vy > 0 && py <= sy + 2 && s.y >= sy) { s.y = sy; s.vy = -2.5; s.landed = true; }
      if (s.x < 92 || s.y > 272) S.springs.splice(i, 1);
    }
  }

  function enemyList() {
    var out = [], i;
    for (i = 0; i < S.barrels.length; i++) out.push({ e: S.barrels[i], w: 10, h: 10, arr: S.barrels });
    for (i = 0; i < S.fires.length; i++) out.push({ e: S.fires[i], w: 10, h: 13, arr: S.fires, fire: true });
    for (i = 0; i < S.pies.length; i++) out.push({ e: S.pies[i], w: 12, h: 7, arr: S.pies });
    for (i = 0; i < S.springs.length; i++) out.push({ e: S.springs[i], w: 8, h: 9, arr: S.springs });
    return out;
  }

  function collisions() {
    var p = S.p, list = enemyList(), i, o, e, hx0, hx1;
    // martillo
    if (p.hammer > 0) {
      hx0 = p.dir > 0 ? p.x + 2 : p.x - 16; hx1 = 14;
      for (i = 0; i < list.length; i++) {
        o = list[i]; e = o.e;
        if (ovl(hx0, p.y - 22, hx1, 20, e.x - o.w / 2, e.y - o.h, o.w, o.h)) {
          var ix = o.arr.indexOf(e);
          if (ix >= 0) {
            o.arr.splice(ix, 1); addScore(300, e.x, e.y - 8); sfx('smash');
            if (o.fire && (S.lvl === 1 || S.lvl === 3)) S.fireQ.push(420);
          }
        }
      }
      list = enemyList();
    }
    for (i = 0; i < list.length; i++) {
      o = list[i]; e = o.e;
      // salto limpio sobre enemigo
      if (p.state === 'air' && !e.jumped && Math.abs(p.x - e.x) < 8 && p.y < e.y - o.h + 1 && p.y > e.y - o.h - 28) {
        e.jumped = true; p.combo++;
        addScore([0, 100, 300, 500, 800][Math.min(p.combo, 4)], e.x, e.y - o.h - 6); sfx('score');
      }
      if (ovl(p.x - 4, p.y - 15, 8, 15, e.x - o.w / 2, e.y - o.h, o.w, o.h)) { killPlayer(); return; }
    }
    if (S.lvl === 1 && ovl(p.x - 4, p.y - 15, 8, 15, S.dk.x - 14, S.dk.y - 28, 28, 28)) killPlayer();
  }

  function pickups() {
    var p = S.p, i, it;
    for (i = 0; i < S.items.length; i++) {
      it = S.items[i];
      if (!it.taken && Math.abs(p.x - it.x) <= 8 && Math.abs(p.y - it.y) <= 14) {
        it.taken = true; addScore(it.type === 'brolly' ? 800 : (it.type === 'hat' ? 500 : 300), it.x, it.y - 12); sfx('item');
      }
    }
    if (p.state === 'ground') {
      for (i = 0; i < S.hammers.length; i++) {
        it = S.hammers[i];
        if (!it.taken && Math.abs(p.x - it.x) <= 8 && Math.abs(p.y - it.y) <= 6) { it.taken = true; p.hammer = HAMMER_FRAMES; sfx('item'); }
      }
    }
  }

  function stepRivets() {
    var p = S.p, i, r, pl;
    for (i = 0; i < S.rivets.length; i++) {
      r = S.rivets[i];
      if (r.gone) continue;
      pl = S.L.plats[r.plat];
      var dx = Math.abs(p.x - r.x);
      if (dx <= 3.5 && ((p.state === 'ground' && p.on === pl) || (p.state === 'air' && p.y <= r.y && p.y >= r.y - 24))) {
        r.gone = true; S.rivetsLeft--; addScore(100, r.x, r.y - 14); sfx('rivet');
      }
    }
  }

  function winCheck() {
    var p = S.p, L = S.L, ok = false, pl = L.plats;
    if (S.lvl === 0) ok = p.on === pl[6] && Math.abs(p.x - L.paul.x) < 16;
    else if (S.lvl === 1) ok = p.on === pl[5] && Math.abs(p.x - L.paul.x) < 16;
    else if (S.lvl === 2) ok = p.on === pl[6] && p.x <= 108;
    else ok = S.rivetsLeft <= 0;
    if (ok) {
      S.mode = 'levelwin'; S.t = 0; S.barrels = []; S.fires = []; S.pies = []; S.springs = [];
      sfx('win');
    }
  }

  function playStep(inp) {
    var p = S.p;
    updateElevators(); updateConveyors();
    stepPlayer(inp);
    if (S.mode !== 'play') return;
    stepDK(); stepBarrels(); stepFires(); stepPies(); stepSprings();
    collisions();
    if (S.mode !== 'play') return;
    pickups(); if (S.lvl === 3) stepRivets();
    S.bonusT++;
    if (S.bonusT >= 240) { S.bonusT = 0; S.bonus -= 100; if (S.bonus <= 0) { S.bonus = 0; killPlayer(); return; } if (S.bonus <= 1000) sfx('tick'); }
    winCheck();
    // musica de fondo por frames
    S.mus++;
    if (S.mus % 11 === 0) music(S.mus / 11);
    if (p.hammer > 0 && S.frame % 12 === 0) sfx('hammer');
  }

  function logic(inp) {
    S.frame++;
    var i;
    for (i = S.pops.length - 1; i >= 0; i--) { S.pops[i].t++; if (S.pops[i].t > 45) S.pops.splice(i, 1); }
    switch (S.mode) {
      case 'title': if (inp.j) { jumpReq = 0; startGame(); } break;
      case 'intro': S.t--; if (S.t <= 0) beginLevel(); break;
      case 'ready': S.t--; if (S.t <= 0) S.mode = 'play'; break;
      case 'play': playStep(inp); break;
      case 'dying':
        S.p.dead++;
        if (S.p.dead > 130) {
          S.lives--;
          if (S.lives <= 0) { S.mode = 'over'; S.t = 0; saveScore(); } else beginLevel();
        }
        break;
      case 'levelwin':
        S.t++;
        if (S.t === 1) { addScore(S.bonus, S.p.x, S.p.y - 20); }
        if (S.lvl === 3) S.dk.y += S.t > 30 ? Math.min(6, (S.t - 30) * 0.06) : 0;
        if (S.t > (S.lvl === 3 ? 230 : 160)) nextLevel();
        break;
      case 'over': S.t++; if (inp.j && S.t > 50) { jumpReq = 0; startGame(); } break;
    }
  }

  /* ---------------------------------------------------------- *
   *  PUNTAJES (solo al terminar partida / salir)
   * ---------------------------------------------------------- */
  function jugadorNombre() {
    try { return (window.obtenerJugadorActual && window.obtenerJugadorActual().nombre) || 'anon'; } catch (e) { return 'anon'; }
  }
  function lsKey() { return 'ten_arcade_best_' + JUEGO_ID + '_' + jugadorNombre(); }
  function loadBest() {
    var v = 0;
    try { v = parseInt(localStorage.getItem(lsKey()), 10) || 0; } catch (e) { v = 0; }
    try {
      var g = window.arcadeScoresGlobal && window.arcadeScoresGlobal[JUEGO_ID];
      if (g && g.length && g[0].score > v) v = g[0].score;
    } catch (e2) { }
    bestLocal = v;
  }
  function saveScore() {
    if (!S || scoreSaved || S.score <= 0) return;
    scoreSaved = true;
    if (S.score > bestLocal) {
      bestLocal = S.score;
      try { localStorage.setItem(lsKey(), String(S.score)); } catch (e) { }
    }
    try { if (typeof window.guardarEnRankingGlobal === 'function') window.guardarEnRankingGlobal(JUEGO_ID, Math.max(S.score, bestLocal)); } catch (e2) { }
  }

  /* ---------------------------------------------------------- *
   *  AUDIO (Web Audio sintetizado)
   * ---------------------------------------------------------- */
  function tone(f, d, type, vol, to, delay) {
    if (muted || !actx) return;
    try {
      var t0 = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
      g.gain.setValueAtTime(vol || 0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.02);
    } catch (e) { }
  }
  function sfx(n) {
    switch (n) {
      case 'walk': tone(120, 0.05, 'square', 0.04); break;
      case 'step': tone(260, 0.04, 'square', 0.04); break;
      case 'jump': tone(280, 0.18, 'square', 0.06, 700); break;
      case 'score': tone(880, 0.08, 'square', 0.06); tone(1320, 0.1, 'square', 0.06, null, 0.07); break;
      case 'item': tone(660, 0.07, 'square', 0.06); tone(880, 0.07, 'square', 0.06, null, 0.07); tone(1320, 0.12, 'square', 0.06, null, 0.14); break;
      case 'hammer': tone(220, 0.06, 'square', 0.05); tone(330, 0.06, 'square', 0.05, null, 0.06); break;
      case 'smash': tone(400, 0.2, 'sawtooth', 0.07, 80); break;
      case 'throw': tone(90, 0.2, 'triangle', 0.1, 50); break;
      case 'rivet': tone(1000, 0.05, 'square', 0.06); tone(500, 0.1, 'square', 0.06, null, 0.05); break;
      case 'flip': tone(200, 0.15, 'sawtooth', 0.05, 120); break;
      case 'tick': tone(1500, 0.03, 'square', 0.03); break;
      case 'start': tone(392, 0.12, 'square', 0.06); tone(523, 0.12, 'square', 0.06, null, 0.12); tone(659, 0.2, 'square', 0.06, null, 0.24); break;
      case 'die': tone(700, 0.9, 'sawtooth', 0.07, 50); break;
      case 'win': [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.14, 'square', 0.06, null, i * 0.11); }); break;
    }
  }
  var MUS = [
    [196, 0, 196, 247, 0, 294, 247, 0, 196, 0, 165, 196],
    [220, 262, 330, 262, 220, 262, 349, 262, 196, 247, 294, 247],
    [262, 0, 330, 0, 392, 0, 330, 0, 294, 0, 247, 0],
    [330, 330, 0, 392, 330, 0, 294, 262, 0, 247, 262, 0]
  ];
  function music(n) {
    var s = MUS[S.lvl], f = s[Math.floor(n) % s.length];
    if (f) tone(f, 0.12, 'triangle', 0.035);
  }

  /* ---------------------------------------------------------- *
   *  DIBUJO
   * ---------------------------------------------------------- */
  function R(c, x, y, w, h) { cx.fillStyle = c; cx.fillRect(x, y, w, h); }
  function txt(s, x, y, c, size, al) {
    cx.fillStyle = c || C.white; cx.font = 'bold ' + (size || 8) + 'px "Courier New", monospace';
    cx.textAlign = al || 'left'; cx.textBaseline = 'top'; cx.fillText(s, Math.round(x), Math.round(y));
  }

  function drawGirder(o, col, conv, anim) {
    var x, th = 7;
    cx.fillStyle = col;
    cx.beginPath(); cx.moveTo(o.x1, o.y1); cx.lineTo(o.x2, o.y2); cx.lineTo(o.x2, o.y2 + th); cx.lineTo(o.x1, o.y1 + th); cx.closePath(); cx.fill();
    cx.fillStyle = C.black;
    for (x = o.x1 + 3; x < o.x2 - 3; x += 8) cx.fillRect(Math.round(x), Math.round(surf(o, x) + 2.5), 3, 3);
    cx.strokeStyle = C.girdD; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(o.x1, o.y1 + th - 0.5); cx.lineTo(o.x2, o.y2 + th - 0.5); cx.stroke();
    if (conv) {   // flechas de cinta
      cx.fillStyle = C.yel;
      for (x = o.x1 + 6 + ((anim * conv * 0.5) % 16 + 16) % 16; x < o.x2 - 6; x += 16) cx.fillRect(Math.round(x), Math.round(o.y1 - 1), 2, 1);
      R(C.gray, o.x1 - 3, o.y1 - 1, 4, 9); R(C.gray, o.x2 - 1, o.y2 - 1, 4, 9);
    }
  }

  function drawLadder(l) {
    var y, top = l.top, bot = l.bot;
    if (l.retract && !l.ext) bot -= 16;
    cx.fillStyle = C.cyan;
    cx.fillRect(l.x - 4, top, 1, bot - top); cx.fillRect(l.x + 3, top, 1, bot - top);
    for (y = top + 2; y < bot; y += 4) {
      if (l.broken && y > top + (l.bot - l.top) * 0.35 && y < top + (l.bot - l.top) * 0.7) continue;
      cx.fillRect(l.x - 4, Math.round(y), 8, 1);
    }
  }

  function drawMario(x, y, dir, st, fr, hammer, deadT, frame) {
    cx.save(); cx.translate(Math.round(x), Math.round(y));
    if (st === 'dead') {
      if (deadT > 40) cx.translate(0, Math.min(60, (deadT - 40) * (deadT - 40) * 0.01));
      cx.translate(0, -8); cx.rotate(deadT < 40 ? deadT * 0.5 : 0); cx.translate(0, 8);
    }
    cx.scale(dir, 1);
    if (st === 'ladder') {
      var a = Math.floor(fr / 5) % 2;
      R(C.red, -4, -16, 8, 3); R(C.skin, -3, -13, 6, 4); R(C.black, -2, -12, 1, 1); R(C.black, 1, -12, 1, 1);
      R(C.red, -4, -9, 8, 4); R(C.blue, -3, -6, 6, 4);
      R(C.skin, a ? -6 : -6, a ? -16 : -12, 2, 3); R(C.skin, 4, a ? -12 : -16, 2, 3);
      R(C.blue, a ? -3 : -3, -2, 2, 2); R(C.blue, 1, a ? -2 : -1, 2, 2);
      R(C.brown, -3, 0 - (a ? 0 : 1), 2, 1); R(C.brown, 1, 0 - (a ? 1 : 0), 2, 1);
    } else {
      var w = (st === 'ground' && fr % 12 < 6 && fr > 0) ? 1 : 0;
      R(C.red, -4, -16, 8, 3); R(C.red, 0, -14, 6, 1);
      R(C.skin, -3, -13, 7, 4); R(C.black, 1, -12, 1, 1); R(C.dkb, 1, -10, 4, 1);
      R(C.red, -4, -9, 8, 3); R(C.blue, -3, -6, 7, 4);
      if (st === 'air') {
        R(C.skin, 3, -16, 2, 5); R(C.skin, -5, -9, 2, 3);
        R(C.blue, -4, -2, 3, 2); R(C.blue, 2, -3, 3, 2); R(C.brown, -5, 0, 3, 1); R(C.brown, 3, -1, 3, 1);
      } else {
        R(C.skin, -5, -9, 2, 3); R(C.skin, hammer ? 3 : 4, -8, 2, 3);
        if (w) { R(C.blue, -4, -2, 3, 2); R(C.blue, 2, -2, 3, 2); R(C.brown, -5, 0, 3, 1); R(C.brown, 3, 0, 3, 1); }
        else { R(C.blue, -3, -2, 3, 2); R(C.blue, 0, -2, 3, 2); R(C.brown, -4, 0, 4, 1); R(C.brown, 0, 0, 4, 1); }
      }
      if (hammer) {
        if (Math.floor(frame / 8) % 2) { R(C.brown, 4, -28, 2, 14); R(C.red, 1, -32, 8, 5); R(C.white, 1, -32, 8, 1); }
        else { R(C.brown, 5, -10, 10, 2); R(C.red, 14, -14, 5, 8); R(C.white, 14, -14, 1, 8); }
      }
    }
    cx.restore();
  }

  function drawDK(x, y, fr, state) {
    cx.save(); cx.translate(Math.round(x), Math.round(y));
    var beat = Math.floor(fr / 18) % 2;
    R(C.dkb, -14, -30, 28, 6);                       // cabeza (pelo)
    R(C.brown, -13, -26, 26, 20);                    // torso
    R(C.skin, -8, -28, 16, 8); R(C.black, -6, -26, 3, 3); R(C.black, 3, -26, 3, 3); R(C.brown, -4, -22, 8, 2); R(C.dkb, -6, -20, 12, 2);
    R(C.skin, -8, -17, 16, 8);                       // pecho
    R(C.dkb, -14, -6, 10, 6); R(C.dkb, 4, -6, 10, 6); // piernas
    if (state === 'grab') {                          // sostiene barril
      R(C.brown, -20, -22, 7, 14); R(C.brown, 13, -22, 7, 14);
      R(C.dkb, -6, -14, 12, 10); R(C.brown, -5, -13, 10, 8);
    } else if (state === 'throw') {
      R(C.brown, -20, -16, 7, 12); R(C.brown, 13, -24, 12, 6);
    } else {
      R(C.brown, -20, beat ? -20 : -12, 7, 14); R(C.brown, 13, beat ? -12 : -20, 7, 14);
    }
    cx.restore();
  }

  function drawPauline(x, y, fr) {
    cx.save(); cx.translate(Math.round(x), Math.round(y));
    R('#6a3410', -3, -16, 7, 4); R(C.skin, -2, -13, 5, 3); R(C.pink, -3, -10, 7, 6); R(C.pink, -4, -5, 9, 5); R(C.skin, -2, 0, 2, 0);
    R(C.skin, Math.floor(fr / 15) % 2 ? -6 : 5, -10, 2, 4);
    cx.restore();
    if (Math.floor(fr / 20) % 2) txt('\u00A1AYUDA!', x + 8, y - 18, C.cyan, 6);
  }

  function drawBarrel(b) {
    var x = Math.round(b.x), y = Math.round(b.y), main = b.blue ? '#2a78d8' : C.brown, band = b.blue ? '#9ad8ff' : C.dkb;
    R(main, x - 5, y - 10, 10, 10); R(band, x - 5, y - 8, 10, 1); R(band, x - 5, y - 3, 10, 1);
    var hx = -4 + (((Math.floor(b.ang) % 8) + 8) % 8);
    R(b.blue ? '#fff' : '#f8b868', x + Math.min(hx, 3) - 1, y - 7, 2, 4);
  }

  function drawFire(f, fr) {
    var x = Math.round(f.x), y = Math.round(f.y), a = Math.floor(fr / 6) % 2;
    R(C.red, x - 5, y - 8, 10, 8); R(C.orange, x - 4, y - 12 + a, 8, 8); R(C.yel, x - 2, y - 7, 4, 5);
    R(C.red, a ? x - 5 : x + 2, y - 13, 3, 4); R(C.white, x - 3, y - 6, 2, 2); R(C.white, x + 1, y - 6, 2, 2);
    R(C.blue, x - 3, y - 6, 1, 1); R(C.blue, x + 1, y - 6, 1, 1);
  }

  function drawPie(e) {
    var x = Math.round(e.x), y = Math.round(e.y);
    R(C.gray, x - 6, y - 7, 12, 7); R(C.dgray, x - 6, y - 7, 12, 2); R(C.white, x - 4, y - 4, 3, 1); R(C.dgray, x - 6, y - 1, 12, 1);
  }

  function drawSpring(s) {
    var x = Math.round(s.x), y = Math.round(s.y), sq = s.vy < 0 ? 0 : 1;
    R(C.red, x - 4, y - 9, 8, 1); R(C.red, x - 4, y - 1, 8, 1);
    R(C.cyan, x - 3, y - 8, 6, 1); R(C.cyan, x - 3, y - 6 + sq, 6, 1); R(C.cyan, x - 3, y - 4 - sq, 6, 1); R(C.cyan, x - 3, y - 2, 6, 1);
    R(C.white, x - 1, y - 7, 1, 6);
  }

  function drawItem(it) {
    var x = Math.round(it.x), y = Math.round(it.y);
    if (it.type === 'hat') { R(C.pink, x - 5, y - 4, 10, 2); R(C.pink, x - 3, y - 8, 6, 4); R(C.white, x - 3, y - 5, 6, 1); }
    else if (it.type === 'bag') { R(C.brown, x - 4, y - 8, 8, 8); R(C.dkb, x - 2, y - 10, 4, 2); R(C.yel, x - 1, y - 5, 2, 2); }
    else { R(C.cyan, x - 5, y - 11, 10, 3); R(C.cyan, x - 3, y - 13, 6, 2); R(C.white, x, y - 9, 1, 9); R(C.red, x - 2, y - 1, 3, 1); }
  }

  function drawHammerItem(h, fr) {
    var x = Math.round(h.x), y = Math.round(h.y) - (Math.floor(fr / 10) % 2);
    R(C.brown, x - 1, y - 8, 2, 8); R(C.red, x - 5, y - 13, 10, 6); R(C.white, x - 5, y - 13, 10, 1);
  }

  function drawOil(fr) {
    var x = 8, y = S.L.plats[0].y1 - 0;
    R('#2c4cf0', x, y - 16, 16, 16); R('#9ad8ff', x, y - 14, 16, 1); R('#9ad8ff', x, y - 4, 16, 1);
    txt('OIL', x + 8, y - 12, C.white, 6, 'center');
    var a = Math.floor(fr / 6) % 2;
    R(C.orange, x + 2, y - 21 + a, 12, 5); R(C.yel, x + 5, y - 19, 6, 3);
  }

  function drawHUD() {
    txt('1UP', 14, 2, C.red, 8); txt(String(S.score).padStart(6, '0'), 8, 11, C.white, 8);
    txt('R\u00C9CORD', 112, 2, C.red, 8, 'center'); txt(String(S.hi).padStart(6, '0'), 112, 11, C.white, 8, 'center');
    var i, n = Math.max(0, S.lives - 1);
    for (i = 0; i < n && i < 6; i++) { R(C.red, 8 + i * 8, 22, 5, 2); R(C.skin, 8 + i * 8, 24, 5, 2); R(C.blue, 8 + i * 8, 26, 5, 3); }
    txt('L=' + String(S.loop * 4 + S.lvl + 1).padStart(2, '0'), 160, 2, C.cyan, 8);
    R(C.yel, 158, 11, 58, 18); R(C.black, 160, 13, 54, 14);
    txt('BONO', 187, 13, C.cyan, 7, 'center'); txt(String(S.bonus).padStart(4, '0'), 187, 20, S.bonus <= 1000 ? C.red : C.yel, 8, 'center');
  }

  function drawLevel() {
    var L = S.L, i, fr = S.frame;
    // escalera detras, vigas delante
    for (i = 0; i < L.ladders.length; i++) drawLadder(L.ladders[i]);
    for (i = 0; i < L.plats.length; i++) {
      var col = S.lvl === 3 ? C.blueG : (L.plats[i].conv ? '#c03060' : C.gird);
      drawGirder(L.plats[i], col, L.plats[i].conv, fr);
    }
    if (S.lvl === 2) {   // cables de ascensores
      L.lanes.forEach(function (ln) { R(C.pink, ln.x1 + 7, 72, 1, 200); });
    }
    for (i = 0; i < S.elevs.length; i++) { var e = S.elevs[i]; R(C.pink, e.x1, Math.round(e.y), 16, 3); R(C.red, e.x1, Math.round(e.y) + 3, 16, 1); }
    if (L.oil) drawOil(fr);
    for (i = 0; i < S.rivets.length; i++) if (!S.rivets[i].gone) { var r = S.rivets[i]; R(C.yel, r.x - 3, Math.round(r.y) - 1, 6, 7); R(C.orange, r.x - 3, Math.round(r.y) + 5, 6, 1); }
    for (i = 0; i < S.items.length; i++) if (!S.items[i].taken) drawItem(S.items[i]);
    for (i = 0; i < S.hammers.length; i++) if (!S.hammers[i].taken) drawHammerItem(S.hammers[i], fr);
    // pauline y gorila
    var pp = L.plats[L.paul.plat];
    drawPauline(L.paul.x, surf(pp, L.paul.x), fr);
    if (S.lvl === 0) {   // pila de barriles
      R(C.brown, 4, 62, 10, 26); R(C.dkb, 4, 66, 10, 1); R(C.dkb, 4, 74, 10, 1); R(C.dkb, 4, 82, 10, 1);
    }
    var fallen = S.lvl === 3 && S.mode === 'levelwin';
    drawDK(S.dk.x, S.dk.y, fr, fallen ? 'throw' : S.dk.state);
    for (i = 0; i < S.barrels.length; i++) drawBarrel(S.barrels[i]);
    for (i = 0; i < S.fires.length; i++) drawFire(S.fires[i], fr);
    for (i = 0; i < S.pies.length; i++) drawPie(S.pies[i]);
    for (i = 0; i < S.springs.length; i++) drawSpring(S.springs[i]);
    var p = S.p;
    var blink = p.hammer > 0 && p.hammer < 120 && Math.floor(fr / 4) % 2;
    if (!blink) drawMario(p.x, p.y, p.dir, p.state, p.fr, p.hammer > 0, p.dead, fr);
    if (S.mode === 'levelwin') {
      var hy = 34 + Math.sin(S.t / 8) * 2;
      txt('\u2665', L.paul.x, hy, C.red, 12, 'center');
    }
    for (i = 0; i < S.pops.length; i++) txt(S.pops[i].txt, S.pops[i].x, S.pops[i].y - S.pops[i].t * 0.4, C.white, 7, 'center');
  }

  function center(s, y, c, size) { txt(s, W / 2, y, c, size, 'center'); }

  function render() {
    if (!cx) return;
    cx.setTransform(SC, 0, 0, SC, 0, 0);
    cx.imageSmoothingEnabled = false;
    R(C.black, 0, 0, W, H);
    var m = S.mode, fr = S.frame;
    if (m === 'title') {
      center('DONKEY', 40, C.red, 26); center('KONG', 68, C.orange, 26);
      drawDK(112, 130, fr, 'idle');
      center('TEN ARCADE', 146, C.cyan, 9);
      if (Math.floor(fr / 30) % 2) center('SALTAR / TOCA = JUGAR', 168, C.yel, 8);
      center('FLECHAS/WASD + ESPACIO', 188, C.white, 7);
      center('MARTILLO: NO SUBE ESCALERAS', 200, C.gray, 6);
      center('R\u00C9CORD ' + String(S.hi).padStart(6, '0'), 220, C.red, 8);
      return;
    }
    if (m === 'intro') {
      center('\u00BFQU\u00C9 TAN ALTO LLEGAS?', 70, C.yel, 9);
      drawDK(112, 150, fr, Math.floor(fr / 10) % 2 ? 'grab' : 'idle');
      center('L=' + String(S.loop * 4 + 1).padStart(2, '0') + '   25m  50m  75m  100m', 190, C.cyan, 7);
      drawHUD();
      return;
    }
    drawLevel(); drawHUD();
    if (m === 'ready') { center('\u00A1LISTO!', 118, C.cyan, 10); txt('L=' + String(S.loop * 4 + S.lvl + 1).padStart(2, '0') + '  ' + S.L.name, 112, 132, C.yel, 8, 'center'); }
    if (m === 'levelwin') center('+' + S.bonus + ' BONO', 120, C.yel, 9);
    if (m === 'over') { R('rgba(0,0,0,.65)', 40, 96, 144, 64); center('FIN DEL JUEGO', 108, C.red, 12); center('PUNTOS ' + S.score, 130, C.white, 8); if (S.t > 50 && Math.floor(S.t / 25) % 2) center('SALTAR = REINTENTAR', 144, C.yel, 7); }
    if (paused) { R('rgba(0,0,0,.6)', 0, 0, W, H); center('PAUSA', 116, C.white, 14); }
  }

  /* ---------------------------------------------------------- *
   *  UI / EVENTOS
   * ---------------------------------------------------------- */
  function on(target, type, fn, opts) { target.addEventListener(type, fn, opts); listeners.push([target, type, fn, opts]); }

  var KEYMAP = {
    ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd'
  };
  var BLOCK = { Space: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1, Enter: 1, KeyP: 1, Escape: 1 };

  function onKeyDown(e) {
    if (!root) return;
    if (BLOCK[e.code]) e.preventDefault();
    if (e.code === 'Space' || e.code === 'Enter') { if (!e.repeat) jumpReq = 8; return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) togglePause(); return; }
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = 1;
  }
  function onKeyUp(e) {
    if (!root) return;
    if (BLOCK[e.code]) e.preventDefault();
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = 0;
  }
  function clearInput() { keys.l = keys.r = keys.u = keys.d = 0; touch.l = touch.r = touch.u = touch.d = 0; jumpReq = 0; }

  function togglePause() {
    if (!S || S.mode === 'title' || S.mode === 'over') return;
    paused = !paused;
    var b = root && root.querySelector('[data-a="pause"]'); if (b) b.textContent = paused ? '\u25B6' : '\u23F8';
  }

  function fit() {
    if (!root || !cv) return;
    var box = cv.parentNode, bw = box.clientWidth, bh = box.clientHeight;
    var s = Math.min(bw / W, bh / H);
    if (!(s > 0)) return;
    cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
  }

  function build() {
    root = document.createElement('div');
    root.id = 'dkx-root'; root.className = 'dkx-root';
    root.innerHTML =
      '<div class="dkx-bar"><span class="dkx-title">\uD83E\uDD8D DONKEY KONG</span><span class="dkx-btns">' +
      '<button type="button" class="dkx-btn" data-a="rank" aria-label="Ranking">\uD83C\uDFC6</button>' +
      '<button type="button" class="dkx-btn" data-a="pause" aria-label="Pausa">\u23F8</button>' +
      '<button type="button" class="dkx-btn" data-a="mute" aria-label="Sonido">\uD83D\uDD0A</button>' +
      '<button type="button" class="dkx-btn dkx-exit" data-a="exit">Salir \u2715</button></span></div>' +
      '<div class="dkx-rank" hidden></div>' +
      '<div class="dkx-main">' +
      '<div class="dkx-cv"><canvas class="dkx-canvas" width="' + (W * SC) + '" height="' + (H * SC) + '"></canvas></div>' +
      '<div class="dkx-dpad"><i class="dkx-k dkx-ku">\u25B2</i><i class="dkx-k dkx-kl">\u25C0</i><i class="dkx-k dkx-kr">\u25B6</i><i class="dkx-k dkx-kd">\u25BC</i></div>' +
      '<div class="dkx-act"><button type="button" class="dkx-jump">SALTAR</button></div>' +
      '</div>';
    document.body.appendChild(root);
    cv = root.querySelector('.dkx-canvas'); cx = cv.getContext('2d');

    var dpad = root.querySelector('.dkx-dpad'), jb = root.querySelector('.dkx-jump'), padId = null, jId = null;
    function padSet(e) {
      var r = dpad.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      touch.l = dx < -0.28 ? 1 : 0; touch.r = dx > 0.28 ? 1 : 0; touch.u = dy < -0.28 ? 1 : 0; touch.d = dy > 0.28 ? 1 : 0;
      dpad.querySelector('.dkx-kl').classList.toggle('dkx-on', !!touch.l); dpad.querySelector('.dkx-kr').classList.toggle('dkx-on', !!touch.r);
      dpad.querySelector('.dkx-ku').classList.toggle('dkx-on', !!touch.u); dpad.querySelector('.dkx-kd').classList.toggle('dkx-on', !!touch.d);
    }
    function padEnd(e) {
      if (e.pointerId !== padId) return;
      padId = null; touch.l = touch.r = touch.u = touch.d = 0;
      var k = dpad.querySelectorAll('.dkx-k'), i; for (i = 0; i < k.length; i++) k[i].classList.remove('dkx-on');
    }
    on(dpad, 'pointerdown', function (e) { e.preventDefault(); padId = e.pointerId; try { dpad.setPointerCapture(e.pointerId); } catch (x) { } padSet(e); });
    on(dpad, 'pointermove', function (e) { if (e.pointerId === padId) { e.preventDefault(); padSet(e); } });
    on(dpad, 'pointerup', padEnd); on(dpad, 'pointercancel', padEnd); on(dpad, 'lostpointercapture', padEnd);
    on(jb, 'pointerdown', function (e) { e.preventDefault(); jId = e.pointerId; try { jb.setPointerCapture(e.pointerId); } catch (x) { } jumpReq = 8; jb.classList.add('dkx-on'); });
    function jEnd(e) { if (e.pointerId === jId) { jId = null; jb.classList.remove('dkx-on'); } }
    on(jb, 'pointerup', jEnd); on(jb, 'pointercancel', jEnd); on(jb, 'lostpointercapture', jEnd);

    on(cv, 'pointerdown', function () { if (S && (S.mode === 'title' || S.mode === 'over')) jumpReq = 8; });
    on(root, 'touchstart', function () { root.classList.add('dkx-touch'); }, { passive: true });
    on(root, 'contextmenu', function (e) { e.preventDefault(); });
    on(root, 'touchmove', function (e) { e.preventDefault(); }, { passive: false });
    function toggleRank() {
      var box = root.querySelector('.dkx-rank'); if (!box) return;
      if (!box.hidden) { box.hidden = true; return; }
      var lista = (window.arcadeScoresGlobal && window.arcadeScoresGlobal[JUEGO_ID]) || [];
      var med = ['\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49'];
      var cols = ['#facc15', '#e2e8f0', '#cd7f32'];
      var esc = function (v) { return String(v || '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
      var h = '<div class="dkx-rcard"><div class="dkx-rhead"><span>\uD83C\uDFC6 TOP GLOBAL</span><button type="button" class="dkx-btn" data-a="rank">\u2715</button></div>';
      if (!lista.length) {
        h += '<div class="dkx-rempty">A\u00FAn no hay puntajes registrados.</div>';
      } else {
        h += '<div class="dkx-rlist">';
        for (var i = 0; i < lista.length && i < 10; i++) {
          var u = lista[i], col = cols[i] || '#38bdf8';
          var foto = (typeof u.foto === 'string' && /^(https?:\/\/|data:image\/)/i.test(u.foto)) ? esc(u.foto) : '';
          var img = foto ? '<img class="dkx-rav" src="' + foto + '" style="width:24px;height:24px;min-width:24px;max-width:24px;border-radius:50%;object-fit:cover;background:#fff;border:1px solid ' + col + ';flex-shrink:0;display:block;" onerror="this.style.display=\'none\'">' : '';
          h += '<div class="dkx-rrow" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:rgba(255,255,255,0.05);border-radius:8px;border-left:3px solid ' + col + ';font-size:13px;"><span class="dkx-ruser" style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;"><span class="dkx-rmed" style="width:22px;text-align:center;flex-shrink:0;">' + (med[i] || (i + 1) + '.') + '</span>' + img + '<span class="dkx-rname" style="font-weight:bold;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(u.nombre || 'Jugador') + '</span></span><b style="color:' + col + ';font-weight:900;flex-shrink:0;">' + Number(u.score || 0) + '</b></div>';
        }
        h += '</div>';
      }
      box.innerHTML = h + '</div>';
      box.hidden = false;
    }
    on(root, 'click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-a]') : null; if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'exit') cerrar();
      else if (a === 'pause') togglePause();
      else if (a === 'rank') toggleRank();
      else if (a === 'mute') { muted = !muted; b.textContent = muted ? '\uD83D\uDD07' : '\uD83D\uDD0A'; try { localStorage.setItem('dkx_mute', muted ? '1' : '0'); } catch (x) { } }
    });
    on(window, 'keydown', onKeyDown, true); on(window, 'keyup', onKeyUp, true);
    on(window, 'resize', fit); on(window, 'orientationchange', function () { setTimeout(fit, 120); });
    on(window, 'blur', clearInput);
    on(document, 'visibilitychange', function () { if (document.hidden && S && S.mode === 'play') { paused = true; var b = root.querySelector('[data-a="pause"]'); if (b) b.textContent = '\u25B6'; } last = 0; });
    var mb = root.querySelector('[data-a="mute"]'); if (muted && mb) mb.textContent = '\uD83D\uDD07';
  }

  function frameLoop(t) {
    raf = requestAnimationFrame(frameLoop);
    if (!last) last = t;
    var dt = t - last; last = t; if (dt > 100) dt = 100;
    acc += dt;
    var n = 0, inp;
    while (acc >= STEP && n < 4) {
      if (!paused && S) {
        inp = { l: keys.l || touch.l, r: keys.r || touch.r, u: keys.u || touch.u, d: keys.d || touch.d, j: jumpReq > 0 };
        if (jumpReq > 0) jumpReq--;
        logic(inp);
      }
      acc -= STEP; n++;
    }
    if (n >= 4) acc = 0;
    render();
  }

  function abrir() {
    if (root) return;
    try { muted = localStorage.getItem('dkx_mute') === '1'; } catch (e) { muted = false; }
    paused = false; clearInput(); loadBest(); scoreSaved = false;
    S = null; S = newState('title'); S.hi = bestLocal;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { actx = new AC(); if (actx.state === 'suspended') actx.resume(); }
    } catch (e2) { actx = null; }
    build(); fit(); setTimeout(fit, 60);
    last = 0; acc = 0; raf = requestAnimationFrame(frameLoop);
  }

  function cerrar() {
    if (!root) return;
    saveScore();
    cancelAnimationFrame(raf); raf = 0;
    listeners.forEach(function (l) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) { } });
    listeners = [];
    try { if (actx && actx.close) actx.close(); } catch (e2) { } actx = null;
    if (root.parentNode) root.parentNode.removeChild(root);
    root = null; cv = null; cx = null; S = null; clearInput(); paused = false;
  }

  window.DKArcade = {
    abrir: abrir, cerrar: cerrar,
    _t: {
      surf: surf, defLevel: defLevel, logic: logic, newState: newState, loadLevel: loadLevel,
      setS: function (s) { S = s; }, getS: function () { return S; }, stepPlayer: stepPlayer, collisions: collisions,
      stepRivets: stepRivets, stepBarrels: stepBarrels, startGame: startGame, beginLevel: beginLevel,
      winCheck: winCheck, nextLevel: nextLevel, grabLadder: grabLadder, updateElevators: updateElevators, stepSprings: stepSprings,
      slopeDir: slopeDir, playStep: playStep, render: render
    }
  };
})();
