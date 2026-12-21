# TREATMENT — Episode 5, Scene 4: "Flaw #3: The Broken Feedback Loop"

- **Project folder**: `films/ep05-scene-04/`
- **Style**: `styles/oscilloscope-math/STYLE.md` — strict P31 phosphor green electron beam (`#4DFF88`) on near-black screen (`#010402` / `#0B2412` ambient), pale green graticule & crisp UI text (`#8DFFB0`), white-hot cores (`#E6FFEC`), and CH2 amber (`#FFB547`) reserved strictly for measurement cursors, measured deltas/penalties, fault markers, and verdict findings. **No other hues** (no crimson/red, no cyan).
- **Engine**: Deterministic Canvas 2D multi-channel drawing (`chA`: beam/UI/hot core; `chB`: amber/scrim; `chSub`: un-bloomed crisp glass subtitles) + WebGL2 4-level Gaussian bloom, soft shoulder (`k = 0.78`), vignette, and deterministic 8-bit dither.
- **Format**: **90.000 s**, **1920×1080 (16:9)**, **24 fps** (`2,160` frames), `grain = 0`, two-pass `loudnorm` to **−14 LUFS** (true peak ≤ −1.0 dBTP).
- **Narration**: `en-US-BrianMultilingualNeural` (Microsoft Neural via `edge-tts`), rate `-5%`.
- **Subtitles**: Single-language English burned in at bottom-left (`STIX Two Text` italic `28 px`, `#8DFFB0`, vertical `2 px` light bar at `x = 118`, soft dark scrim behind text) + identical companion `subtitles_en.srt`. Zero LemoLab credit or watermark.

---

## 1. Three Candidate Structures (and Choice)

1. **Candidate A — Unified Control-Theory Feedback Bus `H(s) → 0` (CHOSEN)**
   Open directly onto an illuminated closed-loop block diagram (`r(t) → Σ → G(s) → y(t)` with feedback path `H(s)`) displaying the live formula `e(t) = r(t) − H(s)·y(t)`. As narration introduces Flaw #3, the feedback arc snaps open (`H(s) → 0`), mutating the equation and launching a continuous tour across **7 coordinate views / 14 visual beats (5.5–7.5 s each)**:
   - **Act I — Broken Warnings**: *Titan* post-Dive 80 strain shift & flawed linear fit (`5.2×` knob zoom) → *Dali* dual-bus `MANUAL 58 s` vs `AUTO 10 s` (`Δt = 48.0 s LOST`) + Key Bridge vector truss with no rapid evacuation alarm → *Bayesian* flat forecast vs `68+ kt` downburst & `73° AVS` polar knockdown with `0` auto-inflated liferafts.
   - **Silence #1 (`STOP`)** — music cuts dead before post-accident recording failures.
   - **Act II — Broken Recording**: *Flight 1282* polar `2 HR` CVR loop overwriting blowout audio vs `25 HR` NTSB outer ring (`12.5×`) → *Dali* 4-mic bridge channels collapsing into one clipped monoaural sum burying voices, then panning down to the open `ENGINE-ROOM PHONE · UNRECORDED` circuit break.
   - **Silence #2 (`STOP`)** — music cuts dead before the panoramic synthesis.
   - **Closing — 4-Case Broken Feedback Matrix**: Logarithmic pull-back uniting all four cases in one locked oscilloscope grid alongside the beam-traced closing question `"How do engineers break this cycle?"`, held illuminated cleanly to `90.00 s`.
   - *Why chosen*: Honors `STYLE.md`'s mathematical soul (every diagram and readout computed from real control/signal equations), hits a sharp visual beat every 5.5–7.5 s across 90.0 s, spends 6 native moves (`text into geometry`, `knob zoom`, `cursor measurement`, `afterglow`, `match-cut`, `STOP`), and keeps every case legible without clutter.

2. **Candidate B — Permanent 4-Way Split-Screen from Frame 1 (Rejected)**
   Display Titan, Dali, Bayesian, and Flight 1282 in four quadrants throughout the entire film.
   - *Why rejected*: Crushes trace legibility, forfeits logarithmic `5.2×` knob zooms and polar ring reveals, and spoils the Act I → Act II (warning → recording) turn.

