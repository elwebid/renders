# FACTS — Episode 5, Scene 4: "Flaw #3: The Broken Feedback Loop"

All factual claims, counts, durations, and warning/recording gaps shown or narrated in `films/ep05-scene-04/` come strictly from the user brief and official public-domain accident investigation reports cited across this series (`NTSB MIR-25-36`, `NTSB MIR-25-40`, `NTSB AIR-25-04`, and `UK MAIB Report No. 22/2026`). Waveform amplitudes, normalized strain axis units (`ε/ε_ref`), and schematic circuit/truss diagrams are illustrative engineering visualizations explicitly labeled on screen (`ILLUSTRATIVE MODEL · NTSB MIR-25-36/40 · AIR-25-04 · UK MAIB 22/2026`).

## 1. OceanGate *Titan* — Misread Post-Dive 80 Strain Shift

| # | Claim / Specification | Source | Notes |
|---|---|---|---|
| T1 | Strain gauges captured permanent post-Dive 80 baseline shifts and abnormal non-linear shallow-depth spikes across multiple hull locations. | NTSB Marine Investigation Report **MIR-25-36** | Plotted on normalized illustrative axes (`ε/ε_ref` vs `d/d₀`); no fabricated raw microstrain numbers. |
| T2 | OceanGate's analysis of its own Real-Time Monitoring data was flawed and missed/ignored the permanent post-Dive 80 shift, keeping the hull in service through Dive 88. | NTSB **MIR-25-36** & user brief | Dashed `FLAWED LINEAR FIT` visually contrasts against the shifted post-Dive 80 trace. |

## 2. MV *Dali* — Manual Breaker Penalty, Missing Bridge Alarm, Mono VDR & Unrecorded Phone

| # | Claim / Specification | Source | Notes |
|---|---|---|---|
| D1 | Following Blackout 1 (`01:24:59`), step-down transformer high-voltage breakers were set to **MANUAL** rather than **AUTOMATIC**, requiring manual closure in **58 seconds** vs **~10 seconds** in Automatic mode — burning **48 critical seconds** (`58 − 10 = 48 s`). | NTSB Marine Investigation Report **MIR-25-40** & user brief | Exact dual-bus timeline comparison (`AUTO: 10 s`, `MANUAL: 58 s`, `Δt = 48.0 s LOST`). |
| D2 | Road maintenance workers on the Francis Scott Key Bridge had **no rapid evacuation alarm** (relied on manual police interception after the mayday call). | NTSB **MIR-25-40** & user brief | Schematic bridge truss + amber `NO RAPID EVACUATION ALARM` indicator over road-crew zone. |
| D3 | The vessel's **JRC JCY-1900 VDR** used a **mixed monoaural audio design**, combining multiple bridge microphones into shared mono channels — burying spoken voices beneath alarms so individual inputs could not be isolated. | NTSB **MIR-25-40** §1.13.1 Table 3, §2.7.2, Fig. 73 & user brief | Exact mathematical sum `s_mono(t) = Σ m_i(t) + n_alarm(t)` illustrates destructive masking of voice channels. |
| D4 | The **electric telephone** linking the bridge and engine room was **never connected to / recorded by the VDR**, preventing investigators from hearing engine-room responses. | NTSB **MIR-25-40** Exec. Summary, §1.13.1, §2.7.1.2 & user brief | Drawn as an open dashed gap labeled `ENGINE-ROOM PHONE · UNRECORDED`. |

## 3. S/Y *Bayesian* — Missing Downburst Alert & Zero Auto-Inflated Liferafts

| # | Claim / Specification | Source | Notes |
|---|---|---|---|
| B1 | Forecasts carried **no specific convective downburst warning** for the Lipari Sea anchorage during the storm cell collapse (`03:52 → 04:06`, `~14 min`, reaching `68+ kt` beam gust past the `> 63 kt` / `73° AVS` stability cliff). | UK MAIB Report No. **22/2026** & user brief | Flat forecast threshold trace contrasted with convective gust spike crossing `63 kt`. |
| B2 | **Zero (`0`) liferafts auto-inflated / auto-deployed** during the rapid knockdown (`< 15 s`); surviving crew manually released a raft in darkness. | UK MAIB Report No. **22/2026** & user brief | Polar knockdown diagram paired with amber readout `AUTO-INFLATED LIFERAFTS = 0`. |

## 4. Alaska Airlines Flight 1282 — Overwritten 2-Hour CVR

| # | Claim / Specification | Source | Notes |
|---|---|---|---|
| A1 | The aircraft carried a **2-hour minimum Cockpit Voice Recorder** (`14 CFR 121.359`, `02:03:57` loop), which **overwrote** the rapid-depressurization audio before investigators could pull it. | NTSB Aviation Investigation Report **AIR-25-04** §1.8.1, Docket SA-543 Ex. 12 & user brief | Polar 2-hour ring buffer showing lap-2 write head erasing the blowout sector. |
| A2 | The NTSB demanded **25-hour CVR** capacity (`12.5×` longer than 2 hours; Safety Recommendations **A-18-30** and **A-24-9**; **22 investigations** negatively affected since Oct 2018). | NTSB **AIR-25-04** §2.6.3.2 & Table 4, user brief | Outer `25 HR` reference ring drawn to true proportional scale ratio (`2 h` vs `25 h` angular/arc readout). |
