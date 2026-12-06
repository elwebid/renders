# TREATMENT — Episode 4, Scene 8: "The Warning on Dive 80" (`films/ep04-scene-08`)

- **Series:** *Zero Margin* — Episode 04 Closing Thesis & Episode 05 (*The 3 Hidden Engineering Flaws*) Bridge
- **Style:** Radar Sweep Documentary (`styles/dark-documentary/STYLE.md`) — Three.js WebGL2 analytic sonar/radar shaders + EffectComposer bloom/grade + 2D Canvas instrument overlay
- **Format:** **34.50 s** (`828 frames` at `24 fps` on ones, strictly `< 35 s`), **1920 × 1080 (16:9)**, single-language **English** (burned-in single-line captions + companion `subtitles_en.srt`), mastered to **−14 LUFS** (true peak ≤ −1.0 dBTP, `mux` grain `0`)
- **Voiceover:** `en-US-BrianMultilingualNeural` (Microsoft Neural via `edge-tts`, `+14%` rate matching Episode 4 Scene 1, 7 Whisper ASR-verified clips totaling `20.851 s`), exact **`0.600 s` pause** at `"strain gauges—"`
- **Source Credit:** Persistent lower-left verbatim attribution `Sources: NTSB MIR-25-36 · USCG MBI CG1788361`
- **Retention Discipline:** Zero-second hook in motion on Frame 1; NO soft outro; stark **`THE WARNING HAPPENED ON DIVE 80. / THE DATA WAS MISREAD.`** closing thesis flash (`15.15–19.65 s`) cutting straight into **14.85 s (`19.65–34.50 s`)** of side-by-side 3D forensic survey footage bridging cleanly to **Episode 5 (The 3 Hidden Engineering Flaws)**.

---

## 1. Three Candidate Structures (and the Choice)

1. **Candidate A — Wide Seafloor Wreckage Fade + Centered 4-Logo List (Rejected)**
   Remain on a single wide *Titan* seafloor silhouette while reciting Dive 80–88, fade to black, then stack four flat text badges for Episode 5.
   - *Why rejected:* Violates the retention rule ("NO soft outro"), breaks `STYLE.md §1` ("never centered title pages, not a keynote"), misses `DIRECTOR.md §8` camera variety, and fails to visualize the bonded strain-gauge shift or the four real 3D vehicles side by side.

2. **Candidate B — Chronological Dive 80–88 Countdown Only + Quick End Slate (Rejected)**
   Spend 28 seconds inside *Titan*'s dive log before flashing four small thumbnails in the last 5 seconds.
   - *Why rejected:* Leaves insufficient screen time to inspect the four closed investigation dossiers (`Bayesian`, `Dali`, `Flight 1282`, `Titan`) and violates `readcheck` hold budgets on the Episode 5 bridge.

