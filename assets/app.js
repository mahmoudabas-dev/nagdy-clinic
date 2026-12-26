/* د. محمد نجدي — small progressive-enhancement script.
   Everything readable works without it; this only adds the body map,
   the booking form and the mobile drawer. */
(function () {
  "use strict";

  /* ---------- mobile drawer ---------- */
  var drawer = document.querySelector("[data-drawer]");
  var openBtn = document.querySelector("[data-menu-open]");
  var closeBtn = document.querySelector("[data-menu-close]");
  var lastFocus = null;

  function setDrawer(open) {
    if (!drawer || !openBtn) return;
    drawer.setAttribute("data-open", open ? "true" : "false");
    openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    openBtn.setAttribute("aria-label", open ? openBtn.getAttribute("data-label-close")
                                            : openBtn.getAttribute("data-label-open"));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      lastFocus = document.activeElement;
      document.querySelectorAll("body > header, body > main, body > footer").forEach(function (el) {
        el.setAttribute("inert", "");
      });
      // the panel is visibility:hidden until the CSS transition starts, and a
      // hidden element cannot take focus: make it visible first, then focus on
      // transitionend with a timer as the fallback.
      drawer.style.visibility = "visible";
      var moved = false;
      var moveFocus = function () {
        if (moved) return;
        moved = true;
        var first = drawer.querySelector(".drawer__close");
        if (first) first.focus();
      };
      drawer.addEventListener("transitionend", moveFocus, { once: true });
      window.setTimeout(moveFocus, 120);
    } else if (lastFocus && lastFocus.focus) {
      drawer.style.visibility = "";
      document.querySelectorAll("body > header, body > main, body > footer").forEach(function (el) {
        el.removeAttribute("inert");
      });
      lastFocus.focus();
    }
  }
  if (openBtn) openBtn.addEventListener("click", function () { setDrawer(true); });
  if (drawer) {
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer) setDrawer(false);
    });
    Array.prototype.forEach.call(drawer.querySelectorAll("[data-menu-close]"), function (el) {
      el.addEventListener("click", function () { setDrawer(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (drawer.getAttribute("data-open") !== "true") return;
      if (e.key === "Escape") { setDrawer(false); return; }
      if (e.key !== "Tab") return;
      var f = drawer.querySelectorAll('a[href], button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- body map ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-chip]"));
  var spots = Array.prototype.slice.call(document.querySelectorAll(".hotspot"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));

  function showCondition(slug, focusPanel) {
    if (!panels.length) return;
    panels.forEach(function (p) {
      var on = p.getAttribute("data-panel") === slug;
      p.classList.toggle("is-active", on);
      p.hidden = false;
    });
    chips.forEach(function (c) {
      c.setAttribute("aria-current", c.getAttribute("data-chip") === slug ? "true" : "false");
    });
    if (focusPanel) {
      var panel = document.querySelector('[data-panel="' + slug + '"]');
      if (panel) {
        panel.setAttribute("tabindex", "-1");
        panel.focus({ preventScroll: false });
      }
    }
  }
  chips.forEach(function (c) {
    c.addEventListener("click", function (e) {
      e.preventDefault();
      showCondition(c.getAttribute("data-chip"));
    });
  });
  spots.forEach(function (s) {
    s.addEventListener("click", function (e) {
      var href = s.getAttribute("href") || "";
      var slug = href.replace("#cond-", "");
      if (!slug) return;
      e.preventDefault();
      showCondition(slug);
      var panel = document.querySelector('[data-panel="' + slug + '"]');
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: "nearest" });
    });
  });

  /* ---------- booking form ---------- */
  var cfgEl = document.getElementById("booking-config");
  var form = document.getElementById("booking-form");
  if (cfgEl && form) {
    var cfg = JSON.parse(cfgEl.textContent);
    var nameEl = document.getElementById("bk-name");
    var phoneEl = document.getElementById("bk-phone");
    var timeEl = document.getElementById("bk-time");
    var otherWrap = document.getElementById("bk-other-wrap");
    var otherText = document.getElementById("bk-complaint");
    var resultEl = document.getElementById("bk-result");
    var branchRadios = form.querySelectorAll('input[name="branch"]');
    var reasonRadios = form.querySelectorAll('input[name="reason"]');

    function checkedRadio(list) {
      for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i];
      return null;
    }

    function setError(el, errEl, msg) {
      if (msg) {
        el.setAttribute("aria-invalid", "true");
        if (errEl) errEl.textContent = msg;
      } else {
        el.removeAttribute("aria-invalid");
        if (errEl) errEl.textContent = "";
      }
    }

    // reveal the free-text box only for "other"
    function syncOther() {
      var r = checkedRadio(reasonRadios);
      var isOther = !!r && r.value === cfg.other_reason;
      if (otherWrap) otherWrap.hidden = !isOther;
      // no stale text: the box only belongs to "something else"
      if (!isOther && otherText) otherText.value = "";
    }
    Array.prototype.forEach.call(reasonRadios, function (r) {
      r.addEventListener("change", syncOther);
    });
    syncOther();

    var nameErr = document.getElementById("bk-name-error");
    var phoneErr = document.getElementById("bk-phone-error");
    var branchErr = document.getElementById("bk-branch-error");
    var phoneHint = document.getElementById("bk-phone-hint");

    function checkName() {
      var bad = !nameEl.value.trim() || nameEl.value.trim().length < 2;
      setError(nameEl, nameErr, bad ? cfg.errors.name : "");
      return !bad;
    }
    function checkPhone() {
      var digits = phoneEl.value.replace(/[\s\-()]/g, "").replace(/^\+?20/, "0");
      var bad = !/^01[0125][0-9]{8}$/.test(digits);
      setError(phoneEl, phoneErr, bad ? cfg.errors.phone : "");
      if (phoneHint) phoneHint.hidden = bad && phoneEl.value.trim() !== "";
      if (!bad) phoneEl.value = digits;
      return !bad;
    }
    function checkBranch() {
      var bad = !checkedRadio(branchRadios);
      if (branchErr) branchErr.textContent = bad ? cfg.errors.branch : "";
      return !bad;
    }

    // per-field, on blur: one message at a time
    nameEl.addEventListener("blur", checkName);
    phoneEl.addEventListener("blur", checkPhone);
    Array.prototype.forEach.call(branchRadios, function (r) {
      r.addEventListener("change", function () { if (branchErr) branchErr.textContent = ""; });
    });

    function validate() {
      // one complaint per tap: stop at the first field that needs fixing
      if (!checkName()) {
        setError(phoneEl, phoneErr, "");
        if (branchErr) branchErr.textContent = "";
        window.__firstInvalid = nameEl;
        return false;
      }
      if (!checkPhone()) {
        if (branchErr) branchErr.textContent = "";
        window.__firstInvalid = phoneEl;
        return false;
      }
      if (!checkBranch()) {
        window.__firstInvalid = branchRadios[0];
        return false;
      }
      return true;
    }

    function buildMessage() {
      var r = checkedRadio(reasonRadios);
      var reason = cfg.not_specified;
      if (r) {
        if (r.value === cfg.other_reason) {
          reason = otherText && otherText.value.trim() ? otherText.value.trim() : cfg.other_reason;
        } else {
          reason = r.value;
        }
      }
      var b = checkedRadio(branchRadios);
      var time = timeEl.value || cfg.not_specified;
      // placeholder names can change with the copy deck: map them by meaning
      var values = {
        phone: phoneEl.value.trim(),
        name: nameEl.value.trim(),
        branch: b ? b.value : "",
        reason: reason,
        time: time
      };
      var out = cfg.template.replace(/\{([^}]+)\}/g, function (m, key) {
        if (key.indexOf("اسم") !== -1) return values.name;
        if (key.indexOf("فرع") !== -1) return values.branch;
        if (key.indexOf("هاتف") !== -1 || key.indexOf("موبايل") !== -1) return values.phone;
        if (key.indexOf("وقت") !== -1) return values.time;
        return values.reason;
      });
      // the deck's template has no phone line: the clinic cannot call back without it
      if (out.indexOf(values.phone) === -1) {
        var line = cfg.phone_label + ": " + values.phone;
        var nameLine = out.match(/^.*\{?الاسم.*$/m);
        if (nameLine) {
          // function replacer: the line contains user text, and "$" is special in strings
          out = out.replace(nameLine[0], function (m) { return m + "\n" + line; });
        } else {
          out += "\n" + line;
        }
      }
      return out;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) {
        var bad = window.__firstInvalid;
        if (bad && bad.focus) bad.focus({ preventScroll: true });
        var errEl = form.querySelector(".field__error:not(:empty)");
        if (errEl) errEl.scrollIntoView({ block: "center" });
        return;
      }
      var url = "https://wa.me/" + cfg.wa + "?text=" + encodeURIComponent(buildMessage());
      var win = window.open(url, "_blank", "noopener");
      if (resultEl) {
        resultEl.hidden = false;
        resultEl.innerHTML = "<p>" + cfg.success + "</p>" +
          '<p><a href="' + url + '" target="_blank" rel="noopener">' + cfg.open_whatsapp + "</a></p>" +
          "<p>" + cfg.fallback + "</p>";
      }
      window.__lastBookingUrl = url;
    });

    /* prefill from ?branch= / ?complaint= */
    var params = new URLSearchParams(window.location.search);
    var bSlug = params.get("branch");
    var cSlug = params.get("complaint");
    if (bSlug) {
      Array.prototype.forEach.call(branchRadios, function (r) {
        if (r.getAttribute("data-slug") === bSlug) r.checked = true;
      });
    }
    if (cSlug && cfg.conditions && typeof cfg.conditions[cSlug] === "number") {
      var idx = cfg.conditions[cSlug];
      var plain = [];
      Array.prototype.forEach.call(reasonRadios, function (r) {
        if (r.value !== cfg.other_reason) plain.push(r);
      });
      if (plain[idx]) plain[idx].checked = true;
      syncOther();
    }
  }
})();