3. **Candidate C — Flat Sequential Timeline Cards (Rejected)**
   Play four static chapter slides separated by fade transitions.
   - *Why rejected*: Violates `STYLE.md` §6 (no crossfades, no slide-like page changes) and wastes the oscilloscope camera's ability to move through a live mathematical world.

---

## 2. Logline and Arc

- **Logline**: Across four disasters—*Titan*, MV *Dali*, S/Y *Bayesian*, and Alaska Flight 1282—the feedback loop `H(s)` broke twice: first failing to warn operators in time, then failing to preserve evidence afterward.
- **Arc**:
  - **Setup (`0–12 s`)**: Closed-loop system promise → `H(s) → 0` open-loop snap → title morphs straight into *Titan*'s calibrated axis.
  - **Act I — Warning Failures (`12–54.5 s`)**: *Titan* post-Dive 80 shift missed → *Dali* `48 s` Manual breaker penalty + missing bridge evacuation alarm → *Bayesian* missing downburst alert + `0` auto-inflated liferafts.
  - **Turn / Silence #1 (`54.2–55.6 s`)**: `STOP` relay kills the music before exposing the post-accident blind spot.
  - **Act II — Recording Failures (`55.6–79.5 s`)**: *Flight 1282* `2 HR` CVR overwrites blowout audio vs `25 HR` NTSB demand → *Dali* monoaural VDR collapses 4 mics under alarms + unrecorded engine-room phone.
  - **Ending / Silence #2 (`79.4–90.0 s`)**: `STOP` relay → panoramic pull-back across the 4-Case Broken Feedback Matrix + beam-traced `"How do engineers break this cycle?"` held lit through `90.00 s`.

---

## 3. Benchmark & 6-Axis Differentiation vs. `styles/oscilloscope-math/DEMO.md`

- **Benchmark (grammar only)**: Classic analogue P31 phosphor lab oscillography, control-systems Bode/block-loop diagrams, and 3Blue1Brown-style equation-to-geometry transitions.
  - *Learn*: One mathematical state driving traces, readouts, cursors, and formulas simultaneously; amber reserved strictly for measurement findings; crisp un-bloomed glass typography.
  - *Do not take*: Instrument front panels/bezels, brand logos, decorative cyan/red chrome, or demo story/shots/end card.

