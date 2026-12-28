/* From Little Onward: gms-tools.js
   Shared, no-build helper layer for the parent tools. Exposes a single global
   `window.GMS`. Loaded alongside main.js on tool pages, the tools hub, the
   milestone tracker, and the "right now" router.

   Sections:
     - Safe storage (mirrors the main.js localStorage-with-memory-fallback pattern)
     - Child profile   (gms-child-v1)  — local only, no account, never transmitted
     - Saved shelf      (gms-shelf-v1)  — "what works for us"
     - Listen           (recorded narration in Matthew's voice)
     - Ask-AI link builder
     - Decoder enhancer (one toggle for every "pick your situation" chooser:
                         .decoder, and the .scenario / .pattern / .stage wraps
                         that opt in with [data-decoder])
     - UI mounts        (profile chip/editor, shelf view, age-aware reordering)

   Everything degrades safely: if localStorage is blocked we fall back to an
   in-memory store; if a feature is unsupported the affordance is hidden.
*/
(function () {
  "use strict";

  if (window.GMS) return; // idempotent — safe if included twice

  /* ---------- Safe storage (same shape as main.js) ---------- */
  var memoryStore = {};
  var storage = (function () {
    try {
      var k = "__gms_test__";
      var s = window["local" + "Storage"];
      s.setItem(k, "1"); s.removeItem(k);
      return s;
    } catch (_) { return null; }
  })();
  function readRaw(key) {
    if (storage) { try { return storage.getItem(key); } catch (_) {} }
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  }
  function writeRaw(key, value) {
    if (storage) { try { storage.setItem(key, value); return; } catch (_) {} }
    memoryStore[key] = value;
  }
  function removeRaw(key) {
    if (storage) { try { storage.removeItem(key); return; } catch (_) {} }
    delete memoryStore[key];
  }
  function readJSON(key, fallback) {
    var raw = readRaw(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (_) { return fallback; }
  }
  function writeJSON(key, value) { writeRaw(key, JSON.stringify(value)); }
  // False when the browser will not let us keep anything (site data blocked):
  // saves then last only until the page is left, and the UI says so.
  var persistent = !!storage;
  function savedLabel() { return persistent ? "Saved ✓" : "Saved for this visit"; }

  /* ---------- Small helpers ---------- */
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") node.className = attrs[k];
      else if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else if (k.indexOf("on") === 0 && typeof attrs[k] === "function") node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  function uid(prefix) {
    return (prefix || "id") + "_" + Math.random().toString(36).slice(2, 9);
  }
  function makeEmitter() {
    var subs = [];
    return {
      emit: function () { subs.slice().forEach(function (fn) { try { fn(); } catch (_) {} }); },
      on: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (s) { return s !== fn; }); }; }
    };
  }
  function prefersReducedMotion() {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; }
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  // The oldest birthday the profile takes: eight years back. The tools cover
  // birth to five, so anything earlier is almost always a typo in the year.
  function earliestISO() {
    var d = new Date();
    return (d.getFullYear() - 8) + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ---------- Age bands (shared with the milestone tracker) ---------- */
  // Each band maps to an inclusive month range. The seven strings are identical
  // to milestones.html's ageBands so a profile can deep-link into the tracker.
  var AGE_BANDS = [
    { band: "0-3 months",   key: "0-3",   min: 0,  max: 3,  label: "0–3 months" },
    { band: "4-6 months",   key: "4-6",   min: 4,  max: 6,  label: "4–6 months" },
    { band: "7-9 months",   key: "7-9",   min: 7,  max: 9,  label: "7–9 months" },
    { band: "10-12 months", key: "10-12", min: 10, max: 12, label: "10–12 months" },
    { band: "13-18 months", key: "13-18", min: 13, max: 18, label: "13–18 months" },
    { band: "19-24 months", key: "19-24", min: 19, max: 24, label: "19–24 months" },
    { band: "25-36 months", key: "25-36", min: 25, max: 36, label: "25–36 months" }
  ];
  function monthsToBand(months) {
    if (months == null || isNaN(months)) return null;
    var m = Math.max(0, Math.round(months));
    for (var i = 0; i < AGE_BANDS.length; i++) {
      if (m <= AGE_BANDS[i].max) return AGE_BANDS[i];
    }
    // Older than the tracker's 0–36 month range: no band, rather than a
    // misleading "25–36 months" label for a four-year-old.
    return null;
  }
  // The profile editor also offers one wider stage for three- to five-year-olds,
  // so a preschool family can order the guides without giving a birthday. It is
  // profile-only: the tracker never sees it (monthsToBand stops at 36 months, and
  // milestones.html ignores a band it does not offer).
  var PROFILE_BANDS = AGE_BANDS.concat([
    { band: "37-60 months", key: "37-60", min: 37, max: 60, label: "3–5 years" }
  ]);
  function bandByString(str) {
    for (var i = 0; i < PROFILE_BANDS.length; i++) if (PROFILE_BANDS[i].band === str) return PROFILE_BANDS[i];
    return null;
  }
  function monthsFromBirthdate(iso) {
    if (!iso) return null;
    var b = new Date(iso + "T00:00:00");
    if (isNaN(b.getTime())) return null;
    var now = new Date();
    if (b.getTime() > now.getTime()) return null; // a future date is not an age
    var months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
    if (now.getDate() < b.getDate()) months -= 1;
    return Math.max(0, months);
  }
  // Coarse, human age phrase for AI prompts and labels; never sends birthdate.
  function agePhrase(months) {
    if (months == null) return "";
    if (months < 1) return "newborn";
    if (months < 24) return months + "-month-old";
    var years = Math.floor(months / 12);
    return years + "-year-old";
  }
  // A stage is a range, so it is sent as a range, never as an exact age.
  function bandPhrase(b) {
    if (!b) return "";
    if (b.min === 0) return "baby under " + (b.max + 1) + " months";
    if (b.max <= 24) return b.min + "- to " + b.max + "-month-old";
    return Math.floor(b.min / 12) + "- to " + Math.floor(b.max / 12) + "-year-old";
  }
  var MONTH_MS = 30.44 * 864e5;
  // A stage picked instead of a birthday does not age. Once more time has passed
  // than the stage is wide, it is probably out of date: stop using it for an age
  // and ask the parent instead.
  function bandStale(child) {
    if (!child || child.birthdate || !child.band) return false;
    var b = bandByString(child.band), since = child.bandSetAt || child.createdAt;
    if (!b || !since) return false;
    return (Date.now() - since) / MONTH_MS > (b.max - b.min + 1);
  }

  /* ---------- Child profile ---------- */
  var CHILD_KEY = "gms-child-v1";
  var profileEvents = makeEmitter();

  function loadChildState() {
    var s = readJSON(CHILD_KEY, null);
    if (!s || !Array.isArray(s.children)) return { activeId: null, children: [] };
    s.children = s.children.filter(function (c) { return c && typeof c === "object"; });
    return s;
  }
  function saveChildState(s) { writeJSON(CHILD_KEY, s); profileEvents.emit(); }

  function childMonths(child) {
    if (!child) return null;
    if (child.birthdate) return monthsFromBirthdate(child.birthdate);
    if (child.band) { var b = bandByString(child.band); return b ? b.min : null; }
    return null;
  }
  function childBand(child) {
    if (!child) return null;
    if (child.birthdate) return monthsToBand(monthsFromBirthdate(child.birthdate));
    if (child.band) return bandByString(child.band);
    return null;
  }

  var profile = {
    getAll: function () { return loadChildState().children.slice(); },
    getActive: function () {
      var s = loadChildState();
      return s.children.filter(function (c) { return c.id === s.activeId; })[0] || s.children[0] || null;
    },
    setActive: function (id) { var s = loadChildState(); s.activeId = id; saveChildState(s); },
    add: function (data) {
      var s = loadChildState();
      var child = {
        id: uid("c"),
        name: (data.name || "").trim(),
        birthdate: data.birthdate || null,
        band: data.birthdate ? null : (data.band || null),
        bandSetAt: (!data.birthdate && data.band) ? Date.now() : null,
        createdAt: Date.now()
      };
      s.children.push(child);
      s.activeId = child.id;
      saveChildState(s);
      return child;
    },
    update: function (id, data) {
      var s = loadChildState();
      s.children = s.children.map(function (c) {
        if (c.id !== id) return c;
        return {
          id: c.id, createdAt: c.createdAt,
          name: (data.name != null ? data.name : c.name || "").trim(),
          birthdate: data.birthdate || null,
          band: data.birthdate ? null : (data.band || null),
          // When the stage was set (createdAt is kept from the first save).
          bandSetAt: (!data.birthdate && data.band)
            ? ((data.band === c.band && c.bandSetAt) ? c.bandSetAt : Date.now()) : null
        };
      });
      saveChildState(s);
    },
    remove: function (id) {
      var s = loadChildState();
      s.children = s.children.filter(function (c) { return c.id !== id; });
      if (s.activeId === id) s.activeId = s.children[0] ? s.children[0].id : null;
      saveChildState(s);
    },
    clearAll: function () { removeRaw(CHILD_KEY); profileEvents.emit(); },
    ageInMonths: function (child) { return childMonths(child || profile.getActive()); },
    ageBand: function (child) { return childBand(child || profile.getActive()); },
    agePhrase: function (child) {
      child = child || profile.getActive();
      if (child && !child.birthdate && child.band) {
        var b = bandByString(child.band);
        return (b && !bandStale(child)) ? bandPhrase(b) : "";
      }
      return agePhrase(childMonths(child));
    },
    // True when the active (or given) child has only a stage, set long enough
    // ago that it has probably been outgrown.
    isStale: function (child) { return bandStale(child || profile.getActive()); },
    onChange: profileEvents.on,
    BANDS: AGE_BANDS,
    PROFILE_BANDS: PROFILE_BANDS
  };

  /* ---------- Saved shelf ---------- */
  var SHELF_KEY = "gms-shelf-v1";
  var shelfEvents = makeEmitter();
  function loadShelf() {
    var s = readJSON(SHELF_KEY, null);
    return (s && Array.isArray(s.items)) ? s : { items: [] };
  }
  function saveShelf(s) { writeJSON(SHELF_KEY, s); shelfEvents.emit(); }

  var shelf = {
    list: function () { return loadShelf().items.slice().sort(function (a, b) { return b.savedAt - a.savedAt; }); },
    has: function (key) { return loadShelf().items.some(function (i) { return i.key === key; }); },
    add: function (item) {
      var s = loadShelf();
      if (s.items.some(function (i) { return i.key === item.key; })) return; // no dupes
      s.items.push({
        id: uid("s"),
        key: item.key,
        toolSlug: item.toolSlug || "",
        toolTitle: item.toolTitle || "",
        toolUrl: item.toolUrl || "",
        title: item.title || "",
        body: item.body || "",
        tryLine: item.tryLine || "",
        // The answer's steps, when it has them (the right-now router's three).
        seq: Array.isArray(item.seq) ? item.seq.map(String).slice(0, 6) : [],
        savedAt: Date.now()
      });
      saveShelf(s);
    },
    removeByKey: function (key) {
      var s = loadShelf();
      s.items = s.items.filter(function (i) { return i.key !== key; });
      saveShelf(s);
    },
    removeById: function (id) {
      var s = loadShelf();
      s.items = s.items.filter(function (i) { return i.id !== id; });
      saveShelf(s);
    },
    clear: function () { removeRaw(SHELF_KEY); shelfEvents.emit(); },
    onChange: shelfEvents.on
  };

  /* ---------- Listen (recorded narration) ---------- */
  // Each Listen button plays Matthew reading that answer, recorded ahead of
  // time (assets/audio/listen/<hash>.mp3, made with scripts/build-listen.mjs).
  // A recording is named by a hash of the exact text the button reads, so an
  // edited answer has no recording until it is re-recorded; its button stays
  // out of the page until then rather than playing the old words.
  var LISTEN_DIR = "/assets/audio/listen/";
  // FNV-1a over the text with whitespace collapsed. Mirrors listenHash in
  // scripts/build-listen.mjs.
  function listenHash(text) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  var recordings = null;
  function loadRecordings() {
    if (!recordings) {
      recordings = (window.fetch ? fetch(LISTEN_DIR + "manifest.json", { cache: "no-cache" }) : Promise.reject())
        .then(function (r) { return r.ok ? r.json() : { clips: [] }; })
        .then(function (m) {
          var set = {};
          (m.clips || []).forEach(function (h) { set[h] = true; });
          return set;
        })
        .catch(function () { return {}; });
    }
    return recordings;
  }
  var listenSeen = []; // every text a Listen button was asked for (read by build-listen.mjs)
  var playing = null;  // { audio, done }
  function stopListening() {
    if (!playing) return;
    var p = playing;
    playing = null;
    try { p.audio.pause(); } catch (_) {}
    p.done();
  }
  function listenButton(text, className) {
    var btn = el("button", { type: "button", class: className }, ["Listen"]);
    var mine = null;
    btn.addEventListener("click", function () {
      if (mine && playing === mine) { stopListening(); return; }
      stopListening();
      var audio = new Audio(LISTEN_DIR + listenHash(text) + ".mp3");
      mine = { audio: audio, done: function () { btn.textContent = "Listen"; } };
      var finish = function () { if (playing === mine) { playing = null; mine.done(); } };
      audio.addEventListener("ended", finish);
      audio.addEventListener("error", finish);
      playing = mine;
      btn.textContent = "Stop";
      var started = audio.play();
      if (started && started.catch) started.catch(finish);
    });
    return btn;
  }
  // Adds a Listen button for `text` to `row` (before `before`, if given) once
  // the recording is known to exist. Without one, nothing is added.
  function mountListen(row, text, className, before) {
    if (!text || !row) return;
    listenSeen.push({ text: text, row: row });
    loadRecordings().then(function (set) {
      if (!set[listenHash(text)]) return;
      var btn = listenButton(text, className);
      if (before && before.parentNode === row) row.insertBefore(btn, before);
      else row.appendChild(btn);
    });
  }
  // Stop narration when the page is hidden or navigated away.
  window.addEventListener("pagehide", stopListening);

  /* ---------- Print one part of the page ---------- */
  // A flag on <body> picks the part out in the print styles; on screen it does nothing.
  // A phone draws the sheet late, and can say it's done while the print window is still
  // open, so there the flag stays until the reader touches the page again or leaves it.
  var printed = null;
  function printOnly(flag) {
    var back = ["pointerdown", "keydown", "click", "pagehide"];
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) back.push("afterprint");
    function done() {
      document.body.classList.remove(flag);
      back.forEach(function (type) { window.removeEventListener(type, done, true); });
      printed = null;
    }
    if (printed) printed();   // one part at a time
    printed = done;
    document.body.classList.add(flag);
    back.forEach(function (type) { window.addEventListener(type, done, true); });
    window.print();
  }

  /* ---------- Print a pocket card ---------- */
  // The scoped @media print rule shows only .pocket-card. Normal Ctrl+P is left untouched.
  // Print mode hides every direct child of <body> except the card (display:none,
  // so the page behind it cannot add blank pages), which means the card has to
  // live at the top level; move it there if a page nests it in a section.
  function printCard() {
    var card = document.querySelector(".pocket-card");
    if (card && card.parentNode !== document.body) document.body.appendChild(card);
    printOnly("printing-pocket");
  }

  /* ---------- Ask-AI link builder ---------- */
  // Builds a /tools/ask-the-research#q=... link. When a profile exists and
  // `personalize` is true, prepends a coarse age phrase (never name/birthdate).
  // The question can hold a child's age and what the parent marked, and the tools
  // promise that stays on the device. A browser never sends what follows the #,
  // so it only reaches the box on the next page, until the parent sends it.
  function askUrl(question, opts) {
    opts = opts || {};
    var q = question || "";
    if (opts.personalize !== false) {
      // An age the parent typed into the tool wins over the saved profile.
      var child = profile.getActive();
      var phrase = opts.months != null ? agePhrase(opts.months) : (child ? profile.agePhrase(child) : "");
      if (phrase) q = "For my " + phrase + ": " + q;
    }
    return "/tools/ask-the-research#q=" + encodeURIComponent(q);
  }

  /* ---------- Decoder enhancer ---------- */
  // One toggle for every chooser on the tool pages:
  //   <div class="decoder"> or any wrap marked [data-decoder] ...
  //     <button data-pattern|data-scenario|data-stage="x" aria-pressed="true|false">
  //     <article data-output="x" [hidden] [data-ai-question="..."]>
  // Each output also gets a Save / Listen / Ask row. A #answer=x hash (the
  // shelf's "Open tool" link) opens that answer on arrival.
  var BTN_SEL = ".decoder-btn, [data-pattern], [data-scenario], [data-stage]";
  var OUT_SEL = ".decoder-output, [data-output]";
  function btnKey(b) { return b.dataset.pattern || b.dataset.scenario || b.dataset.stage; }

  function hashAnswer() {
    var m = /(?:^#|&)answer=([^&]+)/.exec(window.location.hash || "");
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (_) { return m[1]; }
  }
  function headerOffset() {
    var header = document.querySelector(".site-header");
    return (header ? header.getBoundingClientRect().height : 0) + 12;
  }
  function scrollToOutput(output, instant) {
    var top = output.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - headerOffset();
    var behavior = (instant || prefersReducedMotion()) ? "auto" : "smooth";
    try { window.scrollTo({ top: Math.max(0, top), behavior: behavior }); }
    catch (_) { window.scrollTo(0, Math.max(0, top)); }
  }
  // On a phone the answer sits below the list of choices, so a tap can change
  // it off-screen. If most of the new answer is out of view, bring its top in.
  function revealOutput(output) {
    var narrow = true;
    try { narrow = window.matchMedia("(max-width: 920px)").matches; } catch (_) {}
    if (!narrow) return;
    var r = output.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var visible = Math.min(vh, r.bottom) - Math.max(headerOffset() - 12, r.top);
    if (visible >= Math.min(r.height, vh * 0.5)) return;
    scrollToOutput(output, false);
  }

  function initDecoders(root) {
    var scope = root || document;
    var wanted = hashAnswer();

    // 1) Toggle wiring for every chooser (.decoder and [data-decoder] wraps).
    var decoders = scope.querySelectorAll(".decoder, [data-decoder]");
    [].forEach.call(decoders, function (dec) {
      if (dec.dataset.gmsDecoder === "on") return;
      dec.dataset.gmsDecoder = "on";
      var buttons = dec.querySelectorAll(BTN_SEL);
      var outputs = dec.querySelectorAll(OUT_SEL);
      // Screen readers hear which answer is now showing; sighted users see it.
      var status = el("p", { class: "gms-sr-only", "aria-live": "polite" });
      dec.appendChild(status);
      function outputFor(key) {
        return [].filter.call(outputs, function (o) { return o.dataset.output === key; })[0] || null;
      }
      function activate(key, how) {
        var target = outputFor(key);
        if (!target) return;
        [].forEach.call(buttons, function (b) {
          var on = (btnKey(b) === key);
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        [].forEach.call(outputs, function (o) { o.hidden = (o !== target); });
        var heading = target.querySelector("h3, h4");
        if (how === "click") {
          status.textContent = heading ? "Showing: " + heading.textContent.trim() : "";
          revealOutput(target);
        } else if (how === "link") {
          // Arrived from a saved-answer link: show it and move focus to it.
          scrollToOutput(target, true);
          if (heading) {
            heading.setAttribute("tabindex", "-1");
            try { heading.focus({ preventScroll: true }); } catch (_) { heading.focus(); }
          }
        }
      }
      [].forEach.call(buttons, function (b) {
        b.addEventListener("click", function () { activate(btnKey(b), "click"); });
      });
      // Every answer ships visible in the HTML (so nothing is lost without
      // JS); collapse to the pressed one here.
      var pressed = [].filter.call(buttons, function (b) {
        return b.getAttribute("aria-pressed") === "true";
      })[0] || buttons[0];
      if (wanted && outputFor(wanted)) activate(wanted, "link");
      else if (pressed) activate(btnKey(pressed), "init");
      // A saved-answer link followed from the same page changes only the hash.
      window.addEventListener("hashchange", function () {
        var w = hashAnswer();
        if (w && outputFor(w)) activate(w, "link");
      });
    });

    // 2) Save / Listen / Ask: injected into every output article on the page.
    var outputs = scope.querySelectorAll(".decoder-output, .pattern-output, .scenario-output, [data-output]");
    [].forEach.call(outputs, function (o) {
      enhanceOutput(o, o.closest("[data-decoder], .decoder, .pattern-wrap, .scenario-wrap"));
    });
  }

  // What the shelf keeps. The words to say come from a .g-say line, a closing
  // p.small, or repair's .script-line; the body is the answer's paragraphs
  // without the sub-label (.tag) or the script, each ended as a sentence so
  // nothing runs together on the shelf card.
  var TRY_LABEL = /^\s*(?:Try|Say|Move|Ask)(?: saying| internally)?:\s*/i;
  function readOutputContent(output) {
    var heading = output.querySelector("h3, h4, .decoder-output__title");
    var paras = output.querySelectorAll("p:not(.small):not(.tag):not(.g-say):not(.gms-sr-only)");
    var tryEl = output.querySelector(".g-say__line, .small, .script-line");
    var body = [].map.call(paras, function (p) {
      if (p.closest(".gms-actions, .script-line")) return "";
      var t = p.textContent.replace(/\s+/g, " ").trim();
      return !t ? "" : (/[.?!:;"”]$/.test(t) ? t : t + ".");
    }).filter(Boolean).join(" ");
    return {
      title: heading ? heading.textContent.trim() : "",
      body: body,
      tryLine: tryEl ? tryEl.textContent.replace(/\s+/g, " ").replace(TRY_LABEL, "").trim() : "",
      listenText: readAloudText(output)
    };
  }

  // What Listen reads: every visible block of the answer in page order, each
  // ending as a sentence, so a label like "0-2 months" does not run into the
  // next line. Stage and pattern facts read as "Label: text". A "Try:" line
  // reads as "Try saying:"; other closing lines read as written.
  function readAloudText(output) {
    function sentence(t) {
      t = String(t || "").replace(/\s+/g, " ").trim();
      if (!t) return "";
      return /[.?!:;"”]$/.test(t) ? t : t + ".";
    }
    var parts = [];
    [].forEach.call(output.children, function (node) {
      if (node.hidden || node.getAttribute("aria-hidden") === "true" || node.classList.contains("gms-actions")) return;
      var facts = node.querySelectorAll(".stage-fact, .pattern-fact");
      if (facts.length) {
        [].forEach.call(facts, function (f) {
          var label = f.querySelector("strong");
          var text = f.querySelector("span");
          parts.push((label ? (label.dataset.say || label.textContent.trim()) + ": " : "") + sentence(text ? text.textContent : f.textContent));
        });
        return;
      }
      parts.push(sentence(node.textContent.replace(/^\s*Try:\s*/i, "Try saying: ")));
    });
    return parts.filter(Boolean).join(" ");
  }

  function toolMeta() {
    var h1 = document.querySelector("h1");
    var slug = location.pathname.replace(/^.*\/tools\//, "").replace(/\.html$/, "").replace(/\/$/, "") || "tools";
    return {
      slug: slug,
      title: (h1 ? h1.textContent.trim() : document.title.split(/\s[|—]\s/)[0].trim()),
      path: location.pathname.replace(/\.html$/, ""),
      url: location.pathname.replace(/\.html$/, "") + location.hash
    };
  }

  // Adds the Save / Listen / Ask action row to a decoder output (once).
  function enhanceOutput(output, dec) {
    if (output.dataset.gmsActions === "on") return;
    output.dataset.gmsActions = "on";
    var meta = toolMeta();
    var content = readOutputContent(output);
    var outKey = output.dataset.output || uid("o");
    var key = meta.slug + ":" + outKey;
    // Each answer carries its own parent-voice question (data-ai-question);
    // the heading is only a last-resort fallback.
    var aiQuestion = output.dataset.aiQuestion || (dec && dec.dataset.aiQuestion) ||
      (content.title ? "Tell me more about this: " + content.title.replace(/[.?!]+$/, "") : ("Tell me more about " + meta.title.toLowerCase()));
    var wrap = output.closest("[data-decoder], .decoder, .pattern-wrap, .scenario-wrap, .stage-wrap");
    output.appendChild(buildActionRow({
      key: key, meta: meta, content: content, aiQuestion: aiQuestion, listenText: content.listenText,
      personalize: !(dec && dec.dataset.aiPersonalize === "false"),
      toolUrl: output.dataset.output ? meta.path + "#answer=" + encodeURIComponent(outKey) : meta.path,
      choices: wrap ? wrap.querySelector(".decoder-buttons, .pattern-buttons, .scenario-buttons, .stage-buttons") : null
    }));
  }

  function buildActionRow(cfg) {
    var row = el("div", { class: "gms-actions", role: "group", "aria-label": "Save, listen, or ask about this" });

    // Save
    var saved = shelf.has(cfg.key);
    var saveBtn = el("button", {
      type: "button", class: "gms-action gms-action--save" + (saved ? " is-saved" : ""),
      "aria-pressed": saved ? "true" : "false"
    }, [saved ? savedLabel() : "Save this"]);
    saveBtn.addEventListener("click", function () {
      if (shelf.has(cfg.key)) {
        shelf.removeByKey(cfg.key);
      } else {
        shelf.add({
          key: cfg.key, toolSlug: cfg.meta.slug, toolTitle: cfg.meta.title, toolUrl: cfg.toolUrl || cfg.meta.path,
          title: cfg.content.title, body: cfg.content.body, tryLine: cfg.content.tryLine
        });
      }
    });
    // Once saved, point to where saved answers live (the tools hub shelf).
    var viewLink = el("a", { class: "gms-action gms-action--view", href: "/tools/#saved" }, ["View saved"]);
    viewLink.hidden = !saved || !persistent;
    var syncSave = function () {
      var on = shelf.has(cfg.key);
      saveBtn.classList.toggle("is-saved", on);
      saveBtn.setAttribute("aria-pressed", on ? "true" : "false");
      saveBtn.textContent = on ? savedLabel() : "Save this";
      // Without storage the shelf page would be empty, so don't point to it.
      viewLink.hidden = !on || !persistent;
    };
    shelf.onChange(syncSave);
    row.appendChild(saveBtn);
    row.appendChild(viewLink);

    // Ask AI
    var askOpts = { personalize: cfg.personalize !== false };
    var askLink = el("a", { class: "gms-action gms-action--ask", href: askUrl(cfg.aiQuestion, askOpts) }, ["Ask about this"]);
    askLink.addEventListener("click", function () { askLink.href = askUrl(cfg.aiQuestion, askOpts); });
    row.appendChild(askLink);

    // Listen sits between Save and Ask once its recording is confirmed.
    mountListen(row, cfg.listenText, "gms-action gms-action--listen", askLink);

    // On a phone the choices sit above the answer and scroll away after a tap;
    // this goes back to them, onto the chosen one. CSS shows it only where the
    // chooser is one column (tools.css).
    if (cfg.choices) {
      var backBtn = el("button", { type: "button", class: "gms-action gms-action--choices" }, ["Other choices"]);
      backBtn.addEventListener("click", function () {
        var chosen = cfg.choices.querySelector('[aria-pressed="true"]') || cfg.choices.querySelector("button");
        scrollToOutput(cfg.choices, false);
        if (chosen) { try { chosen.focus({ preventScroll: true }); } catch (_) { chosen.focus(); } }
      });
      row.appendChild(backBtn);
    }

    return row;
  }

  /* ---------- Public API ---------- */
  window.GMS = {
    profile: profile,
    shelf: shelf,
    mountListen: mountListen,
    stopListening: stopListening,
    listenHash: listenHash,
    _listenSeen: listenSeen,
    printCard: printCard,
    printOnly: printOnly,
    askUrl: askUrl,
    persistent: persistent,
    savedLabel: savedLabel,
    todayISO: todayISO,
    agePhrase: agePhrase,
    monthsToBand: monthsToBand,
    bandByString: bandByString,
    initDecoders: initDecoders,
    el: el,
    ready: ready,
    _ui: {} // UI mounts attach here (see gms-tools-ui section below)
  };

  /* =========================================================================
     UI MOUNTS — profile chip/editor, shelf view, age-aware reordering.
     Kept in the same file to avoid extra requests on this no-build site.
     ========================================================================= */

  function fmtChildLabel(child) {
    var name = child.name || "Your child";
    var band = profile.ageBand(child);
    if (band) return name + ", " + band.label;
    var months = profile.ageInMonths(child);
    if (months != null && months > 36) {
      var years = Math.floor(months / 12);
      return name + ", " + years + (years === 1 ? " year" : " years");
    }
    return name;
  }

  /* ----- Profile chip + inline editor ----- */
  function mountProfile(host) {
    if (!host || host.dataset.gmsMounted === "on") return;
    host.dataset.gmsMounted = "on";

    // Every change re-renders the card, which would drop keyboard focus onto
    // <body>. Controls carry a stable data-gms-focus key so focus can return.
    function focusKey(node) {
      return (node && node.getAttribute && host.contains(node)) ? node.getAttribute("data-gms-focus") : null;
    }
    function focusOn(key) {
      if (!key) return false;
      var t = host.querySelector('[data-gms-focus="' + key + '"]');
      if (t) { t.focus(); return true; }
      return false;
    }

    function render() {
      var keep = focusKey(document.activeElement);
      host.innerHTML = "";
      var children = profile.getAll();
      var active = profile.getActive();

      var card = el("div", { class: "gms-profile" });
      var head = el("div", { class: "gms-profile__head" }, [
        el("span", { class: "gms-profile__label", text: "Your child" })
      ]);
      card.appendChild(head);

      if (children.length) {
        var chips = el("div", { class: "gms-profile__chips", role: "group", "aria-label": "Choose the active child" });
        children.forEach(function (c) {
          var isActive = active && c.id === active.id;
          var chip = el("button", {
            type: "button",
            class: "gms-chip" + (isActive ? " is-active" : ""),
            "aria-pressed": isActive ? "true" : "false",
            "data-gms-focus": "chip:" + c.id,
            text: fmtChildLabel(c)
          });
          chip.addEventListener("click", function () { profile.setActive(c.id); focusOn("chip:" + c.id); });
          chips.appendChild(chip);
        });
        card.appendChild(chips);

        var editBtn = el("button", { type: "button", class: "gms-link", "data-gms-focus": "edit", text: "Edit" });
        editBtn.addEventListener("click", function () { openEditor(card, profile.getActive(), editBtn); });
        var addBtn = el("button", { type: "button", class: "gms-link", "data-gms-focus": "add", text: "Add another" });
        addBtn.addEventListener("click", function () { openEditor(card, null, addBtn); });
        var removeBtn = el("button", { type: "button", class: "gms-link gms-link--muted", "data-gms-focus": "remove", text: "Remove" });
        removeBtn.addEventListener("click", function () {
          var current = profile.getActive();
          if (!current) return;
          if (!window.confirm("Remove " + (current.name || "this child") + " from this browser?")) return;
          profile.remove(current.id);
          if (!focusOn("chip:" + ((profile.getActive() || {}).id))) focusOn("add");
        });
        card.appendChild(el("div", { class: "gms-profile__actions" }, [editBtn, addBtn, removeBtn]));
        // A stage does not age by itself; once it has probably been outgrown,
        // ask rather than keep guessing (the Ask links stop sending it too).
        if (active && bandStale(active)) {
          var ab = bandByString(active.band);
          var upd = el("button", { type: "button", class: "gms-link", "data-gms-focus": "stale", text: "Update" });
          upd.addEventListener("click", function () { openEditor(card, profile.getActive(), upd); });
          card.appendChild(el("p", { class: "gms-profile__stale" }, [
            "Is " + (active.name || "your child") + " still " + (ab ? ab.label : "at this stage") + "? ", upd
          ]));
        }
      } else {
        // A page can word the empty-state intro for itself (data-gms-lede on the host).
        card.appendChild(el("p", { class: "gms-profile__lede",
          text: host.getAttribute("data-gms-lede") || "Add your child to see the tools that fit their stage first. Optional." }));
        var addFirst = el("button", { type: "button", class: "hb-btn hb-btn--quiet gms-profile__add", "data-gms-focus": "add", text: "Add your child" });
        addFirst.addEventListener("click", function () { openEditor(card, null, addFirst); });
        card.appendChild(addFirst);
      }

      card.appendChild(el("p", { class: "gms-profile__privacy",
        text: persistent ? "Saved only in this browser, with no account. We see the age only if you send a question that includes it."
          : "Your browser isn’t letting this page save, so this lasts only until you leave the page. We see the age only if you send a question that includes it." }));
      host.appendChild(card);
      focusOn(keep);
    }

    function openEditor(card, child, opener) {
      var existing = card.querySelector(".gms-editor");
      if (existing) { existing.remove(); if (opener) opener.focus(); return; }
      // While the editor is open its own button is the card's one primary
      // action, so the "Add your child" trigger steps aside until it closes.
      var trigger = card.querySelector(".gms-profile__add");
      if (trigger) trigger.hidden = true;
      function closeEditor() {
        form.remove();
        if (trigger) trigger.hidden = false;
        if (opener) opener.focus();
      }

      var nameId = uid("name"), dateId = uid("date"), hintId = uid("hint"), errId = uid("err");
      var form = el("form", { class: "gms-editor", novalidate: "novalidate", "aria-label": child ? "Edit your child" : "Add your child" });
      var chosenBand = child && child.band ? child.band : null;

      form.appendChild(el("div", { class: "gms-field" }, [
        el("label", { for: nameId, text: "First name (optional)" }),
        el("input", { id: nameId, type: "text", autocomplete: "off", maxlength: "40",
          value: child ? (child.name || "") : "", placeholder: "e.g. Nora" })
      ]));

      var dateInput = el("input", { id: dateId, type: "date", value: child ? (child.birthdate || "") : "", min: earliestISO(), max: todayISO(), "aria-describedby": hintId });
      var dateError = el("p", { class: "gms-field__error", id: errId, role: "alert", hidden: "hidden" });
      form.appendChild(el("div", { class: "gms-field" }, [
        el("label", { for: dateId, text: "Birthday" }),
        dateInput,
        el("span", { class: "gms-field__hint", id: hintId, text: "Used only to work out your child’s stage. Stays on this device." }),
        dateError
      ]));
      function clearDateError() {
        dateError.hidden = true; dateError.textContent = "";
        dateInput.removeAttribute("aria-invalid");
        dateInput.setAttribute("aria-describedby", hintId);
      }
      dateInput.addEventListener("input", clearDateError);

      function showDateError(msg) {
        dateError.textContent = msg;
        dateError.hidden = false;
        dateInput.setAttribute("aria-invalid", "true");
        dateInput.setAttribute("aria-describedby", hintId + " " + errId);
        dateInput.focus();
      }

      var orRow = el("div", { class: "gms-editor__or" }, [
        el("span", { text: "Prefer not to give a date? Pick a stage:" })
      ]);
      var bandWrap = el("div", { class: "gms-bands", role: "group", "aria-label": "Choose an age stage" });
      PROFILE_BANDS.forEach(function (b) {
        var btn = el("button", { type: "button", class: "gms-band" + (chosenBand === b.band ? " is-active" : ""),
          "aria-pressed": chosenBand === b.band ? "true" : "false", text: b.label });
        btn.addEventListener("click", function () {
          chosenBand = (chosenBand === b.band) ? null : b.band;
          [].forEach.call(bandWrap.children, function (x) {
            var on = x === btn && chosenBand === b.band;
            x.classList.toggle("is-active", on);
            x.setAttribute("aria-pressed", on ? "true" : "false");
          });
          clearDateError();
          if (chosenBand) dateInput.value = ""; // band and date are mutually exclusive
        });
        bandWrap.appendChild(btn);
      });

      var buttons = el("div", { class: "gms-editor__buttons" }, [
        el("button", { type: "submit", class: "hb-btn", text: child ? "Save" : "Add child" }),
        el("button", { type: "button", class: "gms-link gms-link--muted", text: "Cancel", onclick: closeEditor })
      ]);

      form.appendChild(orRow);
      form.appendChild(bandWrap);
      form.appendChild(buttons);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = form.querySelector("#" + nameId).value;
        var birthdate = dateInput.value;
        // The form is novalidate (for the calm inline message below), so the
        // input's max= is not enforced by the browser; check it here.
        if (birthdate && birthdate > todayISO()) {
          showDateError("That date is in the future. Enter your child’s birthday, or pick a stage below.");
          return;
        }
        // A slipped year (0202 for 2024) would otherwise read as an 1824-year-old.
        if (birthdate && birthdate < earliestISO()) {
          showDateError("That birthday is more than 8 years ago. Check the year, or pick a stage below.");
          return;
        }
        if (!birthdate && !chosenBand && !name.trim()) { showDateError("Add a birthday or pick a stage."); return; }
        var id;
        if (child) { profile.update(child.id, { name: name, birthdate: birthdate, band: chosenBand }); id = child.id; }
        else { id = profile.add({ name: name, birthdate: birthdate, band: chosenBand }).id; }
        focusOn("chip:" + id);
        // A page whose content follows from the child can bring it into view (the activity library's daily picks).
        host.dispatchEvent(new CustomEvent("gms:child-saved", { bubbles: true }));
      });
      card.appendChild(form);
      var first = form.querySelector("input");
      if (first) first.focus();
    }

    render();
    profile.onChange(render);
  }

  /* ----- Shelf view ----- */
  // Where "Open tool" should land: the exact saved answer when we know it.
  function shelfHref(it) {
    var key = String(it.key || "");
    var i = key.indexOf(":");
    var slug = i > 0 ? key.slice(0, i) : "";
    var sub = i > 0 ? key.slice(i + 1) : "";
    if (slug === "right-now" && /^[a-z0-9-]+$/i.test(sub)) return "/tools/right-now#" + sub;
    if (slug && sub && slug !== "communication-snapshot" && /^[a-z0-9-]+$/.test(slug) && /^[a-z0-9_-]+$/i.test(sub)) {
      return "/tools/" + slug + "#answer=" + encodeURIComponent(sub);
    }
    return it.toolUrl || "";
  }

  function mountShelf(host) {
    if (!host || host.dataset.gmsMounted === "on") return;
    host.dataset.gmsMounted = "on";

    // A wrapping [data-gms-shelf-section] (the tools hub) only shows once
    // something has been saved; elsewhere the empty-state hint stays visible.
    var section = host.closest("[data-gms-shelf-section]");

    // Optional "Saved for you (N)" shortcuts elsewhere on the page.
    function syncLinks(n) {
      [].forEach.call(document.querySelectorAll("[data-gms-shelf-link]"), function (a) {
        a.hidden = !n;
        var c = a.querySelector("[data-gms-shelf-count]");
        if (c) c.textContent = String(n);
      });
    }

    function render(focusIndex) {
      host.innerHTML = "";
      var items = shelf.list();
      if (section) section.hidden = !items.length;
      syncLinks(items.length);
      if (!items.length) {
        host.appendChild(el("p", { class: "gms-shelf__empty",
          text: "Nothing saved yet. When an answer in a guide or tool fits, tap “Save this” and it will wait for you here." }));
        return;
      }
      var grid = el("div", { class: "gms-shelf__grid" });
      items.forEach(function (it, idx) {
        var href = shelfHref(it);
        var card = el("article", { class: "gms-shelf__card" }, [
          el("p", { class: "gms-shelf__tool", text: it.toolTitle || "Saved" }),
          el("h3", { class: "gms-shelf__title", text: it.title || "" }),
          it.body ? el("p", { class: "gms-shelf__body", text: it.body }) : null,
          (it.seq && it.seq.length) ? el("ol", { class: "gms-shelf__seq" }, it.seq.map(function (line) {
            return el("li", { text: line });
          })) : null,
          it.tryLine ? el("p", { class: "gms-shelf__try", text: "Try: " + it.tryLine }) : null
        ]);
        var removeBtn = el("button", { type: "button", class: "gms-link gms-link--muted", "data-shelf-index": String(idx), text: "Remove" });
        removeBtn.addEventListener("click", function () {
          var n = shelf.list().length;
          shelf.removeById(it.id);
          render(Math.min(idx, n - 2));
          // The last one went and the section hid with it: rather than drop
          // focus to <body>, land on the page heading.
          if (n <= 1 && section && section.hidden) {
            var h = document.querySelector("main h1") || document.querySelector("h1");
            if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
          }
        });
        var foot = el("div", { class: "gms-shelf__foot" }, [
          href ? el("a", { class: "gms-link", href: href, text: "Open it again" }) : null,
          removeBtn
        ]);
        card.appendChild(foot);
        grid.appendChild(card);
      });
      host.appendChild(grid);
      if (typeof focusIndex === "number" && focusIndex >= 0) {
        var t = host.querySelector('[data-shelf-index="' + focusIndex + '"]');
        if (t) t.focus();
      }
    }
    render();
    shelf.onChange(function () { render(); });
  }

  /* ----- Age-aware reordering of tool lists ----- */
  // Cards opt in with data-age-min / data-age-max (months). When an active
  // child's age falls in a card's range, it moves to the front of its grid and
  // gets a subtle "For your child" flag. The DOM order itself changes (not CSS
  // `order`) so keyboard and screen-reader order match what is on screen.
  // No-JS order is the default and is restored when no card matches.
  function reorderToolLists() {
    var active = profile.getActive();
    var months = active ? profile.ageInMonths(active) : null;
    // A stage-only child matches a card whose range overlaps the stage; a stage
    // that has probably been outgrown matches nothing until it is updated.
    var range = null;
    if (active && !active.birthdate && active.band) {
      var ab = bandByString(active.band);
      if (ab && !bandStale(active)) range = { min: ab.min, max: ab.max };
      months = null;
    } else if (months != null) {
      range = { min: months, max: months };
    }
    var lists = document.querySelectorAll("[data-gms-tool-list]");
    [].forEach.call(lists, function (list) {
      var all = [].slice.call(list.children);
      all.forEach(function (card, i) { if (card.dataset.gmsIndex == null) card.dataset.gmsIndex = String(i); });
      var cards = [].slice.call(list.querySelectorAll("[data-age-min]"));
      cards.forEach(function (card) {
        var flag = card.querySelector(".gms-foryou");
        if (flag) flag.remove();
        card.classList.remove("is-foryou");
        card.style.order = "";
      });
      if (range) {
        cards.forEach(function (card) {
          var min = parseInt(card.getAttribute("data-age-min"), 10);
          var max = parseInt(card.getAttribute("data-age-max"), 10);
          if (!isNaN(min) && !isNaN(max) && range.max >= min && range.min <= max) {
            card.classList.add("is-foryou");
            var flag = el("span", { class: "gms-foryou", text: "For your child" });
            // A quiet-ruled row (.row__meta) takes the flag as one more meta line
            // under its name (the Label Below Rule); an older card keeps it
            // before its eyebrow.
            var meta = card.querySelector(".row__meta");
            var eyebrow = card.querySelector(".tool-card__eyebrow");
            if (meta && meta.parentNode) meta.parentNode.insertBefore(flag, meta.nextSibling);
            else if (eyebrow && eyebrow.parentNode) eyebrow.parentNode.insertBefore(flag, eyebrow);
            else card.insertBefore(flag, card.firstChild);
          }
        });
      }
      var byOriginal = all.slice().sort(function (a, b) { return a.dataset.gmsIndex - b.dataset.gmsIndex; });
      var wanted = byOriginal.filter(function (c) { return c.classList.contains("is-foryou"); })
        .concat(byOriginal.filter(function (c) { return !c.classList.contains("is-foryou"); }));
      var same = wanted.every(function (c, i) { return list.children[i] === c; });
      if (!same) wanted.forEach(function (c) { list.appendChild(c); });
    });
  }

  // The closing "go deeper" section on a tool page names one class: the one for
  // the saved child's age, or, with no age (or a stage that has gone stale),
  // the class list. The HTML default is the class list, so nothing is lost
  // without script or storage.
  var NEXT_CLASSES = [
    { max: 11, href: "/classes/birth-to-12-months", name: "the baby class, for birth to 12 months", short: "baby class" },
    { max: 35, href: "/classes/toddlerhood", name: "the toddler class, for ages 1 to 3", short: "toddler class" },
    { max: 71, href: "/classes/preschool", name: "the preschool class, for ages 3 to 5", short: "preschool class" }
  ];
  function mountNextClass(host) {
    var line = host.querySelector("[data-gms-next-line]");
    var btn = host.querySelector("[data-gms-next-btn]");
    if (!line || !btn) return;
    var defaults = { line: line.textContent, text: btn.textContent, href: btn.getAttribute("href") };
    function render() {
      var child = profile.getActive();
      var months = child && !profile.isStale(child) ? profile.ageInMonths(child) : null;
      var phrase = months == null ? "" : profile.agePhrase(child);
      var pick = null;
      if (months != null) for (var i = 0; i < NEXT_CLASSES.length; i++) if (months <= NEXT_CLASSES[i].max) { pick = NEXT_CLASSES[i]; break; }
      if (!pick || !phrase) {
        line.textContent = defaults.line; btn.textContent = defaults.text; btn.setAttribute("href", defaults.href);
        return;
      }
      line.textContent = "For your " + phrase + ", that\u2019s " + pick.name + ". It\u2019s self-paced and built from peer-reviewed research, $49 once, with lifetime access.";
      btn.textContent = "See the " + pick.short;
      btn.setAttribute("href", pick.href);
    }
    render();
    profile.onChange(render);
  }

  window.GMS._ui = { mountProfile: mountProfile, mountShelf: mountShelf, reorderToolLists: reorderToolLists, mountNextClass: mountNextClass };

  /* ---------- Auto-init ---------- */
  ready(function () {
    initDecoders(document);
    [].forEach.call(document.querySelectorAll("[data-print-card]"), function (btn) {
      btn.addEventListener("click", printCard);
    });
    var pHost = document.querySelector("[data-gms-profile]");
    if (pHost) mountProfile(pHost);
    var nHost = document.querySelector("[data-gms-next]");
    if (nHost) mountNextClass(nHost);
    var sHost = document.querySelector("[data-gms-shelf]");
    if (sHost) mountShelf(sHost);
    if (document.querySelector("[data-gms-tool-list]")) {
      reorderToolLists();
      profile.onChange(reorderToolLists);
    }
  });
})();
