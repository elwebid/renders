// Single source of truth for Episode 3, Scene 2: "Flight 1282: Nineteen Minutes"
// 75.0 s at 24 fps (1,800 frames), 100 BPM (1 beat = 0.60 s; 125 beats total).
// Every shot boundary, visual beat, subtitle, sound cue, and exact 0.60 s ellipsis pause locks here.

export const DUR = 75.0;
export const FPS = 24;
export const BPM = 100;
export const BEAT = 60 / BPM; // 0.60 s — exact match for 0.60 s pause at "..."

// Master cut & hit timestamps (seconds)
export const T = {
  // Shot 1: PDX Live Radar Track & Altitude Profile (0.00 - 7.60 s)
  s1: 0.00,
  title: 0.15,

  // Shot 2: Climb to 14,830 ft Exterior Port Chase (7.60 - 12.40 s)
  s2: 7.60,
  warnPlug: 10.20,      // "passing 14,830 feet" (9.78-11.78 s)

  // Shot 3: Flight-Deck Decompression Blast (12.40 - 18.60 s) — HARD CUT ON IMPACT
  s3: 12.40,
  blast: 12.48,         // explosive decompression + cockpit door slams open + O2 masks drop
  doorHitStop: 12.82,   // armored door bounces against cockpit wall stop

  // Shot 4: Peak 16,320 ft & Emergency Descent Exterior (18.60 - 25.80 s)
  s4: 18.60,
  peakHit: 22.20,       // "peaked at 16,320 feet" (21.82-24.62 s)

  // Shot 5: Macro 3D MCP Autopilot Dial 23,000 -> 10,000 ft (25.80 - 34.40 s)
  s5: 25.80,
  dialStart: 27.90,     // "twisted the autopilot down from 23,000 feet to 10,000"
  dialEnd: 32.10,       // locks cleanly at 10,000 ft with detent flash

  // Shot 6: Live Radar Return Turn North & Cabin Alt Warning Clear (34.40 - 43.20 s)
  s6: 34.40,
  turnNorth: 35.10,     // 17:16:56 PST Turn north to PDX
  warnClear: 39.20,     // 17:18:05 PST Cabin altitude warning clears (9,050 ft / 10.48 psi)

  // Shot 7: PDX Runway 28L Approach & Safe Touchdown (43.20 - 53.60 s)
  s7: 43.20,
  touchdown: 48.60,     // 17:26:46 PST Main gear touchdown Runway 28L ("safely back on Runway 28 Left")
  noseDown: 49.70,      // nose gear settles onto 28L

  // Shot 8: Night Backyard Discovery of Intact MED Plug (53.60 - 59.70 s)
  s8: 53.60,
  plugReveal: 55.60,    // backyard sweep reaches intact MED plug
  pauseStart: 59.069,   // exact end of v06 ("backyard...")
  pauseEnd: 59.669,     // exact 0.600 s pause ends, v07 begins

  // Shot 9: Macro Forensic MED Plug Frame, Unmarred Paint Witness & Paradox (59.70 - 75.00 s)
  s9: 59.70,
  paintInspect: 60.40,  // lateral macro glide across intact paint witness rings
  silence2: 66.45,      // near-silence #2 before "They were never installed at all."
  boltsVanish: 67.40,   // 4 ghost bolts dissolve into crimson empty bores ("never installed")
  pullBack: 70.10,      // axial pull-back on "So how did the door stay shut for 153 flights?"
  finalPing: 70.20,     // final resonant radial echo across unbolted plug frame
  fadeEcho: 73.80,      // echoes settle cleanly back into cold darkness by 75.00 s
};

export const SHOTS = [
  { id: 'S1', t0: T.s1, t1: T.s2, space: 'radar' },
  { id: 'S2', t0: T.s2, t1: T.s3, space: 'exterior' },
  { id: 'S3', t0: T.s3, t1: T.s4, space: 'cockpit' },
  { id: 'S4', t0: T.s4, t1: T.s5, space: 'exterior' },
  { id: 'S5', t0: T.s5, t1: T.s6, space: 'mcp' },
  { id: 'S6', t0: T.s6, t1: T.s7, space: 'radar' },
  { id: 'S7', t0: T.s7, t1: T.s8, space: 'runway' },
  { id: 'S8', t0: T.s8, t1: T.s9, space: 'backyard' },
  { id: 'S9', t0: T.s9, t1: DUR + 1, space: 'forensic' },
];

// Live two-renderer scan wipes (S2->S3 is a deliberate HARD CUT on decompression blast!)
export const WIPES = [
  { t: T.s2, d: 0.48, dir: 'lr' },
  { t: T.s4, d: 0.48, dir: 'lr' },
  { t: T.s5, d: 0.46, dir: 'lr' },
  { t: T.s6, d: 0.50, dir: 'lr' },
  { t: T.s7, d: 0.50, dir: 'lr' },
  { t: T.s8, d: 0.56, dir: 'tb' }, // vertical search-scan descending into dark backyard
  { t: T.s9, d: 0.44, dir: 'lr' }, // match scan wipe into macro forensic frame
];

