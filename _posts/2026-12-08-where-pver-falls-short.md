---
layout: post
title: "Where PVer Falls Short, and How Perceptrons Team Up"
description: "Why a single perceptron can't solve every 3×3 pattern—from the center-pixel puzzle to geometric cuts in 2-D, 3-D, and 9-D, and how two-layer perceptrons team up."
tags: ai
---

> **DRAFT.** All numbers below come from runs of the project code on 2026-12-08 (zero start, threshold 0, examples in the listed order, all 512 images labeled by the rule *"is the middle column fully black?"*; two-layer counts verified over all 512 images). TODO markers show figures that still need to be made.

In the [last post](/perceptrons-for-3x3-pictures/), `PVer` learned to tell the vertical line **A** apart from the horizontal line **B** and the diagonal **C**. It made zero errors on its three examples, and it still said *Yes* to a single dot.

This post asks why, and what we can do about it. We'll look at what one perceptron can learn from a handful of examples, picture its decision as a flat cut in geometry, and see how perceptrons wired one after another can answer questions that no single cut can.

---

## 1. The Puzzle: Why Did Learning Switch Off the Center Pixel?

Here's the template we built by hand next to the one `PVer` learned:

```
built by hand            learned by PVer
(threshold 2.5)          (threshold 0)

 0  1  0                  0  1  0
 0  1  0                 −1  0 −1
 0  1  0                  0  1  0
```

Learning didn't copy our mask. It kept `+1` at top and bottom, added `−1` on the left and right, and set the center to `0`, even though the center is part of the vertical line.

- **Mechanically:** Step 1 (**A**, too cautious) pushed the center up (`0 → +1`). Step 2 (**B**, too eager) pulled it right back down (`+1 → 0`). After that, **A**'s top and bottom weights already gave `s = 2 > 0`, so **A** no longer needed the center.
- **Intuitively:** The center square is black in **A**, **B**, *and* **C**. Think of a game of *Guess Who?* where every suspect wears glasses: asking *"Are they wearing glasses?"* tells you nothing. A `+1` on the center helps **B** and **C** just as much as **A**, so the tug-of-war canceled it out and kept only pixels that tell **A** apart from the others.

The rule behind this: **a pixel only gets a weight if some examples differ in it.** The perceptron doesn't learn what a vertical line *is*. It learns what separates its *Yes* examples from its *No* examples.

### Give the center a reason to matter

So let's add an example that differs from **A** *only* in the center: the middle column with a hole (target *No*). Two more *No* examples go with it: a single dot at top-middle and the top row, which both fooled `PVer` last time.

| Training examples | Epochs | Learned template | Correct on all 512 images |
|---|---|---|---|
| **A**, **B**, **C** | 2 (errors `2 → 0`) | `0 1 0 / −1 0 −1 / 0 1 0` | 75 % |
| + hole, dot, top row (6 examples) | 4 (errors `3 → 3 → 2 → 0`) | `−1 0 0 / −1 1 −1 / 0 0 −1` | 86 % |

Now the center ends at `+1`, because the hole example forces it: **A** and the hole differ in exactly that one pixel.

TODO figure: the two templates side by side, with the 6 training images.

---

## 2. Three Shortcomings of a Single Perceptron

### a) It only learns the differences between its examples

That's the center-pixel lesson. Whatever the examples never contrast stays undecided, and `PVer` answers those images more or less by accident.

### b) It stops at the first error-free pass, even on a knife's edge

In the first post, **C** finished with `s = 0`. With `threshold = 0`, that's exactly on the boundary: `0 > 0` is false, so the answer is *No*, but only just. The perceptron rule only reacts to errors. As soon as nothing is wrong it stops, with no safety margin.

### c) A fixed threshold of 0 makes some questions impossible

We kept `threshold = 0` so that only the weights change. That has a cost. Take the question *"Is the middle column fully black?"* and look at three images that each have only **two** of the three middle pixels black:

```
top + center      center + bottom      top + bottom
 . # .             . . .                . # .
 . # .             . # .                . . .
 . . .             . # .                . # .
```

All three must be *No*, so each pair of middle weights must add up to `≤ 0`:

```
w_top + w_center    ≤ 0
w_center + w_bottom ≤ 0
w_top + w_bottom    ≤ 0
───────────────────────────── add all three
2 · (w_top + w_center + w_bottom) ≤ 0
```

