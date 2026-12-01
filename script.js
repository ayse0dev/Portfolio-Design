(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(method, key, value) {
    try {
      return method === "get" ? localStorage.getItem(key) : localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* ---------- Boot screen (once per visit) ---------- */
  (function boot() {
    var screen = document.querySelector(".boot");
    var seen = false;
    try { seen = sessionStorage.getItem("booted") === "1"; } catch (e) {}
    // Skip for repeat visits, reduced motion, and direct links to a section (e.g. /#contact)
    if (seen || reduceMotion || location.hash) return;
    try { sessionStorage.setItem("booted", "1"); } catch (e) {}

    var log = screen.querySelector(".boot__log");
    var lines = [
      "ROJID BIOS v1.0  (C) 2026",
      "",
      "CHECKING MEMORY ............ 640K OK",
      "LOADING SQL MODULES ........ OK",
      "LOADING CUSTOMER_SERVICE.DLL  OK",
      "LOADING PLAYER DATA ........ OK",
      "",
      "C:\\> RUN ROJID.EXE"
    ];
    var i = 0, done = false, timer;

    function finish() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      screen.classList.add("is-leaving");
      setTimeout(function () { screen.hidden = true; }, 380);
      window.removeEventListener("keydown", finish);
    }

    function next() {
      if (i < lines.length) {
        log.textContent += lines[i++] + "\n";
        timer = setTimeout(next, 170);
      } else {
        timer = setTimeout(finish, 900);
      }
    }

    screen.hidden = false;
    screen.addEventListener("click", finish);
    window.addEventListener("keydown", finish);
    next();
  })();

  /* ---------- CRT toggle ---------- */
  var crtBtn = document.querySelector(".crt-toggle");
  function syncCrt() {
    var off = root.classList.contains("crt-off");
    crtBtn.querySelector("span").textContent = off ? "OFF" : "ON";
    crtBtn.setAttribute("aria-pressed", String(!off));
  }
  crtBtn.addEventListener("click", function () {
    var off = root.classList.toggle("crt-off");
    store("set", "crt", off ? "off" : "on");
    syncCrt();
  });
  syncCrt();

  /* ---------- Pause menu (mobile nav) ---------- */
  var menuBtn = document.querySelector(".menu-btn");
  var pause = document.getElementById("pause-menu");
  function openMenu() {
    pause.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    var first = pause.querySelector("a");
    if (first) first.focus();
  }
  function closeMenu() {
    if (pause.hidden) return;
    pause.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
  }
  menuBtn.addEventListener("click", openMenu);
  pause.querySelector(".pause__resume").addEventListener("click", function () { closeMenu(); menuBtn.focus(); });
  pause.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  pause.addEventListener("click", function (e) { if (e.target === pause) closeMenu(); });

  /* ---------- Pixel-art portrait ---------- */
  (function pixelPortrait() {
    var wrap = document.querySelector(".portrait");
    var canvas = wrap.querySelector(".portrait__pixel");
    var img = wrap.querySelector(".portrait__hd");
    var RES = 56;

    function draw() {
      try {
        var small = document.createElement("canvas");
        small.width = RES; small.height = RES;
        var sctx = small.getContext("2d");
        // crop to the top of the square photo, like object-position: top
        var s = Math.min(img.naturalWidth, img.naturalHeight);
        sctx.drawImage(img, (img.naturalWidth - s) / 2, 0, s, s, 0, 0, RES, RES);

        // Swap the white photo background for the arcade palette (needs same-origin pixels)
        try {
          var data = sctx.getImageData(0, 0, RES, RES);
          var p = data.data;
          for (var k = 0; k < p.length; k += 4) {
            if (p[k] > 225 && p[k + 1] > 225 && p[k + 2] > 225) {
              var row = Math.floor(k / 4 / RES);
              var t = row / RES;
              p[k] = 26 + Math.round(40 * t);
              p[k + 1] = 26;
              p[k + 2] = 46 + Math.round(40 * t);
            }
          }
          sctx.putImageData(data, 0, 0);
        } catch (e) { /* file:// pages can't read pixels; keep the plain pixelated photo */ }

        var ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(small, 0, 0, RES, RES, 0, 0, canvas.width, canvas.height);
        wrap.classList.add("has-pixel");
      } catch (e) {
        wrap.classList.remove("has-pixel");
      }
    }

    if (img.complete && img.naturalWidth) draw();
    else img.addEventListener("load", draw);
  })();

  /* ---------- Typing effect ---------- */
  var typed = document.querySelector(".typed");
  if (typed && !reduceMotion) {
    var words = typed.getAttribute("data-words").split("|");
    var w = 0, c = words[0].length, deleting = true;
    (function tick() {
      var word = words[w];
      typed.textContent = word.slice(0, c);
      var delay = deleting ? 40 : 85;
      if (!deleting && c === word.length) { deleting = true; delay = 1700; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
      else { c += deleting ? -1 : 1; }
      setTimeout(tick, delay);
    })();
  }

  /* ---------- Glitch the name every few seconds ---------- */
  var nameEl = document.querySelector(".glitch");
  if (nameEl && !reduceMotion) {
    setInterval(function () {
      nameEl.classList.add("is-glitching");
      setTimeout(function () { nameEl.classList.remove("is-glitching"); }, 650);
    }, 5000);
  }

  /* ---------- Score (scroll depth) + active nav ---------- */
  var scoreEl = document.getElementById("score");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".hud__nav a"));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  var best = 0, ticking = false;

  function onScroll() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    best = Math.max(best, Math.round(pct * 9999) * 10);
    scoreEl.textContent = String(best).padStart(6, "0");

    var pos = window.scrollY + window.innerHeight * 0.35;
    var current = -1;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= pos) current = i; });
    if (pct > 0.995) current = sections.length - 1;
    navLinks.forEach(function (a, i) { a.classList.toggle("is-active", i === current); });
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- CONTINUE? countdown (runs while visible) ---------- */
  var countEl = document.getElementById("countdown");
  if (countEl && !reduceMotion && "IntersectionObserver" in window) {
    var n = 9, interval = null;
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !interval) {
        interval = setInterval(function () {
          n = n === 0 ? 9 : n - 1;
          countEl.textContent = n;
        }, 1000);
      } else if (!entries[0].isIntersecting && interval) {
        clearInterval(interval);
        interval = null;
      }
    }, { threshold: 0.4 }).observe(countEl);
  }

  /* ---------- Viewer (projects + certificates) ---------- */
  var groups = {
    projects: [
      {
        big: "1-1",
        title: "Campus Navigator",
        sub: "Oct 2023 · Bestlink College of the Philippines",
        desc: "A guide that helps students and visitors find their way around campus."
      },
      {
        big: "1-2",
        title: "Scholarship System",
        sub: "May 2025 · Bestlink College of the Philippines",
        desc: "A system for managing scholarship records and applications."
      }
    ],
    certs: [
      {
        title: "Digital Transformation in Information Management Associate Course",
        sub: "Singapore Institute of Multidisciplinary Professions · Jul 24 – Sep 25, 2026 · Cert No. SIMP-VIP-DTIMA-202601082",
        img: "assets/cert-dtima.jpg"
      },
      {
        title: "Career Seminar: Marketing ME Live",
        sub: "Certificate of Attendance · Jobs180.com · Afternoon session, Oct 7, 2026 · Bestlink College of the Philippines",
        miniCert: true
      }
    ]
  };

  var viewer = document.querySelector(".viewer");
  var stage = viewer.querySelector(".viewer__stage");
  var vTitle = viewer.querySelector(".viewer__title");
  var vSub = viewer.querySelector(".viewer__sub");
  var vClose = viewer.querySelector(".viewer__close");
  var state = { group: null, index: 0, lastFocus: null };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function render() {
    var items = groups[state.group];
    var item = items[state.index];
    stage.innerHTML = "";

    if (item.img) {
      var img = el("img");
      img.src = item.img;
      img.alt = item.title;
      stage.appendChild(img);
    } else if (item.miniCert) {
      var wrap = el("div", "mini-cert-wrap");
      var mc = el("div", "mini-cert");
      mc.appendChild(el("span", "mini-cert__title", "CERTIFICATE"));
      mc.appendChild(el("span", "mini-cert__sub", "OF ATTENDANCE"));
      mc.appendChild(el("span", "mini-cert__name", "Rojid Santos Mendoza"));
      mc.appendChild(el("span", "mini-cert__event", "Marketing ME Live at Bestlink College of the Philippines"));
      wrap.appendChild(mc);
      stage.appendChild(wrap);
    } else {
      var card = el("div", "viewer__card");
      card.appendChild(el("span", "big", "WORLD " + item.big));
      card.appendChild(el("h4", null, item.title));
      card.appendChild(el("p", null, item.desc));
      stage.appendChild(card);
    }

    vTitle.textContent = item.title;
    vSub.textContent = item.sub;
    viewer.setAttribute("aria-label", item.title);
    viewer.querySelectorAll("[data-step]").forEach(function (b) { b.hidden = items.length < 2; });
  }

  function openViewer(group, index) {
    state.group = group;
    state.index = index;
    state.lastFocus = document.activeElement;
    render();
    viewer.hidden = false;
    document.body.style.overflow = "hidden";
    vClose.focus();
  }

  function closeViewer() {
    viewer.hidden = true;
    document.body.style.overflow = "";
    if (state.lastFocus) state.lastFocus.focus();
  }

  function step(dir) {
    var len = groups[state.group].length;
    state.index = (state.index + dir + len) % len;
    render();
  }

  document.querySelectorAll("[data-group]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openViewer(btn.getAttribute("data-group"), parseInt(btn.getAttribute("data-index"), 10));
    });
  });
  viewer.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () { step(parseInt(b.getAttribute("data-step"), 10)); });
  });
  vClose.addEventListener("click", closeViewer);
  viewer.addEventListener("click", function (e) { if (e.target === viewer) closeViewer(); });

  /* ---------- Keyboard: viewer, menu, and a Konami code easter egg ---------- */
  var toast = document.querySelector(".toast");
  var konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  var kPos = 0;

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.hidden = true; }, 3200);
  }

  document.addEventListener("keydown", function (e) {
    if (!viewer.hidden) {
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      return;
    }
    if (e.key === "Escape") closeMenu();

    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = key === konami[kPos] ? kPos + 1 : (key === konami[0] ? 1 : 0);
    if (kPos === konami.length) {
      kPos = 0;
      root.classList.toggle("rainbow");
      showToast("CHEAT ACTIVATED: +30 LIVES");
    }
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
