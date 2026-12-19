// Laboratorium mowy (labs/sound-speech.html) — dwa tryby (js/labs/sound-speech/mode.js ustawia body.dataset.mode):
//   „Mowa (SpeechKit)” — speechkit.js: prawdziwa polska mowa z reguł fonetyki, spektrogram, wymowa, WAV (SpeechApi);
//   „Głosy postaci” — voices.js: VoiceKit (mowa przeglądarki, głos syntetyczny, szept, efekty, zasób „voice”; VoiceApi).
// W obu oknach Usta (mouth.js): głowa LifeKit, usta ze skryptu „ruch ust” (js/scripts/lipsync.js) z planu wypowiedzi.
import { mouth } from './mouth.js';
import { mixerWindow } from '../shared/mixer-window.js';

mixerWindow(document.getElementById('mixerBox'));   // okno Mikser — w obu trybach
mouth.start(document.getElementById('mouthBox'));
if (document.body.dataset.mode === 'voices') await import('./voices.js');
else await import('./speechkit.js');
