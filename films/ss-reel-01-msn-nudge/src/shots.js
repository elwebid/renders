// The one take for Silicon Sagas Reel 01 — MSN Nudge: [t, target (subject name), dist, az, el, fov, offset?, {ease}?] and impact shakes [t, amp, decay].
// Film seconds. az 0 = camera on the +z side looking toward −z (screens and cards read upright); el in radians.
// The glide runs top-to-bottom down the desk; a fast key spacing carries the two returns as whips.
// The final key is identical to Frame 1, so the loop cuts cleanly.
import { VO, CREDIT_T, DUR } from './vo.js';
const R = { ease: 1 };
export const KEYS = [
  // S1 the hook: tight on the chat window; the cursor clicks the Nudge button at 0.2 s and the window shakes
  [0.0, 'chat', 1.9, .35, .6, 36],
  [3.0, 'chat', 1.9, .35, .6, 36, null, R],
  // the glide south: push in, then ICQ, AIM, the MSN card (the stamp lands at 8.8), Hotmail, the contact list
  [3.2, 'chat', 1.5, .35, .6, 36],
  [4.5, 'icq', 1.45, .05, .6, 36],
  [6.5, 'aim', 1.45, -.1, .6, 36],
  [8.8, 'msn', 1.5, 0, .6, 36, null, R],
  [10.0, 'hotmail', 1.5, .15, .55, 36],
  [11.5, 'contacts', 1.7, 0, .6, 36],
  // the whip back north to the chat window for the nudge era (badge 13.6, double buzz 14.5 / 15.3, status flip 16.5)
  [12.0, 'contacts', 1.7, 0, .6, 36],
  [12.6, 'chat', 1.9, .35, .6, 36, null, R],
  [14.5, 'chat', 1.9, .35, .6, 36],
  [15.5, 'chat', 1.9, .35, .6, 36],
  [17.8, 'chat', 1.9, .35, .6, 36, null, R],
  // pull up and south again: the counter ticks to 330M+ (18.6–20.8), then the Skype card
  [18.0, 'chat', 2.0, .35, .6, 36],
  [19.0, 'counter', 2.0, -.1, .55, 36],
  [23.2, 'counter', 1.88, -.1, .55, 36, null, R],
  [23.6, 'skype', 2.1, .1, .55, 36],
  [24.4, 'skype', 2.1, .1, .55, 36, null, R],
  // pull back for the sign-out (23.4–26.2), then the whip back north to the lone chat window
  [24.8, 'skype', 2.2, 0, .5, 36],
  [25.9, 'skype', 2.2, 0, .5, 36, null, R],
  [26.4, 'chat', 1.9, .35, .6, 36],
  [29.5, 'chat', 1.9, .35, .6, 36, null, R],
  // the loop point: identical to Frame 1
  [30.0, 'chat', 1.9, .35, .6, 36],
];
export const SHAKES = [[0.2, .004, 10], [14.5, .003, 10], [15.3, .003, 10]];
