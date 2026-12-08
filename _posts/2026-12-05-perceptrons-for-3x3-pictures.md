---
layout: post
title: "Perceptrons for 3×3 Pictures"
description: "How Frank Rosenblatt's 1958 perceptron works, built by hand and trained on 3×3 images—and what its mistakes reveal about machine learning."
tags: ai
---

Look at these three simple 3×3 pictures—**A**, **B**, and **C**:

[![Three 3×3 images A, B, and C](/static/images/perceptrons/01_three_images.png)](/static/images/perceptrons/01_three_images.png)

If someone asks you, *"Is this a vertical line?"*, the answer is simple: **Yes** for **A**, **No** for **B**, **No** for **C**.

If you are asked to build a machine that gives the same answers, it gets a bit more complicated. However, since we are used to machines giving us answers (including much more complicated questions), it is worth looking closer at the models and ideas behind them.

One of the earliest ideas behind these machines is the perceptron. What is it, and how does it work?

## Calculating vs. Recognizing (1943–1958)

Turing's model and early computers were designed around **calculation**: feed in numbers, follow a fixed step-by-step recipe, and print a result. That works when someone can write the recipe down, but writing rules to recognize images was more complicated.

In 1943, neurophysiologist Warren McCulloch and logician Walter Pitts proposed a radically simplified neuron ([McCulloch & Pitts, 1943](https://doi.org/10.1007/BF02478259); [free scan](https://jontallen.ece.illinois.edu/uploads/498-NS.S21/McCulloch-Pitts-1943-neural-networks-ocr.pdf)). Their neuron is either on or off. It fires when enough inputs are on at once, and a single "stop" input can block it. But someone had to set every connection by hand. The network couldn't learn.

A few years later they turned to how we recognize visual forms (Pitts & McCulloch, 1947), and in 1957–1958 psychologist **Frank Rosenblatt** turned the idea into a machine that could *learn* to classify images from examples, without being told the rule.

Rosenblatt then built his idea as real hardware, the **Mark I Perceptron**. Its "eye" was a 20×20 grid of 400 light sensors. Wires connected the eye to rows of knobs, and each knob set how strongly one signal counted. When the machine guessed wrong, small electric motors turned the knobs.

Let's shrink that eye to a **3×3 grid**: 9 squares, `1` for black, `0` for white. That allows only 2⁹ = 512 different pictures, which is small enough to work through by hand. We'll start by detecting the vertical line in image **A**.

---

## 1. Building a Perceptron by Hand

Look back at the images **A**, **B**, and **C** and ask yourself: when you checked whether an image was the middle vertical line, which squares did your eyes inspect?

You checked the three squares down the middle column.

This detector can be built like this: Wire all 9 pixels into a single summing node `Σ`:
- Give the three middle-column wires a strength of `+1` (drawn as thick blue lines).
- Leave the other six wires at `0` (thin dashed grey lines—dead wires).
- Whenever we hold up an image, the masked pixels (`1`) add to the sum; white pixels (`0`) send nothing.

Inside `Σ`, everything arriving on the 9 wires adds up to one number per image: the **score `s`**. The six grey wires always contribute `0`, so only the three blue wires matter. We list them top to bottom:
- **A** (middle column) lights up all three blue wires: `s = 1 + 1 + 1 = 3`
- **B** (middle row) only touches the center: `s = 0 + 1 + 0 = 1`
- **C** (diagonal) also only touches the center: `s = 0 + 1 + 0 = 1`

How many hits should `Σ` require before the machine says *Yes* to the "is it vertical?" question? One hit isn't enough, because **B** and **C** both get `1`. All three middle squares must be black, so we set our cutoff anywhere between `1` and `3`—say, `2.5`:

[![Hand-built middle-vertical-line detector with middle column weights at +1 and threshold 2.5](/static/images/perceptrons/02_hand_built.png)](/static/images/perceptrons/02_hand_built.png)

So this is already a **perceptron**. Every technical term maps directly to a part we just used:

- **Weights (`w`):** the 9 wire strengths. Arranged as a 3×3 grid (`0 1 0 / 0 1 0 / 0 1 0`), the weights form a 3×3 **template** (mask) laid over the image.
- **Sum / score (`s`):** the total signal arriving at `Σ` across all 9 wires—the single internal state that drives the decision.
- **Threshold:** the cutoff (`2.5`) above which the machine says *Yes* (`s > threshold`).
- **Answer (`y`):** the machine's output (`1` for Yes, `0` for No).

Let's name our vertical-line machine **`PVer`** for Vertical Perceptron. Because we can write down a 3×3 template and threshold that answer the question on **A**, **B**, and **C**, we know this task is **representable**—a single neuron can express it.

Now comes our next question: what if nobody draws the template for `PVer`?


## 2. Can `PVer` Learn Its Own Template?

Let's erase our hand-crafted template and set all 9 wires to `0`, keeping `threshold = 0` (so `PVer` says *Yes* only when `s > 0`).

Right now, `PVer` is blind: every black pixel hits a `0` wire, so **A**, **B**, and **C** all produce `s = 0`, and `PVer` answers *No* (`y = 0`) to everything.

To let `PVer` learn from its mistakes, we need a **teacher**:
- **Target `t`:** the answer the teacher expects (`t = 1` for **A**, `t = 0` for **B** and **C**). An image paired with its target `t` is called an **example**.
- **Error `e = t − y`:** subtract the machine's answer `y` from the teacher's target `t`. Both are `0` or `1`, so there are only four combinations and three possible errors:

| Target `t` | Answer `y` | Error `e = t − y` | Meaning |
|:---:|:---:|:---:|---|
| 1 | 1 | 1 − 1 = 0 | correct |
| 0 | 0 | 0 − 0 = 0 | correct |
| 1 | 0 | 1 − 0 = **+1** | **too cautious** (a miss): said *No*, should have said *Yes* |
| 0 | 1 | 0 − 1 = **−1** | **too eager** (a false alarm): said *Yes*, should have said *No* |

We subtract in this order (`t − y`, not `y − t`) so that the sign of `e` tells us which way to turn the knobs: `+1` means the score `s` was too low and must go up, `−1` means it was too high and must come down. Note that `e` only tells the direction. It doesn't say *how far* `s` was from the threshold.

Here is `PVer` before any learning step, judged against the teacher:

[![Starting from zero: PVer before learning](/static/images/perceptrons/03_blank_start.png)](/static/images/perceptrons/03_blank_start.png)

Our goal is to adjust the 9 weights so the error `e` drops to `0` on every example.

How should `PVer` turn its knobs when it gets an example wrong? The learning rule is simple: blame the pixels that were on. White pixels sent nothing into `Σ`, so they had no part in the mistake, and their wires stay untouched. Every black pixel gets its wire nudged by `e`: up after a miss, down after a false alarm, not at all when the guess was right. In one line: `w ← w + e · x`.

> **Note for ML & math readers:** In a textbook perceptron, the threshold—usually written with a flipped sign as a learnable **bias** (`b = −threshold`)—is updated alongside the weights, scaled by a **learning rate** η. Here we fix `threshold = 0` (`bias = 0`) and set η = 1 so every weight stays a small integer, and we can watch how weight updates alone change the 3×3 template while the cutoff stays fixed.

### From grid to vector

To do math with an image, we read the 3×3 grid row by row and write it as one list of 9 numbers. That list is a **vector**:

```
 0 1 0
 0 1 0    →   x_A = [0, 1, 0,  0, 1, 0,  0, 1, 0]
 0 1 0
```

`PVer`'s nine knobs are a vector too, the **weight vector** `w`, with one entry per square:

```
w = [w₀, w₁, w₂, w₃, w₄, w₅, w₆, w₇, w₈]
```

The grid is just a nice way to draw it. For the math, `w` and `x` are two lists of 9 numbers.

### The score is a dot product

`Σ` multiplies each knob by its pixel and adds everything up. That operation is called the **dot product**:

```
s = w · x = w₀x₀ + w₁x₁ + … + w₈x₈
```

Two vectors go in, one number comes out. Take our hand-built detector, line it up with each image, multiply position by position, then add up the row:

```
                top      middle   bottom
w           = [0 1 0,   0 1 0,   0 1 0]

x_A         = [0 1 0,   0 1 0,   0 1 0]   (vertical line)
w × x_A     = [0 1 0,   0 1 0,   0 1 0]   → s = 1 + 1 + 1 = 3

x_B         = [0 0 0,   1 1 1,   0 0 0]   (horizontal line)
w × x_B     = [0 0 0,   0 1 0,   0 0 0]   → s = 1

x_C         = [1 0 0,   0 1 0,   0 0 1]   (diagonal)
w × x_C     = [0 0 0,   0 1 0,   0 0 0]   → s = 1
```

A position only counts when the template has a `1` **and** the pixel is black. So the dot product counts how much the image overlaps the template: **A** fills all three template squares, while **B** and **C** each only share the center.

For learning we use `threshold = 0` (see above): `PVer` answers *Yes* (`y = 1`) if `s > 0`, and *No* (`y = 0`) otherwise. (Our hand-built detector needed `2.5`; with a threshold of `0` it would also say *Yes* to **B** and **C**.)

### Learning: add the image to the weights

After each guess, `PVer` compares its answer `y` with the target `t` and computes the error:

```
e = t − y      (+1 = too cautious, −1 = too eager, 0 = correct)
```

Many textbooks and code examples write the target as `y` and the machine's answer as `ŷ` ("y-hat"), so the same formula appears as `e = y − ŷ`.

`e` is a single number. The update uses it for all nine knobs at once:

```
w ← w + e · x
```

In words: **scale the image by `e`, then add it to the weights.** White pixels are `0`, so their knobs don't move. Black pixels are `1`, so their knobs move by `e`. This is "blame the pixels that were on", written as vector addition.

Here's Step 2 of the training below, the false alarm on **B**. After Step 1 the weights happen to equal our hand-built template, so **B** scores `s = 1 > 0`. That gives `y = 1`, but the target is `t = 0`, so `e = 0 − 1 = −1`:

```
w        = [ 0, 1, 0,   0, 1, 0,   0, 1, 0]
e · x_B  = [ 0, 0, 0,  −1,−1,−1,   0, 0, 0]
─────────────────────────────────────────────
w (new)  = [ 0, 1, 0,  −1, 0,−1,   0, 1, 0]
```

Folded back into a grid, that's the new template:

```
 0  1  0
−1  0 −1
 0  1  0
```

A miss (`e = +1`) **adds** the image to `w` and pulls the template toward it. A false alarm (`e = −1`) **subtracts** the image and pushes the template away.

### In code

```python
import numpy as np

x_A = np.array([0,1,0, 0,1,0, 0,1,0])   # vertical line   (t = 1)
x_B = np.array([0,0,0, 1,1,1, 0,0,0])   # horizontal line (t = 0)
x_C = np.array([1,0,0, 0,1,0, 0,0,1])   # diagonal        (t = 0)
examples = [(x_A, 1), (x_B, 0), (x_C, 0)]

w = np.zeros(9, dtype=int)              # nine knobs, all at 0

for epoch in range(2):
    for x, t in examples:
        s = w @ x                       # dot product → one number
        y = 1 if s > 0 else 0           # answer: yes / no
        e = t - y                       # +1, −1 or 0
        w = w + e * x                   # add (or subtract) the image

print(w)   # [ 0  1  0 -1  0 -1  0  1  0]
```

### Preview: from vectors to matrices

One perceptron is one weight vector. If we want three detectors, for vertical, horizontal and diagonal, we stack their weight vectors as the rows of a **weight matrix** `W` (3×9). A single matrix–vector product then computes all three scores at once:

```
s = W x      → 3 scores, one per detector
```

And if we also stack the images as rows of a matrix `X` (3×9), one product scores every image with every detector:

```
S = X Wᵀ

             vertical  horizontal  diagonal
image A         3          1           1
image B         1          3           1
image C         1          1           3
```

Every entry is a dot product, one image against one detector. That's all a layer of a neural network does.

---

## 3. Watching `PVer` Learn, Cycle by Cycle (Epochs)

Because **A**, **B**, and **C** share pixels—all three pass through the center square—changing wires to fix **A** also changes the score `s` that **B** and **C** will get. Showing each picture once isn't enough. We have to cycle through the whole list (**A → B → C**) in repeated passes called **epochs** (calling the starting state before learning `epoch 0`) until an entire pass finishes with zero errors.

We can read the training run from left to right in four columns:
1. **① Present:** the image the teacher holds up right now.
2. **② Compute (old weights):** the score `s`, answer `y`, and error `e` before any weight changes.
3. **③ Learn:** the 3×3 template before and after the update (yellow frames mark the weights that changed in this step).
4. **④ Effect (new weights):** how the updated template would now score **A**, **B**, and **C**.

### Epoch 1: Two Mistakes, Two Repairs

[![PVer training timeline for Epoch 1](/static/images/perceptrons/04_pver_epoch1.png)](/static/images/perceptrons/04_pver_epoch1.png)

Let's follow the three steps of Epoch 1:
- **Step 1 (Image A):** Starting from all zeros, **A** gets score `s = 0`, so `y = 0`. The target is `t = 1`, so `e = 1 − 0 = +1`: too cautious. `PVer` adds `+1` to **A**'s three middle-column squares. Look at column ④ right after Step 1: **A** now passes (`s = 3 ✓`), but fixing **A** just broke both **B** (`s = 1 ✗`) and **C** (`s = 1 ✗`), because turning up the center square pushed their scores above `0`.
- **Step 2 (Image B):** With those new weights, **B** gets score `s = 0 + 1 + 0 = 1 > 0`, so `y = 1`. The target is `t = 0`, so `e = 0 − 1 = −1`: too eager. `PVer` subtracts `1` across **B**'s middle row: middle-left and middle-right drop to `−1` (red), and the shared center square drops back to `0` (`1 → 0`). In column ④ we now have `A ✓ (s = 2)`, `B ✓ (s = −2)`, and `C ✓ (s = 0)`.
- **Step 3 (Image C):** Because Step 2 already returned the center weight to `0`, **C**'s diagonal gets `s = 0 + 0 + 0 = 0`, so `y = 0`. The target is `t = 0`, so `e = 0 − 0 = 0`: correct, `no change`.

Steps 1, 2, and 3 walked through all three error cases (`+1`, `−1`, `0`) in one pass. Still, because weights changed mid-epoch *after* **A** was checked, `PVer` has to run one more cycle to verify that Step 2 didn't undo Step 1.

### Epoch 2: The Zero-Error Confirmation Pass

[![PVer training timeline for Epoch 2](/static/images/perceptrons/05_pver_epoch2.png)](/static/images/perceptrons/05_pver_epoch2.png)

In Epoch 2, **A** (`s = 2 > 0`), **B** (`s = −2 ≤ 0`), and **C** (`s = 0 ≤ 0`) all finish with `e = 0` and `no change`. Six steps in total, two updates, `Errors per epoch: 2 → 0`—training stops.

Two things are worth noticing in those six steps:

- **Fixing one example can break another.** In Step 1, repairing **A** broke **B** and **C** (`✓ → ✗`). In Step 2, repairing **B** also fixed **C** before **C** even got its turn. Only a full zero-error epoch shows that one set of weights works for all examples at once.
- **`Errors per epoch: 2 → 0` is a baby loss curve.** Counting mistakes per pass is a small version of the training error curves people watch when training larger neural networks.

---

## 4. What Did `PVer` Actually Learn?

`PVer` made zero errors on **A**, **B**, and **C**. Does that mean it really recognizes *"Is this the middle vertical line?"* across all 512 possible 3×3 pictures?

Let's test the learned template (`0 1 0 / -1 0 -1 / 0 1 0`, `threshold = 0`) on six 3×3 images that `PVer` never saw during training:

[![Testing the learned PVer template on six unseen 3×3 images](/static/images/perceptrons/06_what_it_learned.png)](/static/images/perceptrons/06_what_it_learned.png)

Let's check the verdicts against our question (*"Is this the middle vertical line?"*):
- **Middle column with the center missing (`s = 2 → Yes ✗`):** Because the center weight is `0`, `PVer` cannot tell whether the center pixel is black or white. Even with a hole in the middle, the line still scores `s = 1 + 1 = 2 > 0` and gets a wrong *Yes*. (Why would learning switch off a pixel that belongs to the line? That puzzle opens the next post.)
- **Single dot at top-middle (`s = 1 → Yes ✗`) and top horizontal row (`s = 1 → Yes ✗`):** Both touch the `+1` weight at top-middle and miss the `−1` weights on the middle row, so `s = 1 > 0` produces *Yes* even for a single dot or a horizontal line.
- **Left and right vertical columns (`s = −1 → No ✓`) and all 9 pixels black (`s = 0 → No ✓`):** The left and right columns each hit a `−1` weight (`s = −1 ≤ 0`), and on an all-black image the two `+1` and two `−1` weights cancel out (`s = 0 ≤ 0`). Since none of these three is the *middle* vertical line, *No* is the right answer.

A machine only learns what its examples force it to distinguish. Three pictures (**A**, **B**, **C**) were enough to separate **A** from a middle row and a diagonal, and nothing more.

---

## What's Next?

`PVer` passed its exam on **A**, **B**, and **C** and still says *Yes* to a single dot. In the next post we look at why: why the center pixel was switched off, what three examples can and cannot teach, and how more examples narrow down what `PVer` learns. We will also wire several perceptrons together, each answering one small yes/no question, to detect patterns that are more complicated than one line.
