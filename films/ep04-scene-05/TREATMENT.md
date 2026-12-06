# TREATMENT — Episode 4, Scene 5: "The Machine Was Screaming"

- **Style**: `styles/oscilloscope-math/STYLE.md` (P31 green phosphor electron beam on `#010402`/`#0B2412`, dotted refining graticule, CH2 amber `#FFB547` measurement cursors, white-hot `#E6FFEC` cores, crisp HUD typography, WebGL2 4-level Gaussian bloom + soft shoulder; CH3 crimson `#FF3B30` strictly for the Dive 80 fault boundary, critical delamination peaks, and the final `HULL KEPT IN SERVICE` stamp).
- **Format**: 85.0 s, 1920×1080 (16:9), 24 fps (`2,040` frames).
- **Voice**: `en-US-BrianMultilingualNeural` (Microsoft Neural via `edge-tts`), rate `-5%`, mastered to **−14 LUFS**, true peak ≤ −1.0 dBTP, with an exact **0.600 s acoustic pause** at `"..."`.
- **Subtitles**: Single-language English burned in at bottom-left (`STIX Two Text`, vertical light bar, soft dark scrim) + identical `subtitles_en.srt`.

---

## 1. Three Candidate Structures (and Choice)

1. **Forensic Instrument Audit (CHOSEN)**
   Open with instant phosphor ignition (`≥ 0.15` luminance at `t = 0.0`, no black frame) onto the Real-Time Monitoring System schematic: 5-layer vector hull ring instrumented with 4 strain gauges (`SG-1..SG-4`) and radiating acoustic emission waves, paired with the live acoustic trace and amber `"PROMISED MARGIN"` cursor. Beam-write the title `"Real-Time Monitoring"` in STIX outlines, then execute **text-into-geometry** morphing the title contours straight into the calibrated depth axis (`d/d₀`) while the top-left HUD equation `ε(d) = k · d` lights glyph-by-glyph. Sweep the clean, predictable **pre-Dive 80 linear curve** (`Dives 1–79`) across the graticule. At Dive 80, an acoustic snap bursts white-hot and slices a **vertical RED Dive 80 line (`DIVE 80 · LOUD BANG`)** from top to bottom across the glass, cutting the music dead into **Silence #1** for the exact **0.600 s pause at `"..."`**. Freeze the beam (`STOP`) and execute a **6.5× logarithmic knob-zoom dive** as the graticule refines (`0.50 → 0.10 ε/div`) and **CH2 Amber cursors** snap onto `PRE-80 BASELINE (0.000)` and `POST-80 SHIFT (+0.340)`, rewriting the top-left formula to `ε(d) = ε₀ + k · d + Δεₙₗ(d)`. Pull back across the amber-bracketed **`SHALLOW DEPTH ZONE`** as post-Dive 80 strain erupts into jagged **non-linear shallow-depth spikes**, then **match-cut** onto a 4-channel stacked hull matrix (`SG-1 FWD` .. `SG-4 AFT`) beside the hull cross-section. Push in as the 5 concentric carbon-fiber plies separate radially while acoustic spikes scream. Cut dead into **Silence #2** (`STOP`), pull back over the complete Dive 1–88 forensic timeline exposing OceanGate's dim dashed `"FLAWED LINEAR FIT"`, advance through Dives `81..88`, and strike the glass with the glowing crimson phosphor **`RED STAMP: HULL KEPT IN SERVICE`**, holding illuminated cleanly to `85.00 s` (no CRT power-off — reflecting that the hull was never retired).
   - *Why chosen*: Honors every retention beat in exact chronological logic (clean linear → vertical red Dive 80 line → permanent baseline shift → non-linear shallow spikes → `HULL KEPT IN SERVICE`), hits a distinct visual beat every 5–8 seconds across 85.0 s, deploys 7 camera moves and 5 native Oscilloscope Math moves, and differs cleanly from `DEMO.md` on all 6 dimensions.

2. **Pure Chronological Dive-by-Dive Slideshow (Rejected)**
   Play sequential single-dive sweeps from Dive 75 through Dive 88 at a fixed camera scale.
   - *Why rejected*: Repetitive static framing fails the multi-move camera grammar, lacks the macro 6.5× knob-zoom shock on the permanent baseline jump, and cannot show multi-location hull correlation at once.

3. **Split-Screen Pre-80 vs. Post-80 Comparison from Frame 1 (Rejected)**
   Display pre-Dive 80 and post-Dive 80 curves side-by-side throughout the whole film.
   - *Why rejected*: Spoils the Dive 80 rupture and baseline shift before establishing the clean Hookean promise, undercutting the 0.600 s pause and the forensic reveal.

---

## 2. Logline & Arc

