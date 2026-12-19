/* Laboratorium mowy — tryb strony (klasyczny skrypt przed ui/shell/windows.js): „speechkit” — mowa SpeechKit (pierwszy,
   domyślny; decyzja 2 planu docs/guides/poligon.md) albo „voices” — głosy postaci VoiceKit. Z adresu (?mode=…), potem
   z ostatniego wyboru (gameLab.speech.mode). Okna i elementy innego trybu (data-mode) znikają, zanim powstaną panele;
   przyciski trybu na pasku (.speechMode [data-mode]) przechodzą na ?mode=… */
(function () {
  "use strict";
  var MODES = ["speechkit", "voices"], KEY = "gameLab.speech.mode", m = null;
  try { m = new URLSearchParams(location.search).get("mode"); } catch (e) { m = null; }
  if (MODES.indexOf(m) < 0) { try { m = localStorage.getItem(KEY); } catch (e) { m = null; } }
  if (MODES.indexOf(m) < 0) m = MODES[0];
  try { localStorage.setItem(KEY, m); } catch (e) { /* prywatny tryb */ }
  document.body.dataset.mode = m;
  document.querySelectorAll("[data-mode]").forEach(function (e) {
    if (e === document.body) return;
    if (e.matches(".speechMode [data-mode]")) {
      var on = e.dataset.mode === m; e.classList.toggle("on", on); if (on) e.setAttribute("aria-current", "page");
      e.addEventListener("click", function () { if (!on) location.search = "?mode=" + e.dataset.mode; });
      return;
    }
    if (e.dataset.mode !== m) e.remove();
  });
})();