3. **Candidate C — Dive 80 Acoustic Bang → Macro Bonded Strain-Gauge Shift → Margin Collapse to Zero → Stark Thesis Flash → 4-Report 3D Side-by-Side Survey Gallery (CHOSEN)**
   - **Shot 1 (`0.00–5.65 s`, Space #1: Abyssal *Titan* — Dive 80 Bang):** Opens *in media res* on Frame 1 with *Titan* descending inside abyssal bathymetric sonar contours (`"Dive 80 Warning"`). On `"loud bang on Dive 80"` (`4.00 s`), an acoustic delamination pulse ignites the 5-layer cutaway crack and radiates three concentric wireframe shock rings (`DIVE 80 · LOUD BANG`).
   - **Shot 2 (`5.65–9.45 s`, Space #2: Macro 5-Layer Hull Wall + Bonded Strain-Gauge Array):** Live 2-renderer **scan wipe** into a curved 5-ply carbon-fiber specimen fitted with **4 physical 3D bonded resistive strain-gauge pads** and coaxial lead harness. On `"permanent shifts"` (`6.30 s`), Layers 2–4 shear upward, flexing the bonded gauge pads and leaving permanent wireframe offset after-images as the unscaled right-hand oscilloscope steps from `PRE-DIVE 80` to crimson `PERMANENT SHIFT`, freezing across **Near-Silence #1 (`0.600 s`, `8.30–8.90 s`)**.
   - **Shot 3 (`9.45–15.15 s`, Space #1: Dive 80→88 Safety Margin Collapse):** **J-cut #1 (`9.12 s`)** + live 2-renderer **scan wipe** back to a tight handheld pressure close-up of *Titan*. The dive counter steps rapidly `DIVE 80 → 88`, the unscaled `SAFETY MARGIN` vertical bar collapses to crimson `MARGIN: 0`, 16 inward radial hydrostatic vectors crush the cylinder, and on `"zero"` (`12.70 s`) the solid hull snaps into 3-lobe wireframe implosion echoes plunging into **Near-Silence #2 (`13.35–15.15 s`)**.
   - **Shot 4 (`15.15–19.65 s`, Space #1 Implosion Freeze — Closing Thesis Flash):** **Hard cut** (with composite/metallic L-cut ring across `15.15 s`) into a stark zero-VO verdict framed right of the drifting wireframe implosion echo. Left-aligned 1 px scan bars write **`THE WARNING HAPPENED ON DIVE 80.`** (`15.20 s`), **`THE DATA WAS MISREAD.`** (`15.75 s`) over a single warm `#F2C48D` accent rule, and **`MIR-25-36 · CG1788361`** (`16.05 s`) — zero narration, stark F-minor verdict chord, zero soft outro.
   - **Shot 5 (`19.65–34.50 s`, Space #4: Four Closed Reports Side-by-Side Survey Gallery — Episode 5 Bridge):** **J-cut #2 (`19.30 s`)** + razor-sharp **vertical sonar cut (`19.65 s`)** into a 4-pedestal forensic radar gallery displaying procedural 3D models of **`01 · BAYESIAN`** (`MAIB 22/2026`), **`02 · MV DALI`** (`NTSB MIR-25-40`), **`03 · FLIGHT 1282`** (`NTSB AIR-25-04`), and **`04 · TITAN`** (`NTSB MIR-25-36`). As Brian names each vessel (`22.90, 23.30, 24.12, 25.28 s`), a left-to-right radar scan plane illuminates each bay with a radial pedestal ping. On `"exact three engineering flaws"` (`27.40–28.22 s`), three horizontal correlation beams (`FLAW 01`, `FLAW 02`, `FLAW 03`) pierce all four vehicles' failure zones simultaneously, settling on a final quad-bay radial ping through `34.50 s`.

### 6-Axis Diff Check vs. Library Demo (`styles/dark-documentary/DEMO.md`)
1. **Structure:** `< 35 s` forensic warning-to-collapse compression → stark zero-VO thesis flash → 4-report 3D cross-case Episode 5 bridge (not a 52 s Apollo 11 storm survival narrative).
2. **Opening:** Frame 1 underwater descent with Dive 80 acoustic shock pulse and 5-layer cutaway (not black-to-night landscape scan of a radio dish).
3. **Signature Shot:** Simultaneous 4-pedestal 3D forensic lineup (*Bayesian*, *MV Dali*, *Flight 1282*, *Titan*) pierced by 3 cross-case horizontal flaw beams (not a CRT TV raster broadcast switch).
4. **Camera Path:** Forward 3/4 abyssal push → macro curved strain-gauge orbit → handheld hydrostatic implosion → slow deliberate verdict pull-back → wide horizontal 4-bay gallery dolly (5 distinct camera moves across 3 distinct 3D spaces; zero Parkes/Moon/globe/room overlap).
5. **Score Shape:** 100 BPM F Minor — hydrophone pulses, composite strain snap, two structural near-silences, stark F-minor verdict chord, ascending 4-report harmonic pings, and unresolved F–G–C suspension (not 96 BPM D Minor → D Major triumph fanfare).
6. **Ending:** Crisp `< 35 s` quad-report correlation freeze holding cleanly illuminated through `34.50 s` with persistent `Sources: NTSB MIR-25-36 · USCG MBI CG1788361` (no soft outro, no fade-to-black studio card).

---

## 2. Logline & Narrative Arc

- **Logline:** OceanGate's *Titan* warned its operators on Dive 80 with an unmistakable loud bang and permanent strain-gauge shifts—yet flawed analysis kept it diving to zero margin, revealing one of three fatal engineering flaws repeating across *Bayesian*, *Dali*, Flight 1282, and *Titan*.
- **Arc:**
  - **Warning (`0.00–9.45 s`):** Dive 80 loud bang on hull (`4.00 s`) → macro bonded strain gauges permanently offset from baseline (`6.30 s`) → Near-Silence #1 (`8.30–8.90 s`).
  - **Collapse (`9.45–15.15 s`):** Flawed analysis drives `DIVE 80 → 88` until safety margin hits zero and hull buckles (`12.70 s`) → Near-Silence #2 (`13.35–15.15 s`).
  - **Verdict (`15.15–19.65 s`):** Zero-VO flash: **`THE WARNING HAPPENED ON DIVE 80. / THE DATA WAS MISREAD.`**
  - **Episode 5 Bridge (`19.65–34.50 s`):** Four closed reports (*Bayesian*, *Dali*, Flight 1282, *Titan*) swept side by side and linked by 3 horizontal flaw beams.

---

## 3. Benchmark (Grammar Only)

- **Reference 1:** Deep-ocean multibeam acoustic arrays and structural health-monitoring strain oscilloscopes (dark ground, strict unscaled baseline vs. permanent offset comparison, razor-thin leading edges).
- **Reference 2:** Investigative cross-case synthesis endings (immediate cut from stark single-case thesis into multi-subject comparative evidence grid with zero soft outro padding).
- **What not to take:** No invented numerical strain values or safety percentages, no third-party trademarks, no LemoLab sign-off.

---

## 4. Shot List (5 Shots · 5 Distinct Camera Moves · 3 Distinct 3D Spaces)

| Shot | Time (s) | Dur | 3D Space | Framing & Angle | Camera Move | Transition In | Why Shot This Way |
|---|---|---|---|---|---|---|---|
| **S1** | `0.00–5.65` | `5.65` | Space #1: Abyssal *Titan* (`3,346 m`) | 3/4 forward-port establishing medium framing Titan over bathymetric depth contours | Slow forward descent push + micro shock jolt at `4.00 s` | Opens **in motion on Frame 1** | Immediate hook; stages the Dive 80 acoustic delamination bang & 3 concentric shock rings clearly on the forward hull |
| **S2** | `5.65–9.45` | `3.80` | Space #2: Macro 5-Layer Wall & Bonded Strain Gauges | Left-of-center macro curved hull wall (>50% frame height) with right dark space for unscaled gauge trace | Smooth curved-wall lateral orbit around center strain pad | Live 2-renderer **scan wipe** (`0.40 s`) | Shows the physical mechanism behind the RTM data: delaminating plies permanently offsetting bonded foil strain gauges |
| **S3** | `9.45–15.15` | `5.70` | Space #1: Abyssal *Titan* (`Dive 80 → 88`) | Tight cylinder close-up (`>50%` frame height) opposite right-hand `SAFETY MARGIN` collapse bar | **Handheld close-up** with rising hydrostatic tremor & implosion jolt | **J-cut #1 (`9.12 s`)** + live **scan wipe** (`0.40 s`) | Viscerally compresses 8 dives of flawed analysis into a shrinking margin bar ending in instantaneous 3-lobe wireframe buckling |
| **S4** | `15.15–19.65` | `4.50` | Space #1 (Implosion Wireframe Freeze) | Wireframe buckled *Titan* echo anchored lower-left third; wide dark right field for thesis | Slow deliberate pull-back and subtle rise | **Hard cut** out of Near-Silence #2 (+ L-cut composite ring) | Zero-VO high-contrast closing thesis flash (`THE WARNING HAPPENED ON DIVE 80. / THE DATA WAS MISREAD.`) with zero soft outro |
| **S5** | `19.65–34.50` | `14.85` | Space #4: Four Closed Reports Side-by-Side Gallery | Wide symmetrical 4-pedestal lineup (*Bayesian*, *Dali*, *Flight 1282*, *Titan*) below top-left Episode 5 header | Wide horizontal survey lateral dolly + subtle architectural pull-back | **J-cut #2 (`19.30 s`)** + **vertical radar cut (`19.65 s`)** | Puts all four procedural 3D vehicles side by side on calibrated pedestals and connects their fault zones with 3 repeating flaw beams |

---

## 5. Beat Sheet (Second by Second, Locked to Measured VO)

| Time (s) | Shot | Visual Beat | Narration & Audio |
|---|---|---|---|
| `0.00–2.20` | S1 | Frame 1 opens in motion (`Titan` descending); `"Dive 80 Warning"` & `"OCEANGATE TITAN · DIVE 80"` scan-write (`0.35–0.55 s`); `Sources: NTSB MIR-25-36 · USCG MBI CG1788361` writes (`0.85 s`). | Hydrophone cold-open ping + contrabass `F2` + bowed vibraphone `F4/C5`; **`v01` (`0.200–1.999`):** *"Titan wasn't an ocean mystery."* |
| `2.25–5.65` | S1 | Leader `"DIVE 80 · LOUD BANG"` writes (`2.30 s`); at **`4.00 s` (`"bang"`)** 5-layer crack flashes crimson, 3 wireframe acoustic shock rings expand, camera jolts. | **`v02` (`2.250–5.211`):** *"Its hull warned the operators with a loud bang on Dive 80"* · Broadband hull delamination bang (`4.00 s`) + low sub thump. |
| `5.65–8.30` | S2 | Live **scan wipe (`5.65 s`)** into macro 5-layer wall & 4 bonded strain gauges; on **`6.30 s` (`"shifts"`)** plies separate, gauge pads turn crimson with baseline wireframe ghosts, right oscilloscope steps permanently to `PERMANENT SHIFT`. | **`v03` (`5.800–8.270`):** *"and permanent shifts in its own strain gauges—"* · Scan wipe surge + dry composite creak + baseline shift tone (`6.30 s`). |
| `8.30–9.45` | S2 | **NEAR-SILENCE #1 (`8.30–8.90 s`, exact `0.600 s`):** Specimen & oscilloscope freeze on `PERMANENT SHIFT` while `"BONDED SENSOR"` holds. | Drops cleanly to near-silence; lone high sonar tick (`8.55 s`); **J-cut #1 (`9.12 s`)** swells abyssal pressure rumble. |
| `9.45–13.35` | S3 | Live **scan wipe (`9.45 s`)** into tight *Titan*; dive counter increments `DIVE 80 → 88`; `SAFETY MARGIN` bar shrinks toward zero; 16 radial hydrostatic vectors crush inward; at **`12.70 s` (`"zero"`)** hull snaps into 3-lobe implosion shells & `MARGIN: 0`. | **`v04` (`9.450–13.197`):** *"and flawed analysis kept it diving until the safety margin hit zero."* · Rapid dive clicks (`80..88`), rising cellos/tremolo, cavitation snap + timpani `F2` (`12.70 s`). |
| `13.35–15.15` | S3→S4 | **NEAR-SILENCE #2:** Implosion shells drift slowly in quiet abyss; **L-cut** composite/metallic ring carries cleanly across the `15.15 s` hard cut. | Drops to hushed tone (`13.35 s`) + lone harp `Ab4` (`13.80 s`) + L-cut ring across `15.15 s`. |
| `15.15–19.65` | S4 | **CLOSING THESIS FLASH (Zero VO):** 1 px scan bars write **`THE WARNING HAPPENED ON DIVE 80.`** (`15.20 s`), **`THE DATA WAS MISREAD.`** (`15.75 s`) with warm `#F2C48D` rule, and **`MIR-25-36 · CG1788361`** (`16.05 s`). | Stark F-minor verdict chord (`15.20 s`: contrabass `F2`, cellos, bowed vibraphone `F4/C5/Ab4`, dry timpani) · **J-cut #2 (`19.30 s`)** brings quad-radar sweep swell. |
| `19.65–22.85` | S5 | **Vertical sonar cut (`19.65 s`)** into 4-pedestal survey gallery; top-left writes `NEXT · EPISODE 05` / `The 3 Hidden Engineering Flaws` / `4 CLOSED REPORTS · SIDE BY SIDE`. | **`v05` (`19.900–22.629`):** *"Next, we put all four closed reports side by side—"* · Vertical radar sweep + dark survey bed. |
| `22.90–26.20` | S5 | Left-to-right radar beam ignites each 3D vessel + pedestal ping + dossier tag on exact word cues: **`22.90 s` Bayesian**, **`23.30 s` Dali**, **`24.12 s` Flight 1282**, **`25.28 s` Titan**. | **`v06` (`22.900–25.795`):** *"Bayesian, Dali, Flight 1282, and Titan—"* · 4 ascending sonar/glockenspiel bay pings locked to each name! |
| `26.30–34.50` | S5 | Three horizontal flaw beams (`FLAW 01` `27.40 s`, `FLAW 02` warm `27.82 s`, `FLAW 03` `28.22 s`) pierce all 4 vehicles' fault nodes; final quad-bay radial ping at `30.70 s` holds cleanly illuminated through `34.50 s`. | **`v07` (`26.300–30.550`):** *"to expose the exact three engineering flaws repeating across every single one."* · 3 crisp flaw-lock clicks, final quad radial ping (`30.70 s`), unresolved `F4–G4–C5` bowed vibraphone chord settling to `34.50 s`. |

---

## 6. Cue Map (100 BPM · `BEAT = 0.600 s` · Key: F Minor)

| Section | Time (s) | Instrumentation (CC0 Samples via `core/audio/sampler.py`) | Key Hit Points |
|---|---|---|---|
| **I. Dive 80 Bang** | `0.00–5.65` | Contrabass `F2/C3`, bowed vibraphone `F4/C5`, hydrophone sonar pings | `0.04` cold open; `4.00` Dive 80 delamination bang |
| **II. Strain Gauge Shift** | `5.65–8.30` | Muted vibraphone 8th pulse (`F4–C5–Ab4–C5`), contrabass `F2` | `5.65` scan wipe; `6.30` permanent strain shift |
| **Near-Silence #1** | `8.30–8.90` | Drops out cleanly (`0.600 s` = 1 beat); lone high ping `F6` | `8.55` sonar tick; `9.12` J-cut #1 rumble |
| **III. Margin Zero** | `9.45–13.35` | Rising cellos (`F3 → Ab3 → Bb3`), high violin tremolo `C6 → Db6`, timpani `F2` | `9.45` wipe; 8 dive ticks; `12.70` implosion snap |
| **Near-Silence #2** | `13.35–15.15` | Drops to quiet room hush; solitary harp `Ab4`; L-cut composite ring | `13.80` harp `Ab4`; `15.15` hard cut |
| **IV. Closing Thesis** | `15.15–19.65` | Stark F-minor verdict chord (contrabass `F2`, cellos `C3/Ab3`, bowed vibraphone `F4/C5`, dry timpani, harp `C5`) | `15.20` thesis punch; `19.30` J-cut #2 radar sweep |
| **V. Ep. 5 Four Cases** | `19.65–34.50` | Contrabass `F2`, sparse vibraphone pulse, 4 ascending glockenspiel bay pings (`F5–Ab5–C6–Eb6`), 3 flaw clicks, unresolved `F4–G4–C5` bowed vibraphone + harp tail | `22.90, 23.30, 24.12, 25.28` bay pings; `27.40, 27.82, 28.22` flaw locks; `30.70` final quad ping |

---

## 7. Sound Design Table

| Section | Ambience Bed | Main Foley (Event-Locked from `events.json`) | Music State |
|---|---|---|---|
| **S1 Dive 80 (`0–5.65 s`)** | Deep abyssal hydrostatic rumble + low hull drone | Cold-open ping (`0.04`), Dive 80 delamination bang + sub thump (`4.00`) | Contrabass `F2/C3` + bowed vibraphone, ducked under `v01`/`v02` |
| **S2 Gauges (`5.65–8.30 s`)** | Metrology lab chamber tone | Scan wipe (`5.65`), composite ply creak + gauge shift chirp (`6.30`) | Vibraphone pulse + `F2`, ducked under `v03` |
| **Silence #1 (`8.30–8.90 s`)** | Drops to −26 dB hush | Lone high sonar tick (`8.55`), J-cut #1 swell (`9.12`) | **Near-silence #1** |
| **S3 Margin (`9.45–13.35 s`)** | Mounting hydrostatic pressure creak | Scan wipe (`9.45`), 9 dive clicks (`80..88`), implosion cavitation snap + sub (`12.70`) | Rising cellos + violin tremolo + timpani, ducked under `v04` |
| **Silence #2 (`13.35–15.15 s`)** | Drops to −26 dB hush | Composite/metallic L-cut ring across `15.15` | **Near-silence #2** + harp `Ab4` |
| **S4 Thesis (`15.15–19.65 s`)** | Clean dark void tone → J-cut radar sweep (`19.30`) | Scan-bar write ticks (`15.20`, `15.75`), verdict radial ping (`15.55`) | Full F-minor verdict chord (zero VO!) |
| **S5 Ep. 5 Bridge (`19.65–34.50 s`)** | Calm forensic radar survey room tone | Vertical cut sweep (`19.65`), 4 bay pings (`Bayesian..Titan`), 3 flaw-beam locks, final quad ping (`30.70`) | Sparse `F2` + bay pings + unresolved `F–G–C` chord, ducked under `v05`–`v07` |

---

## 8. Typography, Subtitles & Source Credit Design

- **Fonts (Self-Hosted SIL OFL 1.1 in `fonts/`):** `IBM Plex Sans` (`200` for title, thesis, large dive digits; `300` for subtitles) & `JetBrains Mono` (`300` for telemetry tags, dossier badges, and verbatim credit).
- **Text Entrance Rule (`STYLE.md §4`):** Every text block and leader tag writes strictly left-to-right via a 1.3 px bright scan bar (`scanWrite`). Zero fades, zero pops, zero centered title pages.
- **Persistent Verbatim Source Credit (`0.85–34.50 s`):** Lower-left (`x = 96, y = 1046 px`), `JetBrains Mono 300`, `14 px`, tracked `+1.4 px`, `#96A2B0`:
  `Sources: NTSB MIR-25-36 · USCG MBI CG1788361`
- **Burned-In Subtitles + `subtitles_en.srt`:** Single-language English, bottom-left (`x = 114, y = 994 px`, cleanly above the source credit), `IBM Plex Sans 300`, `29 px`, `#EEF2F6`, joined by a 1 px `#B3DBFF` vertical hairline over a soft radial `quiet()` patch, completely absent during S4 (`15.15–19.65 s`).
- **No external watermark or studio sign-off.**
