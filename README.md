# simulations

Interactive science simulations for teaching (GCSE / iGCSE / WJEC level).
They are grouped into one folder per subject, and each simulation sits in its
own folder with its own README.

**Start here: open [`index.html`](index.html)** in Chrome or Edge. It lists
every simulation by subject with a picture, a search box and links to each
one's worksheets.

Most simulations are a single HTML file: open it in Chrome or Edge, with no
install and no internet needed. Run any other commands from inside the
project's own folder.

## How the simulations are built

All two hundred and three simulations except the Double Pendulum and Magnetic Pendulum Chaos Labs (React apps contributed separately, with their source in each folder's `source/`) are built with the shared toolkit (the
front page no longer marks any as "★ Enhanced", since every one is): one hundred and two rebuilt showpieces, which replaced the earlier versions in
their folders, and ninety-one newer ones (Quantum Wave Lab, Special Relativity, Wind
Tunnel, Lightning, Sound Made Visible, Murmuration, Turing Patterns, and the newer
mathematics, statistics, chemistry, economics, geography, PE and music simulations, the History and Photography ones, and the Business, Politics, Design and Technology and Religion, Philosophy and Ethics ones, and the Computer Science ones, and the Cosmic Distance Ladder, and the explore simulations, and two contributed by colleagues and rebuilt with the kit: the Packet Switching Lab and Hotspot Island Chains, whose original files are kept in their `original/` folders). They share a small
toolkit in [`tools/kit/`](tools/kit/) and have guided investigations in place
of worksheets. The earlier Three-Body Chaos Lab is kept in
`astrophysics/three_body_chaos/original_lab/`, and the earlier Gravitational
Lensing simulation in `astrophysics/gravitational_lensing/original/`. The earlier
Gas in a Box, Collision Theory, Galaxy Collisions, Epidemics, Fields and
Orbits, Traffic Flow, Optics, Heart and Circulation, Tropical Storms, Foxes and
Rabbits, Electrolysis, Running the Economy, Radioactive Decay, Photoelectric
Effect, Energy Systems, Bonding, Circuits, Enzymes, the Greenhouse Effect, Crude Oil,
Cracking and Polymers, Training and Adaptation, Projectile Motion, Photosynthesis and
Respiration, Market Failure and Externalities, Flooding and Storm Hydrographs, Supermarket
Queues, Energy Changes, Lungs and Gas Exchange, Tectonic Hazards, Car Crash Safety, Firms
and Competition, Arousal and Performance, Stellar Life Cycle, Inheritance, Simple Harmonic
Motion, Membranes and Movement, Antibiotic Resistance, Exoplanet Hunting, Reactivity of
Metals, Young's Modulus (now Materials Science), Nuclear Fusion, States of Matter, Circular Motion, Crystallisation, Atomic Structure, Groups 1 and 7, DNA and Cell Division, Ecosystems, Homeostasis, Aerofoil Flow, Ice–Albedo Tipping Points, Carbon Cycle, Dark Matter, Expanding Universe, Planet Formation, Taxes and Price Controls, Labour Market, Circular Flow, Sport Biomechanics, Fitness Testing, Skill Acquisition, Atomic Spectra, Nuclear Fission, Particle Physics, Acids, Salts and Tests, Chromatography, Moles and Reacting Masses, Immunity, Plant Transport, Biotechnology, Inside a Sound, Strings, Air Columns, Build a Timbre, Pitch and Intervals, Rhythm and Metre, Sea Level Rise, Weather Chaos, Rivers and Landforms, Trade and Exchange Rates, Inequality, Electrochemical Cells, Capacitors, Magnetism and Induction, Heating and Insulation, Coasts, Glaciers, and Weathering, Slopes and Landslides are likewise kept in each folder's `original/`, with their worksheets,
and are linked from "The model" tab of the new versions.

## Typing slider values

In every simulation you can click the value shown beside a slider (or Tab to
it and press Enter), type an exact value and press Enter. The unit is
optional: "2.2", "2.2 mF" and "2200 μF" all work on a slider showing farads.
Values beyond the slider's range go to the nearest end.

## Batch run

Every single-file simulation has a **📊 Batch run** button. It runs the model
many times without drawing, either repeating with different random luck or
sweeping one setting. It plots the results against the theory and gives the
mean, spread and standard error. Results can be downloaded as CSV. Each
simulation has ready-made batch experiments that pose a question, such as
"Does pV = NkT hold?", and a note on why the results scatter around the theory.

## Sound

Simulations where hearing helps can play sound (Web Audio, nothing to
install). Sound is always **off when a page opens**, so a room of laptops
stays quiet: press the play or sound button to hear it. Use headphones in class.

