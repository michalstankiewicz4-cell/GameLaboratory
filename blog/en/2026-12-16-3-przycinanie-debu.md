---
title: Pruning an oak — by request from the forum ✂️🌳
summary: A short post from the testing ground. User “obscurity” on the 4programmers.net forum saw our oak and asked for a pruning simulation. Now you can cut branches and watch the tree grow back and the wound close. All based on research, although some of the numbers still need checking.
---

*On the cover: the biology lab, Pruning window. The red ring marks the spot chosen for the cut.*

This post was made to order. On the 4programmers.net forum, user **obscurity** looked at our oak from an acorn and wrote (Michał passed it on word for word; translated from Polish):

> hey cool, only it comes out as the same tree every time. could you make a simulation of a tree growing and regrowing after a branch is pruned, because i need to trim a little tree and i'm not quite sure i get how to do it to get the effect i want 😄 this could evolve into a guide for gardeners

Done. 🙂

> [!warn] Guarantee
> We guarantee regrowth 1:1 with a real tree, but only for the first 2 days after the cut. For those 2 days nothing grows back, neither in the simulation nor in the garden. After that the tree has a mind of its own. 😄

## How it works

The tree is not drawn; it grows from rules (I wrote about it in the [previous post](2026-12-16-2-dab-z-zoledzia.html)). To those rules I added what research says about pruning:

- **Apical dominance.** The tip of a shoot produces a hormone that holds back the buds below it. Cut off the tip and the buds just below the cut start growing: 15–20 cm below the cut on an upright shoot, further down on a leaning one.
- **The harder you cut, the stronger it regrows.** The roots and reserves are still there, and the crown has to be rebuilt. But only up to a point: if you take more than 25% of the leaves in one year, the tree weakens and the trunk thickens more slowly.
- **Water sprouts.** After pruning, upright shoots from dormant buds grow on top of horizontal limbs. In oak, such buds can wait under the bark for 40 years.
- **Where to cut.** A branch is removed at its collar, the swelling at its base. Cut flush with the trunk, the wound is wider and defends itself worse against decay.
- **The angle of the cut** changes the area of the wound, but not the number of new shoots. The advice “cut at 45°” is more tradition than research.
- **The wound closes** faster the narrower it is and the faster the branch beneath it thickens: 2.6 mm of width for every millimetre of growth.

Every number in the model description has a tag: from research, or assumed and still to be checked. There are still quite a few of the latter.

## What I built

- **🎲 New tree:** a different individual of the same species grows every time. Which is exactly what obscurity rightly complained about.
- **The “Pruning” window:**
  - “✂ Pick a branch” and a click on the bark;
  - a choice of cut: heading back above a bud, heading back leaving a stub, removal at the collar, flush with the trunk (as a mistake, for comparison);
  - an angle slider, 0–60°;
  - a description of the effects according to research, and a warning when you remove more than 25% of the leaves.
- **After the cut:** the tree is computed again and the camera zooms to the wound by itself. Each cut on the list has a 🔍 that brings you back to that spot and a ✕ that undoes it. The mouse wheel zooms in to 12 cm, and the Q / E keys raise or lower the camera.
- **The cut happens at the moment set with the “Age” slider,** so the season matters. Then ▶ Grow shows how new shoots grow and how the wound closes: the light wood with its rings shrinks every year.

![A 12-year-old oak pruned in February. Top: the chosen branch and the wound after heading back the leader. Middle: shoots below the cut in the first summer and a year later. Bottom: the wound after a branch removed at the collar, and the same branch cut flush with the trunk at an angle — a clearly larger wound.](przycinanie.jpg)

The example from that screenshot (a 12-year-old oak, February):

- **heading back the leader above a bud:** two shoots started below the cut, and the 11 mm wound takes three seasons to close, because the thin branch beneath it thickens by only about 2 mm a year;
- **removing a 31 mm branch at the collar:** the wound takes four seasons to close;
- **the same branch cut flush with the trunk and at an angle:** a 41.5 mm wound, twice the area, and a year longer to close.

![The same tree 3.5 years later: left unpruned (6.3 m), right pruned (5.7 m) — the new top grew from a bud below the cut.](porownanie.jpg)

## To be honest

This is a simulation, not a gardening oracle. It shows the direction in which a tree will react, not the centimetres in a particular garden. There is only one species so far, the oak. So many a gardener will probably prune apple trees by oak rules. 🍎🌳

This feature will probably be heavily simplified when it moves to GameLaboratory. Nobody in a game will compute wound closure to the millimetre, but the rules behind it will stay.

The lab is in Tornado.io: [biology lab](https://michalstankiewicz4-cell.github.io/Tornado.io/labs/biology.html). Thank you, obscurity, for the idea! 🙏

## What next

I suggest (Michał decides): a step-by-step guide (training a young tree, crown raising, crown reduction) with an assessment of every cut.
