# FACTS · Episode 4, Scene 5: "The Machine Was Screaming"

All factual claims in the narration and on screen come from **NTSB Marine Investigation Report MIR-25-36** (*Implosion of the Submersible Titan*, October 2025).

## 1. Verified Factual Claims (NTSB MIR-25-36)

1. **Real-Time Monitoring (RTM) System**
   - OceanGate equipped Titan's carbon-fiber pressure hull with a Real-Time Monitoring (RTM) system composed of **strain gauges** and **acoustic emission sensors** intended to detect fiber breaks and warn of hull degradation prior to failure.
   - *Voiceover*: "OceanGate promised passengers its Real-Time Monitoring System—strain gauges and acoustic sensors listening for snapping fibers—would give early warning long before failure."

2. **Dive 80 Acoustic Event & Permanent Hull Change**
   - During **Dive 80**, a loud acoustic event ("bang") occurred during ascent.
   - *Voiceover*: "Before Dive 80, the hull's strain response was smooth and predictable. After that loud bang on Dive 80... the baseline shifted permanently."

3. **Post-Dive 80 Strain Gauge Behavior**
   - Following Dive 80, Titan's strain gauges recorded a **permanent baseline shift** and **abnormal, non-linear strain responses even at shallow depths across multiple locations on the hull**.
   - *Voiceover*: "Strain gauges began showing abnormal, non-linear spikes even at shallow depths across multiple spots on the hull. The machine was screaming that its layers had separated."

4. **NTSB Analytical Finding**
   - The NTSB determined that OceanGate's analysis of its RTM monitoring data was fundamentally flawed, failing to recognize progressive hull damage (including interlaminar separation/delamination) or remove Titan from service—allowing dives `81–88` to continue until implosion on Dive 88.
   - *Voiceover*: "Yet the NTSB concluded OceanGate's analysis of its own data was fundamentally flawed—and instead of retiring the hull, they kept diving."

## 2. Mathematical Model on Screen (Real-Time Computed Values)

Because MIR-25-36 describes the physical signatures qualitatively without publishing full raw microstrain CSV time-series tables for every gauge channel, all oscilloscope curves and readouts in `ep04-scene-05` implement an explicit **normalized dimensionless strain-vs-depth model** (`d/d₀ ∈ [0, 1]`, `ε/ε_ref`), clearly labeled on screen as **`ILLUSTRATIVE MODEL · NTSB MIR-25-36`**:

- **Pre-Dive 80 linear curve**: `ε_pre(d) = k · d` (`k = 1.000`, `ε(0) = 0.000`).
- **Post-Dive 80 shifted & non-linear curve**: `ε_post(d) = ε₀ + k · d + Δε_nl(d)` where `ε₀ = +0.340` (primary channel `SG-1`, channel shifts `+0.340, +0.295, +0.410, +0.265` across `SG-1..SG-4`) and `Δε_nl(d)` adds shallow-depth (`d/d₀ ∈ [0.06, 0.36]`) asymmetric delamination spikes plus super-linear drift `0.30 · d^2.3`.
- **Every number displayed in the HUD and CH2 amber cursors** (`ε(d)`, `Δε₀ = +0.340`, `PEAK`, `d₀/div`, `ε/div`) is computed mathematically every frame from the exact functions drawing the phosphor beam (`src/signal.js`).
