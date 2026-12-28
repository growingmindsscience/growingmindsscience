/* Growing Minds Science: site chrome behavior (the shared header and footer).
   One script for every page that uses the shared header; styles live in
   assets/css/chrome.css.
   - Theme toggle (key "gms-theme"; each page's head script applies it before paint)
   - Sticky header scrolled state
   - Free tools menu: a <details> that closes on outside click, Escape, or focus moving away
   - Menu layout below 1000px: open/close, Escape, focus return
   - Log in link becomes Account for signed-in visitors (shared session with /nsc)
   - Footer year
*/
(function () {
  "use strict";

  var THEME_KEY = "gms-theme";
  var compact = window.matchMedia("(max-width: 1000px)");

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    document.querySelectorAll("[data-year]").forEach(function (node) {
      node.textContent = String(new Date().getFullYear());
    });

    var header = document.querySelector(".site-header");
    if (!header) return;
    var nav = header.querySelector(".nav");
    var list = header.querySelector(".nav__list");
    var toggle = header.querySelector(".nav-toggle");
    var themeBtn = header.querySelector(".theme-toggle");
    // On phones the theme switch lives inside the open menu as its last row;
    // on wider screens it returns to the bar beside the menu button.
    var themeHome = themeBtn ? themeBtn.parentNode : null;
    var themeRow = null;
    function placeTheme() {
      if (!themeBtn || !list) return;
      if (compact.matches) {
        if (!themeRow) {
          themeRow = document.createElement("li");
          themeRow.className = "nav__theme";
          var label = document.createElement("span");
          label.textContent = "Dark theme";
          themeRow.appendChild(label);
        }
        if (themeBtn.parentNode !== themeRow) themeRow.appendChild(themeBtn);
        if (themeRow.parentNode !== list) list.appendChild(themeRow);
      } else if (themeHome && themeBtn.parentNode !== themeHome) {
        themeHome.appendChild(themeBtn);
        if (themeRow && themeRow.parentNode) themeRow.parentNode.removeChild(themeRow);
      }
    }
    placeTheme();
    if (compact.addEventListener) compact.addEventListener("change", placeTheme);
    else if (compact.addListener) compact.addListener(placeTheme);
    var menus = Array.prototype.slice.call(header.querySelectorAll(".nav__details"));

    // The phone browser's own bar takes the page's color, so it isn't a white strip over a dark page.
    var barColor = document.querySelector('meta[name="theme-color"]');
    function syncBar() {
      var page = getComputedStyle(document.body).backgroundColor;
      if (barColor && page && page !== "transparent" && page !== "rgba(0, 0, 0, 0)") barColor.setAttribute("content", page);
    }
    syncBar();

    // Theme. A toggle button with a stable name and a pressed state, so screen
    // readers hear "Dark theme, toggle button, pressed / not pressed".
    if (themeBtn) {
      var syncThemeBtn = function () {
        var dark = document.documentElement.getAttribute("data-theme") === "dark";
        themeBtn.setAttribute("aria-label", "Dark theme");
        themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
      };
      syncThemeBtn();
      themeBtn.addEventListener("click", function () {
        var root = document.documentElement;
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        if (next === "dark") root.setAttribute("data-theme", "dark");
        else root.removeAttribute("data-theme");
        try { window.localStorage.setItem(THEME_KEY, next); } catch (_) {}
        syncThemeBtn();
        syncBar();
      });
    }

    // Scrolled state
    var ticking = false;
    function paintScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 6);
      ticking = false;
    }
    paintScroll();
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(paintScroll); }
    }, { passive: true });

    // Free tools menu
    function closeMenus(except) {
      menus.forEach(function (menu) { if (menu !== except) menu.open = false; });
    }
    menus.forEach(function (menu) {
      menu.addEventListener("toggle", function () { if (menu.open) closeMenus(menu); });
      // Only close when focus lands somewhere else; a null relatedTarget means a
      // click that has not moved focus yet (Safari links), which must still work.
      menu.addEventListener("focusout", function (e) {
        if (compact.matches) return;
        if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
      });
    });

    // Compact menu
    function openNav() {
      nav.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
    }
    function closeNav(returnFocus) {
      if (!nav.classList.contains("is-open")) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      closeMenus();
      if (returnFocus) toggle.focus();
    }
    if (nav && toggle && list) {
      toggle.addEventListener("click", function () {
        if (nav.classList.contains("is-open")) closeNav(false);
        else openNav();
      });
      list.addEventListener("click", function (e) {
        if (e.target.closest("a")) { closeNav(false); closeMenus(); }   // a link to this same page mustn't leave the list lying over it
      });
      nav.addEventListener("focusout", function (e) {
        if (e.relatedTarget && !nav.contains(e.relatedTarget)) closeNav(false);
      });
      var onBreakpoint = function (e) { if (!e.matches) closeNav(false); };
      if (compact.addEventListener) compact.addEventListener("change", onBreakpoint);
      else if (compact.addListener) compact.addListener(onBreakpoint);
    }

    document.addEventListener("click", function (e) {
      menus.forEach(function (menu) { if (!menu.contains(e.target)) menu.open = false; });
      if (nav && nav.classList.contains("is-open") && !nav.contains(e.target)) closeNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var openMenu = menus.filter(function (menu) { return menu.open; })[0];
      if (openMenu) {
        openMenu.open = false;
        openMenu.querySelector("summary").focus();
        return;
      }
      if (nav) closeNav(true);
    });
  });
})();

