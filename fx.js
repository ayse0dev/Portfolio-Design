/* =========================================================
   Background battles: a red-and-blue pixel web-slinger vs.
   villains (a masked thug, a glitch ghost and a 404 robot).
   He swings in on web lines, shoots webs, swing-kicks, and
   zips away after a KO. Drawn on a fixed canvas behind the
   page content.
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var canvas = document.querySelector(".battle");
  var btn = document.querySelector(".vs-toggle");
  if (!canvas || !canvas.getContext) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    canvas.remove();
    if (btn) btn.hidden = true;
    return;
  }

  var ctx = canvas.getContext("2d");

  /* ---------- Palette + sprite builder ---------- */
  var PAL = {
    k: "#0b0b16",                 // outline
    R: "#e3262d", r: "#9c1a1f",   // suit red + web-pattern red
    B: "#2350c9",                 // suit blue
    W: "#f4f4f4",                 // eye lenses / white
    Y: "#ffe14d",
    s: "#f0b48a", K: "#1c1c26",   // thug skin + mask
    V: "#7b3fbf", G: "#5a5f75",   // thug jacket + pants
    P: "#9b5cff",                 // ghost
    S: "#c0c0d0", O: "#ff7a2f",   // robot
    E: "#ff3355"                  // robot eyes
  };

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  function flip(src) {
    var c = makeCanvas(src.width, src.height), x = c.getContext("2d");
    x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
    return c;
  }
  function tint(src, color) {
    var c = makeCanvas(src.width, src.height), x = c.getContext("2d");
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // rows: strings of palette keys ("." = transparent), designed facing RIGHT
  function sprite(rows, width) {
    var h = rows.length, w = width;
    var c = makeCanvas(w, h), x = c.getContext("2d");
    rows.forEach(function (row, y) {
      for (var i = 0; i < row.length; i++) {
        var col = PAL[row[i]];
        if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); }
      }
    });
    var flash = tint(c, "#ffffff");
    return { w: w, h: h, img: c, flipped: flip(c), flash: flash, flashFlipped: flip(flash) };
  }

  /* ---------- Hero sprites (16 x 16, body centred on column 6) ---------- */
  var head = [
    "....kkkk",
    "...kRRRRk",
    "..kRRrrRRk",
    "..kWWrrWWk",
    "..kWWkkWWk",
    "...kRrrRk"
  ];
  var torso = [
    "..kkBRRBkk",
    ".kRBBRrBBRk",
    ".kRkBRRBkRk",
    ".kRkBrrBkRk",
    ".kk.BRRB.kk",
    "...kBBBBk"
  ];
  var HERO = {
    idle: sprite(head.concat(torso, [
      "...kBkkBk",
      "...kBkkBk",
      "..kRRkkRRk",
      "..kkkkkkkk"
    ]), 16),
    walk: sprite(head.concat(torso, [
      "..kBk..kBk",
      ".kBk....kBk",
      ".kRk....kRk",
      ".kkk....kkk"
    ]), 16),
    // arm stretched forward: punching or shooting a web (hand at col 14, row 7)
    shoot: sprite(head.concat([
      "..kkBRRBkkkkk",
      ".kRBBRrBBRRRRRk",
      ".kRkBRRBkkkkkRk",
      ".kRkBrrBk",
      ".kk.BRRB.k",
      "...kBBBBk",
      "..kBk..kBk",
      ".kBk....kBk",
      ".kRk....kRRk",
      ".kkk....kkkk"
    ]), 16),
    // arm raised holding a web line (hand at col 10, row 0), legs tucked
    swing: sprite([
      "..........k",
      "....kkkk.kRk",
      "...kRRRRkRk",
      "..kRRrrRRRk",
      "..kWWrrWWk",
      "..kWWkkWWk",
      "...kRrrRk",
      "..kkBRRBkk",
      ".kRBBRrBBk",
      ".kRkBRRBk",
      ".kk.BrrBk",
      "...kBBBBk",
      "..kBBkBBBk",
      ".kBk..kBBk",
      ".kRk...kRk",
      ".kkk...kkk"
    ], 16)
  };
  var HAND = { shoot: { dx: 8.5, dy: 8.5 }, swing: { dx: 4.5, dy: 15.5 } };

  /* ---------- Villain sprites (12 wide, body centred on column 6) ---------- */
  var thugTop = [
    "...kkkkk",
    "..kKKKKKk",
    "..kssssssk",
    "..kKWKKWKk",
    "..kssssssk",
    "...kssssk",
    "..kVVVVVVk",
    ".kVVVVVVVVk",
    ".ksVVVVVVsk",
    ".ksVVVVVVsk",
    "..kVVVVVVk",
    "..kGGGGGGk"
  ];
  var ghostTop = [
    "...kkkkkk",
    "..kPPPPPPk",
    ".kPPPPPPPPk",
    ".kPPWkPPWkPk",
    ".kPPWkPPWkPk",
    ".kPPPPPPPPPk",
    ".kPPPkkkkPPk",
    ".kPPPPPPPPPk",
    ".kPPPPPPPPPk"
  ];
  var robotTop = [
    ".....k",
    ".....Y",
    "..kkkkkkkk",
    "..kSSSSSSk",
    "..kSESSESk",
    "..kSSSSSSk",
    "..kSkkkkSk",
    "..kkkkkkkk",
    ".kOOOOOOOOk",
    "kOkOOOOOOkOk",
    "kOkOOWWOOkOk",
    ".k.OOOOOO.k"
  ];

  var VILLAINS = {
    thug: {
      colors: ["#7b3fbf", "#f0b48a", "#5a5f75"],
      frames: [
        sprite(thugTop.concat(["..kGGkkGGk", "..kGGkkGGk", ".kKKKkkKKKk", ".kkkkkkkkkk"]), 12),
        sprite(thugTop.concat(["..kGGk.kGGk", ".kGGk...kGGk", ".kKKk...kKKk", ".kkkk...kkkk"]), 12)
      ]
    },
    ghost: {
      colors: ["#9b5cff", "#f4f4f4", "#ff00ff"],
      float: true,
      frames: [
        sprite(ghostTop.concat([".kPkPPkPPkPk", ".kk.kk.kk.kk"]), 12),
        sprite(ghostTop.concat([".kPPkPPkPPPk", "..kk.kk.kk.k"]), 12)
      ]
    },
    robot: {
      colors: ["#ff7a2f", "#c0c0d0", "#ffe14d"],
      frames: [
        sprite(robotTop.concat(["...kOk.kOk", "...kOk.kOk", "..kkkk.kkkk"]), 12),
        sprite(robotTop.concat(["...kOk..kOk", "..kOk...kOk", "..kkk..kkkk"]), 12)
      ]
    }
  };
  var TYPES = Object.keys(VILLAINS);

  var HIT_WORDS = ["POW!", "BAM!", "WHAM!"];
  var OUCH_WORDS = ["OOF!", "CRASH!", "UGH!"];

  /* ---------- State ---------- */
  var W = 0, H = 0, S = 3;
  var pairs = [], webs = [], strands = [], texts = [], parts = [];
  var raf = 0, last = 0, running = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function dir(p) { return p.vil.x >= p.hero.x ? 1 : -1; }
  function gap(p) { return Math.abs(p.vil.x - p.hero.x) - 12 * S; }
  function clampX(x) { return Math.min(W - 10 * S, Math.max(10 * S, x)); }
  function bez(a, b, c, t) { var u = 1 - t; return u * u * a + 2 * u * t * b + t * t * c; }
  function smooth(t) { return t * t * (3 - 2 * t); }

  function newPair(delay) {
    return { state: "wait", t: delay, hero: {}, vil: {}, alpha: 0 };
  }

  // Only start a fight over empty background, not on top of text or cards
  var OPEN_AREAS = "html, body, main, section, .wrap, .hero__grid, .about, .about__intro, .roles, .edu, .projects, .skillsets, .facts, .trophies, .skyline, .section__head, .saves, .cta, .cta__main, .hero__web";
  function isClear(cx, ground) {
    var xs = [-30, -15, 0, 15, 30], ys = [-20, -10, 0];
    for (var i = 0; i < xs.length; i++) {
      for (var j = 0; j < ys.length; j++) {
        var x = cx + xs[i] * S, y = ground + ys[j] * S;
        if (x < 0 || y < 0 || x >= W || y >= H) return false;
        var el = document.elementFromPoint(x, y);
        if (!el || !el.matches(OPEN_AREAS)) return false;
      }
    }
    return true;
  }

  function overlapsOther(p, cx, ground) {
    return pairs.some(function (o) {
      return o !== p && o.state !== "wait" && Math.abs(o.cx - cx) < 64 * S && Math.abs(o.ground - ground) < 26 * S;
    });
  }

  /* ---------- Web-swing movement (quadratic arc with a web line to an anchor) ---------- */
  function swing(p, to, ctrl, anchor, dur, face, done) {
    var h = p.hero;
    h.path = {
      x0: h.x, y0: h.feetY, x1: ctrl.x, y1: ctrl.y, x2: to.x, y2: to.y,
      ax: anchor.x, ay: Math.max(4, anchor.y), t: 0, dur: dur, done: done
    };
    h.face = face;
  }

  function spawn(p) {
    var top = 90 + 16 * S;
    var bottom = H - 12;
    var span = Math.max(1, bottom - top);
    var cx, ground, found = false;
    for (var tries = 0; tries < 30 && !found; tries++) {
      cx = rand(32 * S, W - 32 * S);
      ground = top + Math.random() * span;
      found = !overlapsOther(p, cx, ground) && isClear(cx, ground);
    }
    if (!found) { p.t = 0.8; return; } // try again shortly (e.g. after the visitor scrolls)

    var heroLeft = Math.random() < 0.5;
    var side = heroLeft ? -1 : 1;              // the side the hero swings in from
    var half = rand(12, 18) * S;
    var tx = cx + side * half;

    p.type = pick(TYPES);
    p.cx = cx;
    p.ground = ground;
    p.vil = { x: cx - side * half, vx: 0, flashT: 0, walkT: 0, webT: 0, hp: 3 + Math.floor(Math.random() * 3), alive: true };
    p.hero = {
      x: clampX(tx + side * 44 * S), feetY: ground - 40 * S, vx: 0, face: -side,
      punchT: 0, flashT: 0, walkT: 0, walking: false, bounceT: 0, path: null
    };
    p.state = "enter";
    p.t = 0;
    p.alpha = 0;
    p.next = rand(0.5, 0.9);
    p.pendingHit = -1;

    // swing in on a web: swoop down from above and land facing the villain
    swing(p,
      { x: tx, y: ground },
      { x: tx + side * 10 * S, y: ground + 8 * S },
      { x: tx + side * 18 * S, y: ground - 62 * S },
      0.85, -side,
      function () { p.state = "fight"; });
  }

  function addText(x, y, word, color) {
    texts.push({ x: x, y: y, word: word, color: color, life: 0.9, max: 0.9 });
  }

  function explode(x, y, colors) {
    for (var i = 0; i < 22; i++) {
      parts.push({ x: x, y: y, vx: rand(-130, 130), vy: rand(-240, -60), color: pick(colors), life: rand(0.6, 1.1) });
    }
  }

  function handPos(h, pose) {
    var hp = HAND[pose];
    return { x: h.x + h.face * hp.dx * S, y: h.feetY - hp.dy * S };
  }

  /* ---------- Combat ---------- */
  function hitVillain(p, word, color, knock) {
    var v = p.vil, d = dir(p);
    if (!v.alive) return;
    v.flashT = 0.18;
    v.vx = d * (knock == null ? 170 : knock);
    v.hp -= 1;
    addText(v.x - d * 6 * S, p.ground - 17 * S, word, color || "#ffe14d");
    if (v.hp <= 0) {
      v.alive = false;
      v.webT = 0;
      explode(v.x, p.ground - 6 * S, VILLAINS[p.type].colors);
      addText(v.x, p.ground - 22 * S, "KO!", "#e3262d");
    }
  }

  function hitHero(p) {
    var h = p.hero, d = dir(p);
    if (!p.vil.alive || h.path) return;
    h.flashT = 0.18;
    h.vx = -d * 150;
    addText(h.x, p.ground - 19 * S, pick(OUCH_WORDS), "#5b86ff");
  }

  function shootWeb(p) {
    var h = p.hero, d = dir(p);
    h.face = d;
    h.punchT = 0.3;
    var hand = handPos(h, "shoot");
    webs.push({ p: p, d: d, sx: hand.x, sy: hand.y, x: hand.x, y: hand.y, life: 2 });
    addText(hand.x, hand.y - 6 * S, "THWIP!", "#f4f4f4");
  }

  function swingKick(p) {
    var h = p.hero, v = p.vil, d = dir(p);
    var landX = clampX(v.x - d * 13 * S);
    var midX = (h.x + landX) / 2;
    swing(p,
      { x: landX, y: p.ground },
      { x: midX, y: p.ground - 46 * S },
      { x: midX + d * 6 * S, y: p.ground - 78 * S },
      0.6, d,
      function () {
        h.punchT = 0.25;
        hitVillain(p, "THWACK!", "#ffe14d", 220);
      });
  }

  function act(p) {
    var h = p.hero, v = p.vil, d = dir(p), r = Math.random();
    h.face = d;
    if (gap(p) <= 4 * S && r < 0.35) {
      h.punchT = 0.3;
      hitVillain(p, pick(HIT_WORDS));
    } else if (r < 0.65) {
      shootWeb(p);
    } else if (r < 0.85) {
      swingKick(p);
    } else if (v.webT <= 0) {
      v.vx = -d * 230;           // villain lunges at the hero
      p.pendingHit = 0.12;
    } else {
      shootWeb(p);
    }
  }

  function walk(p, dt) {
    var h = p.hero, v = p.vil, d = dir(p);
    h.walking = false;
    if (h.path || !v.alive || v.webT > 0 || Math.abs(h.vx) > 20 || Math.abs(v.vx) > 20) return;
    var g = gap(p) - 2 * S;
    if (g <= 0) return;
    var step = Math.min(32 * dt, g / 2);
    h.x += d * step;
    v.x -= d * step;
    h.face = d;
    h.walking = true;
    h.walkT += dt;
    v.walkT += dt;
  }

  function updatePath(p, dt) {
    var h = p.hero, path = h.path;
    if (!path) return;
    path.t = Math.min(1, path.t + dt / path.dur);
    var t = smooth(path.t);
    h.x = bez(path.x0, path.x1, path.x2, t);
    h.feetY = bez(path.y0, path.y1, path.y2, t);
    if (path.t >= 1) {
      h.path = null;
      if (path.done) path.done();
    }
  }

  function update(p, dt) {
    if (p.state === "wait") {
      p.t -= dt;
      if (p.t <= 0) spawn(p);
      return;
    }
    var h = p.hero, v = p.vil;
    p.t += dt;
    h.punchT = Math.max(0, h.punchT - dt);
    h.flashT = Math.max(0, h.flashT - dt);
    h.bounceT = Math.max(0, h.bounceT - dt);
    v.flashT = Math.max(0, v.flashT - dt);
    v.webT = Math.max(0, v.webT - dt);

    var friction = Math.pow(0.004, dt);
    if (!h.path) { h.x += h.vx * dt; h.vx *= friction; h.feetY = p.ground; }
    v.x += v.vx * dt; v.vx *= friction;
    if (VILLAINS[p.type].float) v.walkT += dt * 0.5;
    updatePath(p, dt);

    if (p.pendingHit >= 0) {
      p.pendingHit -= dt;
      if (p.pendingHit < 0) hitHero(p);
    }

    if (p.state === "enter") {
      p.alpha = Math.min(1, p.alpha + dt * 3);
    } else if (p.state === "fight") {
      walk(p, dt);
      p.next -= dt;
      if (p.next <= 0 && h.punchT === 0 && !h.path) {
        act(p);
        p.next = rand(0.6, 1.15);
      }
      if (!v.alive && !h.path) { p.state = "victory"; p.t = 0; h.bounceT = 1.1; }
    } else if (p.state === "victory") {
      if (p.t > 1.2 && !h.path) {
        // shoot a web upward and zip off the screen
        var side = h.x < W / 2 ? -1 : 1;
        p.state = "exit";
        swing(p,
          { x: h.x + side * 34 * S, y: p.ground - 96 * S },
          { x: h.x + side * 6 * S, y: p.ground - 30 * S },
          { x: h.x + side * 36 * S, y: p.ground - 130 * S },
          0.9, side,
          function () { p.alpha = 0; });
      }
    } else if (p.state === "exit") {
      if (h.path && h.path.t > 0.45) p.alpha = Math.max(0, p.alpha - dt * 3);
      if (!h.path) { p.state = "wait"; p.t = rand(0.4, 1.6); }
    }

    if (!h.path) h.x = clampX(h.x);
    v.x = clampX(v.x);
  }

  function updateFx(dt) {
    webs = webs.filter(function (w) {
      var p = w.p, v = p.vil;
      w.x += w.d * 300 * dt;
      w.life -= dt;
      if (p.state === "wait" || p.state === "exit" || !v.alive) return false;
      var reached = w.d > 0 ? w.x >= v.x - 6 * S : w.x <= v.x + 6 * S;
      if (reached) {
        strands.push({ x1: w.sx, y1: w.sy, x2: w.x, y2: w.y, life: 0.3, p: p });
        v.webT = 1.3;
        hitVillain(p, "WEBBED!", "#f4f4f4", 60);
        return false;
      }
      return w.life > 0;
    });
    strands = strands.filter(function (s) { s.life -= dt; return s.life > 0; });
    texts = texts.filter(function (t) { t.life -= dt; t.y -= 26 * dt; return t.life > 0; });
    parts = parts.filter(function (q) {
      q.life -= dt; q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      return q.life > 0;
    });
  }

  /* ---------- Drawing ---------- */
  function drawSprite(sp, x, y, flipped, flash) {
    var img = flash ? (flipped ? sp.flashFlipped : sp.flash) : (flipped ? sp.flipped : sp.img);
    ctx.drawImage(img, Math.round(x), Math.round(y), sp.w * S, sp.h * S);
  }

  function webLine(x1, y1, x2, y2, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.strokeStyle = "#f4f4f4";
    ctx.lineWidth = Math.max(1, S / 3);
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function webNet(cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = "rgba(244, 244, 244, .9)";
    ctx.lineWidth = Math.max(1, S / 3);
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI / 4) * i;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    [0.45, 0.85].forEach(function (k) {
      for (var j = 0; j <= 8; j++) {
        var b = (Math.PI / 4) * j;
        var px = cx + Math.cos(b) * r * k, py = cy + Math.sin(b) * r * k;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    });
    ctx.stroke();
    ctx.restore();
  }

  function drawPair(p) {
    if (p.state === "wait") return;
    var h = p.hero, v = p.vil, d = dir(p);
    ctx.globalAlpha = p.alpha;

    // ground shadows
    ctx.fillStyle = "rgba(0, 0, 0, .35)";
    if (!h.path) ctx.fillRect(Math.round(h.x - 5 * S), Math.round(p.ground), 10 * S, S);

    if (v.alive) {
      var vd = VILLAINS[p.type];
      var stuck = v.webT > 0;
      var vf = vd.frames[stuck ? 0 : Math.floor(v.walkT / 0.18) % vd.frames.length];
      var bob = vd.float ? Math.round(Math.sin(p.t * 4) * 2) * S - 3 * S : 0;
      if (!vd.float) ctx.fillRect(Math.round(v.x - 5 * S), Math.round(p.ground), 10 * S, S);
      var vy = p.ground - vf.h * S + bob;
      drawSprite(vf, v.x - 6 * S, vy, d > 0, v.flashT > 0);
      if (stuck) webNet(v.x, vy + vf.h * S * 0.5, vf.h * S * 0.55);
    }

    // hero
    var pose = h.path ? "swing" : (h.punchT > 0 ? "shoot" : (h.walking && Math.floor(h.walkT / 0.15) % 2 ? "walk" : "idle"));
    var hop = (!h.path && h.bounceT > 0) ? Math.abs(Math.sin(h.bounceT * 9)) * 6 * S : 0;
    var feet = h.feetY - hop;
    if (h.path) {
      var hand = handPos({ x: h.x, feetY: feet, face: h.face }, "swing");
      webLine(hand.x, hand.y, h.path.ax, h.path.ay);
    }
    var hx = h.face > 0 ? h.x - 6 * S : h.x - 10 * S;
    drawSprite(HERO[pose], hx, feet - 16 * S, h.face < 0, h.flashT > 0);

    ctx.globalAlpha = 1;
  }

  function drawFx() {
    webs.forEach(function (w) {
      ctx.globalAlpha = w.p.alpha;
      webLine(w.sx, w.sy, w.x, w.y, 0.85);
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(Math.round(w.x - S), Math.round(w.y - S), 2 * S, 2 * S);
    });
    strands.forEach(function (s) {
      ctx.globalAlpha = s.p.alpha;
      webLine(s.x1, s.y1, s.x2, s.y2, s.life / 0.3);
    });
    ctx.globalAlpha = 1;

    parts.forEach(function (q) {
      ctx.globalAlpha = Math.max(0, Math.min(1, q.life));
      ctx.fillStyle = q.color;
      ctx.fillRect(Math.round(q.x), Math.round(q.y), S, S);
    });

    // Comic sound effects: chunky lettering with an ink outline and drop shadow
    var size = Math.max(18, S * 7);
    ctx.font = size + "px Bangers, Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, S);
    texts.forEach(function (t) {
      var x = Math.round(t.x), y = Math.round(t.y);
      ctx.globalAlpha = Math.max(0, t.life / t.max);
      ctx.fillStyle = "#05060d";
      ctx.fillText(t.word, x + 3, y + 3);
      ctx.strokeStyle = "#05060d";
      ctx.strokeText(t.word, x, y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.word, x, y);
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- Loop ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, W, H);
    pairs.forEach(function (p) { update(p, dt); });
    updateFx(dt);
    pairs.forEach(drawPair);
    drawFx();
  }

  function start() {
    if (running || root.classList.contains("fights-off") || document.hidden) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    ctx.clearRect(0, 0, W, H);
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    S = W < 640 ? 3 : 4;

    var want = W < 1020 ? 2 : 3;
    while (pairs.length > want) pairs.pop();
    while (pairs.length < want) pairs.push(newPair(pairs.length * 0.9 + 0.3));
    pairs.forEach(function (p) {
      if (p.state !== "wait" && (p.ground > H - 8 || p.cx > W)) { p.state = "wait"; p.t = 0.3; }
    });
  }

  /* ---------- Toggle ---------- */
  function syncBtn() {
    if (!btn) return;
    var off = root.classList.contains("fights-off");
    btn.querySelector("span").textContent = off ? "OFF" : "ON";
    btn.setAttribute("aria-pressed", String(!off));
  }
  if (btn) {
    btn.addEventListener("click", function () {
      var off = root.classList.toggle("fights-off");
      try { localStorage.setItem("fights", off ? "off" : "on"); } catch (e) {}
      syncBtn();
      if (off) stop(); else start();
    });
  }

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  resize();
  syncBtn();
  start();
})();
