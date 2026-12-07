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
      "ISSUE #01 — A NEW HERO SWINGS IN",
      "",
      "WEB-SHOOTERS ............ LOADED",
      "SQL POWERS .............. READY",
      "CUSTOMER SERVICE ........ READY",
      "MISSION: FIND AN IT INTERNSHIP",
      "",
      "SUITING UP..."
    ];
    var i = 0, done = false, timer;

    function finish() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      screen.classList.add("is-leaving");
      setTimeout(function () {
        screen.hidden = true;
        window.dispatchEvent(new Event("boot:done"));
      }, 380);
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
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".pause nav a"));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  var hudLinks = Array.prototype.slice.call(document.querySelectorAll(".hud__nav a"));
  var best = 0, ticking = false;

  var hud = document.querySelector(".hud");
  function onScroll() {
    ticking = false;
    if (hud) hud.classList.toggle("is-scrolled", window.scrollY > 24);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    best = Math.max(best, Math.round(pct * 9999) * 10);
    if (scoreEl) scoreEl.textContent = String(best).padStart(6, "0");

    var pos = window.scrollY + window.innerHeight * 0.35;
    var current = -1;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= pos) current = i; });
    if (pct > 0.995) current = sections.length - 1;
    navLinks.forEach(function (a, i) { a.classList.toggle("is-active", i === current); });
    var activeHref = current >= 0 ? navLinks[current].getAttribute("href") : "";
    hudLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === activeHref); });
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Viewer (projects + certificates) ---------- */
  var groups = {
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
      card.appendChild(el("span", "big", "CASE #" + item.big));
      card.appendChild(el("h4", null, item.title));
      card.appendChild(el("p", null, item.desc));
      if (item.link) {
        var visit = el("a", "px-btn", "VISIT LIVE SITE ↗");
        visit.href = item.link;
        visit.target = "_blank";
        visit.rel = "noopener";
        card.appendChild(visit);
      }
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
      showToast("SECRET UNLOCKED: MULTIVERSE MODE!");
    }
  });

  /* ---------- Comic motion while scrolling ----------
     Panels slam in from the direction you scroll, titles land with a sound-effect burst,
     and speed lines flash when scrolling fast. Everything replays when scrolling back. */
  (function comicMotion() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    // [selector, animation, stagger between items (ms), base delay (ms)]
    var plan = [
      [".hero__intro .caption", "slide", 0, 0],
      [".hero__big", "pow", 170, 80],
      [".hero__code", "bubble", 0, 420],
      [".hero__role, .hero__type, .hero__actions, .hero__links, .hero__base", "panel", 90, 480],
      [".halo", "pop", 0, 120],
      [".portrait", "panel", 0, 260],
      [".portrait__badge", "pop", 0, 760],
      [".hero__profile > *", "slide-r", 90, 320],
      [".section__kicker, .legend", "slide", 0, 0],
      [".section__title", "pow", 0, 120],
      [".about__intro > *", "slide", 120, 150],
      [".facts li", "pop", 90, 200],
      [".about__sub", "slide", 0, 0],
      [".role", "panel", 110, 100],
      [".edu__item", "panel", 120, 100],
      [".project", "panel", 140, 100],
      [".skillset", "panel", 120, 100],
      [".trophy", "panel", 160, 100],
      [".cta__lead, .cta__main > .px-btn", "panel", 120, 220],
      [".cta__bubble", "bubble", 0, 420]
    ];
    var targets = [];
    plan.forEach(function (p) {
      document.querySelectorAll(p[0]).forEach(function (node, i) {
        if (node.hasAttribute("data-anim")) return;
        node.setAttribute("data-anim", p[1]);
        node.style.setProperty("--d", (p[3] + i * p[2]) + "ms");
        targets.push(node);
      });
    });
    root.classList.add("js-reveal");

    // Remember which way the page is scrolling so panels enter from that side
    var lastY = window.scrollY;
    root.style.setProperty("--dir", "1");

    // Sound-effect burst next to a section title when it lands
    var WORDS = ["POW!", "BAM!", "WHAM!", "ZAP!", "KAPOW!", "THWIP!", "BOOM!", "ZOOM!"];
    function burst(title) {
      if (!title.closest(".section")) return;
      var now = Date.now();
      if (now - (title._burstAt || 0) < 2500) return;
      title._burstAt = now;
      var s = document.createElement("span");
      s.className = "pow-burst";
      s.setAttribute("aria-hidden", "true");
      s.textContent = WORDS[Math.floor(Math.random() * WORDS.length)];
      title.appendChild(s);
      setTimeout(function () { s.remove(); }, 1500);
    }

    function start() {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var t = e.target;
          if (e.isIntersecting && e.intersectionRatio >= 0.12) {
            if (!t.classList.contains("is-in")) {
              t.classList.add("is-in");
              if (t.classList.contains("section__title")) burst(t);
            }
          } else if (!e.isIntersecting) {
            t.classList.remove("is-in");   // reset so it replays next time
          }
        });
      }, { threshold: [0, 0.12] });
      targets.forEach(function (t) { io.observe(t); });
    }

    var bootEl = document.querySelector(".boot");
    if (bootEl && !bootEl.hidden) window.addEventListener("boot:done", start, { once: true });
    else start();

    // Speed lines when scrolling fast
    var lines = document.createElement("div");
    lines.className = "speedlines";
    lines.setAttribute("aria-hidden", "true");
    document.body.appendChild(lines);
    var level = 0, target = 0, lastT = performance.now(), looping = false;

    function loop() {
      level += (target - level) * 0.18;
      target *= 0.9;
      lines.style.opacity = level.toFixed(3);
      if (level > 0.01 || target > 0.01) requestAnimationFrame(loop);
      else { lines.style.opacity = "0"; looping = false; }
    }

    window.addEventListener("scroll", function () {
      var y = window.scrollY, t = performance.now();
      var dy = y - lastY, dt = Math.max(16, t - lastT);
      if (dy !== 0) root.style.setProperty("--dir", dy > 0 ? "1" : "-1");
      var speed = Math.abs(dy) / dt;                       // px per ms
      target = Math.max(target, Math.min(0.55, (speed - 1.4) * 0.22));
      lastY = y; lastT = t;
      if (target > 0.01 && !looping) { looping = true; requestAnimationFrame(loop); }
    }, { passive: true });
  })();

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