/* Funnel events for Vercel Web Analytics (custom events). Page views already
   come from /_vercel/insights/script.js; these record the steps between them:
     CTA Click      a marked call to action    { from, cta }
     Enroll Click   any link into class signup { from, class }
     Preview Click  any link to a free lesson  { from, class }
     Lens Completed sent by home-lens.js       { from }
   Mark a new call to action with data-track-cta="name" (event "CTA Click"),
   or add data-track="Event Name" to send it under another name. Two data
   keys at most per event. Tracking never blocks a click and never throws. */
(function () {
  "use strict";
  // The insights script loads deferred; queue calls made before it arrives.
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  // It reports a page's whole address, and some pages keep a chosen age or answer in theirs. It gets the page
  // alone, plus the campaign tags (utm_…) an Instagram link carries. If that fails, nothing is reported.
  window.va("beforeSend", function (report) {
    try {
      var url = new URL(report.url), tags = new URLSearchParams();
      url.searchParams.forEach(function (value, key) { if (key.indexOf("utm_") === 0) tags.append(key, value); });
      return Object.assign({}, report, { url: url.origin + url.pathname + (tags.toString() ? "?" + tags : "") });
    } catch (e) { return null; }
  });
  window.floTrack = function (name, data) {
    try {
      var payload = { from: location.pathname, origin: document.cookie.includes("flo-origin=homepage-age-picker") ? "homepage-age-picker" : "other" };
      for (var key in data) if (Object.prototype.hasOwnProperty.call(data, key)) payload[key] = data[key];
      window.va("event", { name: name, data: payload });
    } catch (e) { /* analytics is never worth an error */ }
  };

  function classFrom(href) {
    var next = /[?&]next=([^&#]+)/.exec(href);
    var path = next ? decodeURIComponent(next[1]) : href;
    var match = /\/classes\/([\w-]+)\/(?:enroll|preview)/.exec(path);
    return match ? match[1] : "unknown";
  }

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    // Only picking an age on the homepage's doorframe qualifies, never a page view. Which age is not kept.
    if (target.closest("#age button[data-mark]")) {
      try {
        document.cookie = "flo-origin=homepage-age-picker; Path=/; Max-Age=2592000; SameSite=Lax";
      } catch (e) { /* Cookie restrictions must not interrupt the picker. */ }
    }
    var marked = target.closest("[data-track], [data-track-cta]");
    if (marked) {
      window.floTrack(marked.getAttribute("data-track") || "CTA Click", { cta: marked.getAttribute("data-track-cta") || "unnamed" });
    }
    var link = target.closest("a[href]");
    if (!link) return;
    var href = link.getAttribute("href");
    if (link.closest(".nav__cta")) window.floTrack("CTA Click", { cta: "header-classes" });
    else if (/\/nsc\/class-signup|\/app\/classes\/[\w-]+\/enroll/.test(href)) window.floTrack("Enroll Click", { class: classFrom(href) });
    else if (/\/nsc\/classes\/[\w-]+\/preview/.test(href)) window.floTrack("Preview Click", { class: classFrom(href) });
  }, true);
})();

/* The hill at the foot of the page, and the cat (styles in assets/css/hill.css).
   The cat hides behind a tuft of grass at the edge of one of the page's painted bands, in a gap
   with nothing to read in it. The address decides where, so a page always hides it in the same
   place. Press it and it ducks, then comes back up: peekaboo. Finding it together is joint
   attention, the first thing the homepage teaches. With no band, or no room, there is no cat and
   the footer does not mention one. */
