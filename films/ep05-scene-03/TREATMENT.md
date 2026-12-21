# TREATMENT — Episode 5, Scene 3: "Flaw #2: The Unlogged Micro-Defect"

- **Project folder**: `films/ep05-scene-03/`
- **Style**: Exploded Teardown (`styles/teardown/STYLE.md`) — Three.js WebGL2 PBR (`MeshPhysicalMaterial` + `MeshStandardMaterial`), studio warm key + camera-tracking cool rim + overhead softbox + practical fills + procedural studio loft PMREM reflections, 8-tap contact AO, physical CoC depth of field, high-threshold emitter bloom (`threshold = 2.60`), ACES vignette, dark graphite seamless sweep (`#36383d → #232529 → #0d0e10`).
- **Format**: 1920×1080 (16:9), **24 fps** on ones (`2,160` frames), **90.000 s** (`37.5 bars` at `100 BPM`, `1 beat = 0.600 s` exact — locking the required `0.600 s` `"..."` pause to the grid).
- **Language**: Single-language English narration (`en-US-BrianMultilingualNeural`, rate `-5%`) + burned-in bottom subtitles (`Inter 500 32px`, soft shadow, no box) + companion `subtitles_en.srt`.
- **Audio master**: Two-pass `loudnorm` to **−14 LUFS** (true peak ≤ −1.0 dBTP), subtle studio grain `1`.
- **Schematic disclosure** (`STYLE.md` §2): Persistent quiet lower-left monospaced stamp (`pass: true`): `SCHEMATIC MODELS · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36`.

---

## 1. Three Candidate Structures (and Choice)

1. **Candidate A — Unified 3-Station Studio Bench with One Continuous Camera (CHOSEN)**
   Place all three physical specimens on one continuous dark graphite studio floor: **MV *Dali* Terminal Block 381** (`X = -260`), **Alaska Flight 1282 MED Door Plug Bay** (`X = 0`), and **OceanGate *Titan* 5-Layer Carbon-Fiber Hull** (`X = +260`). Open on a 6-second triad sweep, then dolly continuously into each specimen for native 3D macro teardowns (silicone label + spring clamp → 4 missing bolts + 153-flight ratchet creep + Flight 154 blowout → Layer 1/2 voids + Dive 80 split + grinding adhesive dust + Dive 88 local buckling), then crane back to show all three side-by-side as floor **Margin Exhaustion Bars** drain to `0%` on the exact `0.600 s` `"..."` pause, ending with diagnostic warning scan rings fracturing into crimson fault interrupts on Flaw #3.
   - *Why chosen*: Honors `styles/teardown/STYLE.md` §1 & §6 (one continuous studio space, zero split screens, zero cuts to black), turns an abstract cross-disaster thesis into a literal spatial comparison of three unlogged micro-defects, and hits a sharp visual beat every 6.0–7.2 s.

2. **Candidate B — Three Isolated Fade-to-Black Vignettes (Rejected)**
   Fade out between Dali, Flight 1282, and Titan.
   - *Why rejected*: Violates `STYLE.md` §6 ("No cuts to black, no slide transitions, no split screens") and weakens the closing synthesis showing all three margin bars draining together.

3. **Candidate C — 2D Timeline / Fault-Tree Infographic with Small 3D Insets (Rejected)**
   Use a flat engineering briefing board listing dates and counts next to tiny renders.
   - *Why rejected*: Fails `STYLE.md` §1 & §8 (native 3D macro teardowns where numbers live directly on the objects via world-projected leaders and perspective dimensions).

---

## 2. Logline and Arc

- **Logline**: Three tiny, unlogged manufacturing and maintenance defects—a slipped silicone wire label, four omitted bolts, and microscopic inter-layer adhesive voids—quietly spend every ounce of safety margin during normal operation until each machine fails catastrophically.
- **Setup (0–18.6 s)**: Studio triad establishes the myth (*mega-disasters start with mega-failures*), then dives into MV *Dali*'s Terminal Block 381 where a white silicone label blocks Wire 1's blue ferrule from seating—without IR thermal imaging—until engine vibration shakes it free.
- **Turn / Escalation (18.6–65.4 s)**: Continuous rail dolly to Flight 1282 (undocumented Sept 18, 2023 Renton removal leaves 4 missing bolts; 153 normal flights ratchet the door plug upward millimeter by millimeter until Flight 154 blows out at 14,830 ft) and then to *Titan* (inter-layer voids between Layers 1 and 2 split open on Dive 80, grinding 160 instanced adhesive dust particles across 7 dives before local buckling snaps the separated shells at 3,346 m on Dive 88).
- **Ending (65.4–90.0 s)**: Crane pull-back unites all three failed specimens above floor Margin Exhaustion Bars; after an exact `0.600 s` pause at `"..."`, all three drain to `0%`, then warning-system scan rings sweep and fracture into crimson fault interrupts bridging straight into Flaw #3.