But **A** (all three black) must be *Yes*, which needs `w_top + w_center + w_bottom > 0`. Both can't be true. **No weights at all** answer this question with the threshold stuck at `0`. Our hand-built detector solved it only because we moved the threshold to `2.5`.

This also explains a surprise. With 10 training examples, `PVer` still reaches zero training errors after 25 epochs, but its template `−3 −2 4 / −4 4 −2 / 6 2 −3` gets only **51 %** of the 512 images right, worse than with 3 examples. The 10 examples can be separated, but the full question can't. More examples don't help a machine that can't express the answer.

---

## 3. A Picture for "Yes" and "No": Cutting Space in Two

The score `s = w · x` hides a simple geometric picture. Shrink the eye to just **2 pixels** (`x₁` and `x₂`). There are only 4 possible images, and each is a corner of a square:

```
x₂
 1   (0,1) ○───────● (1,1)
           │       │
           │       │
 0   (0,0) ○───────○ (1,0)
           0       1    x₁
```

A perceptron with `w = [1, 1]` and `threshold = 1.5` says *Yes* only for `(1, 1)`—"both pixels black" (an **AND**). The boundary `x₁ + x₂ = 1.5` is a straight **line** across the square: *Yes* on one side, *No* on the other. Lower the threshold to `0.5` and the same line slides toward the origin: now *Yes* means "at least one pixel black" (an **OR**).

```
AND (x₁ + x₂ > 1.5)            OR (x₁ + x₂ > 0.5)
x₂                              x₂
 1   (0,1) ○───/───● (1,1)       1   (0,1) ●───────● (1,1)
           │  /    │                       │       │
           │ /     │                      /│       │
 0   (0,0) ○───────○ (1,0)       0   (0,0) ○───/───● (1,0)
           0       1    x₁                 0       1    x₁
```

[![2-pixel geometry: AND line, OR line, and a line pinned at (0, 0) by threshold = 0](/static/images/perceptrons/07_2d_square_cuts.png)](/static/images/perceptrons/07_2d_square_cuts.png)

This picture shows what the two parts of a perceptron do geometrically:

- **The weights `w` tilt the cut.** As an arrow starting from the origin, `w` points straight into the *Yes* side, perpendicular to the boundary line. Changing the weights rotates the line.
- **The threshold slides the cut.** Changing the threshold moves the line parallel to itself without rotating it. If we freeze `threshold = 0`, the line is **pinned to `(0, 0)`** (the all-white image): it can spin around `(0, 0)` like a clock hand, but it can never slide off it.

### From a square to a cube (our middle column!)

Now add a third pixel—literally the three squares of our middle column: `top`, `center`, `bottom`. With 3 pixels there are `2³ = 8` images, sitting on the 8 corners of a **cube**, and the perceptron's boundary is a flat **plane**:

- Image **A** (`(1, 1, 1)`) sits at the far corner of the cube.
- The three two-pixel *No* images from Section 2c—`(1, 1, 0)`, `(0, 1, 1)`, and `(1, 0, 1)`—are its three direct neighbors.
- Our hand-built detector (`w = [1, 1, 1]`, `threshold = 2.5`) is a flat plane that cleanly **slices just that one corner `(1, 1, 1)` off the cube**.
- With `threshold = 0`, the plane is pinned to the opposite corner `(0, 0, 0)`. Try to tilt a flat sheet of cardboard through `(0, 0, 0)` so that `(1, 1, 1)` is on one side and all three of its neighbors are on the other: it can't be done. That's the 3-D picture behind the algebra in Section 2c.

[![3-pixel cube of the middle column: threshold 2.5 cleanly slices off A (1,1,1), whereas a plane pinned at (0,0,0) cannot](/static/images/perceptrons/08_3d_cube_middle_col.png)](/static/images/perceptrons/08_3d_cube_middle_col.png)

The same geometry scales to our full 3×3 eye:

| Pixels | Images | They sit on the corners of | The perceptron's boundary is |
|---|---|---|---|
| 2 | 4 | a square | a line |
| 3 | 8 | a cube | a flat plane |
| 9 | 512 | a 9-dimensional cube | a flat "plane" in 9-D, a **hyperplane** |