- **Logline**: OceanGate's own Real-Time Monitoring sensors recorded a permanent baseline shift and shallow-depth non-linear spikes across Titan's hull right after Dive 80—yet flawed analysis kept the damaged hull diving.
- **Arc**:
  - **Promise (0–15 s)**: RTM instrumentation schematic (strain gauges + acoustic sensors) promising early warning long before failure.
  - **Baseline Truth (15–32 s)**: Title morphs into calibrated axes; pre-Dive 80 strain response tracks smooth, predictable linearity (`ε = k·d`).
  - **Rupture & Turn (32–47 s)**: Loud bang on Dive 80 slices a vertical red fault line (`0.600 s` silence) → `STOP` + 6.5× knob zoom measures permanent `Δε₀ = +0.340` shift via CH2 amber cursors.
  - **Escalation (47–68.5 s)**: Abnormal non-linear spikes erupt at shallow depths across 4 hull locations (`SG-1..SG-4`) as the 5 carbon-fiber layers separate under acoustic overload.
  - **Indictment (68.5–85.0 s)**: Silence #2 → panoramic pull-back reveals OceanGate's flawed linear fit ignoring Dives 81–88 → **`RED STAMP: HULL KEPT IN SERVICE`** locks onto the screen through `85.00 s`.

---

## 3. Benchmark & Differentiation vs. `DEMO.md`

- **Benchmark (grammar only)**: Classic Tektronix P31 phosphor lab oscillography and structural-health non-destructive testing (NDT) strain-vs-load telemetry plots.
  - *Learn*: Let dark `#010402` glass isolate pure emitted vector traces; derive every readout dynamically from the plotted curve; give measurements their dedicated CH2 amber hue.
  - *Do not take*: Front-panel bezels, instrument brand logos, generic flat UI dashboards, or unverified raw microstrain numbers.

| Dimension | `styles/oscilloscope-math/DEMO.md` | This Film (`ep04-scene-05`) |
|---|---|---|
| **Structure** | Mathematical mystery: how circles roll a square wave | Forensic engineering audit: sensor promise → rupture → evidence → indictment |
| **Opening** | Cold-open dot igniting into an ideal 1 Hz square wave | Instant RTM 5-layer hull sensor schematic & live acoustic waveform |
| **Signature Shot** | Corner spike thinning as 400 Fourier circles pile up | 4-channel multi-location strain matrix + 5-ply concentric delamination scream |
| **Camera Path** | Beam follow → epicycle ride → match cut → 14× corner dive → pull-back | Log push into hull ring → pull-back to axis → beam pan → 6.5× discontinuity dive → shallow sweep → match cut to 4-ch matrix → panoramic Dive 1–88 pull-back |
| **Score Shape** | 96 BPM A minor resolving to bright A major at ending | 84 BPM D minor shifting from pure sine telemetry to dissonant overtone spikes, Silence #1 at Dive 80, Silence #2 before NTSB verdict, unresolved D–Eb–A ending |
| **Ending** | Pull-back + Gibbs phenomenon title + CRT power-off to dot | Locked panoramic Dive 1–88 timeline + crimson phosphor `HULL KEPT IN SERVICE` stamp held illuminated (no power-off) |

---

## 4. Shot List (7 Camera Moves, 4 Coordinate Views)

