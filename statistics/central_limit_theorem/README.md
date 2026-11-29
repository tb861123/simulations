# Central Limit Theorem

Draw any population by hand, then watch sample means pile into a bell curve. Mean, median, maximum and SD; live confidence intervals show what 95% means.

## How to run

Open `central-limit-theorem.html` in Chrome or Edge. Nothing to install; works offline.

## What is in it

- **Controls**: the live model, with sliders and direct manipulation on the picture.
- **Investigate**: one-click investigations, each with a question first and "what to look for" after.
- **📊 Batch run**: many runs without drawing, plotted against theory with mean, SD and standard error; CSV export.
- **Revise**: key ideas with spec tags and exam-style questions with answers.
- **The model**: the rules, equations, assumptions and simplifications.

There is a Standard / Advanced switch:

- **AS (8MA0):** Pearson Edexcel AS Mathematics (8MA0) Statistics 1: populations and samples, and why bigger random samples give more reliable estimates (also GCSE Statistics).
- **A level (9MA0) and beyond:** the sample mean of a normal population, X̄ ~ N(μ, σ²/n) (9MA0 Statistics 5.3). The Central Limit Theorem for any population (Further Statistics 1) and confidence intervals (Further Statistics 2) are marked as beyond 9MA0. The confidence-interval investigation and batch experiment appear at this level.

Try this first: Sculpt the strangest population you can and try to break the theorem.

## The model

Random sampling from a 40-bar population you can redraw. Assumptions and simplifications are listed inside the
simulation under **The model**.

## Source

This is a ★ enhanced simulation built with the shared kit. Edit
`tools/kit/src/central_limit_theorem.js`, then run `node build.js` inside `tools/kit/`. Do not
edit the HTML by hand. It replaced an earlier version (see the git history).
`worksheets.html` holds a printable sheet for every investigation and batch
experiment, with teacher notes; regenerate it with `node worksheets.js central_limit_theorem` in `tools/kit/`.
