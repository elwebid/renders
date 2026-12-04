// The one take for Silicon Sagas Reel 01 — MSN Nudge: [t, target (subject name), dist, az, el, fov, offset?, {ease}?] and impact shakes [t, amp, decay].
// Film seconds. az 0 = camera on the +z side looking toward −z (screens and cards read upright); el in radians.
// The glide runs top-to-bottom down the desk; a fast key spacing carries the two returns as whips.
// The final key is identical to Frame 1, so the loop cuts cleanly.
import { VO, CREDIT_T, DUR } from './vo.js';
const R = { ease: 1 };
export const KEYS = [
  // S1 the hook: tight on the chat window; the cursor clicks the Nudge button at 0.2 s and the window shakes
  [0.0, 'chat', 1.9, .35, .6, 36],
  [3.4, 'chat', 1.9, .35, .6, 36, null, R],
  // the glide south: push in, then ICQ, AIM, the MSN card (the stamp lands at 9.8), Hotmail, the contact list
  [3.6, 'chat', 1.5, .35, .6, 36],
  [5.1, 'icq', 1.45, .05, .6, 36],
  [7.3, 'aim', 1.45, -.1, .6, 36],
  [9.8, 'msn', 1.5, 0, .6, 36, null, R],
  [11.2, 'hotmail', 1.5, .15, .55, 36],
  [12.8, 'contacts', 1.7, 0, .6, 36],
  // the whip back north to the chat window for the nudge era (badge 15.2, double buzz 16.1 / 16.9, status flip 18.1)
  [13.4, 'contacts', 1.7, 0, .6, 36],
  [14.0, 'chat', 1.9, .35, .6, 36, null, R],
  [16.1, 'chat', 1.9, .35, .6, 36],
  [17.0, 'chat', 1.9, .35, .6, 36],
  [20.0, 'chat', 1.9, .35, .6, 36, null, R],
  // pull up and south again: the counter ticks to 330M+ (20.7–22.9), then the Skype card
  [20.3, 'chat', 2.0, .35, .6, 36],
  [21.1, 'counter', 2.0, -.1, .55, 36],
  [25.3, 'counter', 1.88, -.1, .55, 36, null, R],
  [25.7, 'skype', 2.1, .1, .55, 36],
  [26.5, 'skype', 2.1, .1, .55, 36, null, R],
  // pull back for the sign-out (25.5–28.3), then the whip back north to the lone chat window
  [26.9, 'skype', 2.2, 0, .5, 36],
  [28.0, 'skype', 2.2, 0, .5, 36, null, R],
  [28.5, 'chat', 1.9, .35, .6, 36],
  [32.9, 'chat', 1.9, .35, .6, 36, null, R],
  // the loop point: identical to Frame 1
  [33.433, 'chat', 1.9, .35, .6, 36],
];
export const SHAKES = [[0.2, .004, 10], [16.1, .003, 10], [16.9, .003, 10]];
