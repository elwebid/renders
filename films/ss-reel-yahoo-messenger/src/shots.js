// Continuous one-take vertical 9:16 camera path & BUZZ impact shakes.
// Exact loop closed: KEYS[0] === KEYS[last] at t = 0.0 and t = 30.0.
import { T, DUR } from './film.js';

const R = { ease: 1 };

export const KEYS = [
  // Beat 1: Frame-1 immediate CTRL+G BUZZ on lone chatMain
  [0.0, 'chatMain', 1.38, -0.02, 1.07, 48],
  [2.75, 'chatMain', 1.36, -0.01, 1.06, 48, null, R],

  // Beat 2a: Smooth glide across floating "9 MARCH 1998 — YAHOO MESSENGER" card
  [3.65, 'launchCard', 1.28, 0.04, 1.04, 48],
  [6.98, 'launchCard', 1.28, 0.02, 1.05, 48, null, R],

  // Beat 2b: Curve onto glowing yellow smiley buddy list, custom statuses & chat tabs
  [7.75, 'buddyCard', 1.48, -0.03, 1.07, 48],
  [11.95, 'buddyCard', 1.48, -0.01, 1.08, 48, null, R],

  // Beat 3: Rising crane pull over cascading pastel message cards + 6B+ -> 122.6M counters
  [12.70, 'scaleCard', 1.28, 0.03, 1.04, 48],
  [15.40, 'scaleCard', 1.38, 0.01, 1.12, 48],
  [17.75, 'scaleCard', 1.44, -0.01, 1.16, 48, null, R],

  // Beat 4a: Banking whip onto teen chat cards -> 180° flip into 2016 oil-trader tickers
  [18.65, 'flipFocus', 1.28, -0.04, 1.06, 48],
  [21.70, 'flipFocus', 1.28, 0.02, 1.07, 48, null, R],

  // Beat 4b: Gentle sunlit dusk settle framing both 2016 top ticker & 17 JULY 2018 farewell
  [22.40, 'farewellFocus', 1.44, 0.01, 1.09, 48],
  [25.50, 'farewellFocus', 1.44, 0.00, 1.09, 48, null, R],

  // Beat 5: Sweeping sunlit return to lone chatMain, locking strictly to Frame-0 pose at DUR=30.0
  [26.60, 'chatMain', 1.39, -0.02, 1.07, 48],
  [DUR, 'chatMain', 1.38, -0.02, 1.07, 48],
];

export const SHAKES = [
  [T.buzzShake1, 0.016, 4.8, 98],
  [T.buzzWord, 0.009, 6.0, 92],
  [T.loudBuzz, 0.006, 7.5, 88],
];
