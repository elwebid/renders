# TREATMENT — *Western Lake Erie: Empty Water Ahead* (`ep06-scene-02`)

- **Style:** 3D Map Explainer (`styles/map-explainer/STYLE.md`)
- **Format:** `1920×1080` (16:9), `24 fps` (`1,800` frames), **75.000 s**, mastered to **−14.0 LUFS** (`≤ −1.2 dBTP`), `grain = 1` per `STYLE.md` §5
- **Look:** Brightly lit, high-contrast late-afternoon **daytime** 3D map of western Lake Erie (Safe Harbor Toledo Beach, Toledo Harbor Channel, Monroe, Michigan, Bolles Harbor, Toledo Harbor Lighthouse, and Site WE08 at `41°50.08' N, 83°21.33' W`)
- **Narration:** `en-US-BrianMultilingualNeural` via `edge-tts`, exact word-for-word script synced to mastered `/home/firman/lemo-opuscar/audio/ep06-scene-02.wav`
- **Subtitles:** External `ep06-scene-02.srt` only — **NO burned-in bottom captions**
- **Typography Floor (Mobile-First):** Minimum **`36–48 px`** labels at `1080p` (`36–44 px` map labels & short callouts, `44–64 px` verified data strings), high-contrast dark plates with colored left accent bar, max 3–5 words per non-mandatory callout

---

## 1. Three Candidate Structures & Choice

1. **Candidate A — Globe-to-Great-Lakes Funnel (Rejected):** Start in orbit over North America, dive into the Great Lakes, then into western Lake Erie, ending back in orbit.
   - *Why rejected:* Duplicates the *Strait of Hormuz* demo's globe opening and ending arc, wastes 15+ seconds on continental scales irrelevant to the 275-yard buoy offset and 16-ft plateau, and obscures the Toledo Harbor Channel / Safe Harbor Toledo Beach track geometry.

2. **Candidate B — Static Overhead Nautical Chart Replay (Rejected):** Hold a flat overhead map and draw the yacht path and weather icons over 75 seconds.
   - *Why rejected:* Fails to deliver real 3D relief, depth contrast, low-sun daytime lighting, or a distinct visual beat every 5–8 seconds; misses the empty-water sightline payoff along `240° SW`.

3. **Candidate C — 11-Beat Continuous Daytime 3D Map Arc (CHOSEN):**
   Starts directly over brightly lit western Lake Erie (no globe!), moves through 11 continuous camera/data beats triggered every **5.5–7.8 s**:
   1. **Opening Basin Dive (Beat 1):** Monroe → WE08 6-mile range line (`6 MILES ESE OF MONROE, MI`, `DEPTH: 16 FEET`).
   2. **Bathymetric Section Cut (Beat 2):** Cut western Lake Erie open across WE08 (16-ft flat plateau) & Toledo Harbor Channel (28-ft dredged trench) — giant freighters locked to trench, fast cruisers everywhere.
   3. **Marina Departure + Yacht Inset (Beat 3):** Cut closes; Safe Harbor Toledo Beach departure; cased amber route begins; framed inset of `fig01_vessels.png` left half (`45-FT PRESTIGE FLYBRIDGE`).
   4. **Channel Ignition & Freighter Pass (Beat 4):** Toledo Harbor Channel ignites NE→SW with dashed boundaries; inbound lake freighter steams SW; yacht idles NE of WE08.
   5. **240° SW Heading Vector Lock (Beat 5):** Yacht turns port onto compass-locked `240° SW` vector directly through WE08 (`HEADING: 240° SW AT 25 MPH`) with flowing speed pulses.
   6. **Near-Silence #1 → Daytime Visibility Sweep (Beat 6):** Subtle broken-cloud shadows & 8-mile daylight horizon arc (`8 MILES VISIBILITY`, `SUNSET: 8:39 PM`).
   7. **Wind & 3-Foot Chop Overlay (Beat 7):** 30 animated west→east wind streamlines (`WIND: 18 KTS WEST (GUSTS 23 KTS)`) + rolling 3D foam-crested wave ridges (`WAVES: 3 FEET`).
   8. **Site WE08 & NOAA Robot Boat Inset (Beat 8):** Algal bloom zone rings + `150-FT HOLD CIRCLE` at `41°50.08' N, 83°21.33' W` + framed inset of `fig01_vessels.png` right half (`NOAA ROBOT BOAT`).
   9. **Missing Buoy & 275-Yard Offset (Beat 9):** Hollow dashed coral X at WE08 (`WLE08 BUOY: NOT ON STATION`) + orange-flagged NOAA buoy `275 YARDS` NNE with snapped ruler line.
   10. **Near-Silence #2 → Empty Water Ahead (Beat 10):** Low `240° SW` sightline tracking across sunlit 3-ft chop; markers dissolve leaving empty water straight ahead.
   11. **Scale Comparison Reveal Hold (Beat 11):** Camera lifts slightly; wide split inset of full `fig01_vessels.png` (`45 FT YACHT` vs `16 FT · 1 FT FREEBOARD`) held cleanly to `75.000 s` (zero black frames).

### Differentiation Check Against `styles/map-explainer/DEMO.md` (6 of 6 Distinct)

