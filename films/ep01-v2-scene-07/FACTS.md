# Verified Technical Facts — S/Y Bayesian Knockdown, Flooding & Liferaft Failure

All factual figures and engineering statements depicted in `ep01-v2-scene-07` are sourced directly from **UK Marine Accident Investigation Branch (MAIB) Report No. 22/2026** (investigation into the foundering of the UK-registered sailing yacht *Bayesian* off Porticello, Sicily, on 19 August 2024) as supplied in the project brief.

## 1. Knockdown Duration & Angle of Vanishing Stability
- **Claim**: In less than 15 seconds, *Bayesian* heeled violently to starboard and laid flat on the water (`0° → 73° → 90°` in `< 15 s`).
- **Critical Threshold**: Loss of positive righting stability (angle of vanishing stability, `GZ = 0 m`) modeled at roughly **73°** in her probable loss condition that night.
- **Physical Consequence**: Once heel angle exceeded `~73°`, righting arm `GZ` became negative (`GZ < 0`); even if the wind gust had stopped instantaneously, gravity could no longer generate a restoring moment to pull the hull back upright.
- **Source**: UK MAIB Report No. 22/2026.

## 2. Starboard Submergence, Downflooding & Sinking Depth
- **Claim**: Once the starboard side submerged past the knockdown angle, seawater entered rapidly through deck openings (downflooding into internal compartments).
- **Time to Sink**: Vessel sank roughly **18 minutes** after the knockdown.
- **Seabed Depth**: Resting depth of **50 m** below sea surface.
- **Source**: UK MAIB Report No. 22/2026.

## 3. Liferaft Automatic Deployment Failure & Manual Release
- **Claim**: None of the onboard liferafts automatically inflated or released (`AUTO RELEASE: 0`).
- **Manual Recovery**: Surviving crew deployed a liferaft manually in pitch darkness and pulled survivors from the water.
- **Source**: UK MAIB Report No. 22/2026.

## 4. Analytical Stability Model (Teaching Visualization)
- To drive the synchronized 3D inclinometer, center-of-buoyancy/center-of-gravity vector linkage, and live `GZ(θ)` curve on screen without fabricating unverified hydrostatic table entries, the `GZ` curve is computed smoothly as a normalized stability index passing strictly through `GZ(0°) = 0`, peak positive righting arm near `38°–42°`, exact zero-crossing at `GZ(73°) = 0`, and negative capsizing moment at `90°` (labeled transparently as `Modeled GZ stability curve · AVS ≈ 73° (MAIB 22/2026)`).
- Every gear ratio on the 3D testbed (inclinometer sector `72T` : pinion `18T` = `4:1`, chronometer reduction `48T` : `12T`, depth-column pinion `16T` engaging the 50 m calibrated rack) is exact involute geometry driven deterministically from the master clock.