// Exact measured durations from voice/wav/dur.json (en-US-BrianMultilingualNeural, 10/10 ASR pass)
export const VO = [
  { id: 'v01', t: 0.300, dur: 6.985, text: 'At 5:07 p.m., Alaska Airlines Flight 1282 climbed out of Portland bound for California.' },
  { id: 'v02', t: 8.000, dur: 9.708, text: 'Six minutes later, passing 14,830 feet, the decompression blast ripped open the flight-deck door and drowned the cockpit in roaring wind.' },
  { id: 'v03', t: 18.600, dur: 6.295, text: 'At 5:13 and 41 seconds, the jet peaked at 16,320 feet.' },
  { id: 'v04', t: 25.800, dur: 8.508, text: 'Fifteen seconds later, the pilots twisted the autopilot down from 23,000 feet to 10,000—racing for breathable air.' },
  { id: 'v05', t: 43.000, dur: 9.704, text: 'By 5:26 and 46 seconds, they put N704AL safely back on Runway 28 Left with only eight minor injuries.' },
  { id: 'v06', t: 53.800, dur: 5.269, text: "That night, the missing panel was found intact in a Portland schoolteacher's backyard..." },
  // EXACT 0.600 s pause at "..." (59.069 -> 59.669)
  { id: 'v07', t: 59.669, dur: 3.553, text: 'and the paint marks on its frame proved something impossible.' },
  { id: 'v08', t: 64.000, dur: 2.417, text: "Those four bolts didn't snap in midair." },
  { id: 'v09', t: 67.400, dur: 1.890, text: 'They were never installed at all.' },
  { id: 'v10', t: 70.100, dur: 3.584, text: 'So how did the door stay shut for 153 flights?' },
];

// Burned-in + SRT subtitle cues (every cue >= max(1.8s, speech + 0.60s), zero overlap, balanced wrapping)
export const SUBTITLES = [
  { id: 's01', t0: 0.15, t1: 7.78, lines: ['At 5:07 p.m., Alaska Airlines Flight 1282', 'climbed out of Portland bound for California.'] },
  { id: 's02a', t0: 7.85, t1: 12.38, lines: ['Six minutes later, passing 14,830 feet,'] },
  { id: 's02b', t0: 12.42, t1: 18.38, lines: ['the decompression blast ripped open the flight-deck door', 'and drowned the cockpit in roaring wind.'] },
  { id: 's03', t0: 18.45, t1: 25.56, lines: ['At 5:13 and 41 seconds, the jet peaked at 16,320 feet.'] },
  { id: 's04', t0: 25.65, t1: 35.05, lines: ['Fifteen seconds later, the pilots twisted the autopilot down', 'from 23,000 feet to 10,000—racing for breathable air.'] },
  { id: 's05', t0: 42.85, t1: 53.45, lines: ['By 5:26 and 46 seconds, they put N704AL safely back', 'on Runway 28 Left with only eight minor injuries.'] },
  { id: 's06', t0: 53.65, t1: 59.54, lines: ['That night, the missing panel was found intact', "in a Portland schoolteacher's backyard..."] },
  { id: 's07', t0: 59.58, t1: 63.84, lines: ['and the paint marks on its frame proved something impossible.'] },
  { id: 's08', t0: 63.88, t1: 67.15, lines: ["Those four bolts didn't snap in midair."] },
  { id: 's09', t0: 67.26, t1: 69.92, lines: ['They were never installed at all.'] },
  { id: 's10', t0: 69.98, t1: 74.75, lines: ['So how did the door stay shut for 153 flights?'] },
];

export function shotAt(t) {
  for (const s of SHOTS) if (t >= s.t0 && t < s.t1) return s;
  return SHOTS[SHOTS.length - 1];
}

// Verified NTSB AIR-25-04 Flight 1282 profile mapped smoothly across film time t in [0, 53.6 s]
// Keypoints: [filmT, pstSecondsAfter1700, altitudeFt, trackProgress01]
const FLIGHT_KEYS = [
  [0.00,  7 * 60 + 0,   420,   0.02], // 17:07:00 Takeoff PDX (live climb already airborne on Frame 1)
  [7.60,  11 * 60 + 10, 10800, 0.22], // climbing out over Portland basin
  [12.40, 13 * 60 + 0,  14830, 0.34], // ~17:13:00 Left MED plug blows out at 14,830 ft
  [18.60, 13 * 60 + 28, 15920, 0.39], // flight deck chaos, still climbing briefly
  [22.20, 13 * 60 + 41, 16320, 0.43], // 17:13:41 Peak altitude 16,320 ft; emergency descent begins
  [25.80, 13 * 60 + 52, 16050, 0.46], // beginning emergency descent
  [29.50, 13 * 60 + 56, 15600, 0.49], // 17:13:56 Autopilot dialed 23,000 -> 10,000 ft
  [34.40, 15 * 60 + 40, 12600, 0.59], // rapid descent southwest
  [36.20, 16 * 60 + 56, 10900, 0.67], // 17:16:56 Turn north back to PDX
  [39.20, 18 * 60 + 5,  9050,  0.76], // 17:18:05 Cabin altitude warning clears (9,050 ft / 10.48 psi)
  [43.20, 22 * 60 + 30, 4200,  0.88], // approach to PDX Runway 28L
  [48.60, 26 * 60 + 46, 0,     0.985], // 17:26:46 Safe touchdown Runway 28L
  [53.60, 27 * 60 + 20, 0,     1.00], // rollout on Runway 28L
];