| Axis | Library Demo (`DEMO.md`) | This Film (`ep06-scene-02`) |
|---|---|---|
| **Structure** | Globe → Persian Gulf → narrows → cross-section → lanes → pillars → pipelines → globe | Low-sun daytime basin → bathymetric cut → track replay → freighter idle → 240° vector → wind/wave overlay → WE08/buoy gap → low empty-water sightline → vessel split inset |
| **Opening** | Dark Earth from 26,000 km orbit with amber pin & Chinese/English title | Bright daytime oblique dive straight over Monroe & western Lake Erie with 6-mile ruler |
| **Signature Shot** | Three stacked oil-capacity pillars on open water (20 vs 2.6 vs 3.5–5.5) | Cased `240° SW` heading vector piercing 3-ft west→east rolling chop & missing WLE08 X toward 275-yd flagged buoy |
| **Camera Path** | Orbit push → dissolve → gulf dive → cut → hard cut lane flight → pullout → globe | Continuous `track()` camera with zero hard cuts and zero globe dissolves |
| **Score Shape** | 96 BPM D minor → bright D add9 global resolution | 80 BPM F minor → building maritime pulse → wind/chop swell → hollow unresolved F5 tension |
| **Ending** | Back to globe + `STRAIT OF HORMUZ` demo credit card | Low sunlit Lake Erie + full side-by-side `fig01_vessels.png` scale comparison (no credits card, no watermark) |

---

## 2. Logline & Arc

- **Logline:** On a bright, windy afternoon six miles east-southeast of Monroe, Michigan, a veteran captain steered his 45-foot yacht southwest at 25 mph straight down a 240° heading toward a 16-foot-deep expanse where NOAA's unflagged robot boat sat hidden in three-foot chop.
- **Arc:** Shallow basin & yacht departure (`0–27 s`) → `240° SW` course lock & brisk west wind/chop (`27–49 s`) → Missing WLE08 marker & unspotted empty water (`49–75 s`).

---

## 3. Benchmark (Grammar Only)

- **Reference 1:** High-contrast daytime nautical terrain explainers (bright coastal water separated by depth, cased glowing amber routes so lines read crisply over daylight imagery).
- **Reference 2:** Maritime casualty briefing graphics (real archival vessel photography paired with exact heading arcs, wind streamlines, and measured buoy offset rulers).

---

## 4. Visual Beats, Camera Moves & Verified Strings

Exact timestamps are exported dynamically from measured `voice/wav/dur.json` and `words.json` in `src/timeline.js`. Every beat introduces a distinct camera angle/move and a new data layer every 5–8 s:
- **6 verified on-screen strings (verbatim):**
  1. `6 MILES ESE OF MONROE, MI`
  2. `DEPTH: 16 FEET`
  3. `WIND: 18 KTS WEST (GUSTS 23 KTS)`
  4. `WAVES: 3 FEET`
  5. `HEADING: 240° SW AT 25 MPH`
  6. `WLE08 BUOY: NOT ON STATION`
- **Additional short map/data callouts (max 3–5 words, ≥ 36 px):** `MONROE, MI`, `BOLLES HARBOR`, `SAFE HARBOR TOLEDO BEACH`, `TOLEDO HARBOR CHANNEL`, `TOLEDO LIGHTHOUSE`, `SITE WE08`, `41°50.08' N, 83°21.33' W`, `28 FT CHANNEL`, `16 FT BASIN`, `45-FT PRESTIGE FLYBRIDGE`, `INBOUND FREIGHTER`, `8 MILES VISIBILITY`, `SUNSET: 8:39 PM`, `NOAA ROBOT BOAT`, `150-FT HOLD CIRCLE`, `NOAA BUOY: 275 YDS`, `EMPTY WATER AHEAD`, `1 FT FREEBOARD`.

---

## 5. Cue Map (`80 BPM · 4/4 · F Minor → Unresolved F5 Tension`)

- `BEAT = 0.750 s`, `BAR = 3.000 s`, `25 bars = 75.000 s`.
- Ensemble (NO piano, strictly `STYLE.md` §7): `contrabass_pizz`, `contrabass`, `cellos`, `cellos_spic`, `violins_pizz`, `vibraphone_bowed`, `hand_chimes`, `glockenspiel`, `harp`, `frame_drum`, `horn`, `timpani` + procedural F1 harmonic pedal (`43.65 Hz`).
- Ambience & foley: daytime lake air, wave chop intensifying in Beat 7 (`18 kts west`), muffled undersea hush inside Beat 2 cross-section, low tearing sweep on cut, deep freighter horn rumble in Beat 4, 25 mph planing engine hum in Beat 5, ruler/data ticks, camera shutter clicks on `fig01_vessels.png` insets, alert double-tone on `WLE08 BUOY: NOT ON STATION`.
- **Two real near-silences:**
  - **Near-Silence #1:** across the `...` pause after `"He steered by hand at 25 miles per hour."`
  - **Near-Silence #2:** right before `"Ahead of the yacht, the water looked completely empty."`
- Voice compressed, HPF 80 Hz, ~10 dB (RMS) over music bed, music carved 300 Hz–4 kHz and ducked under speech, mastered to **−14.0 LUFS / ≤ −1.2 dBTP**.

---

## 6. Typography & Legal Credit

- Typeface: `Barlow Condensed` (Regular/Medium/SemiBold, OFL, self-hosted in `fonts/`).
- Minimum size: `36 px` for all story labels, place names, rulers, and captions (no bottom burned-in subtitles).
- Unobtrusive bottom-right legal credit strip (`13 px`, `nobox: true`): `DATA NTSB MIR-26-32 · ELEVATION AWS TERRAIN TILES · IMAGERY SENTINEL-2 CLOUDLESS 2016 BY EOX (CC BY 4.0) · ROUTES SCHEMATIC · VERTICAL ×14`.
