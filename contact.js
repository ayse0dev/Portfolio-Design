/* =========================================================
   Contact form + visit notifications
   Both are delivered to Rojid's inbox through FormSubmit (formsubmit.co),
   so the site needs no server of its own.

   First use: FormSubmit emails an "Activate form" link to the inbox below.
   Nothing is delivered until that link is clicked once.
   After activating, FormSubmit also gives a random alias (e.g. "a1b2c3...")
   that can replace the email address here to keep it out of the page source.
   ========================================================= */
(function () {
  "use strict";

  var INBOX = "rojidmendoza@gmail.com";
  var ENDPOINT = "https://formsubmit.co/ajax/" + INBOX;

  function send(data, opts) {
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data),
      keepalive: !!(opts && opts.keepalive)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        if (!res.ok || String(json.success) !== "true") {
          throw new Error(json.message || "Request failed (" + res.status + ")");
        }
        return json;
      });
    });
  }

  function manilaTime() {
    try {
      return new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }) + " (PH time)";
    } catch (e) { return new Date().toString(); }
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".msg-form__status");
    var button = form.querySelector(".msg-form__send");
    var buttonText = button.innerHTML;

    function setStatus(kind, html) {
      status.className = "msg-form__status" + (kind ? " is-" + kind : "");
      status.innerHTML = html;
    }

    function validate() {
      var firstBad = null;
      ["name", "email", "message"].forEach(function (n) {
        var el = form.elements[n];
        var ok = el.value.trim() !== "" && el.checkValidity();
        el.closest(".field").classList.toggle("is-invalid", !ok);
        el.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !firstBad) firstBad = el;
      });
      return firstBad;
    }

    form.addEventListener("input", function (e) {
      var field = e.target.closest(".field");
      if (field && field.classList.contains("is-invalid") && e.target.checkValidity() && e.target.value.trim()) {
        field.classList.remove("is-invalid");
        e.target.setAttribute("aria-invalid", "false");
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      // Bots fill the hidden trap field; pretend it worked and drop it
      if (form.elements._honey.value) { form.reset(); setStatus("ok", "&#9658; MESSAGE SENT!"); return; }

      var bad = validate();
      if (bad) {
        setStatus("err", bad.name === "email" ? "Please enter a valid email address." : "Please fill in your name, email and message.");
        bad.focus();
        return;
      }

      var v = function (n) { return form.elements[n].value.trim(); };
      var data = {
        "Name": v("name"),
        "email": v("email"),
        "Organization": v("organization") || "-",
        "Topic": v("topic"),
        "Message": v("message"),
        "Sent": manilaTime(),
        "_subject": "Portfolio message: " + v("topic") + " from " + v("name"),
        "_replyto": v("email"),
        "_template": "table",
        "_captcha": "false"
      };

      button.disabled = true;
      button.innerHTML = "SENDING&hellip;";
      setStatus("", "");

      send(data)
        .then(function () {
          form.reset();
          setStatus("ok", "&#9658; MESSAGE SENT! Thanks, I'll get back to you soon.");
        })
        .catch(function (err) {
          if (window.console) console.warn("Contact form:", err.message);
          setStatus("err",
            "Couldn't send right now. Please try again in a moment, or reach out on " +
            '<a href="https://www.facebook.com/rojid.mendoza.2024" target="_blank" rel="noopener">Facebook</a>.');
        })
        .then(function () {
          button.disabled = false;
          button.innerHTML = buttonText;
        });
    });
  }

  /* ---------- "Someone is viewing your portfolio" notification ---------- */
  (function visitPing() {
    var host = location.hostname;
    var forceTest = /[?&]notify-test\b/.test(location.search);
    var isLocal = location.protocol === "file:" || host === "localhost" || host === "127.0.0.1" || host === "";
    var isBot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly/i.test(navigator.userAgent);
    if (!forceTest && (isLocal || isBot)) return;

    // One email per visitor per 12 hours, so refreshes don't flood the inbox
    var KEY = "visit-notified", GAP = 12 * 60 * 60 * 1000;
    try {
      var last = Number(localStorage.getItem(KEY) || 0);
      if (!forceTest && Date.now() - last < GAP) return;
    } catch (e) { /* storage blocked: still notify */ }

    function device() {
      var ua = navigator.userAgent;
      var kind = /Mobi|Android|iPhone/i.test(ua) ? "Phone" : /iPad|Tablet/i.test(ua) ? "Tablet" : "Computer";
      var browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome"
        : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Other browser";
      var os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS"
        : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
      return kind + " · " + browser + " on " + os;
    }

    function referrer() {
      if (!document.referrer) return "Direct visit / bookmark / typed link";
      try {
        var r = new URL(document.referrer);
        return r.hostname === location.hostname ? "Same site" : r.hostname;
      } catch (e) { return "Unknown"; }
    }

    // Wait a few seconds so link previews and instant bounces don't count
    setTimeout(function () {
      if (document.visibilityState === "hidden") return;
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      send({
        "Event": "Someone opened your portfolio",
        "When": manilaTime(),
        "Page": location.origin + location.pathname,
        "Came from": referrer(),
        "Device": device(),
        "Language": navigator.language || "-",
        "_subject": "New portfolio visitor",
        "_template": "table",
        "_captcha": "false"
      }, { keepalive: true }).catch(function (err) {
        if (window.console) console.warn("Visit notification:", err.message);
      });
    }, 4000);
  })();
})();
