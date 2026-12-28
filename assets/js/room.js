/* The painted room on the pages by age (scripts/build-explore.mjs).
   Pick something in the picture, or by name under it, and read about that one. Without this
   script the four are simply there, one after another. */
(function () {
  "use strict";
  var room = document.querySelector("[data-room]");
  if (!room) return;
  function all(sel) { return Array.prototype.slice.call(room.querySelectorAll(sel)); }
  var cards = all("[data-card]");
  function pick(i) {
    cards.forEach(function (c) { c.hidden = c.getAttribute("data-card") !== i; });
    all("[data-thing]").forEach(function (b) {
      var on = b.getAttribute("data-thing") === i;
      if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("is-on", on);
    });
  }
  all("[data-thing]").forEach(function (b) {
    b.addEventListener("click", function () { pick(b.getAttribute("data-thing")); });
  });
  all(".ex-pins, .ex-things").forEach(function (g) { g.hidden = false; });
  room.classList.add("has-picks");
  pick("0");
})();