function interpKeys(t) {
  if (t <= FLIGHT_KEYS[0][0]) return FLIGHT_KEYS[0];
  const last = FLIGHT_KEYS[FLIGHT_KEYS.length - 1];
  if (t >= last[0]) return last;
  for (let i = 0; i < FLIGHT_KEYS.length - 1; i++) {
    const a = FLIGHT_KEYS[i], b = FLIGHT_KEYS[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const k = (t - a[0]) / (b[0] - a[0]);
      const e = k * k * (3 - 2 * k); // smoothstep for altitude/track continuity
      const lk = 0.65 * k + 0.35 * e;
      return [
        t,
        a[1] + (b[1] - a[1]) * k,
        a[2] + (b[2] - a[2]) * lk,
        a[3] + (b[3] - a[3]) * k,
      ];
    }
  }
  return last;
}

export function formatPST(secAfter1700) {
  const s = Math.max(0, Math.floor(secAfter1700));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `17:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} PST`;
}

export function flightStateAt(t) {
  const [, pstSec, altFt, u] = interpKeys(t);
  const warningOn = t >= T.blast && t < T.warnClear;
  // Standard barometric formula calibrated to 10.48 psi at 9,050 ft
  const psi = 14.696 * Math.pow(1 - 6.87535e-6 * Math.max(0, altFt), 5.2559);
  return {
    pstSec,
    clock: formatPST(pstSec),
    altFt,
    u,
    warningOn,
    psi,
  };
}

// Export deterministic audio/cue event list for mix.py
export function buildEvents() {
  const ev = [];
  // Radial radar pings across S1 (every 2 beats = 1.2s)
  for (let k = 0; k < 6; k++) {
    ev.push({ t: +(0.25 + k * 2 * BEAT).toFixed(3), type: 'radar_ping', k, pan: +(-0.45 + 0.18 * k).toFixed(2) });
  }
  // Scan wipes
  for (const w of WIPES) {
    ev.push({ t: +w.t.toFixed(3), type: 'wipe', dir: w.dir });
  }
  // Key flight & forensic foley hits
  ev.push({ t: T.warnPlug, type: 'alt_alert' });
  ev.push({ t: T.blast, type: 'blast' });
  ev.push({ t: T.doorHitStop, type: 'door_slam' });
  ev.push({ t: T.peakHit, type: 'peak_ping' });
  // 18 mechanical MCP rotary knob clicks during 23,000 -> 10,000 ft twist
  const nClicks = 18;
  for (let i = 0; i < nClicks; i++) {
    const ct = T.dialStart + (T.dialEnd - T.dialStart) * (i / (nClicks - 1));
    ev.push({ t: +ct.toFixed(3), type: 'mcp_click', k: i });
  }
  ev.push({ t: +(T.dialEnd + 0.05).toFixed(3), type: 'mcp_lock' });
  ev.push({ t: T.turnNorth, type: 'turn_ping' });
  ev.push({ t: T.warnClear, type: 'warn_clear' });
  ev.push({ t: T.touchdown, type: 'touchdown' });
  ev.push({ t: T.noseDown, type: 'nose_gear' });
  ev.push({ t: T.plugReveal, type: 'plug_ping' });
  // 4 macro forensic bolt-bore scan pips during paint inspection
  for (let i = 0; i < 4; i++) {
    ev.push({ t: +(60.6 + i * 1.15).toFixed(3), type: 'bore_pip', k: i, pan: +(-0.45 + i * 0.3).toFixed(2) });
  }
  // 4 ghost bolts dissolving at "They were never installed at all."
  for (let i = 0; i < 4; i++) {
    ev.push({ t: +(T.boltsVanish + i * 0.22).toFixed(3), type: 'bolt_vanish', k: i, pan: +(-0.4 + i * 0.27).toFixed(2) });
  }
  ev.push({ t: T.finalPing, type: 'final_ping' });

  // Voice clips
  for (const v of VO) {
    ev.push({ t: v.t, dur: v.dur, type: 'vo', id: v.id, text: v.text });
  }

  ev.sort((a, b) => a.t - b.t);
  return ev;
}
