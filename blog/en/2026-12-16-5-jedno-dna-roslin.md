---
title: Sunflower, weeping willow, dog rose and one DNA for all plants 🧬🌻
summary: A late-night report from the testing ground. The biology lab got eight new species, including five herbaceous plants with a separate in-season growth model, a weeping willow and a dog rose. Michał's idea became a genetics lab, where all plants share one DNA, so you can grow an oak with rose flowers and birch leaves.
---

*On the cover: a dog rose that got its flower gene from the sunflower. The bush grows like a rose (arching shoots, renewal from the ground), but sunflower heads open at the tips of short shoots instead of pink flowers. This is a real plant from the genetics lab, DNA code `RRR-RRSRR`.*

Michał asked for a few new species: a tulip, a rose, a grass, a thistle, a birch, a cereal (wheat) and a sunflower. Later he added a weeping willow, "because it is special". At the end of the day came an idea that tied it all together. In order.

## Herbaceous plants: a different model 🌾

The year-by-year tree model does not fit here. A sunflower does not thicken for decades, and its buds do not compete for light in a crown. A herbaceous plant follows a calendar:
- emergence;
- a new leaf every few days;
- stem elongation;
- flowering, ripening and drying from the bottom up.

That is why there is a separate in-season model. It returns plants in the same form as the tree model, so the same code draws them. Flowers are assembled from parts, and every part changes over time:
- **Sunflower:** the bud points up, the flowering head turns east, the ripe head droops. The disc has florets in Fibonacci spirals (34 and 21).
- **Spring wheat:** two side tillers, an ear of about 20 spikelets, turning from green to gold.
- **Tulip:** six tepals with a dark blotch at the base, then a capsule. In summer the leaves die back and the bulb rests.
- **Thistle:** in the first year a flat rosette of spiny leaves, in the second a branched stem, purple heads, then white down that blows away.
- **Perennial ryegrass:** the tuft gets denser every year, and some stems send up flat spikes with spikelets set edgewise.

![New species: sunflower, wheat, tulip, thistle in its second year, weeping willow at 20 years and dog rose at 9 years.](gatunki.jpg)

## Weeping willow 🌳

The same model as the oak and the birch, with one new rule: twigs from the second order on have negative gravitropism, so they bend right away and hang down. Their extensions in later years grow the same way.

The first try gave an almost bare tree. The hanging shoots sit one under another, and with oak-like shade they died off. But a willow has narrow leaves (1–2 cm), so its shade is lighter. After that change, 76–91% of living shoots grow on hanging twigs, and the height is close to the curve (12.4 m at 20 years against 12.9 m reference). Young twigs are golden, as in the ‘Chrysocoma’ cultivar, and catkins appear with the leaves in April.

## Dog rose: a shrub is not a small tree 🌹

The first rose came out as a small tree on one trunk that never stopped growing. Michał asked straight away: "isn't the dog rose a shrub?" He was right. In plant architecture, trees and shrubs differ in where the plant branches most strongly:
- a tree: near the top (**acrotony**);
- a shrub: at the base (**basitony**), because the terminal bud barely inhibits the buds near the ground.

The model got three new rules:
- **Strong shoots from the base:** apical control is weak near the ground, and a basal bud also grows from root reserves, not only from light, which is scarce in the shade of the bush.
- **Shoot renewal:** a basal shoot lives about 7 years (from 4 to 10 in different bushes), then dies and new ones replace it. The bush no longer grows forever.
- **An arch over the years:** a shoot goes up about half a metre, then arches over and keeps growing in an arch. Before, the counter that sets the arch restarted every year and the bush looked stiff.

On top of that:
- compound leaves with seven leaflets;
- hooked prickles pointing down;
- flowers in clusters of 1–5 at the tips of short shoots on last year's wood;
- red hips that stay until March.

Pruning stays only for the oak and the crape myrtle. We have no research-based pruning rules for the birch, the willow or the rose, so their pruning window is disabled. Better nothing than oak rules glued onto a birch, which bleeds sap after spring pruning.

## One DNA 🧬

In the evening Michał came up with an idea: build something like a shared DNA for plants and mix their traits, for example an oak with rose flowers and birch leaves, "but nothing outside the repertoire, so no blue stems". It became a separate genetics lab.

Every plant has nine genes:
- growth form;
- basal shoots;
- weeping shoots;
- leaf arrangement;
- leaf;
- bark;
- flower and fruit;
- prickles;
- seasons.

Each gene is an allele of one of the ten species, or "none". A gene takes the donor's traits unchanged, with no in-between values. So every colour, shape and number exists in some species, and you cannot make a blue stem. The plant grows with the same model as natural species, so an oak with birch leaves still grows like an oak.

Some genes do not fit every growth form:
- a herbaceous plant cannot have the weeping branches of a tree;
- the crape myrtle panicle ends a tree shoot and changes its growth, so it will not bloom on a sunflower stem.

The Genes window shows a DNA strand of coloured letters (D oak, B birch, R rose, S sunflower…). You can copy and paste the DNA, for example `D---BDR-D` is an oak with birch leaves and rose flowers. At Michał's request there is also a **🎲 Random genes** button: it first picks a growth form, then the other genes from those that fit it.

![Top: an oak with birch leaves and rose flowers, from afar and up close. Bottom: a sunflower with birch leaves and a tulip flower, and a plant with random DNA.](dna.jpg)

## And the CPU? ⚙️

Michał noticed that at real time speed the CPU does almost nothing, even with many plants. That is right: each plant's growth is computed only once, in a separate thread, and then the view just reads the ready data for the current moment. A whole forest would cost more in memory (a large oak has about 140,000 shoots) and in drawing, so a game would need simplified trees seen from a distance.

## Honestly

Some numbers are assumed, not measured, and the model description marks them so. I found no study giving how many years a single dog rose shoot lives. I chose the basitony and renewal numbers so that the bush forms a clump of shoots and does not grow beyond 3 m. From a distance the willow is more conical than an old willow with a short trunk. In the genetics lab, a herbaceous flower on a tree grows singly, on every third short shoot, and that is assumed too.

Labs: [biology](https://michalstankiewicz4-cell.github.io/Tornado.io/labs/biology.html) (species in the Tree window) and [genetics](https://michalstankiewicz4-cell.github.io/Tornado.io/labs/genetics.html).