---

## 3. Benchmark Comparison

- **References (grammar only)**: Hardware-launch exploded films (staggered axial layer lift, calm continuous orbit timing), forensic engineering teardowns (macro dive straight into the failed mating interface), drafting dimension sheets (ticks drawn in world perspective).
- **Learn**: Disciplined studio lighting hierarchy (dark graphite ground, lifted mid-tone plastics/composites/metals, bright warm-white ink + single `#ff6b3d` measured accent + `#e8382e` failure highlight), monotone cubic camera stops that truly hold at macros, crisp sound-to-action coupling.
- **Do not take**: Brand logos, proprietary CAD textures, generic piano/strings scores, demo products/story/timings.

### 6-Axis Differentiation vs. `styles/teardown/DEMO.md`

| Axis | Library Demo (*21 Keys, Opened*) | This Film (`ep05-scene-03`) |
|---|---|---|
| Structure | One keyboard half opened once and reclosed | Three-station comparative bench of three independent forensic failure mechanisms |
| Opening | Grazing macro over keycaps + one real keystroke | Studio triad hero sweep establishing all three specimens before diving left-to-right |
| Signature shot | Single PCB underside macro (RP2040 / LED10) | Continuous crane pull-back uniting all three failed specimens over live floor margin-drain bars |
| Camera path | One orbit around a single origin + dive under board | Horizontal studio rail dolly across `X = -260 → 0 → +260` + axial/oblique macros + 3-specimen wide crane |
| Score shape | 96 BPM D minor → D major happy resolution | 100 BPM F minor (`Fm9 → D♭maj7 → B♭m9 → C7sus4`) → dark unresolved F-minor / C-suspended tension |
| Ending | Reassembled keyboard with footprint dimensions & LemoLab card | Permanently failed specimens, fractured warning-system rings, left thesis plate bridging to Flaw #3 (no LemoLab sign-off) |

---

## 4. Shot List (14 Visual Beats, Every Beat 6.0–7.2 s)

| # | Time (s) | Dur | Framing | Angle / Move | Purpose |
|---|---|---|---|---|---|
| 1 | 0.00–6.00 | 6.0 s | Wide → Medium | High 3/4 studio triad sweep, light sweep glides across all 3 stations | Hook + thesis ("mega-disasters start with mega-failures") |
| 2 | 6.00–12.60 | 6.6 s | Medium Close | Continuous dolly into Station 1 (`Dali`); `+X` side cover slides off | Expose WAGO 280-681 internals, `5.0 mm` dimension, silicone label blocking Wire 1 |
| 3 | 12.60–18.60 | 6.0 s | Extreme Macro | Hold inside clamp throat; subtle drift as pin vibrates & snaps free | Show high-resistance thermal spark (`NO IR THERMAL`) & disconnection |
| 4 | 18.60–24.60 | 6.0 s | Wide → Medium | Continuous studio rail dolly `X=-260 → 0`; Row 26 cabin wall peels `-X` | Establish undocumented Sept 18, 2023 Renton removal |
| 5 | 24.60–31.20 | 6.6 s | Medium Close | Inboard 3/4 push onto 4 exposed brackets as bolts back out & vanish | Show 4 glowing crimson empty bolt bores + 12 steel stop pads |
| 6 | 31.20–37.80 | 6.6 s | Macro | Oblique profile along upper stop pad & silver fitting lip | Ratchet upward millimeter-by-millimeter creep across `153` flights |
| 7 | 37.80–44.40 | 6.6 s | Macro → Medium | **Near-Silence #1** at lip edge → whip pull as plug blows outward `+X` | Depict Flight 154 blowout at `14,830 ft` |
| 8 | 44.40–51.60 | 7.2 s | Wide → Medium | Continuous dolly `X=0 → +260`; Ti rings slide, `L3–L5` cutaway peels | Reveal 5-inch carbon wall & Layer 1/2 co-bonded voids |
| 9 | 51.60–58.20 | 6.6 s | Extreme Macro | Dive into Layer 1/2 seam gap; Dive 80 split + 7 cycles shear wear | Show 160 instanced adhesive dust particles grinding inside voids |
| 10 | 58.20–65.40 | 7.2 s | Medium | Pull back slightly around weakened hull; 28 crimson vectors converge | Instantaneous millisecond local buckling collapse at `3,346 m` (Dive 88) |
| 11 | 65.40–72.00 | 6.6 s | Wide Crane | Signature high pull-back uniting all 3 failed specimens on one floor | Re-frame micro-defects as shared systemic failure mode |
| 12 | 72.00–78.00 | 6.0 s | Wide Held | **Near-Silence #2 (0.600 s `"..."` pause)** → subtle push on floor bars | Floor Margin Exhaustion Bars drain simultaneously to `0%` |
| 13 | 78.00–84.00 | 6.0 s | Wide Orbit | High 3/4 orbit easing `shiftX → -210`; translucent scan rings sweep | Show warning-system gaps (`NO IR · NO CMES · MISREAD RTM`) |
| 14 | 84.00–90.00 | 6.0 s | Wide Echelon | Slow settle right (`shiftX = -220`); rings fracture crimson; left plate | Thesis lock & seamless handoff to Flaw #3 |

