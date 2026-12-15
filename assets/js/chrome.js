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
        if (e.target.closest("a")) closeNav(false);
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
    // Only an explicit lesson age selection qualifies, never a page view or room suggestion.
    if (target.closest("#lessons button[data-year-choice]")) {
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
    if (link.closest(".nav__cta")) window.floTrack("CTA Click", { cta: "header-enroll" });
    else if (/\/nsc\/class-signup|\/app\/classes\/[\w-]+\/enroll/.test(href)) window.floTrack("Enroll Click", { class: classFrom(href) });
    else if (/\/nsc\/classes\/[\w-]+\/preview/.test(href)) window.floTrack("Preview Click", { class: classFrom(href) });
  }, true);
})();
