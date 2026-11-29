// Analytical stability, downflooding, and gear-train physics for S/Y Bayesian (UK MAIB Report No. 22/2026).
// Every number displayed on screen is computed deterministically from this model.

export const MAIB = {
  vessel: 'S/Y Bayesian',
  loaM: 56,
  avsDeg: 73.0,          // Modeled angle of vanishing stability in probable loss condition (~73 deg)
  knockdownMaxS: 15.0,   // Heel 0 -> 73 -> 90 deg in under 15 seconds
  sinkMin: 18.0,         // Sank roughly 18 minutes after knockdown
  depthM: 50.0,          // Resting seabed depth: 50 meters
  autoRafts: 0,          // None of the liferafts automatically inflated or released
};

// Exact involute gear trains on the 3D stability testbed
export const GEARS = {
  // Station 1: Inclinometer sector gear -> multiplier pinion -> dial indicator
  sectorZ: 72,
  pinionZ: 18,           // exact 4:1 ratio
  mod1: 0.24,
  // Station 2: 50 m vertical depth rack & pinion + 18-minute chronometer train
  depthPinionZ: 16,
  mod2: 0.25,
  chronoDriveZ: 48,
  chronoPinionZ: 12,     // exact 4:1 ratio
  // Station 3: Manual painter payout gear
  spoolZ: 20,
  mod3: 0.18,
};

// Modeled righting lever GZ(theta) normalized to typical 56m sailing-yacht probable loss curve:
//   GZ(0°)  =  0.00 m
//   Peak    ≈ +1.42 m near 39°
//   GZ(73°) =  0.00 m  (Angle of Vanishing Stability per MAIB 22/2026)
//   GZ(90°) ≈ -0.68 m  (negative capsizing moment — gravity pulls hull further over)
export function gzAt(deg) {
  const th = Math.max(0, Math.min(95, deg));
  const avs = MAIB.avsDeg;
  // Smooth physically-shaped cubic-sinusoid passing strictly through 0 at 0° and avs=73°
  const u = th / avs;
  const s = Math.sin(Math.PI * Math.min(th, 95) / avs);
  if (th <= avs) {
    // Skewed slightly right (peak around 39-41° like a deep-bilge superyacht hull)
    return 1.42 * s * (0.86 + 0.28 * u);
  }
  // Beyond 73°: smooth continuous negative righting lever (capsizing arm)
  const ex = (th - avs) / (90 - avs);
  return -0.68 * Math.sin(ex * Math.PI * 0.5) * (0.82 + 0.18 * ex);
}

// Effective center of buoyancy horizontal shift relative to keel centerline (hull-local coordinates, world units)
// At small heel, B shifts further starboard than G's projection -> positive restoring arm.
// At 73°, B sits directly below G -> GZ = 0. Beyond 73°, B sits port of G -> capsizing torque.
export function stabilityState(heelDeg, windActive = true) {
  const gz = gzAt(heelDeg);
  const rad = heelDeg * Math.PI / 180;
  // Simulated wind heeling arm (positive to starboard) when gust is active; drops to 0 during wind-removal test
  const windArm = windActive ? 1.58 * Math.pow(Math.cos(rad * 0.55), 1.35) : 0.0;
  const netMoment = windArm - gz; // > 0 heals starboard
  const positive = gz > 0.015;
  const critical = Math.abs(heelDeg - MAIB.avsDeg) < 0.8;
  return {
    heelDeg,
    gz,
    windArm,
    netMoment,
    positive,
    critical,
    submerged: heelDeg >= 68.0,
    status: heelDeg < 72.5 ? 'POSITIVE' : (heelDeg <= 73.5 ? 'ZERO · AVS' : 'NEGATIVE'),
  };
}