---

## 5. Beat Sheet (Second by Second Summary)

- `0–3 s`: Studio sweep reveals Dali (left), Flight 1282 (center), Titan (right); header badge `FLAW #02 · UNLOGGED MICRO-DEFECTS`.
- `3–6 s`: Camera pushes smoothly toward Station 1 as opening narration lands.
- `6–10 s`: Side cover of Terminal Block 381 glides `+X`; labels `01 Terminal Block 381` and `02 Silicone Label` draw in; `5.0 mm` dimension line.
- `10–13 s`: Camera dives into open clamp chamber showing blue ferrule stopped short by white `"1 / W1"` sleeve.
- `13–16 s`: Engine vibration shakes ferrule pin; amber-crimson high-resistance spark pulses (`04 No IR Thermal`).
- `16–18.6 s`: Wire 1 pulls free completely out of the spring clamp (`03 Wire 1 Loose`).
- `18.6–24.6 s`: Studio dolly crosses to Station 2; Row 26 sidewall peels inboard revealing frame (`05 Renton Removal`).
- `24.6–31.2 s`: Four retention bolts rotate, retract, and vanish, revealing 4 glowing crimson empty bolt bores (`06 4 Missing Bolts`, `07 12 Steel Stop Pads`).
- `31.2–37.8 s`: Macro on upper stop pad lip; plug ratchets upward step-by-step with live `FLIGHT 001 → 153` counter (`08 Upward Creep`).
- `37.8–39.8 s`: **Near-Silence #1** — plug hovers razor-close to lip clearing top edge.
- `39.8–44.4 s`: Outward crimson pressure vectors fire; plug blasts violently outward along `+X` (`09 Flight 154 Blowout · 14,830 FT`).
- `44.4–51.6 s`: Dolly to Station 3; titanium rings slide away; `L3–L5` cutaway peels exposing Layer 1/2 co-bonded seam (`10 Layer 1 / 2 Voids`, `11 5-Layer Carbon Wall`).
- `51.6–58.2 s`: Macro inside Layer 1/2 gap; Dive 80 cracks seam open; Dives 81–87 grind 160 3D instanced adhesive dust particles inside the void pockets (`12 Dive 80 Split`, `13 Adhesive Dust`).
- `58.2–61.4 s`: Pull back to full hull under 28 converging crimson inward vectors as depth ticks to `3,346 M`.
- `61.4–65.4 s`: Millisecond snap into asymmetric multi-lobe local buckling collapse (`14 Dive 88 · 3,346 M`).
- `65.4–71.5 s`: Signature crane pull-back shows all 3 specimens side-by-side (`Dali · Wire 1`, `Flight 1282 · 4 Bolts`, `Titan · L1/L2 Voids`).
- `~71.6–72.2 s`: **Near-Silence #2 (exact `0.600 s` pause at `"..."`)** — room tone only.
- `72.2–78.0 s`: *"it just spends the remaining margin"* — floor Margin Exhaustion Bars drain simultaneously from 100% → 0%.
- `78.0–84.0 s`: Diagnostic cyan scan rings sweep all three defects (`Warning Gaps`).
- `84.0–90.0 s`: Rings fracture into crimson fault arcs; austere left plate holds (`Flaw #2: Unlogged Micro-Defects`, `NEXT → FLAW #3: WARNING SYSTEMS`).

---

## 6. Cue Map (`100 BPM`, 4/4, F Minor, 1 beat = `0.600 s`, 1 bar = `2.400 s`)

