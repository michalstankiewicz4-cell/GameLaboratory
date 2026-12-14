// Blog GameLaboratory — strona (spis i wpis): język strony (wersja angielska, gdy jest), pasek przeczytania, spis treści
// podświetlający bieżący rozdział, filtr tagów w spisie, szkice widoczne z ?drafts=1. Strony generuje
// tools/blog/build.mjs (opis: docs/tools/blog.md).
(function () {
  "use strict";
  const body = document.body, M = window.LabMenu;
  const en = !!(M && M.LANG && M.LANG !== "pl");
  // wpis ma wersję angielską, gdy jest jego blok data-l="en"; bez niej zostaje polski z dopiskiem
  const hasEn = !!document.querySelector('.postV[data-l="en"]') || body.classList.contains("blogIndex");
  if (en) { body.classList.add("blogEn"); document.documentElement.lang = hasEn ? "en" : "pl"; if (!hasEn) body.classList.add("noEn"); }
  if (/[?&]drafts=1\b/.test(location.search)) body.classList.add("showDrafts");

  // filtr tagów (spis)
  const chips = document.querySelectorAll(".tagFilter .tag");
  chips.forEach((b) => b.addEventListener("click", () => {
    chips.forEach((x) => x.classList.toggle("on", x === b));
    const t = b.dataset.tag;
    document.querySelectorAll(".pCard").forEach((c) => c.classList.toggle("off", !!t && !(c.dataset.tags || "").split("|").includes(t)));
  }));

  // pasek przeczytania i spis treści (wpis)
  const bar = document.querySelector(".readBar i");
  if (!bar) return;
  const version = () => document.querySelector(en && hasEn ? '.postV[data-l="en"]' : '.postV[data-l="pl"]');
  const prose = () => { const v = version(); return v && v.querySelector(".prose"); };
  let raf = 0;
  const update = () => {
    raf = 0;
    const p = prose(); if (!p) return;
    const r = p.getBoundingClientRect(), h = innerHeight, done = Math.min(1, Math.max(0, (h * 0.5 - r.top) / Math.max(1, r.height - h * 0.4)));
    bar.style.setProperty("--read", done.toFixed(4));
    const v = version(), links = v ? v.querySelectorAll(".toc a") : [];
    let on = null;
    links.forEach((a) => { const t = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (t && t.getBoundingClientRect().top < h * 0.3) on = a; });
    links.forEach((a) => a.classList.toggle("on", a === on));
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); ask();
})();