| Shot | Time | Framing & View | Camera Move | Transition In | Why Shot This Way |
|---|---|---|---|---|---|
| **S1: RTM Schematic** | `0.00 – 15.00 s` | View 1: 5-ply hull ring + acoustic oscilloscope strip | Log push-in (`1.0× → 1.85×`) onto `SG-1..4` ring, then gentle lift | Instant phosphor ignition (no black frames) | Immediately visualizes strain gauges + acoustic sensors + promised warning margin |
| **S2: Text → Axis & Pre-80 Linear** | `15.00 – 32.00 s` | View 2: Calibrated `ε(d)` vs `d/d₀` graph | Pull-back (`1.85× → 0.95×`) onto axis, then smooth beam-tracking pan (`1.15× → 0.95×`) | **Text-into-geometry** morph from `"Real-Time Monitoring"` straight onto depth axis | Turns title directly into the coordinate baseline; smooth pan emphasizes Hookean repeatability across Dives 1–79 |
| **S3: Dive 80 Red Line & Baseline Dive** | `32.00 – 47.00 s` | View 2: Dive 80 vertical rupture → `d/d₀ = 0` origin discontinuity | Shock jolt at Dive 80 bang → `STOP` → **6.5× logarithmic knob-zoom dive** (`0.95× → 5.80×`) | **Vertical red Dive 80 line** slices screen + **Silence #1 (0.600 s)** | Forces the viewer's eye into the micro-discontinuity where pre-80 (`0.000`) and post-80 (`+0.340`) no longer meet |
| **S4: Shallow-Depth Spikes** | `47.00 – 57.00 s` | View 2: Post-Dive 80 shallow zone (`d/d₀ < 0.35`) | Pull-out (`5.80× → 1.05×`) sweeping across amber shallow-depth bracket | Smooth zoom pull-out from cursor measurement | Contrasts the calm shallow-depth expectation against violent non-linear spikes |
| **S5: Multi-Location Matrix & Delamination** | `57.00 – 68.50 s` | View 3: Left hull cross-section + 4 stacked `SG-1..4` traces | Locked wide matrix (`1.0×`), then tight push (`1.0× → 1.65×`) into separating 5-ply wall | **Match cut** from spiking shallow curve onto 4 synchronized hull channels | Proves abnormal response occurred across multiple hull spots as plies physically separated |
| **S6: Flawed Analysis & Red Stamp** | `68.50 – 85.00 s` | View 4: Full Dive 1–88 panoramic timeline | `STOP` (**Silence #2**) → panoramic pull-back (`1.65× → 0.88×`) → locked verdict frame | `STOP` freeze + smooth panoramic pull-back | Reveals the whole chain of evidence side-by-side (`Pre-80`, `Dive 80`, `Δε₀`, `Shallow Spikes`, `Flawed Fit`) before branding `HULL KEPT IN SERVICE` |

---

## 5. Beat Sheet (Visual Beat Every 5–7.5 Seconds)

*(Exact second marks align to measured `en-US-BrianMultilingualNeural` word timestamps in `src/timeline.js`.)*

| Beat | Target Window | Visual Action & On-Screen Copy |
|---|---|---|
| **B01** | `0.00 – 6.50 s` | Phosphor ignites into RTM 5-ply hull ring (`SG-1..4`), `REAL-TIME MONITORING` title traces in, `"PROMISED EARLY WARNING"` amber threshold line |
| **B02** | `6.50 – 15.00 s` | Acoustic emission pulses radiate from fiber nodes (`ACOUSTIC EMISSION`), live acoustic waveform oscillates below; log push into sensor ring |
| **B03** | `15.00 – 20.50 s` | `"Look at the actual data."` — `"Real-Time Monitoring"` morphs point-by-point into calibrated depth axis `d/d₀`; TeX formula `ε(d) = k · d` lights |
| **B04** | `20.50 – 26.50 s` | Pre-Dive 80 green beam sweeps clean linear curve (`PRE-DIVE 80 · SMOOTH & LINEAR`, `DIVE 01 → 40`), zero residual offset |
| **B05** | `26.50 – 32.20 s` | Stacked elastic cycles `DIVE 41 → 79` overlap smoothly with tight repeatability back to `ε = 0.000` |
| **B06** | `32.20 – 38.50 s` | Dive 80 acoustic bang spikes white-hot; blazing **vertical RED line (`DIVE 80 · LOUD BANG`)** cuts top-to-bottom; music drops dead across exact **0.600 s `"..."` pause** |
| **B07** | `38.50 – 47.00 s` | `STOP` flashes; **6.5× knob zoom** dives into `d = 0` origin; **CH2 Amber cursors** measure `Δε₀ = +0.340 · PERMANENT BASELINE SHIFT`; formula updates to `ε(d) = ε₀ + k · d + Δεₙₗ(d)` |
| **B08** | `47.00 – 56.50 s` | Pull-out across amber `SHALLOW DEPTH ZONE` (`d/d₀ < 0.35`); post-80 curve erupts with **non-linear shallow-depth spikes** (`PEAK +1.22` vs `+0.19` linear) |
| **B09** | `56.50 – 62.50 s` | Match cut to **4-channel stacked hull matrix** (`SG-1 FWD`, `SG-2 MID-PORT`, `SG-3 MID-STBD`, `SG-4 AFT`) beside hull vector diagram (`MULTIPLE HULL LOCATIONS`) |
| **B10** | `62.50 – 68.50 s` | Push into 5-layer cross-section physically separating along crimson delamination fissure (`INTERLAMINAR SEPARATION`) as all 4 acoustic/strain channels scream |
| **B11** | `68.50 – 74.00 s` | `STOP` (**Silence #2** `68.5–70.0 s`) → panoramic pull-back across Dive 1–88 showing dim dashed `"FLAWED LINEAR FIT"` missing the shifted spikes (`NTSB FINDING: FLAWED DATA ANALYSIS`) |
| **B12** | `74.00 – 79.50 s` | Dive counter advances across post-80 red zone (`DIVE 81 → 88`) as damage accumulates (`HULL NOT RETIRED`) |
| **B13** | `79.50 – 85.00 s` | Heavy impact flash burns tilted crimson phosphor **`HULL KEPT IN SERVICE`** stamp (`DIVES 81–88 CONTINUED · NTSB MIR-25-36`); frame holds illuminated cleanly to `85.00 s` |

---

## 6. Cue Map (84 BPM · D Minor · Beat = 0.7143 s)

- **0–15 s (RTM Promise)**: Pure sine pluck arpeggio (`D4–F4–A4–C5`) + soft bowed vibraphone `D5–A5` + `D3` clean signal carrier + clean fiber AE clicks.
- **15–32 s (Pre-Dive 80 Linearity)**: Sweep whoosh on text-to-axis morph + clean octave bass `D2/D3` + rhythmic 8th-note sine telemetry pulse (`D4–A4–F4–A4`).
- **32–38.5 s (Dive 80 Bang & Silence #1)**: Acoustic buildup → broadband **carbon-fiber snap + 48 Hz sub-thump + relay `STOP`** → **music cuts dead** across the exact `0.600 s` pause at `"..."` leaving only faint room air before voice resumes.
- **38.5–47 s (Baseline Shift Dive)**: Descending knob-zoom sweep + 5 detent ticks + sparse low drone (`D2/A2`) + CH2 amber cursor blips (`1760/2640 Hz`).
- **47–68.5 s (Shallow Spikes & Delamination)**: Signal timbre adds odd + inharmonic partials matching screen spikes; glockenspiel sharp minor-second accents (`Eb6/E6`) on shallow peaks; layered cello/synth tension swelling into the 4-channel matrix and fibrous delamination scream cascade.
- **68.5–85.0 s (Silence #2 & Red Stamp)**: `STOP` cuts music dead for **Silence #2** (`68.5–70.0 s`), transitioning into bleak contrabass/vibraphone unresolved `D–Eb–A` cluster; on `"kept diving"`, heavy mechanical relay slam + low 55 Hz thump + brassy tubular bell `D3` brands **`HULL KEPT IN SERVICE`**, sustaining unresolved tension cleanly to `85.00 s`.

---

## 7. Sound Design Table

| Section | Ambience Bed | Main Foley (`events.json`) | Music State |
|---|---|---|---|
| **S1 (0–15 s)** | Scope electrical air + faint 120 Hz phosphor hum | `ignite` relay/chirp, `glyph` ticks, `ae_ping` sonar pings | Clean sine telemetry arpeggio + bowed vibraphone `D5/A5` |
| **S2 (15–32 s)** | Soft scope air | `morph` sweep + thump, steady `sweep_tick` detents | Pure sine `D4–A4` pulse + balanced `D2` bass |
| **S3 (32–47 s)** | Hum drops out into dry silence on Dive 80 | `dive80_bang` snap + 48 Hz thump + `stop` relay → `dive_zoom` sweep/ticks → `cursor` blips | **Silence #1** across `...` pause → sparse `D2/A2` drone |
| **S4 (47–57 s)** | Raised 240/360 Hz electrical tension hum | `spike` crackles, amber threshold blip | Harsh overtone plucks + sharp `Eb6` glockenspiel hits |
| **S5 (57–68.5 s)** | Multi-channel strain stress hum | `matchcut` detent tick, `delam_scream` fibrous tear + AE cascade | Rising minor-second tension + jagged 146.8 Hz carrier |
| **S6 (68.5–85 s)** | Clean lab silence → low room air | `stop` relay, `pull` sweep, Dive 81–88 ticks, **`stamp` heavy relay slam + 55 Hz impact + bell** | **Silence #2** (`68.5–70 s`) → unresolved `D–Eb–A` sustain |

---

## 8. Typography & Subtitle Design

- **Fonts (SIL OFL 1.1, self-hosted in `fonts/`)**:
  - `STIX Two Text` (`Regular` & `Italic`): Beam-traced title `"Real-Time Monitoring"`, top-left formula `ε(d)`, and bottom-left English subtitles (`30 px` italic/regular, clean un-bloomed `#8DFFB0` text over dark scrim, vertical `2 px` light bar at `x=118`).
  - `JetBrains Mono` (`400` / `500`): Top-right aligned `=` instrument HUD (`DIVE`, `d/d₀`, `ε(d)`, `Δε₀`, `d₀/div`, `ε/div`, `RUN/STOP`), amber cursor readouts, channel labels (`SG-1..SG-4`), crimson stamp (`HULL KEPT IN SERVICE`), and subtle source tag `ILLUSTRATIVE MODEL · NTSB MIR-25-36` (`14 px`, bottom-right safe area `x=1858, y=1042`, keeping `y=920..1080` clear of bottom-left subtitles).
