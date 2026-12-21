# FACTS — Episode 5, Scene 3: "Flaw #2: The Unlogged Micro-Defect"

Every factual claim, dimension, and count shown or narrated in `films/ep05-scene-03/` derives from published U.S. National Transportation Safety Board (NTSB) investigation reports (public domain, 17 U.S.C. § 105) and standard published component datasheets. Because proprietary ship, aircraft, and submersible CAD files are not public, all three 3D assemblies are procedural engineering schematic models labeled on screen (`SCHEMATIC MODELS · NTSB MIR-25-40 · AIR-25-04 · MIR-25-36`).

## 1. MV *Dali* — Wire 1 / Terminal Block 381

| # | Claim / Specification | Source | Basis |
|---|---|---|---|
| D1 | Loose control wire designated **Wire 1** inside **Terminal Block 381** (high-voltage switchboard) initiated the first blackout at `01:24:59` (March 26, 2024) | NTSB Marine Investigation Report **MIR-25-40** | Confirmed physical root cause of first blackout; wire-label band slid millimeters too close to the tip of Wire 1, obstructing spring-clamp seating. |
| D2 | **WAGO 280-681** 3-conductor spring-clamp terminal block: **Width 5.0 mm**, **Length 64.0 mm**, **Height 28.0 mm** above DIN-35 rail, `2.5 mm²` nominal cross-section | WAGO 280-681 datasheet | Published external dimensions used directly to model Station 1 in exact millimeters (`scale = 2.4` in studio world). |
| D3 | **DIN-35 rail** (`35 × 7.5 mm`), **DIN 46228-4 blue insulated ferrule** (`Ø 4.2 mm` collar OD, `Ø 2.5 mm` pin OD) | EN 60715 / DIN 46228-4 | Standard mechanical mating envelope. |
| D4 | Thick white silicone identification sleeve covered the blue ferrule collar, preventing full insertion into the spring clamp; engine vibration vibrated Wire 1 free | NTSB **MIR-25-40** | Provided brief + verified report findings. |
| D5 | Routine **infrared (IR) thermal imaging** of switchboard terminations was not part of the ship's maintenance program | NTSB **MIR-25-40** | Verified maintenance gap. |

## 2. Alaska Airlines Flight 1282 — MED Door Plug (Boeing 737-9, N704AL)

| # | Claim / Specification | Source | Basis |
|---|---|---|---|
| A1 | Left Mid Exit Door (**MED**) plug opened at Boeing's **Renton, Washington** final assembly factory on **September 18, 2023** (reworked to replace 5 damaged rivets; closed Sept 19, 2023) with **no CMES removal record** created | NTSB Aviation Investigation Report **AIR-25-04** (`DCA24MA063`), https://www.ntsb.gov/investigations/Pages/DCA24MA063.aspx | Verified undocumented removal (`§1.11.2.1.1`, `§1.11.2.1.2`). |
| A2 | **4 missing retention bolts**: **2 upper guide-track bolts** and **2 lower vertical movement arrestor bolts** omitted upon reclosure | NTSB **AIR-25-04** | Verified root cause allowing vertical disengagement. |
| A3 | **12 steel stop pads** (6 forward, 6 aft) on fuselage frame engaging 12 matching plug stop fittings; outward differential cabin pressure clamps the plug shut unless it slides straight upward | NTSB **AIR-25-04** | Verified structural plug-door mechanism. |
| A4 | **153 normal flights** completed with incremental upward creep before the plug cleared the stop pads and blew out on **Flight 154** at **14,830 ft** (January 5, 2024) | NTSB **AIR-25-04** | Verified flight count and separation altitude (`~63 lb` plug). |

## 3. OceanGate *Titan* — Layer 1/2 Voids, Dust & Buckling

| # | Claim / Specification | Source | Basis |
|---|---|---|---|
| T1 | **8.1-ft-long**, nominal **5-in-thick** (`~5.17 in` measured trimmed ends) carbon-fiber cylinder built from **5 co-bonded layers** joined with film adhesive | NTSB Marine Investigation Report **MIR-25-36** & Materials Lab Factual Report **24-011** (`DCA23FM036`) | https://www.ntsb.gov/investigations/AccidentReports/Reports/MIR2536.pdf |
| T2 | Elongated **inter-layer voids** inside adhesive between co-bonded layers, significantly larger and more numerous at **Layers 1/2** (`0.6 in` example length) and **Layers 3/4** (`0.4 in`) | NTSB **MIR-25-36** pp. 35–36; **ML 24-011** Fig. 35–37 | Verified microscopic/cross-section defects. |
| T3 | **Dive 80** (July 15, 2022) delamination/damage event; adhesive regions rubbed flat with **adhesive wear debris (dust)** collecting inside voids from cyclic shear sliding across the subsequent **7 dives** (Dives 81–87) | NTSB **MIR-25-36** pp. 36, 44–45, 51 | *"adhesive regions were rubbed flat and adhesive wear debris was found collecting in the voids... consistent with shear sliding between the already-separated first and second layers."* |
| T4 | **Dive 88** (June 18, 2023) catastrophic **local buckling collapse** at **3,346 m** (~`330 atm` / `~4,800 psi` inward hydrostatic pressure) | NTSB **MIR-25-36** | Verified depth, failure mode, and approximate ambient pressure load. |

## 4. Series Context Note

- Narration closing line (*"Even then, all four disasters could have been caught—if Flaw number three hadn't broken the warning systems."*) references the series' four-disaster arc and bridges directly into Episode 5's next scene on Flaw #3.
- **No invented precision decimals**: All displayed measurements are restricted strictly to the verified values listed above (`5.0 mm`, `381`, `Sept 18, 2023`, `4 bolts`, `12 stop pads`, `153 flights`, `Flight 154`, `14,830 ft`, `5 IN`, `Layer 1/2`, `Dive 80`, `+7 dives`, `Dive 88`, `3,346 m`).
