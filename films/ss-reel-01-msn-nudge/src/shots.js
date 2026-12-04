// Continuous one-take vertical 9:16 camera path & Nudge shakes.
// Exact loop closed: KEYS[0] === KEYS[last] at t = 0.0 and t = 30.0.
import { T, DUR } from './film.js';

const R = { ease: 1 };

export const KEYS = [
  // Beat 1: Frame-1 immediate Nudge on lone chatMain
  [0.0, 'chatMain', 1.22, 0.03, 1.08, 48],
  [2.55, 'chatMain', 1.20, 0.05, 1.06, 48, null, R],

  // Beat 2a: Smooth macro glide past stacked 1990s cards (ICQ 1996, AIM 1997)
  [3.65, 'icqAim', 1.30, -0.06, 1.02, 48],
  [6.15, 'icqAim', 1.28, -0.03, 1.05, 48, null, R],

  // Beat 2b: Glide onto MSN Messenger (22 JULY 1999) + glowing Hotmail bridge, then push onto 7 green dots
  [7.35, 'msnPair', 1.56, 0.02, 1.04, 48],
  [9.45, 'msnCard', 1.26, -0.02, 1.08, 48],
  [12.15, 'msnCard', 1.24, 0.00, 1.08, 48, null, R],

  // Beat 3: Banking whip cut-in onto Nudge Era thread ("2004 — NUDGE ADDED", double-buzz, Online -> Appear Offline)
  [12.85, 'nudgeCard', 1.14, 0.04, 1.05, 48],
  [17.35, 'nudgeCard', 1.12, 0.02, 1.06, 48, null, R],

  // Beat 4a: Camera pulls upward as 3D bars rise & counter ticks to "330M+ / MONTH (2009)"
  [18.35, 'scaleCard', 1.32, -0.04, 1.08, 48],
  [21.15, 'scaleCard', 1.28, -0.02, 1.12, 48, null, R],

  // Beat 4b: Skype $8.5B slam & 2013 Signed Out soft status fade
  [22.10, 'skypeFocus', 1.12, 0.03, 1.08, 48],
  [24.20, 'scaleCard', 1.18, 0.00, 1.08, 48],
  [25.65, 'scaleCard', 1.24, 0.02, 1.06, 48, null, R],

  // Beat 5: Sweeping sunlit glide back to lone chatMain, returning strictly to t=0 pose at DUR=30.0
  [26.95, 'chatMain', 1.24, 0.04, 1.06, 48],
  [DUR, 'chatMain', 1.22, 0.03, 1.08, 48],
];

export const SHAKES = [
  [T.nudgeShake1, 0.014, 5.0, 96],
  [T.nudgeShake2, 0.007, 6.0, 84],
  [T.dblBuzz1, 0.013, 6.5, 95],
  [T.dblBuzz2, 0.012, 6.5, 92],
];