Every perceptron does one thing: it **cuts the space of all images in two with a single flat cut**. All images on one side get *Yes*, all on the other side get *No*.

Viewed this way, all three shortcomings from Section 2 get a shape:

- **Each example is a constraint** saying *"I must be on the Yes side"* or *"I must be on the No side"*. Few examples leave many valid cuts, and learning stops at the first one it hits (shortcoming **a**).
- **An example with `s = threshold` lies right on the cut.** That's **C** in the first post (shortcoming **b**).
- **A fixed threshold of 0 pins the cut to `(0, 0, …, 0)`.** Learning can tilt the cut, never slide it (shortcoming **c**). That's why real perceptrons learn the threshold too, as a **bias**.

---

## 4. Teaming Up: Perceptrons That Listen to Perceptrons

Freeing the threshold lets a single flat cut slide anywhere we want. Surely that's enough for simple 3×3 line questions?

Not quite. Ask a slightly broader question:

> *"Is there a vertical line in **any** column?"* (left, middle, or right)

### Why no single flat cut can answer "any vertical line"

Let's use the same trick as in Section 2c—this time **allowing any threshold we like**. Look at six 3×3 images: the three vertical columns (all *Yes*) and the three horizontal rows (all *No*).

```
Yes (s > threshold)                     No (s ≤ threshold)
left       middle     right             top        middle     bottom
 # . .      . # .      . . #             # # #      . . .      . . .
 # . .      . # .      . . #             . . .      # # #      . . .
 # . .      . # .      . . #             . . .      . . .      # # #
```

If one perceptron could answer *"any vertical line"*, all three columns would score strictly above `threshold`, and all three rows would score at or below `threshold`:

```
s(left)   + s(middle) + s(right)  >  3 · threshold
s(top)    + s(middle) + s(bottom) ≤  3 · threshold
```

Now look at which pixels are black in each sum. The three columns cover every single square of the 3×3 grid exactly once. The three rows *also* cover every single square of the 3×3 grid exactly once! So both left-hand sides are the **exact same sum**:

```
w₀ + w₁ + w₂ + w₃ + w₄ + w₅ + w₆ + w₇ + w₈
```

The same number cannot be both `> 3 · threshold` and `≤ 3 · threshold`. **No single perceptron—with any weights and any threshold—can answer *"Is there a vertical line in any column?"*** On the 9-D cube, the *Yes* corners and the *No* corners are tangled in a way that no single flat cut can separate.

### Chaining perceptrons in two layers

One perceptron gives one yes/no answer. But a yes/no answer is itself just a number, `1` or `0`, and that number can be the **input** to another perceptron.

Instead of asking one perceptron to do everything at once, we wire **four** perceptrons in two stages—a **two-layer network**:

**Layer 1: three column detectors.** Each one is our hand-built template from the first post, shifted to its own column, with `threshold = 2.5`:

```
PVerLeft          PVerMid           PVerRight
 1 0 0             0 1 0             0 0 1
 1 0 0             0 1 0             0 0 1
 1 0 0             0 1 0             0 0 1
```

Remember the matrix preview from the [last post](/perceptrons-for-3x3-pictures/)? Stacking these three templates as the rows of a `3×9` weight matrix `W` scores all three columns at once (`W · x`), and comparing each score to `2.5` produces three yes/no outputs: `[y_L, y_M, y_R]`.

**Layer 2: one combiner perceptron (`PAnyVer`).** It doesn't see pixels at all. It only has **3 wires**—one from `PVerLeft`, one from `PVerMid`, one from `PVerRight`—with weights `[1, 1, 1]` and `threshold = 0.5`. That's just an **OR** perceptron: it says *Yes* if at least one column detector fired.

Let's trace our six test images from the proof—plus a few extras—through both layers:

| Image | `PVerLeft` (`y_L`) | `PVerMid` (`y_M`) | `PVerRight` (`y_R`) | Layer 2: `s` | Any vertical line? |
|---|:---:|:---:|:---:|:---:|:---:|
| left column | 1 | 0 | 0 | 1 | Yes ✓ |
| middle column (**A**) | 0 | 1 | 0 | 1 | Yes ✓ |
| right column | 0 | 0 | 1 | 1 | Yes ✓ |
| top row | 0 | 0 | 0 | 0 | No ✓ |
| middle row (**B**) | 0 | 0 | 0 | 0 | No ✓ |
| bottom row | 0 | 0 | 0 | 0 | No ✓ |
| middle column + stray dot | 0 | 1 | 0 | 1 | Yes ✓ |
| left + right columns | 1 | 0 | 1 | 2 | Yes ✓ |
| diagonal (**C**) | 0 | 0 | 0 | 0 | No ✓ |