| Axis | `styles/oscilloscope-math/DEMO.md` (*The Gibbs Phenomenon*) | This Film (`ep05-scene-04`: *Flaw #3: The Broken Feedback Loop*) |
|---|---|---|
| **Structure** | Single math mystery: rolling a square wave from circles | Cross-disaster engineering audit across 4 systems grouped into warning vs. recording failures |
| **Opening** | Cold-open dot igniting into a 1 Hz square wave | Instant illuminated closed-loop feedback bus `e(t) = r(t) − H(s)·y(t)` snapping open (`H(s) → 0`) |
| **Signature Shot** | Corner spike thinning as 400 epicycles stack | 4-mic VDR collapsing into clipped mono sum → tilt to open phone circuit → panoramic 4-case matrix |
| **Camera Path** | Beam follow → epicycle ride → match cut → 14× corner dive → pull-back | Closed-loop push → morph to Titan → `5.2×` origin dive → dual-bus sweep → bridge pan → wind/polar shift → `2h→25h` polar pull-back → mono tilt → 4-case matrix pull-back |
| **Score Shape** | 96 BPM A minor resolving to bright A major | 90 BPM E minor (`Em → C → Am → B7sus4`), two hard `STOP` silences, unresolved `Em(add9)` question chord |
| **Ending** | Pull-back + phenomenon title + CRT power-off to dot | Locked illuminated 4-Case Broken Feedback Matrix + open closing question (no CRT power-off) |

---

## 4. Shot List (7 Views, 14 Beats, 5.5–7.5 s Each)

*(Exact beat boundaries lock to measured `en-US-BrianMultilingualNeural` word timestamps in `src/timeline.js`.)*

| Beat | Target Window | View & Framing | Camera Move | Native Move / Why |
|---|---|---|---|---|
| **B01** | `0.0–6.0 s` | V1: Closed-loop control bus | Instant phosphor ignition, gentle push (`1.0× → 1.12×`) | Beam writes `"The Broken Feedback Loop"`, live closed-loop pulse circulates |
| **B02** | `6.0–12.0 s` | V1 → V2: Feedback arc snaps | Hold on snap → morph transition (`10.2–12.0 s`) | `H(s) → 0` open-loop break; **text-into-geometry** morphs title onto Titan axis |
| **B03** | `12.0–18.5 s` | V2: Titan strain vs depth | Smooth beam-tracking pan (`0.95× → 1.05×`) | Pre-Dive 80 clean linear vs permanent post-Dive 80 shift + shallow spikes |
| **B04** | `18.5–25.0 s` | V2: Dive 80 origin discontinuity | `STOP` + **5.2× logarithmic knob zoom** (`1.0× → 5.2×`) | Amber cursors measure `Δε₀ = +0.340` against dashed `FLAWED LINEAR FIT` |
| **B05** | `25.0–31.5 s` | V3a: Dali dual 440 V bus | Pull-out / match-cut to dual-trace timeline | `AUTO 10 s` recovers cleanly vs `MANUAL 58 s` staying dead at `0 V` |
| **B06** | `31.5–36.0 s` | V3a: 48 s penalty cursors | `STOP` lock + slight push on gap | Amber cursors bracket `10 s → 58 s`: `Δt = 48.0 s LOST` |
| **B07** | `36.0–41.5 s` | V3b: Key Bridge truss strip | Lateral pan to bridge vector schematic | Live vessel closing vector + amber `NO RAPID EVACUATION ALARM` void over road crew |
| **B08** | `41.5–48.0 s` | V4a: Bayesian wind trace | Match-cut + tracking sweep (`0 → 14 min`) | Flat forecast line vs convective downburst spiking `> 63 kt` (`68.5 kt` peak) |
| **B09** | `48.0–54.5 s` | V4b: Polar heel & liferafts | Push-shift to polar stability protractor | `0° → 73° AVS → 90°` knockdown in `< 15 s`; amber `AUTO-INFLATED LIFERAFTS = 0` |
| **B10** | `55.6–62.0 s` | V5: Flight 1282 polar CVR | **Silence #1** (`54.2–55.6 s`) → lock onto `2 HR` ring | Lap-2 write head erases blowout sector (`OVERWRITTEN · 2 HR LOOP`) |
| **B11** | `62.0–67.0 s` | V5: 2 hr vs 25 hr comparison | Logarithmic pull-back (`1.65× → 0.88×`) | Outer `25 HR NTSB DEMAND` ring swallows inner `2 HR` ring (`12.5×` ratio) |
| **B12** | `67.0–73.5 s` | V6a: Dali 4-mic VDR → mono sum | Match-cut onto 4+1 stacked audio scope | Exact mathematical sum collapses 3 voice bands + alarm into clipped `MONO Σ` |
| **B13** | `73.5–79.5 s` | V6b: Engine-room phone break | Vertical tilt down below VDR rack | Open circuit terminals labeled `ENGINE-ROOM PHONE · UNRECORDED` |
| **B14** | `79.5–90.0 s` | V7: 4-Case Broken Feedback Matrix | **Silence #2** (`79.4–80.8 s`) → panoramic pull-back → locked | All 4 case findings in one oscilloscope grid + `"How do engineers break this cycle?"` held lit |

---

## 5. Cue Map (`90 BPM`, 4/4, E Minor, `beat = 0.6667 s`, `bar = 2.6667 s`)

- **Bars 1–5 (`0.0–12.0 s`) — Loop Promise & Snap**: Pure sine E-minor pluck arpeggio (`E4–G4–B4–D5`) + bowed vibraphone `E5/B5` + `E3` (`164.81 Hz`) carrier; arc-snap click + noise sweep as `H(s) → 0` and title morphs.
- **Bars 5–9 (`12.0–25.0 s`) — Titan Strain Shift**: Clean pulse turning edgy with odd harmonics at Dive 80; descending knob-zoom sweep + 5 detent ticks + amber cursor blips (`1760 / 2640 Hz`).
- **Bars 10–16 (`25.0–41.5 s`) — Dali 48 s Penalty & Bridge**: Mechanical breaker clunk, 60 Hz outage hum under `MANUAL 58 s`, soft rhythmic clock marking seconds lost; **J-cut** downburst wind hiss rises softly at `40.8 s` leading into Bayesian.
- **Bars 16–20 (`41.5–54.2 s`) — Bayesian Downburst & Liferafts**: Filtered broadband wind swell, glockenspiel high alert pings absent (`0`), damped hull heel tick past `73° AVS`.
- **Silence #1 (`54.2–55.6 s`)**: `STOP` relay hard-cuts music, carrier, and hum to dead silence.
- **Bars 21–25 (`55.6–67.0 s`) — Flight 1282 2-hr CVR**: Spare contrabass `E2` + tape-clock ticks + filtered wipe swoosh as lap-2 write head erases blowout audio; **J-cut** alarm-mush harmonic tone starts quietly at `66.4 s` leading into Dali VDR.
- **Bars 25–30 (`67.0–79.4 s`) — Dali Mono VDR & Phone**: Clipped 4-harmonic sum tone illustrating mono masking, hard relay drop to thin open-circuit hiss on engine-room phone.
- **Silence #2 (`79.4–80.8 s`)**: `STOP` relay hard-cuts music and ambience to dead silence.
- **Bars 31–34 (`80.8–90.0 s`) — Panoramic Matrix & Closing Question**: Panoramic pull whoosh + soft tubular bell `E3` + unresolved bowed vibraphone `Em(add9)` (`E4–B4–F#5–G5`) + gentle single sine pulse sustaining cleanly to `90.0 s` (no CRT power-off).

---

## 6. Sound Design Table

| Section | Ambience Bed | Main Foley (`events.json`) | Music State |
|---|---|---|---|
| V1 Loop (`0–12 s`) | Electrical air + faint 120/240 Hz hum | `ignite`, `glyph` ticks, `loop_break` arc snap, `morph` sweep | Pure sine Em pulse + vibes |
| V2 Titan (`12–25 s`) | Scope air + carrier morphs odd | `dive80` crack, `stop` relay, `dive_zoom` sweep/detents, `cursor` blips | Em pulse → low E2/B2 drone |
| V3 Dali (`25–41.5 s`) | Scope air + 60 Hz outage hum | `breaker_drop`, `breaker_auto` tick, `breaker_man` heavy clunk, `alarm_gap` muted double-blip | Clockwork pulse + bass |
| V4 Bayesian (`41.5–54.2 s`) | J-cut wind swell | `wind_burst` sweep, `heel_cliff` sub-thump, `cursor` blip (`0` rafts) | Building tension + glockenspiel |
| **Silence #1 (`54.2–55.6 s`)** | **Dead silence** | `stop` relay click at `54.2 s` | **Hard-cut to zero** |
| V5 Flight 1282 (`55.6–67.0 s`) | Tape clock bed | `cvr_wipe` swoosh, `pull` sweep, `cursor` blip (`12.5×`) | Contrabass E2 + sparse vibes |
| V6 Dali VDR (`67.0–79.4 s`) | J-cut mono alarm hum | `mono_sum` buzz/clip, `phone_cut` open-circuit snap | Clipped harmonic bed → thin hiss |
| **Silence #2 (`79.4–80.8 s`)** | **Dead silence** | `stop` relay click at `79.4 s` | **Hard-cut to zero** |
| V7 Matrix (`80.8–90.0 s`) | Soft calm room air | `pull` sweep, `glyph` ticks, `matrix_lock` subtle chime | Unresolved `Em(add9)` + tubular bell `E3` |

---

## 7. Typography & Safe-Zone Layout

- **Fonts (SIL OFL 1.1, self-hosted in `fonts/`)**:
  - `STIX Two Text` (`Regular` & `Italic`): Beam-traced opening title `"The Broken Feedback Loop"`, closing title `"How do engineers break this cycle?"`, top-left mathematical formulas, and bottom-left English subtitles (`28 px` italic, `#8DFFB0`, vertical bar `x = 118`, soft dark scrim).
  - `JetBrains Mono` (`400` / `500`): Top-right aligned `=` live HUD (`x = 1485..1880, y = 52..185`), amber cursors & verdict tags, polar/axis annotations, and quiet bottom-right source credit (`14 px`, `ILLUSTRATIVE MODEL · NTSB MIR-25-36/40 · AIR-25-04 · UK MAIB 22/2026`, `x = 1860, y = 1044`).
- **Safe Zones**: All diagrams, axes, and labels remain strictly inside `y = 145..895` so they never collide with top-left formulas (`y < 120`), top-right HUD (`y < 190`), bottom-left subtitles (`y > 940`), or bottom-right source credit (`y > 1015`).
