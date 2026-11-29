# Non-Newtonian Fluids

A single, self-contained HTML file covering oobleck (cornflour and water), ketchup, emulsion paint and toothpaste, with water and honey for comparison. It has three views: shear the fluid between two plates, drop a ball into a jar, and run across a pool. It needs no install and no
internet: **open `non-newtonian-fluids.html` in Chrome or Edge**. Printable worksheets (one per
investigation and per batch experiment, with teacher notes) are in
`worksheets.html`.

Built from `tools/kit/src/non_newtonian_fluids.js` by `node build.js` (run inside
`tools/kit/`). Do not edit `non-newtonian-fluids.html` by hand.

- **Standard (GCSE):** links to Pearson Edexcel International GCSE Physics (4PH1) forces and motion (resultant force, terminal velocity, F = ma) and density and pressure (p = F/A). Non-Newtonian fluids themselves are beyond the spec: a stretch topic.
- **Advanced (A level):** Pearson Edexcel A level Physics (9PH0) Topic 4 Materials: viscosity, Stokes' law, terminal velocity, upthrust. Beyond the spec: shear stress and shear rate, flow curves, power-law and yield-stress fluids, shear thickening and jamming. Adds a "your own fluid" option (τ = τy + Kγ̇ⁿ).

## What it shows

- **Shear it:** fluid in a 1 cm gap between two plates. Set the speed (shear rate) or the push (shear stress) and watch a dye line tilt, a zoomed-in view of the grains or molecules, the flow curve and the viscosity against shear rate. Oobleck jams and cracks when sheared too fast; ketchup and toothpaste do not flow below their yield stress; paint gets runnier the faster it is brushed.
- **Drop a ball:** a steel ball, glass marble or plastic bead dropped into a 40 cm jar. Oobleck jams solid on impact (thousands of g), then the ball sinks slowly in jerks; a plastic bead rests on ketchup although it is denser; at A level, the terminal speed in honey is compared with Stokes' law.
- **Run across it:** a runner crossing a pool of oobleck. Sprint and you stay on top; walk or stand still and you sink. Change your mass, shoe size and the amount of cornflour.

Oobleck uses the Wyart–Cates model of shear thickening (friction between grains switches on with stress and lowers the packing fraction at which they jam).

## Batch run

| Experiment | Result when tested |
|---|---|
| Ketchup: viscosity against shear rate | log η falls from 2.25 at 0.1 s⁻¹ to −1.19 at 1000 s⁻¹ (gradient tends to n − 1) |
| Oobleck: viscosity against shear rate | 52.5% cornflour: about 0.08 Pa s up to a few s⁻¹, then jumps about 50 times |
| Running speed on oobleck | sink per step 6.9 cm at 1 m/s, 3.2 cm at 3 m/s, 2.4 cm at 5 m/s |
| How much cornflour do you need? | slowest safe speed 5.1 m/s at 54.25%, 1.5 m/s at 55%; none at 54% |
| Does it float on ketchup? | balls up to about 2000 kg/m³ stay on top; 2500 kg/m³ and above sink |
| Terminal speed: honey and paint (A level) | paint: gradient 3.2 on log–log axes (Stokes' law would give 2) |
| How repeatable is an oobleck drop? | depth after 1 s: mean 1.13 cm, SD 0.56 cm (±0.5% cornflour) |