Over all **512** possible 3×3 images, 169 contain at least one full column and 343 do not. This four-perceptron network gets **512 / 512 (100 %)** right.

TODO figure: wiring diagram with 9 pixels → Layer 1 (`PVerLeft`, `PVerMid`, `PVerRight`, `threshold = 2.5`) → Layer 2 (`PAnyVer`, weights `[1, 1, 1]`, `threshold = 0.5`) → output.

### In code

```python
import numpy as np

# Layer 1: three column detectors stacked as rows of a 3×9 matrix
W1 = np.array([
    [1,0,0, 1,0,0, 1,0,0],   # PVerLeft
    [0,1,0, 0,1,0, 0,1,0],   # PVerMid
    [0,0,1, 0,0,1, 0,0,1],   # PVerRight
])

# Layer 2: OR perceptron reading the three Layer-1 answers
w2 = np.array([1, 1, 1])

def any_vertical_line(x):
    h = (W1 @ x > 2.5).astype(int)   # Layer 1 → [y_L, y_M, y_R]
    return int(w2 @ h > 0.5)         # Layer 2 → 1 (Yes) or 0 (No)
```

Twelve lines of NumPy, built from the exact same dot-product-and-threshold building block we used in Post 1.

### What just happened geometrically?

Each perceptron can still only make **one flat cut**. So how did four flat cuts solve a problem that one flat cut couldn't?

Watch what Layer 1 does to the geometry:

1. In the original **9-D pixel space**, the 169 *Yes* images and 343 *No* images cannot be separated by any single flat hyperplane.
2. Layer 1 maps every 9-pixel image to three yes/no numbers `(y_L, y_M, y_R)`—a corner of a **brand-new 3-D cube**:
   - Every single one of the **343 *No* images** (all three rows, the diagonal, single dots, holes) lands on the exact same corner: **`(0, 0, 0)`**.
   - Every single one of the **169 *Yes* images** lands on one of the **other 7 corners** (for instance, left column on `(1, 0, 0)`, left + right columns on `(1, 0, 1)`, all-black on `(1, 1, 1)`).
3. Now Layer 2's job is easy: it only needs **one flat plane** (`y_L + y_M + y_R = 0.5`) to slice `(0, 0, 0)` cleanly away from the other 7 corners!

[![How two layers work geometrically: Layer 1 maps all 512 images onto a 3D feature cube (y_L, y_M, y_R), where Layer 2 slices (0,0,0) away with one flat plane](/static/images/perceptrons/09_two_layer_cube.png)](/static/images/perceptrons/09_two_layer_cube.png)

Chaining perceptrons doesn't bend the cut. **Layer 1 reshapes the space first—summarizing pixels into features—so that Layer 2 can finish the job with a single flat cut.**

### Same first layer, new questions

Once Layer 1 is in place, Layer 2 becomes a surprisingly flexible combiner. Without touching a single pixel wire in Layer 1, just sliding Layer 2's threshold changes the question:

- `threshold = 0.5`: *"At least one vertical line?"*
- `threshold = 1.5`: *"At least two vertical lines?"*
- `threshold = 2.5`: *"All three columns black?"* (the all-black image)

And the same recipe scales to other shapes: put `PVer`, `PHori`, and `PDiag` detectors in Layer 1, wire them into a Layer-2 OR perceptron, and the network answers *"Is there any straight line in the picture?"*

---

## What's Next?

- **Learning the threshold as a bias**, so a single perceptron's cut can slide as well as tilt.
- **Representable vs. learnable on all 512 images:** given a task, does a single flat cut exist at all—and when it does, does the perceptron learning rule always find it?
- **The big catch with two layers:** we wired `PVerLeft`, `PVerMid`, `PVerRight`, and `PAnyVer` by hand. Can a two-layer network *learn* its own Layer-1 detectors from examples, when the teacher only tells us whether the final answer was right or wrong?