- **Bars 1–3 (`0.0–7.2 s`) — Studio Triad**: Soft marimba 8ths (`Fm9 → D♭maj7`), bowed vibraphone pad.
- **Bars 4–8 (`7.2–19.2 s`) — Station 1 (Dali)**: Precision marimba 16ths, electric bass roots, closed hi-hat, claves; tension build into Wire 1 disconnect at `16.2 s`.
- **Bars 9–16 (`19.2–38.4 s`) — Station 2 (Flight 1282)**: Syncopated bass pulse, muted kick on beats 1 & 3, subtle ratchet accent ticks during 153-flight creep.
- **Near-Silence #1 (`38.8–39.8 s`)**: Music & pulse hard-gated to zero; filtered pressure suck only.
- **Bars 17–21 (`39.8–50.4 s`) — Blowout & Titan Approach**: Heavy blowout kick/thud at `39.8 s`, bowed vibraphone drone transitioning into dark composite macro.
- **Bars 22–26 (`50.4–61.4 s`) — Titan Voids & Buckling**: Sparse bowed vibraphone chords, glass pings on Dive 80 split & dust grinding, pedal hi-hat building to Dive 88 snap (`61.4 s`).
- **Bars 27–30 (`61.4–71.5 s`) — Buckling & Crane Pull-Back**: Full deep F-minor vibraphone + bass bed pulling wide across all 3 stations.
- **Near-Silence #2 (`v10 end → v11 start`, exact `0.600 s`)**: Music & pulse hard-gated to zero; quiet room tone only.
- **Bars 31–38 (`72.2–90.0 s`) — Margin Drain & Flaw #3 Bridge**: Slow marimba pulse + glockenspiel warning pings + fractured unresolved `Fm9 / C7sus4` chord tail holding cleanly to `90.0 s`.

---

## 7. Sound Design Table

| Section | Ambience Bed | Main Foley (from `events.json`) | Music State |
|---|---|---|---|
| Triad Hook (`0–6 s`) | Low warm studio room tone | Soft light-sweep swoosh | Sparse marimba 8ths + bowed vibes |
| Dali (`6–18.6 s`) | Quiet tone + subtle 60 Hz hum | Polyamide cover slide, label ticks, pen hiss, vibration buzz, spring snap-free | Precision 16ths + lean bass, ducked under VO |
| Flight 1282 (`18.6–38.8 s`) | Quiet studio room tone | Cabin panel swoosh, 4 metallic bolt unthreads, aluminum ratchet ticks (153 creep) | Syncopated pulse, ducked under VO |
| Near-Silence #1 (`38.8–39.8 s`) | Room tone only | Low rising filtered suck | Gated `0` |
| Blowout (`39.8–44.4 s`) | Brief rush tail | Depressurization thud + rushing air whoosh | Impact kick + bowed vibes |
| Titan (`44.4–65.4 s`) | Deep lifted room tone | Ring slide, carbon peel, Dive 80 crack, cyclic dust grit, Dive 88 buckling snap | Vibes + glass + pedal hat → impact |
| Synthesis (`65.4–71.5 s`) | Studio room tone | Crane pull swoosh | Wide deep F-minor bed |
| Near-Silence #2 (`0.600 s` `"..."`) | Room tone only | None | Gated `0` |
| Margin / Closing (`72.2–90.0 s`) | Studio room tone | Margin drain ticks, diagnostic sweep pings, crimson fault fractures | Slow pulse → unresolved C7sus4 tail |

---

## 8. Subtitle & Title Design

- **Typefaces**: Self-hosted OFL `Inter` (500/600 weights for names & subtitles) and `JetBrains Mono` (400/500 weights for indices, dimensions, and telemetry).
- **Subtitles**: Single-language English centered in the bottom 12% (`y = 1002` single line, `972/1012` two lines), `Inter 500 32px`, warm white `#f1efe9` with soft dark shadow (`blur = 16`), NO box. Safe width `1520 px`.
- **Labels**: Two-digit accent index (`#ff6b3d` or `#e8382e` for failure highlights), `Inter 500 28px` title, `JetBrains Mono 400 16px` unit/spec line, dark subtle backing plate (`rgba(13,14,16,0.68)`), world-projected anchor dot + two-segment leader line.
- **Dimensions**: Perspective ticks & line in `#ff6b3d`, monospace plate rotated to match line angle (never upside down).
- **Closing plate (`84.0–90.0 s`)**: Austere left column (`x = 108`), crimson accent bar, headline `Flaw #2: Unlogged Micro-Defects`, three concise spec lines, handoff `NEXT → FLAW #3: WARNING SYSTEMS`. Zero LemoLab credits.