- **Music** (all six): every note, chord, timbre and rhythm plays with ▶ Play.
- **Gas in a Box**: ticks for molecules hitting the walls (busier = higher pressure).
- **Simple Harmonic Motion**: a light-gate beep once per period.
- **Lightning**: thunder arriving about 3 s per km after the flash.
- **Nerve Impulse**: an audio monitor that pops as each impulse passes electrode B.
- **Heart and Circulation** (heart sounds), **Radioactive Decay** (Geiger
  clicks) and **Chladni Plates** (the plate's note) have their own sound switch.

Kit pages turn this on with the `sound` option (a 🔇/🔊 button in the header)
and the shared `K.sound` helper: see `tools/kit/README.md`.

## Worksheets

Every simulation has a `worksheets.html` beside it: printable A4 sheets
(set-up, prediction, results to fill in, questions), then teacher notes. Open it
and press **Print** (or save as PDF).

- **Kit simulations:** one sheet for every ready-made investigation (the
  cards in the **Investigate** tab) and one for every batch experiment. The
  teacher notes give what to look for, the theory and the result of a test run
  of each batch experiment. The same sheets can be printed from inside the
  simulation: each investigation card and each batch experiment has a
  **📄 Worksheet** button, and the Investigate tab has buttons for all of them
  (with or without teacher notes). They are made by the shared kit, so a new
  or changed investigation always has an up-to-date sheet. Regenerate the
  files with `node worksheets.js` in [`tools/kit/`](tools/kit/) (after
  `node build.js`).
- **The other simulations:** one sheet per batch experiment, generated by the
  scripts in [`tools/worksheets/`](tools/worksheets/), which run every batch
  experiment in a headless browser. Re-run them after changing a simulation's
  batch experiments.

## Physics

| Folder | What it is | How to run |
|---|---|---|
| [`physics/gas_in_a_box/`](physics/gas_in_a_box/) | Gas in a Box ★: every atom followed; pressure, the gas laws, Maxwell–Boltzmann speeds, Brownian motion and diffusion from collisions alone (also listed under Chemistry) | Open `gas-in-a-box.html` |
| [`physics/simple_harmonic_motion/`](physics/simple_harmonic_motion/) | Simple Harmonic Motion ★: pendulums and springs, SHM graphs and energy, damping, forced oscillation and resonance, Barton's pendulums; plus a double-pendulum chaos tab | Open `simple-harmonic-motion.html` |
| [`physics/states_of_matter/`](physics/states_of_matter/) | States of matter ★: particles, heating and cooling curves, specific heat capacity, latent heat and the method of mixtures (also listed under Chemistry) | Open `states-of-matter.html` |
| [`physics/youngs_modulus/`](physics/youngs_modulus/) | Materials Science ★: Young's modulus and Searle's method; stress–strain curves for ductile, brittle and polymer solids; edge dislocations and foreign atoms (atoms model); grain boundaries and Hall–Petch; crack propagation and toughened glass; rubber hysteresis and cross-links | Open `youngs-modulus.html` |
| [`physics/projectile_motion/`](physics/projectile_motion/) | Projectile Motion ★: two motions at once (shadows, time markers, velocity arrows), range and angle, energy; drag, wind and spin at A level | Open `projectile-motion.html` |
| [`physics/circular_motion/`](physics/circular_motion/) | Circular motion ★: ball on a string, banked bends, loop-the-loop, conical pendulum | Open `circular-motion.html` |
| [`physics/waves/`](physics/waves/) | Ripple Tank ★: a 2-D wave-equation solver. Interference, slits, refraction, lenses, mirrors and Doppler; draw your own walls and glass, or add movable blocks (n from 1 to 3) and switch partial reflections off. Standard / Advanced switch with Revise tab; A level adds path difference and phase, stationary waves, the diffraction grating and total internal reflection | Open `waves.html` |
| [`physics/optics_refraction/`](physics/optics_refraction/) | Light: Refraction, Lenses and Fibres ★: a ray-traced optical bench with blocks, prisms, real lenses, a fibre and a raindrop | Open `optics-refraction.html` |
| [`physics/fields_orbits/`](physics/fields_orbits/) | Fields and Orbits ★: electric and gravitational fields you can sculpt and tilt, launched ions and satellites, Kepler's laws, escape speed (also listed under Astrophysics) | Open `fields-orbits.html` |
| [`physics/circuits/`](physics/circuits/) | Electric Circuits ★: series and parallel with flowing charge, sensors, I–V curves, internal resistance | Open `circuits.html` |
| [`physics/capacitors/`](physics/capacitors/) | Capacitors ★: charging and discharging, τ = RC, ln V against t, energy ½CV² and the half lost in R, series and parallel | Open `capacitors.html` |
| [`physics/magnetism_induction/`](physics/magnetism_induction/) | Magnetism and induction ★: F = BIL sin θ, orbits r = mv/qB, Faraday and Lenz with a moving magnet, transformers, the d.c. motor and commutator | Open `magnetism-induction.html` |
| [`physics/photoelectric_effect/`](physics/photoelectric_effect/) | The Photoelectric Effect ★: photons, work function, stopping potential, Millikan's h, the gold-leaf electroscope | Open `photoelectric-effect.html` |
| [`physics/atomic_spectra/`](physics/atomic_spectra/) | Atomic spectra ★: energy levels, emission and absorption lines, ΔE = hc/λ, diffraction grating, lasers and population inversion | Open `atomic-spectra.html` |
| [`physics/radioactive_decay/`](physics/radioactive_decay/) | Radioactive Decay ★: random decay and half-life of real isotopes; α, β and γ through paper, aluminium and lead | Open `radioactive-decay.html` |
| [`physics/nuclear_fission/`](physics/nuclear_fission/) | Nuclear fission ★: chain reactions, k and critical mass, control rods, mass defect and binding energy per nucleon | Open `nuclear-fission.html` |
| [`physics/particle_physics/`](physics/particle_physics/) | Particle physics ★: the atom and isotopes, quarks and hadrons, conservation of Q, B, L and S, bubble chamber, Feynman diagrams | Open `particle-physics.html` |
| [`physics/nuclear_fusion/`](physics/nuclear_fusion/) | Nuclear fusion ★: the Coulomb barrier, quantum tunnelling, the Gamow peak, and the temperature and pressure needed in stars and reactors | Open `nuclear-fusion.html` |
| [`physics/heating_insulation/`](physics/heating_insulation/) | Heating and insulation ★: cooling cans and insulators, Leslie cube and coin drop, a house's heat loss, insulation savings and payback | Open `heating-insulation.html` |
| [`physics/conduction_convection/`](physics/conduction_convection/) | Conduction, Convection and Radiation ★: a heated rod with wax pins (copper to polystyrene, lagging, Fourier's law), a room cross-section where you place a heater or air conditioner and watch convection currents, and thermal radiation: a Leslie cube with an infrared detector (and thermal-camera view) and painted cans (matte/shiny, black/white/silver) warming under a lamp or infrared heater and cooling from hot, in air or a vacuum | Open `conduction-convection.html` |
| [`physics/non_newtonian_fluids/`](physics/non_newtonian_fluids/) | Non-Newtonian Fluids ★: oobleck, ketchup, paint and toothpaste in a shear cell (flow curves, yield stress, shear thinning and thickening, grains jamming), a ball dropped into a jar (Stokes' law at A level), and running across a pool of cornflour and water | Open `non-newtonian-fluids.html` |
| [`physics/density_pressure/`](physics/density_pressure/) | Density and pressure ★: density practicals with errors and uncertainty, eureka can bias, p = F/A, hρg, floating and Archimedes, terminal velocity and Stokes' law | Open `density-pressure.html` |
| [`physics/energy_resources/`](physics/energy_resources/) | Energy resources ★: power stations and Sankey diagrams, Run Britain hour by hour, I²R losses and transformers, wind power ∝ v³ and the model turbine, GB generation 2000–2024 | Open `energy-resources.html` |
| [`physics/quantum_wave_lab/`](physics/quantum_wave_lab/) | Quantum Wave Lab ★: the 2-D Schrödinger equation live. Tunnelling, double slit one particle at a time, uncertainty, measurement (A level and beyond) | Open `quantum-wave-lab.html` |
| [`physics/special_relativity/`](physics/special_relativity/) | Special relativity ★: light clocks, simultaneity, train and tunnel, twin paradox, muons, from any frame, with a spacetime diagram | Open `special-relativity.html` |
| [`physics/wind_tunnel/`](physics/wind_tunnel/) | Wind tunnel ★: viscous flow by the lattice Boltzmann method, with vortex streets, lift and drag (complements Aerofoil Flow) | Open `wind-tunnel.html` |
| [`physics/lightning/`](physics/lightning/) | Lightning ★: a branching leader grown by the dielectric breakdown model, with rods, towers and trees to build and a strike tally | Open `lightning.html` |
| [`physics/chladni_plates/`](physics/chladni_plates/) | Sound Made Visible ★: Chladni figures on plates and a drum, resonance curve, movable driver, sound | Open `chladni-plates.html` |
| [`physics/sandpile_avalanches/`](physics/sandpile_avalanches/) | Sandpile Avalanches: the Bak–Tang–Wiesenfeld sandpile (tables up to 512 × 512) drawn with WebGL, a live log–log avalanche histogram with power-law fit, the centre-drop fractal; a falling-sand hourglass with segregation of coarse and fine grains; τ against table size, mean height against 17/8, mean avalanche size against Dhar's exact result | Open `sandpile-avalanches.html` |
| [`physics/thin_film_colours/`](physics/thin_film_colours/) | Thin-Film Interference Colours: the exact film reflectance (Airy with Fresnel coefficients) at 36 wavelengths × daylight × CIE colour matching → sRGB per pixel on the graphics card; draining swirling bubble, wedge fringes in white or monochromatic light, oil on water, Newton's colour chart, anti-reflection coating; photon-counting batch against the formula | Open `thin-film-colours.html` |
| [`physics/double_pendulum/`](physics/double_pendulum/) | Double Pendulum Chaos Lab: six modes (sensitivity with up to 1,000 pendulums, angle and energy graphs, a grid of real pendulums, live colour map, first-flip map, divergence map) from Float64 RK4 Lagrangian integration in background workers; checkpoints, CSV/PNG export, energy-drift and step-halving checks. A React app contributed separately, not built with the kit (source in `source/`) | Open `double-pendulum.html` |
| [`physics/magnetic_pendulum/`](physics/magnetic_pendulum/) | Magnetic Pendulum Chaos Lab: a spherical pendulum over editable magnets; basins of attraction mapped by RK4 workers with zoom, boundary confidence checks, rod or string, side view, an adaptive Dormand–Prince reference solver and calibration from measured data. A React app contributed separately, not built with the kit (source in `source/`) | Open `magnetic-pendulum.html` |
| [`physics/aurora_magnetosphere/`](physics/aurora_magnetosphere/) | Aurora and the Magnetosphere: Dungey's open magnetosphere (dipole + uniform IMF) in 3D with an orbit camera; field lines coloured closed/open/solar wind, guiding-centre particles sliding along open lines with E×B drift, aurora glow on a night-side globe, Kp from Newell's fit; open–closed boundary against cos²λ = 1.5(|Bz|/B_E)^⅓ | Open `aurora-magnetosphere.html` |
| [`physics/cloud_chamber/`](physics/cloud_chamber/) | Cloud Chamber: a diffusion chamber seen from above, every droplet drawn by WebGL with bloom; alpha ranges from Geiger's rule scaled by T/p with a Bragg peak, electrons stepped in 3D with ESTAR-fit energy loss and Highland multiple scattering, r = p/BQ in a field up to 1 T, cosmic muons with delta rays, Compton electrons from Co-60, the thorium chain and thoron (Rn-220/Po-216) pairs; ruler and three-point circle tools with CSV export; batch runs for range against pressure and energy, r against B, the Po-216 half-life, Rn-220 decay, background counts and the thorium range spectrum | Open `cloud-chamber.html` |
| [`physics/faraday_waves/`](physics/faraday_waves/) | Faraday Waves: a shaken liquid layer; each of 128 × 128 Fourier modes grows at its Floquet rate from the damped Mathieu equation with ω² = (gk + σk³/ρ)tanh(kh) and bulk, bottom and surface-film damping; phenomenological cubic/gradient nonlinearity chooses stripes or squares from the damping ratio (quadratic term for hexagons with a two-frequency drive); GPU ray-traced surface with Fresnel reflections and caustics, slow-motion f/2 view, Fourier spectrum, ruler; four liquids, depth, gravity on other worlds; batch runs for λ against f, depth and g, threshold against f and height against Γ | Open `faraday-waves.html` |

## Chemistry

| Folder | What it is | How to run |
|---|---|---|
| [`chemistry/collision_theory/`](chemistry/collision_theory/) | Collision Theory and Rates ★: reacting molecules, activation energy, catalysts, surface area, runaway reactions, the Arrhenius plot | Open `collision-theory.html` |
| [`chemistry/dynamic_equilibrium/`](chemistry/dynamic_equilibrium/) | Dynamic Equilibrium ★: A + B ⇌ AB with real particle collisions; Le Chatelier, K and Q, energy profile; Kc and Kp with units at A level | Open `dynamic-equilibrium.html` |
| [`chemistry/atomic_structure/`](chemistry/atomic_structure/) | Atomic structure ★: build atoms and ions, isotopes, weighing atoms for Ar; s, p, d and ionisation energies at A level | Open `atomic-structure.html` |
| [`chemistry/bonding/`](chemistry/bonding/) | Bonding and Structure ★: ionic, covalent and metallic bonds forming; heat, conduct and hammer the structure | Open `bonding.html` |
| [`chemistry/organic_chemistry/`](chemistry/organic_chemistry/) | Crude Oil, Cracking and Polymers ★: molecules in a fractionating column, cracking and the bromine test, combustion, addition polymers, free-radical substitution | Open `organic-chemistry.html` |
| [`chemistry/periodic_groups/`](chemistry/periodic_groups/) | Groups 1 and 7 ★: alkali metals with water, halogen states and displacement, trends down the groups | Open `periodic-groups.html` |
| [`chemistry/reactivity_metals/`](chemistry/reactivity_metals/) | Reactivity ★: metals with water and acid, displacement with temperature rises, extraction (blast furnace, electrolysis), redox | Open `reactivity-metals.html` |
| [`chemistry/electrolysis/`](chemistry/electrolysis/) | Electrolysis ★: ions drifting to the electrodes, products at each, half-equations, Faraday's law | Open `electrolysis.html` |
| [`chemistry/energy_changes/`](chemistry/energy_changes/) | Energy Changes ★: bonds breaking and forming on a profile, cup calorimetry with extrapolation, burning alcohols, ΔG, Hess and Born–Haber cycles at A level | Open `energy-changes.html` |
| [`chemistry/acids_salts_tests/`](chemistry/acids_salts_tests/) | Acids, salts and tests ★: pH and indicators, titration and pH curves, solubility and precipitation, ion and gas tests with unknowns, buffers | Open `acids-salts-tests.html` |
| [`chemistry/chromatography/`](chemistry/chromatography/) | Chromatography ★: paper chromatography and Rf, purity and identification, method mistakes, TLC and gas chromatography | Open `chromatography.html` |
| [`chemistry/crystallisation/`](chemistry/crystallisation/) | Crystallisation ★: crystals growing in cooling magma (granite, basalt, obsidian) and in salt solutions; solubility curves, seeds, JMAK theory | Open `crystallisation.html` |
| [`chemistry/moles_reacting_masses/`](chemistry/moles_reacting_masses/) | Moles and reacting masses ★: the mole, limiting reactants, empirical formula and water of crystallisation practicals, gas volumes, atom economy | Open `moles-reacting-masses.html` |
| [`chemistry/electrochemical_cells/`](chemistry/electrochemical_cells/) | Electrochemical cells ★: displacement and reactivity, simple cells, half-cells and E°, CP10, fuel and storage cells, redox titrations | Open `electrochemical-cells.html` |
| [`chemistry/rate_equations/`](chemistry/rate_equations/) | Rate equations and kinetics: continuous monitoring with tangents and half-lives, zero, first and second order, initial rates with an iodine clock, mechanisms and the rate-determining step, the Arrhenius plot (CP13, CP14) | Open `rate-equations.html` |
| [`chemistry/spectroscopy/`](chemistry/spectroscopy/) | Spectroscopy and structure: mass spectra (M+1, Cl and Br), infrared, ¹³C and ¹H NMR (n + 1, integration, D₂O) for 17 molecules; mystery molecules to identify | Open `spectroscopy.html` |
| [`chemistry/transition_metals/`](chemistry/transition_metals/) | Transition metals and colour: NaOH and NH₃ tests, ligand exchange, vanadium with zinc, colour from d-orbital splitting (calculated from absorption spectra), colorimetry, catalysis and autocatalysis | Open `transition-metals.html` |
| [`chemistry/organic_mechanisms/`](chemistry/organic_mechanisms/) | Organic mechanisms and synthesis: a reaction map with route finding and yields, curly-arrow mechanisms step by step, functional-group tests, substitution against elimination, oxidation and esterification | Open `organic-mechanisms.html` |

## Biology and medicine

Biology sims follow Edexcel International GCSE Biology (4BI1) at Standard level and OCR A level Biology A (H420) at Advanced. The medical sims live in `medical/` but appear in this section of the front page.

| Folder | What it is | How to run |
|---|---|---|
| [`biology/natural_selection/`](biology/natural_selection/) | Natural Selection ★: moths on changing bark with real camouflage, mutation, extinction and a "be the bird" mode. Standard / Advanced switch with Revise tab; A level stabilising selection and drift in a small population | Open `natural-selection.html` |
| [`biology/murmuration/`](biology/murmuration/) | Murmuration ★: a 3-D flock of starlings from three local rules, with a hunting falcon | Open `murmuration.html` |
| [`biology/turing_patterns/`](biology/turing_patterns/) | Turing Patterns ★: spots, stripes and mazes from a reaction–diffusion model; paint, heal, and map the patterns | Open `turing-patterns.html` |
| [`biology/slime_mould_networks/`](biology/slime_mould_networks/) | Slime Mould Networks: Physarum agents (Jones 2010) on the graphics card sense, turn, move and deposit trail; food smell and shrinkage pull the mesh back into tubes joining the food. Towns around Tokyo (Tero 2010), England's cities, Steiner junctions, a maze; network length against the minimum spanning tree | Open `slime-mould-networks.html` |
| [`biology/ant_colony/`](biology/ant_colony/) | Ant Colony Foraging: ants lay and follow home and food scents (fading with time since the source), with random exploration; trails form and adapt to walls and moved food; the double bridge (Goss 1989); optimum evaporation, randomness and colony size | Open `ant-colony.html` |
| [`biology/creature_evolution/`](biology/creature_evolution/) | Creature Evolution Arena: a genetic algorithm evolves 2D spring-and-muscle creatures to walk, jump or swim (anisotropic water drag); whole generations race on editable ground, lineage colours, a gallery of ancestors to replay; selection, mutation rate and contingency | Open `creature-evolution.html` |
| [`biology/epidemics/`](biology/epidemics/) | Epidemics and Vaccination ★: a town followed hour by hour; R0, herd immunity, flattening the curve, isolation | Open `epidemics.html` |
| [`biology/predator_prey/`](biology/predator_prey/) | Foxes and Rabbits ★: every animal followed; population cycles, carrying capacity, culling, refuges, extinction | Open `predator-prey.html` |
| [`biology/membranes/`](biology/membranes/) | Membranes and Movement ★: particles crossing by diffusion, osmosis and active transport, agar cubes (SA:V), potato osmosis, water potential | Open `membranes.html` |
| [`biology/enzymes/`](biology/enzymes/) | Enzymes ★: molecules colliding and fitting; temperature, pH, denaturing, substrate and enzyme concentration, inhibitors, Vmax, Q10 | Open `enzymes.html` |
| [`biology/photosynthesis_respiration/`](biology/photosynthesis_respiration/) | Photosynthesis and Respiration ★: pondweed and limiting factors, leaf gas exchange and indicator tubes, respirometer, RQ and the Calvin cycle | Open `photosynthesis-respiration.html` |
| [`biology/inheritance/`](biology/inheritance/) | Inheritance ★: fruit-fly breeding lab, Punnett squares, pedigrees, dihybrid crosses, sex linkage, linkage, epistasis, chi-squared | Open `inheritance.html` |
| [`biology/dna_cell_division/`](biology/dna_cell_division/) | DNA and cell division ★: the double helix, protein synthesis from a real gene, mutations, mitosis, root tip squash, meiosis | Open `dna-cell-division.html` |
| [`biology/ecosystems/`](biology/ecosystems/) | Ecosystems ★: food webs and energy pyramids, the nitrogen cycle, quadrats and transects, succession, eutrophication | Open `ecosystems.html` |
| [`biology/homeostasis/`](biology/homeostasis/) | Homeostasis ★: blood glucose and diabetes, thermoregulation, the kidney and ADH, negative and positive feedback | Open `homeostasis.html` |
| [`biology/immunity/`](biology/immunity/) | Immunity ★: primary and secondary responses, memory cells, vaccination, passive immunity, antibiotics and viruses | Open `immunity.html` |
| [`biology/plant_transport/`](biology/plant_transport/) | Plant transport ★: xylem and phloem, transpiration and the potometer, cohesion–tension, phototropism and geotropism | Open `plant-transport.html` |
| [`biology/biotechnology/`](biology/biotechnology/) | Biotechnology ★: glasshouse limiting factors and profit, fertiliser and leaching, fermenters, genetic engineering, selective breeding | Open `biotechnology.html` |

### Medical and anatomical (`medical/` folder)

| Folder | What it is | How to run |
|---|---|---|
| [`medical/heart_circulation/`](medical/heart_circulation/) | Heart and Circulation ★: a beating heart from pressure and flow; valves, blood pressure, exercise, heart disease, ECG, pressure–volume loop | Open `heart-circulation.html` |
| [`medical/nerve_impulse/`](medical/nerve_impulse/) | Nerve Impulse ★: Hodgkin–Huxley equations along an axon; threshold, refractory period, myelin, MS lesion, channel block; Standard / Advanced switch and Revise tab | Open `nerve-impulse.html` |
| [`medical/antibiotic_resistance/`](medical/antibiotic_resistance/) | Antibiotic Resistance ★: bacteria, drug levels and the immune system in one patient; stopping early, missed doses, resistance | Open `antibiotic-resistance.html` |
| [`medical/gas_exchange/`](medical/gas_exchange/) | Lungs and Gas Exchange ★: breathing chest, an alveolus with red cells loading oxygen, altitude, exercise, lung disease, carbon monoxide, dissociation curve | Open `gas-exchange.html` |

## Engineering

| Folder | What it is | How to run |
|---|---|---|
| [`engineering/earthquake_buildings/`](engineering/earthquake_buildings/) | Earthquake Engineering ★: a shake table for three buildings; resonance, bracing, base isolation, tuned mass damper | Open `earthquake-buildings.html` |
| [`engineering/traffic_flow/`](engineering/traffic_flow/) | Traffic Flow and Phantom Jams ★: jams from nothing, backward-travelling waves, roadworks, self-driving cars | Open `traffic-flow.html` |
| [`engineering/car_crash/`](engineering/car_crash/) | Car Crash Safety ★: slow-motion crashes with crumple zones, seatbelts and airbags (momentum and impulse), plus a collisions lab (also listed under Physics) | Open `car-crash.html` |
| [`engineering/aerofoil_flow/`](engineering/aerofoil_flow/) | Aerofoil flow ★: a 2D wind tunnel with the panel method; pressure, streamlines, lift, camber and the Magnus effect | Open `aerofoil-flow.html` |
| [`engineering/bridge_builder/`](engineering/bridge_builder/) | Bridge Builder (explore, WebGL): build trusses from steel, timber and cable on a budget; a lorry crosses while members glow blue (tension) or red (compression) and snap or buckle when overloaded (stiffness-method truss solver, Euler buckling, progressive collapse); four levels (budget truss, arch, cable-stayed) and a Sandbox; batch: breaking load vs depth and panels against beam theory, shapes per £, the weakest link, sag vs load | Open `bridge-builder.html` |
| [`engineering/domino_chains/`](engineering/domino_chains/) | Domino Chain Reactions (explore, WebGL): a rigid-body sandbox written for the page (sequential impulses with friction): dominoes, rows, balls, ramps and see-saws; presets for spacing, a domino amplifier, stairs, a ball run and a two-way split; wave speed against van Leeuwen's model; batch: speed vs spacing, friction and height, success rate vs spacing, amplifier growth limit | Open `domino-chains.html` |

## Climate and physical geography

Geography sims follow Edexcel GCSE Geography A (1GA0) at Standard level and Edexcel A level Geography (9GE0) at Advanced.

| Folder | What it is | How to run |
|---|---|---|
| [`climate/greenhouse_effect/`](climate/greenhouse_effect/) | The Greenhouse Effect ★: sunlight and infrared packets, the energy balance, feedbacks, volcanoes, Venus and Mars, 1850 to 2100 | Open `greenhouse-effect.html` |
| [`climate/ice_albedo/`](climate/ice_albedo/) | Ice–albedo ★: the ice–albedo feedback, snowball Earth, tipping points and hysteresis (energy balance model) | Open `ice-albedo.html` |
| [`climate/carbon_cycle/`](climate/carbon_cycle/) | Carbon cycle ★: stores and flows from 1750 to 2300, the ocean and land sinks, acidification, emission scenarios | Open `carbon-cycle.html` |
| [`climate/sea_level_rise/`](climate/sea_level_rise/) | Sea Level Rise ★: thermal expansion and land ice, five pathways to 2300, storm surges and return periods, sea walls, committed rise | Open `sea-level-rise.html` |
| [`climate/forest_fire/`](climate/forest_fire/) | Wildfire ★: fire spread with wind, slope, drought and embers; percolation tipping point; firebreak challenge; Revise tab | Open `forest-fire.html` |
| [`climate/weather_chaos/`](climate/weather_chaos/) | Weather Chaos ★: the butterfly effect, Lorenz 63 and 96, forecast horizon, Lyapunov exponents, ensembles | Open `weather-chaos.html` |
| [`climate/flooding_hydrographs/`](climate/flooding_hydrographs/) | Flooding and Storm Hydrographs ★: drainage basin and hillslope flows, storm hydrographs, lag time, urbanisation, flood management, case studies, flood frequency | Open `flooding-hydrographs.html` |
| [`climate/river_landforms/`](climate/river_landforms/) | Rivers and Landforms ★: Bradshaw model, fieldwork and Spearman's rank, Hjulström curve, meanders and oxbow lakes, waterfalls and gorges, the Tees | Open `river-landforms.html` |
| [`climate/coasts/`](climate/coasts/) | Coasts ★: wave height and fetch, constructive and destructive waves, headlands and bays, cave to stump, longshore drift and spits, Holderness and terminal groyne syndrome, the Bruun rule | Open `coasts.html` |
| [`climate/glaciers/`](climate/glaciers/) | Glaciers ★: mass balance and the ELA, advance and retreat with moraines, warm-based sliding, corrie aspect, V- to U-shaped valleys, freeze–thaw | Open `glaciers.html` |
| [`climate/tropical_storms/`](climate/tropical_storms/) | Tropical Storms ★: grow, steer and land a hurricane; surge and impacts, a whole season, a warmer world | Open `tropical-storms.html` |
| [`climate/tectonic_hazards/`](climate/tectonic_hazards/) | Tectonic Hazards ★: plate boundaries and the Benioff zone, P and S waves and triangulation, a tsunami crossing the ocean, disaster risk | Open `tectonic-hazards.html` |
| [`climate/hotspot_islands/`](climate/hotspot_islands/) | Hotspot Island Chains ★: a plate moving over a fixed mantle plume, decompression melting, growth, erosion and subsidence (shield volcano → island → atoll → guyot), the plate speed fitted from volcano ages against real Hawaiian data | Open `hotspot-islands.html` |
| [`climate/slopes_landslides/`](climate/slopes_landslides/) | Weathering, slopes and landslides ★: freeze–thaw and chemical weathering against climate, the factor of safety and pore water pressure, roots, undercut cliffs, soil creep, landslides and rainfall thresholds | Open `slopes-landslides.html` |
| [`climate/fieldwork_sampling/`](climate/fieldwork_sampling/) | Fieldwork ★: sampling methods and bias, mean, median and IQR, scatter graphs and box plots, Spearman's rank, chi-squared, Student's t-test, power and false alarms | Open `fieldwork-sampling.html` |
| [`climate/globalisation_migration/`](climate/globalisation_migration/) | Globalisation and migration: trade by the gravity model, time–space compression 1960–2020, push–pull migration with diasporas and borders (Brexit, Gulf visas), remittances, a KOF-style index | Open `globalisation-migration.html` |
| [`climate/urban_places/`](climate/urban_places/) | Changing urban places: bid-rent, Schelling segregation and the index of dissimilarity, location quotients, regeneration and gentrification, deprivation, the urban heat island | Open `urban-places.html` |
| [`climate/water_insecurity/`](climate/water_insecurity/) | Water insecurity and drought: soil-moisture budgets, the water budget, runs of dry years and Day Zero, the Falkenmark index, dams, desalination, demand management and upstream neighbours | Open `water-insecurity.html` |

## Astrophysics

| Folder | What it is | How to run |
|---|---|---|
| [`astrophysics/planet_formation/`](astrophysics/planet_formation/) | Planet formation ★: embryos to planets over 100 Myr; the frost line, runaway gas giants, giant impacts, red dwarfs | Open `planet-formation.html` |
| [`astrophysics/stellar_life_cycle/`](astrophysics/stellar_life_cycle/) | Stellar Life Cycle ★: a star's whole life, its black-body spectrum and its H–R track | Open `stellar-life-cycle.html` |
| [`astrophysics/exoplanet_hunting/`](astrophysics/exoplanet_hunting/) | Exoplanet Hunting ★: transits and the Doppler wobble, folding light curves, Kepler's third law, the habitable zone | Open `exoplanet-hunting.html` |
| [`astrophysics/galaxy_collisions/`](astrophysics/galaxy_collisions/) | Galaxy Collisions ★: hundreds of thousands of stars; tidal tails, rings, streams, mergers, the Milky Way and Andromeda | Open `galaxy-collisions.html` |
| [`astrophysics/expanding_universe/`](astrophysics/expanding_universe/) | Expanding universe ★: red-shift, a galaxy survey with standard candles, Hubble's law, H₀ and the age of the universe | Open `expanding-universe.html` |
| [`astrophysics/gravitational_lensing/`](astrophysics/gravitational_lensing/) | Black Holes and Gravitational Lensing ★: a ray-traced black hole with accretion disc, Einstein rings and arcs, microlensing planets, Eddington 1919 | Open `gravitational-lensing.html` |
| [`astrophysics/dark_matter/`](astrophysics/dark_matter/) | Dark matter ★: rotation curves of five galaxies, Doppler slit spectra, halo fitting with χ², MOND | Open `dark-matter.html` |
| [`astrophysics/cosmic_distance_ladder/`](astrophysics/cosmic_distance_ladder/) | The Cosmic Distance Ladder: six tabs, one per rung: radar echoes from Venus size the AU, stellar parallax (Bessel, Hipparcos, Gaia), Cepheids and Leavitt's law calibrated by parallax, Type Ia supernovae calibrated by Cepheids (stretch correction), Hubble's law and H₀; random and systematic errors climb the ladder (Baade 1952, the Hubble tension) | Open `cosmic-distance-ladder.html` |
| [`astrophysics/gravity_slingshots/`](astrophysics/gravity_slingshots/) | Gravity-Assist Sandbox (explore, WebGL): a close-up flyby in the Sun's and the planet's frames with a velocity-vector diagram, then real planets: launch windows, escaping with a Jupiter flyby, diving at the Sun with Venus, a Voyager-style Grand Tour, a path predictor, Δv budget and Sandbox; batch: speed gain vs flyby distance, approach angle, side and planet mass against the slingshot formula | Open `gravity-slingshots.html` |
| [`astrophysics/three_body_chaos/`](astrophysics/three_body_chaos/) | Three-Body Chaos ★: N-body gravity with a "twin universe" to watch prediction fail (the earlier outcome-map lab is in `original_lab/`) | Open `three-body-chaos.html` |

## Explore

Visual "explore" simulations: things to play with for their own sake, with real
science and mathematics underneath. Each has a WebGL main view (the graphics
card draws it; a clear message appears if WebGL is switched off), Investigate
cards written as challenges, a Batch run and worksheets, but no Standard /
Advanced switch and no Revise tab. Explore simulations that belong to a subject
(Slime Mould Networks, Ant Colony Foraging, Creature Evolution Arena, Gravity-Assist Sandbox, Bridge Builder, Domino Chain Reactions) are listed
under that subject.

| Folder | What it is | How to run |
|---|---|---|
| [`explore/fractal_explorer/`](explore/fractal_explorer/) | Fractal Explorer: Mandelbrot and Julia sets on the graphics card (double-single precision to about 10⁻¹²), live Julia preview, orbits, Newton fractals, famous places and a zoom tour; π from escape times at the cusp and neck, Monte Carlo area, box-counting dimension | Open `fractal-explorer.html` |
| [`explore/strange_attractors/`](explore/strange_attractors/) | Strange Attractors: nine attractors (seven flows, two maps) integrated by RK4 on the graphics card as up to a million particles with glowing trails and an orbit camera; live parameter morphing, the butterfly effect, Lyapunov exponents (Benettin), period doubling in Rössler | Open `strange-attractors.html` |
| [`explore/life_automata/`](explore/life_automata/) | Life and Cellular Automata: life-like rules (Life, HighLife, Seeds, Day & Night, Maze, your own B/S) on grids up to 2048 × 1152 stepped on the graphics card; pattern library from RLE, drawing, zoom, age colours; Wolfram's elementary rules scrolling; soup ash, die-out chance, Langton's λ, rule 30 as a coin | Open `life-automata.html` |
| [`explore/fourier_epicycles/`](explore/fourier_epicycles/) | Fourier Epicycles: draw a shape or choose one; the discrete Fourier transform turns it into a chain of up to 256 spinning circles drawn with WebGL; circle sizes and Parseval's error; the x-coordinate played as a Web Audio periodic wave; error against number of circles for smooth and cornered shapes | Open `fourier-epicycles.html` |
| [`explore/powers_of_ten/`](explore/powers_of_ten/) | Powers of Ten: a WebGL logarithmic zoom from the observable universe (10²⁷ m) to a quark (< 10⁻¹⁸ m) through 24 nested objects at their real sizes and relative positions, every size cited; live scale bar, power-of-ten readout, light-crossing time, jump-to list, two-object comparison; batch: how many fit across and inside (Monte Carlo over each size's uncertainty), size against mass | Open `powers-of-ten.html` |

## Mathematics

Mathematics simulations: Standard level follows Pearson Edexcel AS Mathematics (8MA0) and Advanced follows A level Mathematics (9MA0); the statistics ones are in the Statistics section below. Further Mathematics simulations (marked "Further Maths") follow AS Further Mathematics (8FM0) and A level Further Mathematics (9FM0).

| Folder | What it is | How to run |
|---|---|---|
| [`mathematics/calculus_explorer/`](mathematics/calculus_explorer/) | Calculus Explorer: differentiation from first principles (chord to tangent), the gradient function, stationary points with f'' and points of inflection, concave/convex, areas by rectangles and the trapezium rule against the exact integral (A level Mathematics) | Open `calculus-explorer.html` |
| [`mathematics/numerical_methods/`](mathematics/numerical_methods/) | Numerical Methods: change of sign and bisection (and how asymptotes and repeated roots fool it), iteration x = g(x) with staircase and cobweb diagrams, convergence and divergence, Newton–Raphson and its failures, error charts showing linear and quadratic convergence (A level Mathematics) | Open `numerical-methods.html` |
| [`mathematics/vectors_kinematics/`](mathematics/vectors_kinematics/) | Kinematics and Vectors: s–t and v–t graphs with tangent gradients and signed areas, SUVAT, variable acceleration (s = pt³ + qt² + rt), distance vs displacement; draggable 2D vectors (a ± b, λa, unit vectors, direction); projectiles as r and v vectors with range against angle (A level Mathematics) | Open `vectors-kinematics.html` |
| [`mathematics/mechanics_forces/`](mathematics/mechanics_forces/) | Forces and Newton's Laws: F = ma with force diagrams drawn to scale; connected particles over a smooth pulley and an Atwood machine; friction F ≤ μR and limiting equilibrium on a rough slope with a push; moments, reactions and tipping on a beam (A level Mathematics) | Open `mechanics-forces.html` |
| [`mathematics/complex_numbers/`](mathematics/complex_numbers/) | Complex Numbers (Further Maths): Argand diagram with draggable z and w; add, subtract, multiply (rotate and stretch), divide, conjugate; loci and regions |z − a| = r, |z − a| = |z − b|, arg(z − a) = θ; de Moivre powers and nth roots of unity and of any complex number | Open `complex-numbers.html` |
| [`mathematics/matrix_transformations/`](mathematics/matrix_transformations/) | Matrix Transformations (Further Maths): 2 × 2 transformations animated on a grid with the images of i and j, determinant as area and orientation, singular matrices, inverses, invariant lines and lines of invariant points, composition NM, and 3 × 3 transformations of a cube with the volume scale factor | Open `matrix-transformations.html` |
| [`mathematics/differential_equations/`](mathematics/differential_equations/) | Differential Equations (Further Maths): slope fields for six first-order equations with clickable solution curves (separable and integrating-factor solutions) and Euler's method with its error; second-order damped and driven oscillations from the auxiliary equation (light, critical, heavy damping), phase plane and resonance | Open `differential-equations.html` |
| [`mathematics/series_convergence/`](mathematics/series_convergence/) | Series and Convergence (Further Maths): binomial expansions with rational powers, the geometric series and Maclaurin series for eˣ, sin x, cos x and ln(1 + x) term by term with intervals of convergence and errors; partial sums of Σr, Σr², Σr³ (standard results), Σ(½)ʳ, Σ1/r, Σ1/r² and the alternating harmonic series | Open `series-convergence.html` |
| [`mathematics/polar_curves/`](mathematics/polar_curves/) | Polar Curves (Further Maths): r = f(θ) traced by a rotating arm (cardioid, limaçon, rose, spiral, circle, lemniscate), r ≥ 0 convention, area as thin sectors approaching ½∫r² dθ, and tangents parallel and perpendicular to the initial line | Open `polar-curves.html` |
| [`mathematics/vectors_3d/`](mathematics/vectors_3d/) | Lines and Planes in 3D (Further Maths): a turnable 3D view of two lines (intersecting, parallel or skew, angle from the scalar product, common perpendicular and shortest distance), a line meeting a plane with the angle and a point's perpendicular distance, and two planes meeting in a line | Open `vectors-3d.html` |
| [`mathematics/markov_chains/`](mathematics/markov_chains/) | Markov Chains (Further Maths): transition matrices with tokens moving between states (weather, brand switching, four places), πₙ = π₀Tⁿ against the simulation, steady states and mean return times, and absorbing chains (gambler's ruin) | Open `markov-chains.html` |
| [`mathematics/hyperbolic_functions/`](mathematics/hyperbolic_functions/) | Hyperbolic Functions (Further Maths): cosh, sinh and tanh from exponentials, cosh² − sinh² = 1, the unit hyperbola beside the unit circle (sector area t/2), inverse hyperbolic functions as logarithms, derivatives, and a hanging chain as a catenary | Open `hyperbolic-functions.html` |

## Statistics

| Folder | What it is | How to run |
|---|---|---|
| [`statistics/central_limit_theorem/`](statistics/central_limit_theorem/) | Central Limit Theorem ★: draw any population, watch sample means form a bell curve; live confidence intervals. Standard / Advanced switch (AS / A level Mathematics, CLT and confidence intervals from Further Statistics) with Revise tab | Open `central-limit-theorem.html` |
| [`statistics/queues/`](statistics/queues/) | Supermarket Queues ★: random arrivals, utilisation and Erlang C, one snake or many queues, variability, Little's law | Open `queues.html` |
| [`statistics/hypothesis_testing/`](statistics/hypothesis_testing/) | Hypothesis Testing: binomial tests (one- and two-tailed, critical regions, actual significance level, p-values) and the normal test for a mean; Type I/II errors and power from hundreds of simulated tests (A level Mathematics) | Open `hypothesis-testing.html` |
| [`statistics/distributions/`](statistics/distributions/) | Probability Distributions: a Galton board builds B(n, p) ball by ball (nCr routes, P(X ≤ b), mean and variance); normal areas, inverse normal and points of inflection; normal approximation with continuity correction; Poisson as an extension (A level Mathematics) | Open `distributions.html` |
| [`statistics/regression_correlation/`](statistics/regression_correlation/) | Regression and Correlation: draggable scatter diagram with the least-squares line, residuals and squared residuals, PMCC, outliers and leverage, interpolation vs extrapolation, correlation vs causation, critical values of r, and log graphs for y = axⁿ (Kepler's planets) and y = kbˣ (A level Mathematics) | Open `regression-correlation.html` |
| [`statistics/sampling_data/`](statistics/sampling_data/) | Sampling and Data: an illustrative large data set of daily weather (8 stations, 1987 and 2015); census and five sampling methods, cleaning tr and n/a, box plots with outliers, histograms with frequency density, cumulative frequency, mean, σ, quartiles and IQR (A level Mathematics) | Open `sampling-data.html` |

## Economics

Standard level follows Edexcel International GCSE Economics (4EC1); Advanced follows Edexcel A level Economics A (9EC0).

| Folder | What it is | How to run |
|---|---|---|
| [`economics/supply_demand/`](economics/supply_demand/) | The Trading Pit ★: supply and demand from haggling buyers and sellers; tax, price cap and floor; PED, YED and XED with total revenue at A level | Open `supply-demand.html` |
| [`economics/taxes_price_controls/`](economics/taxes_price_controls/) | Taxes and price controls ★: tax incidence and elasticity, subsidies, maximum and minimum prices, black markets, deadweight loss, UK examples | Open `taxes-price-controls.html` |
| [`economics/firms_competition/`](economics/firms_competition/) | Firms and Competition ★: cost and revenue curves, MC = MR, entry and exit across market structures, the prisoner's dilemma | Open `firms-competition.html` |
| [`economics/labour_market/`](economics/labour_market/) | Labour market ★: wages from MRP and reservation wages, minimum wage, monopsony with MCL, two markets and mobility | Open `labour-market.html` |
| [`economics/circular_flow/`](economics/circular_flow/) | Circular flow ★: five sectors, injections and withdrawals, the multiplier round by round, the accelerator, AD/AS and output gaps | Open `circular-flow.html` |
| [`economics/running_the_economy/`](economics/running_the_economy/) | Running the Economy ★: five targets, Bank Rate, fiscal and supply-side policy, shocks, the real UK 1997–2025, money creation | Open `running-the-economy.html` |
| [`economics/externalities/`](economics/externalities/) | Market Failure and Externalities ★: externalities with the welfare-loss triangle, taxes, subsidies, limits, information, cap and trade, public goods, lemons | Open `externalities.html` |
| [`economics/trade_exchange_rates/`](economics/trade_exchange_rates/) | Trade and Exchange Rates ★: comparative advantage and terms of trade, tariffs, quotas and customs unions, the market for pounds, Marshall–Lerner and the J-curve, real GBP 2000–2025 | Open `trade-exchange-rates.html` |
| [`economics/inequality/`](economics/inequality/) | Inequality ★: Lorenz and Gini, income against wealth, UK taxes and benefits, poverty, inheritance, the trading game, Kuznets and Laffer curves | Open `inequality.html` |
| [`economics/behavioural_economics/`](economics/behavioural_economics/) | Behavioural economics: bounded rationality and defaults (auto-enrolment), anchoring, present bias, herding and information cascades, fairness in the ultimatum game, nudges and the boomerang effect | Open `behavioural-economics.html` |
| [`economics/development_economics/`](economics/development_economics/) | Development economics: a developing country over 50 years with Harrod–Domar saving, the Lewis model, primary product dependency and Prebisch–Singer, the foreign currency gap, aid, education and the HDI | Open `development-economics.html` |
| [`economics/financial_markets/`](economics/financial_markets/) | Banks, bonds and financial markets: bond prices and yields, bank runs with reserves, capital, deposit insurance and the lender of last resort, moral hazard from bailouts, speculative bubbles | Open `financial-markets.html` |

## Business

Standard level follows GCSE Business (Pearson Edexcel 1BS0); Advanced follows
Pearson Edexcel A level Business (9BS0). Economics topics (markets, firms,
the macroeconomy) are in the Economics section.

| Folder | What it is | How to run |
|---|---|---|
| [`business/breakeven_and_margins/`](business/breakeven_and_margins/) | Break-even and margins ★: fixed and variable costs, contribution, break-even chart, margin of safety, target profit, PED and the profit-maximising price, stepped fixed costs | Open `breakeven-and-margins.html` |
| [`business/cash_flow_forecast/`](business/cash_flow_forecast/) | Cash-flow forecast ★: inflows, outflows, net cash flow, opening and closing balances, overdraft limit, credit terms, seasonality, loans, factoring and bad debts, profit against cash | Open `cash-flow-forecast.html` |
| [`business/investment_appraisal/`](business/investment_appraisal/) | Investment appraisal ★: payback, ARR, NPV and discount factors, sensitivity, possible futures and risk, IRR (beyond spec); decision trees, EMV and risk attitude | Open `investment-appraisal.html` |
| [`business/inventory_and_supply_chain/`](business/inventory_and_supply_chain/) | Stock control ★: bar-gate graphs, re-order level, lead time, buffer stock, JIT and late deliveries, holding and ordering costs, EOQ and the bullwhip effect (beyond spec) | Open `inventory-and-supply-chain.html` |

## Politics

Advanced follows Pearson Edexcel A level Politics (9PL0): UK politics, UK
government and the USA; Standard covers the core ideas for students starting
the course.

| Folder | What it is | How to run |
|---|---|---|
| [`politics/electoral_systems/`](politics/electoral_systems/) | Electoral systems ★: FPTP, SV, AV, STV, AMS and list PR on the same ranked ballots, safe and marginal seats, wasted votes, the cube law, thresholds, Gallagher index | Open `electoral-systems.html` |
| [`politics/voting_paradoxes/`](politics/voting_paradoxes/) | Voting paradoxes ★: median voter theorem, abstention, third parties, tactical voting, primaries and polarisation; Condorcet cycles, agenda setting, plurality v AV v Borda, Arrow's theorem | Open `voting-paradoxes.html` |
| [`politics/gerrymandering/`](politics/gerrymandering/) | Gerrymandering ★: packing and cracking, wasted votes, efficiency gap, equal population and contiguity, a gerrymander machine, ensembles of random fair maps, US redistricting cases | Open `gerrymandering.html` |

## Physical Education

Standard level follows OCR GCSE (9–1) Physical Education (J587); Advanced follows OCR A level Physical Education (H555).

| Folder | What it is | How to run |
|---|---|---|
| [`physical_education/energy_systems/`](physical_education/energy_systems/) | Energy Systems ★: ATP, PC, glycogen and oxygen tanks in races, intervals and games; deficit, OBLA, EPOC, recovery | Open `energy-systems.html` |
| [`physical_education/training_adaptation/`](physical_education/training_adaptation/) | Training and Adaptation ★: Q = SV × HR in a session, then weeks of training: principles, methods, fitness and fatigue, adaptations, tapering, injury risk (also listed under Biology) | Open `training-adaptation.html` |
| [`physical_education/sport_biomechanics/`](physical_education/sport_biomechanics/) | Sport biomechanics ★: levers, planes and axes, stability, force plates and impulse, projectiles with spin, tuck and spin, bounce | Open `sport-biomechanics.html` |
| [`physical_education/fitness_testing/`](physical_education/fitness_testing/) | Fitness testing ★: 11 tests on a simulated squad, ratings, protocols, test–retest reliability, validity, training and the smallest worthwhile change | Open `fitness-testing.html` |
| [`physical_education/skill_acquisition/`](physical_education/skill_acquisition/) | Skill acquisition ★: Hick's law (test yourself), information processing and the PRP, practice types, guidance, feedback, classification, schema | Open `skill-acquisition.html` |
| [`physical_education/arousal_performance/`](physical_education/arousal_performance/) | Arousal and Performance ★: inverted-U, drive, catastrophe, ZOF, mental preparation, social facilitation, Ringelmann | Open `arousal-performance.html` |
| [`physical_education/luck_and_skill/`](physical_education/luck_and_skill/) | Luck, Skill and the League ★: does the best team win? League against cup, home advantage, the sacked-manager bounce | Open `luck-and-skill.html` |
| [`physical_education/muscles_neuromuscular/`](physical_education/muscles_neuromuscular/) | Muscles and the neuromuscular system: motor units, all-or-none, wave and spatial summation, tetanus, fibre types and fatigue, muscle spindles, Golgi tendon organs and PNF | Open `muscles-neuromuscular.html` |
| [`physical_education/exercise_regulation/`](physical_education/exercise_regulation/) | Heart, lungs and blood in exercise: the cardiac control centre and receptors, the anticipatory rise, Q = SV × HR, venous return, the vascular shunt, VE = TV × f, cardiovascular drift | Open `exercise-regulation.html` |
| [`physical_education/nutrition_ergogenic_aids/`](physical_education/nutrition_ergogenic_aids/) | Nutrition and ergogenic aids: glycogen and hitting the wall, carbo-loading, hydration, creatine, caffeine, bicarbonate, nitrate, altitude training and EPO, false positives in drug testing | Open `nutrition-ergogenic-aids.html` |
| [`physical_education/sport_psychology/`](physical_education/sport_psychology/) | Motivation, confidence and leadership: Weiner's attribution and learned helplessness, Bandura's self-efficacy, goal setting, Atkinson's achievement motivation, Chelladurai and Fiedler | Open `sport-psychology.html` |

## Music

Standard level follows GCSE Music (with the GCSE Physics of sound); Advanced
follows A level Music and A level Physics (stationary waves, beats). Every page
plays its sounds with the Web Audio API: press Play, and use headphones in class.
The audit of the earlier music pack is kept in [`music/original_audit/`](music/original_audit/).

| Folder | What it is | How to run |
|---|---|---|
| [`music/inside_sound/`](music/inside_sound/) | Inside a Sound ★: compressions and rarefactions, oscilloscope traces, waveforms and harmonics, decibels, speed of sound in air, water and steel | Open `inside-sound.html` |
| [`music/strings/`](music/strings/) | Strings ★: f = (1/2L)√(T/μ), frets, plucking position and missing harmonics, pluck, strike and bow, the sonometer practical, stiff strings | Open `strings.html` |
| [`music/air_columns/`](music/air_columns/) | Air Columns ★: open and closed pipes, odd harmonics, finger holes, overblowing, temperature and tuning, end correction, resonance tube | Open `air-columns.html` |
| [`music/build_timbre/`](music/build_timbre/) | Build a Timbre ★: Fourier synthesis, instrument presets, ADSR envelope, spectral centroid, the missing fundamental, autocorrelation pitch | Open `build-timbre.html` |
| [`music/pitch_intervals/`](music/pitch_intervals/) | Pitch and Intervals ★: keyboard and stave, interval names and spelling, equal temperament against just intonation, beats, consonance and roughness | Open `pitch-intervals.html` |
| [`music/rhythm_metre/`](music/rhythm_metre/) | Rhythm and Metre ★: step sequencer, BPM, simple, compound and irregular metres, backbeat, syncopation score, swing, polyrhythm, human timing | Open `rhythm-metre.html` |
| [`music/harmony_cadences/`](music/harmony_cadences/) | Harmony, chords and cadences: Roman numerals and inversions, automatic four-part voicing on a grand stave, voice-leading rules, the four cadences, chromatic chords | Open `harmony-cadences.html` |
| [`music/keys_modulation/`](music/keys_modulation/) | Keys, scales and modulation: major, minor, modes, pentatonic, blues and whole-tone scales, the circle of fifths, key finding and modulation | Open `keys-modulation.html` |
| [`music/structure_texture/`](music/structure_texture/) | Structure and texture: binary, ternary, rondo, variations, AABA, verse–chorus and sonata form; monophonic to heterophonic textures; a self-similarity map | Open `structure-texture.html` |
| [`music/modern_techniques/`](music/modern_techniques/) | Twentieth-century techniques: tone rows and the 12 × 12 matrix (P, R, I, RI), Reich's phasing, Glass's additive process | Open `modern-techniques.html` |

## History (OCR H505)

A newer subject. History is a weaker fit for simulation than the sciences, so
only models that genuinely teach are built: each one shows how far an outcome
depended on its causes and on people's choices, and is honest about the rough
figures behind it. Standard level is GCSE History; Advanced follows OCR A level
History A (H505), with spec tags for the relevant units.

| Folder | What it is | How to run |
|---|---|---|
| [`history/population_and_famine/`](history/population_and_famine/) | Population and Famine ★: Malthus's positive and preventive checks, the Black Death and wages, Ireland 1781–1901 against the census, the blight, relief, exports, emigration and the post-Famine decline | Open `population-and-famine.html` |
| [`history/arms_race_and_alliances/`](history/arms_race_and_alliances/) | Arms Races and Alliances ★: Richardson's equations for the Anglo-German naval race and the nuclear arms race (fear against fatigue, arms control), and the July Crisis as a chain of chances: blank cheque, alliances, the Schlieffen Plan, mediation | Open `arms-race-and-alliances.html` |
| [`history/revolutions_and_unrest/`](history/revolutions_and_unrest/) | Revolutions and Unrest ★: Granovetter's crowd thresholds (one person can stop a riot), Epstein's rebellion model (grievance = hardship × (1 − legitimacy), arrest risk, prison), Russia 1905 and 1917 as events, hidden grievance, sudden against gradual loss of legitimacy | Open `revolutions-and-unrest.html` |
| [`history/great_depression/`](history/great_depression/) | The Great Depression ★: the Wall Street Crash, bank runs and the money multiplier, the gold standard, austerity against deficit spending, the 1937 recession; USA and Germany against real GDP and unemployment, with the Nazi vote | Open `great-depression.html` |

## Photography (AQA 7206)

Standard level follows AQA GCSE Art and Design: Photography (8206); Advanced
follows AQA A level Art and Design: Photography (7206), whose subject content
asks for viewpoint, composition, aperture, depth of field, shutter speed and
movement, lenses, lighting, film and digital processes.

| Folder | What it is | How to run |
|---|---|---|
| [`photography/exposure_triangle/`](photography/exposure_triangle/) | The Exposure Triangle ★: f-stops, shutter and ISO with a live histogram and meter, M/A/S/P modes, Sunny 16, depth of field and the circle of confusion, motion blur, camera shake, photon noise; film's characteristic curve, development time, temperature and pushing | Open `exposure-triangle.html` |
| [`photography/lens_optics/`](photography/lens_optics/) | Lenses and Perspective ★: focal length and field of view, crop factors (APS-C, Micro Four Thirds, phone), perspective depends on viewpoint ('compression'), lens extension, magnification and macro, depth of field at equal framing | Open `lens-optics.html` |
| [`photography/light_and_colour/`](photography/light_and_colour/) | Light and Colour ★: black-body colour temperature, white balance and casts, grey-world auto white balance, additive RGB and subtractive CMY mixing, inverse square law, key and fill lights, lighting ratios, hard and soft shadows | Open `light-and-colour.html` |
| [`photography/composition_and_sampling/`](photography/composition_and_sampling/) | Pixels, Compression and Composition ★: resolution and print size at 72–300 dpi, sampling, the Nyquist limit and moiré, anti-aliasing filters, bit depth, banding and dither, JPEG (DCT, quantisation, blocks, PSNR, generation loss), cropping with thirds, golden section and aspect ratios | Open `composition-and-sampling.html` |

## Design and Technology

Standard level follows AQA GCSE Design and Technology (8552); Advanced follows
AQA A level Design and Technology: Product Design (7552). Engineering
structures and earthquakes are in the Engineering section.

| Folder | What it is | How to run |
|---|---|---|
| [`design_technology/materials_properties/`](design_technology/materials_properties/) | Materials ★: tensile tests of 17 materials, stress, strain, Young's modulus, yield, UTS, ductility, toughness, work hardening and annealing, design briefs, factor of safety, selection charts | Open `materials-properties.html` |
| [`design_technology/manufacturing_processes/`](design_technology/manufacturing_processes/) | Manufacturing ★: 3D printing, laser cutting, CNC, vacuum forming, injection moulding, tooling and cost per unit, scales of production, break-even quantity, tolerances, rejects, control charts, Cpk | Open `manufacturing-processes.html` |
| [`design_technology/ergonomics_anthropometrics/`](design_technology/ergonomics_anthropometrics/) | Ergonomics ★: anthropometric data, percentiles, normal distribution, clearance, reach and adjustability, mixed populations, children, small surveys against published data | Open `ergonomics-anthropometrics.html` |

## Religion, Philosophy and Ethics

Standard level follows GCSE Religious Studies; Advanced follows OCR A level
Religious Studies (H573): Philosophy of religion, Religion and ethics, and
Developments in Christian thought. These pages model arguments and theories
so that students can test them; they take no side.

| Folder | What it is | How to run |
|---|---|---|
| [`religious_studies/ethical_dilemmas/`](religious_studies/ethical_dilemmas/) | Ethical theories ★: natural law and double effect, Kant, act and rule utilitarianism, hedonic calculus, situation ethics; trolley cases, lying, euthanasia, whistleblowing; a society of promises | Open `ethical-dilemmas.html` |
| [`religious_studies/argument_validity/`](religious_studies/argument_validity/) | Arguments ★: deductive and inductive, validity and soundness, syllogisms and Venn diagrams, fallacies, existential import; ontological, cosmological and teleological arguments as premise chains | Open `argument-validity.html` |
| [`religious_studies/problem_of_evil/`](religious_studies/problem_of_evil/) | Problem of evil ★: logical and evidential problems, the inconsistent triad, free will defence, Augustine, Irenaeus and Hick (soul-making, epistemic distance), Rowe's fawn and Bayes, sceptical theism | Open `problem-of-evil.html` |

## Computer Science (Cambridge 9618)

Standard level follows Cambridge International AS Level Computer Science (9618, Papers 1–2); Advanced follows the A Level (Papers 3–4).

| Folder | What it is | How to run |
|---|---|---|
| [`computing/sorting_algorithms/`](computing/sorting_algorithms/) | Sorting Algorithms: bubble and insertion sort with highlighted pseudocode (9618 style), merge sort and quick sort, comparison and move counters, random/nearly sorted/reversed data, a race, and Big O curves (Cambridge 9618) | Open `sorting-algorithms.html` |
| [`computing/searching_and_hashing/`](computing/searching_and_hashing/) | Searching and Hashing: linear and binary search animated with comparison counts and O(n) against O(log n); hash tables (A Level) with key MOD size, collisions, linear probing and chaining, probes against load factor, and the birthday problem (Cambridge 9618) | Open `searching-and-hashing.html` |
| [`computing/pathfinding/`](computing/pathfinding/) | Pathfinding: Dijkstra's algorithm and A* (Manhattan heuristic) on an editable grid with walls and mud, the priority queue and g + h = f values, greedy best-first for comparison, and Dijkstra's distance table on a small exam-style graph (Cambridge 9618 A Level AI) | Open `pathfinding.html` |
| [`computing/data_structures/`](computing/data_structures/) | Data Structures: stack (overflow and underflow), circular queue (MOD wrap-round), linked list in an array with StartPointer and a free list, and binary search trees with traversals and search cost (Cambridge 9618) | Open `data-structures.html` |
| [`computing/logic_gates/`](computing/logic_gates/) | Logic Gates and Circuits: gate symbols with clickable inputs and highlighted truth tables, a circuit from an expression, half and full adders, NAND-only XOR, an SR flip-flop with feedback, a 4-bit ripple-carry adder and Karnaugh maps (Cambridge 9618) | Open `logic-gates.html` |
| [`computing/cpu_fetch_execute/`](computing/cpu_fetch_execute/) | CPU: Fetch–Decode–Execute: a Von Neumann CPU stepping through register transfer notation with registers and buses lit up; an editable Cambridge 9618 assembly program (LDM, LDD, LDI, LDX, STO, ADD, CMP, JPN, AND, LSL…) with addressing modes and bit manipulation; pipelining at A Level | Open `cpu-fetch-execute.html` |
| [`computing/binary_and_floating_point/`](computing/binary_and_floating_point/) | Binary and Floating Point: clickable bits with unsigned, two's complement, hex, BCD and ASCII views; binary addition with carries, carry and overflow flags; A Level normalised floating point (two's complement mantissa and exponent), range against precision, rounding errors and overflow/underflow (Cambridge 9618) | Open `binary-and-floating-point.html` |
| [`computing/networking_and_encryption/`](computing/networking_and_encryption/) | Networks and Encryption: packet switching on a router network (independent routes, out-of-order arrival, loss and TCP retransmission, reassembly by sequence number) against circuit switching; Caesar and Vigenère ciphers with frequency analysis; toy RSA key pairs and a digital signature (Cambridge 9618) | Open `networking-and-encryption.html` |
| [`computing/packet_switching/`](computing/packet_switching/) | Packet Switching Lab: a discrete-event network of 11 routers with routing tables (Dijkstra, static or adaptive), store-and-forward, queues and buffer loss, a sliding window and re-sending, reassembly by sequence number, link failures and a routing loop with the hop limit; circuit switching with setup, reserved links and utilisation; analytic checks (Cambridge 9618 §14.2) | Open `packet-switching.html` |
| [`computing/neural_networks_and_ml/`](computing/neural_networks_and_ml/) | Neural Networks and Machine Learning: supervised learning on 2D data (line, XOR, circle, spiral) with a single neuron or a hidden layer trained by back-propagation; decision boundary, weights diagram, loss and accuracy curves, learning rate, training against test data and overfitting (Cambridge 9618 A Level AI) | Open `neural-networks-and-ml.html` |
| [`computing/turing_and_fsm/`](computing/turing_and_fsm/) | State Machines and Turing Machines: state-transition diagrams with start and accepting states driven by your input (vending machine, door lock, divisible by 3, ends in 01), and Turing machines with tape, head and rule table (binary increment, unary addition, busy beaver) (Cambridge 9618 AS 12.2, Turing machines beyond) | Open `turing-and-fsm.html` |

## Psychology (AQA 7182)

Standard level follows AQA AS Psychology (7181); Advanced follows AQA A level Psychology (7182). Every simulation runs a class of simulated participants, so results vary like real data.

| Folder | What it is | How to run |
|---|---|---|
| [`psychology/memory_models/`](psychology/memory_models/) | Models of Memory: the multi-store model with a rehearsal buffer (sensory register, STM slots, LTM) producing the serial position curve; Glanzer and Cunitz, Peterson and Peterson, digit span and chunking, and working-memory dual tasks, all run on a class of simulated participants (AQA 7182) | Open `memory-models.html` |
| [`psychology/forgetting_curve/`](psychology/forgetting_curve/) | Forgetting: the forgetting curve with massed, spaced and expanding revision; proactive and retroactive interference against similarity; context- and state-dependent retrieval failure in a 2 × 2 design like Godden and Baddeley, with means, SDs and effect sizes (AQA 7182) | Open `forgetting-curve.html` |
| [`psychology/conformity_obedience/`](psychology/conformity_obedience/) | Social Influence: Asch's conformity study with group size, unanimity, difficulty and private answers; Milgram's obedience study and its variations (proximity, location, uniform, rebel peers); minority influence and the snowball effect as an agent model (AQA 7182) | Open `conformity-obedience.html` |
| [`psychology/conditioning/`](psychology/conditioning/) | Learning: Conditioning: Pavlov's dog with a Rescorla–Wagner learning curve, extinction, spontaneous recovery and a generalisation gradient; a Skinner box rat on continuous, fixed/variable ratio and interval schedules with a cumulative record and the partial reinforcement extinction effect (AQA 7182) | Open `conditioning.html` |
| [`psychology/research_methods/`](psychology/research_methods/) | Research Methods: Inferential Tests: simulated studies with independent groups, repeated measures or correlation designs and nominal, ordinal or interval data; the AQA decision tree; all eight tests with exact critical values and null distributions; Type I and II errors, power, one- and two-tailed tests (AQA 7182) | Open `research-methods.html` |
| [`psychology/approaches_and_inheritance/`](psychology/approaches_and_inheritance/) | Nature and Nurture: Twin Studies: MZ and DZ twins reared together and apart and adoptees generated from the ACE model; Falconer's formula, concordance rates with a liability threshold and diathesis–stress, the equal environments assumption and selective placement (AQA 7182) | Open `approaches-and-inheritance.html` |
| [`psychology/biopsychology/`](psychology/biopsychology/) | Biopsychology: Synapse, Stress and Rhythms: excitatory and inhibitory synapses onto an integrate-and-fire neuron (spatial and temporal summation, SSRIs, antagonists); fight or flight through the SAM pathway (adrenaline) and HPA axis (cortisol, negative feedback, beta-blockers, chronic stress); A level: the SCN body clock, Siffre's cave and jet lag on an actogram (AQA 7182; the nerve impulse itself is in medical/nerve_impulse) | Open `biopsychology.html` |
| [`psychology/attachment_strange_situation/`](psychology/attachment_strange_situation/) | Attachment: The Strange Situation: Ainsworth's seven episodes for simulated secure, avoidant and resistant infants (exploration, stranger and separation anxiety, reunion, hidden arousal), caregiver sensitivity, cultural variation against van IJzendoorn and Kroonenberg, sampling variation; Schaffer and Emerson's stages and multiple attachments with responsive v present carers (AQA 7182) | Open `attachment-strange-situation.html` |

## Where the old repositories went

`engineering/fluid_dynamics/` (now retired), `chemistry/chem_sims/` (now retired) and `physics/physics_sims/` (now retired)
were moved here from their own repositories (`tb861123/Fluid_dynamics`,
`tb861123/chem_sims` and `tb861123/physics-sims`) with their full commit
history. Use `git log --follow -- <folder>` to see a project's history. The Python
fluid dynamics app has since been replaced by `engineering/aerofoil_flow/`;
its code is still in the history. The WJEC Streamlit app has likewise been
replaced by the single-file physics simulations (every one of its 28 pages
was converted or merged), and so has the Edexcel iGCSE chemistry app: its
20 pages became the single-file chemistry simulations.