(function () {
  "use strict";
  var spot, cat, say, note, seen = false, widthThen = 0, comingBack;

  function lightTheWindow() {
    var night = document.querySelector(".night");
    if (!night || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries, watcher) {
      if (!entries[0].isIntersecting) return;
      night.classList.add("is-seen");
      watcher.disconnect();
    }, { threshold: 0.6 }).observe(night);
  }

  function hush() {
    window.clearTimeout(comingBack);
    say.textContent = "";
  }

  // Beside the cat if there is room, else over its head, else at its feet: always on the screen, and
  // clear of the page's links if it can be.
  function place() {
    var box = say.firstChild.getBoundingClientRect(), at = spot.getBoundingClientRect();
    var width = document.documentElement.clientWidth, k = width > 800 ? 1.2 : 1;
    var middle = Math.max(12, Math.min(width - 12 - box.width, at.left - box.width / 2));
    var links = Array.prototype.slice.call(document.querySelectorAll("main a, main button, main summary"))
      .filter(function (el) { return !spot.contains(el); }).map(function (el) { return el.getBoundingClientRect(); });
    var spots = [
      { x: at.left > width / 2 ? at.left - 32 * k - box.width : at.left + 32 * k, y: at.top - 70 * k },
      { x: middle, y: at.top - (spot.classList.contains("is-low") ? 50 : 74) * k - box.height },
      { x: middle, y: at.top + 26 * k }
    ].filter(function (s) { return s.x >= 8 && s.x + box.width <= width - 8; });
    var clear = spots.filter(function (s) {
      return links.every(function (r) { return r.right < s.x || r.left > s.x + box.width || r.bottom < s.y || r.top > s.y + box.height; });
    });
    var best = clear[0] || spots[0] || { x: middle, y: at.top + 26 * k };
    say.style.left = (best.x - at.left) + "px";
    say.style.top = (best.y - at.top) + "px";
  }

  function press() {
    var talking = say.firstChild;
    spot.classList.remove("is-ducking");
    void spot.offsetWidth; // start the duck again from the top
    spot.classList.add("is-ducking");
    hush();
    if (talking) return;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    comingBack = window.setTimeout(function () {
      say.innerHTML = '<div><b>Mrrp.</b>If you found it together, that\u2019s <a href="/#moment">joint attention</a>.</div>';
      place();
      if (!seen) note.textContent = "You found the cat. It hides on other pages too.";
      seen = true;
    }, calm ? 0 : 1050);
  }

  function build() {
    spot = document.createElement("div");
    spot.className = "cat-spot";
    cat = document.createElement("button");
    cat.type = "button";
    cat.className = "cat";
    cat.setAttribute("aria-label", "A cat, hiding in the grass");
    cat.innerHTML = '<i class="cat__body"></i>';
    var grass = document.createElement("i");
    grass.className = "cat__grass";
    say = document.createElement("div");
    say.className = "cat-says";
    say.setAttribute("role", "status");
    spot.appendChild(cat);
    spot.appendChild(grass);
    spot.appendChild(say);
    cat.addEventListener("click", press);
    spot.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hush(); cat.focus(); }
    });
    // Pressing anything else puts the bubble away.
    document.addEventListener("pointerdown", function (e) { if (!spot.contains(e.target)) hush(); });
  }

  // Everything on the page that can be read or pressed, line by line.
  function readable(main) {
    var boxes = [], walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), range = document.createRange();
    function keep(list) {
      for (var i = 0; i < list.length; i++) if (list[i].width > 1 && list[i].height > 1) boxes.push(list[i]);
    }
    while (walk.nextNode()) {
      if (!walk.currentNode.nodeValue.trim()) continue;
      range.selectNodeContents(walk.currentNode);
      keep(range.getClientRects());
    }
    main.querySelectorAll("a,button,summary,input,select,textarea,img,svg,video,audio").forEach(function (el) { keep([el.getBoundingClientRect()]); });
    return boxes;
  }

  function hide() {
    var main = document.querySelector("main");
    var width = document.documentElement.clientWidth, k = width > 800 ? 1.2 : 1;
    var held = spot.contains(document.activeElement);
    hush();
    if (spot.parentNode) spot.parentNode.removeChild(spot);
    var bands = Array.prototype.slice.call(main.querySelectorAll(".wash:not(.wash--ground):not([data-no-cat])"))
      .map(function (el) { return { el: el, box: el.getBoundingClientRect() }; })
      .filter(function (band) { return band.box.height > 0; });
    if (!bands.length) return false;
    var taken = readable(main), path = location.pathname, seed = 7, across = [0.85, 0.16, 0.66, 0.34, 0.5, 0.92, 0.08];
    for (var i = 0; i < path.length; i++) seed = (seed * 31 + path.charCodeAt(i)) % 9973;
    // Sitting up if there is room anywhere, otherwise only its head shows.
    for (var low = 0; low < 2; low++) {
      var tall = (low ? 45 : 68) * k;
      for (var n = 0; n < bands.length * across.length; n++) {
        var band = bands[(seed + Math.floor(n / across.length)) % bands.length], top = band.box.top;
        var x = Math.max(42, Math.min(width - 42, width * across[(seed + n) % across.length]));
        var clear = taken.every(function (r) {
          return r.right < x - 30 * k || r.left > x + 30 * k || r.bottom < top - tall || r.top > top + 14;
        });
        if (!clear) continue;
        spot.style.left = (x - band.box.left) + "px";
        spot.classList.toggle("is-low", !!low);
        spot.classList.toggle("faces-right", x < width / 2);
        band.el.appendChild(spot);
        if (held) cat.focus({ preventScroll: true });
        return true;
      }
    }
    return false;
  }

  function start() {
    note = document.querySelector(".site-footer__cat");
    if (!note || !document.querySelector("main")) return;
    // Where a picture already has a cat in it, the hidden one is a second.
    if (document.querySelector('.painting, .horizon__cat, main img[src*="/cat-"], main img[src*="/look."], main img[src*="/point."], main img[src*="/strip-1-to-2"], .ex-map')) note.textContent = note.textContent.replace("a cat", "one more cat");
    build();
    note.hidden = !hide();
    widthThen = window.innerWidth;
    var timer;
    window.addEventListener("resize", function () {
      if (Math.abs(window.innerWidth - widthThen) < 24) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { widthThen = window.innerWidth; note.hidden = !hide(); }, 250);
    });
  }

  // Late at night the line about being up with a baby has the right time in it.
  function tellTheTime() {
    var line = document.querySelector(".site-footer__note"), now = new Date(), h = now.getHours();
    if (!line || (h > 4 && h < 22)) return;
    line.firstChild.nodeValue = line.firstChild.nodeValue.replace("3 a.m.",
      (h % 12 || 12) + ":" + ("0" + now.getMinutes()).slice(-2) + (h < 12 ? " a.m." : " p.m."));
  }

  // Phones: a long list of sources starts with its first three, and a button that says how many there are.
  // A list of five or six is short enough to show, and a crisis line is never folded away.
  function shortenSources() {
    if (!window.matchMedia || !window.matchMedia("(max-width: 640px)").matches) return;
    document.querySelectorAll(".art-sources > ul, .ms-sources > ul, .sources-panel > ul, .sources-panel > ol, .panel > ul.source-list, ul.lens-page__refs").forEach(function (list) {
      var n = list.children.length;
      // Never while it's on the screen or already read: the page would jump.
      if (n < 7 || !list.querySelector('a[href^="http"]') || list.getBoundingClientRect().top < window.innerHeight) return;
      var more = document.createElement("button");
      more.type = "button";
      more.className = "src-more";
      more.textContent = "Show all " + n + " sources";
      more.addEventListener("click", function () {
        list.classList.remove("src-short");
        more.remove();
        var next = list.children[3];
        next.tabIndex = -1;
        next.focus({ preventScroll: true });
      });
      Array.prototype.forEach.call(list.children, function (item) {
        if (/\b988\b|hotline|lifeline/i.test(item.textContent)) item.classList.add("src-keep");
      });
      list.classList.add("src-short");
      list.after(more);
    });
  }

  function later() {
    lightTheWindow();
    tellTheTime();
    shortenSources();
    // Nobody is waiting for the cat: measure once the page has settled and the thread is free.
    (window.requestIdleCallback || window.setTimeout)(start, { timeout: 2500 });
  }
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later);

  // Nothing is folded on paper: open what's closed for the printer, then close it again.
  // The activity list stays a list, because each activity has its own card to print.
  var unfolded = [];
  window.addEventListener("beforeprint", function () {
    unfolded = Array.prototype.filter.call(document.querySelectorAll("main details:not([open])"), function (fold) {
      return !fold.closest(".hb-toc, .al-row");
    });
    unfolded.forEach(function (fold) { fold.open = true; });
  });
  window.addEventListener("afterprint", function () {
    unfolded.forEach(function (fold) { fold.open = false; });
    unfolded = [];
  });
})();
