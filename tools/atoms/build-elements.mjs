#!/usr/bin/env node
// Laboratorium atomowe · tablica pierwiastków → js/models/atoms/elements-data.js (118 pierwiastków, EN i PL).
// Fakty o pierwiastkach (masa atomowa, grupa, okres, blok, kategoria, konfiguracja elektronowa, stan skupienia, gęstość,
// temperatury topnienia i wrzenia, elektroujemność, miejsce w tablicy) z zestawienia Periodic-Table-JSON
// (github.com/Bowserinator/Periodic-Table-JSON); nazwy polskie — według nazewnictwa IUPAC przyjętego przez PTChem.
//   curl -o /tmp/elements.json https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/PeriodicTableJSON.json
//   node tools/atoms/build-elements.mjs /tmp/elements.json
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PL = ('wodór hel lit beryl bor węgiel azot tlen fluor neon sód magnez glin krzem fosfor siarka chlor argon potas wapń skand tytan wanad '
  + 'chrom mangan żelazo kobalt nikiel miedź cynk gal german arsen selen brom krypton rubid stront itr cyrkon niob molibden technet ruten rod '
  + 'pallad srebro kadm ind cyna antymon tellur jod ksenon cez bar lantan cer prazeodym neodym promet samar europ gadolin terb dysproz holm erb '
  + 'tul iterb lutet hafn tantal wolfram ren osm iryd platyna złoto rtęć tal ołów bizmut polon astat radon frans rad aktyn tor protaktyn uran '
  + 'neptun pluton ameryk kiur berkel kaliforn einstein ferm mendelew nobel lorens rutherford dubn seaborg bohr has meitner darmsztadt roentgen '
  + 'kopernik nihon flerow moskow liwermor tenes oganeson').split(' ');
const CAT = (c) => (/alkali metal/.test(c) && !/earth/.test(c) ? 'alkali' : /alkaline earth/.test(c) ? 'alkaline-earth' : /lanthanide/.test(c) ? 'lanthanide'
  : /actinide/.test(c) ? 'actinide' : /transition metal/.test(c) && !/post/.test(c) ? 'transition' : /post-transition/.test(c) ? 'post-transition'
    : /metalloid/.test(c) ? 'metalloid' : /noble gas/.test(c) ? 'noble' : /nonmetal/.test(c) ? 'nonmetal' : 'unknown');
const HALOGEN = new Set([9, 17, 35, 53, 85, 117]);
const src = JSON.parse(readFileSync(process.argv[2] || '/tmp/elements.json', 'utf8')).elements.filter((e) => e.number <= 118);
if (src.length !== 118) throw new Error('expected 118 elements, got ' + src.length);
const r = (v, d) => (v == null || !Number.isFinite(+v) ? null : +(+v).toFixed(d));
const rows = src.map((e) => [e.number, e.symbol, e.name, PL[e.number - 1], r(e.atomic_mass, 4), e.group, e.period, e.block, HALOGEN.has(e.number) ? 'halogen' : CAT(e.category),
  /predicted/.test(e.category) || e.number > 103 ? 1 : 0, e.electron_configuration_semantic.replace(/^\*/, ''), (e.phase || '').toLowerCase(), r(e.density, 4), r(e.melt, 2), r(e.boil, 2),
  r(e.electronegativity_pauling, 2), e.xpos, e.ypos, e.shells]);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'js', 'models', 'atoms', 'elements-data.js');
writeFileSync(OUT, `// Wygenerowane: node tools/atoms/build-elements.mjs (źródło i licencja w nagłówku skryptu). Nie edytować ręcznie.
// [Z, symbol, nazwa EN, nazwa PL, masa atomowa (u; dla pierwiastków bez trwałych izotopów — liczba masowa najtrwalszego),
//  grupa, okres, blok, kategoria, przewidywane (1 — właściwości z obliczeń), konfiguracja, stan (20 °C), gęstość (g/cm³; gazy g/l),
//  topnienie K, wrzenie K, elektroujemność Paulinga, kolumna i wiersz tablicy (lantanowce i aktynowce w wierszach 9 i 10),
//  elektrony na powłokach]
export const ROWS = [\n${rows.map((x) => '  ' + JSON.stringify(x)).join(',\n')},\n];\n`);
console.log('118 elements →', OUT);
