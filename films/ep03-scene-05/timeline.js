// Two Hours to Erase: The Overwritten Black Box (NTSB AIR-25-04 & Docket DCA24MA063 Exhibit 12)
// Single source of truth for picture (film.js), audio (mix.py), voice/subtitles (tools/export.mjs), and cuecheck.
// 96 BPM, 4/4 -> BEAT = 0.625 s, BAR = 2.500 s, 24 bars = 96 beats = 60.000 s exact.
export const BPM = 96;
export const BEAT = 60 / BPM;     // 0.625 s
export const DUR = 60.0;          // 1,440 frames at 24 fps
export const b = (n) => +(n * BEAT).toFixed(4);

// Key visual & musical hits (every hit sits on a beat or half-beat except hush1 & hush2 acoustic breaths)
export const HIT = {
  // Beat 1 (0.000–6.250): Seated loupe develops real FA2100 CVR -> 2.5D space -> audio gone
  develop:      b(0.5),   //  0.3125  silver-gelatin negative -> full-colour FA2100 positive wave
  dive1:        b(2),     //  1.2500  lens expands into 2.5D NTSB laboratory photograph space
  enterCvr:     b(3.5),   //  2.1875  inside 2.5D CVR space; serial callouts lock
  audioGone:    b(6),     //  3.7500  "00:00 · EMERGENCY AUDIO: GONE" locks with voice
  rise1:        b(9),     //  5.6250  rise out of 2.5D photograph space
  lift1:        b(10),    //  6.2500  loupe lifts off plate_cvr

  // Beat 2 (6.250–12.500): Exhibit 12 p.3 — 14 CFR Part 121 2-hour rule -> 120-min optical ring
  drop2:        b(12),    //  7.5000  loupe lands on cvr_p04 (§C Federal Carriage Requirements)
  dive2:        b(13),    //  8.1250  push into §C
  rule2h:       b(14),    //  8.7500  "minimum, the last 2 hours of aircraft operation" lights up
  ringInit:     b(16),    // 10.0000  2-HOUR LOOP (120 MIN) calibrated optical ring draws on
  rise2:        b(19),    // 11.8750  rise out of cvr_p04
  lift2:        b(20),    // 12.5000  loupe lifts

  // Beat 3 (12.500–19.375): Exhibit 12 p.4 — Power stayed on after landing, breaker not pulled
  drop3:        b(22),    // 13.7500  loupe lands on cvr_p05 (Table 1 & overwrite metadata)
  dive3:        b(23),    // 14.3750  push into cvr_p05
  breakerLine:  b(24),    // 15.0000  "circuit breaker had not been manually deactivated" lights
  ringRun:      b(26),    // 16.2500  Flight 1282 2-hour overwrite ring activates (POWER ON · BREAKER CLOSED)

  // Beat 4 (19.375–26.875): SIGNATURE PEAK — Live 2-Hour Ring Erases Flight 1282 Decompression Audio
  hush1:        19.35,    // 19.3500  Near-Silence #1 (0.65 s breath before overwrite crosses 17:12:33)
  eraseStart:   b(32),    // 20.0000  crimson overwrite head sweeps across 17:12:33–17:26:46 waveform
  eraseDone:    b(36),    // 22.5000  "OVERWRITTEN · 18:31:29 START (1H 20M TOO LATE)" stamps on
  rise3:        b(41),    // 25.6250  rise out of cvr_p05
  lift3:        b(42),    // 26.2500  loupe lifts

  // Beat 5 (26.875–33.125): AIR-25-04 Table 4 — 22 Overwritten NTSB Investigations Since 2018
  drop4:        b(44),    // 27.5000  loupe lands on air_p128 (Table 4)
  dive4:        b(45),    // 28.1250  push into Table 4
  tableScan:    b(46),    // 28.7500  crimson scan bar sweeps down 22 overwritten cases
  ringDca:      b(48),    // 30.0000  "1/5/2024 · DCA24MA063 · Portland, OR" locks & rings
  rise4:        b(51),    // 31.8750  rise out of Table 4
  lift4:        b(52),    // 32.5000  loupe lifts

  // Beat 6 (33.125–39.375): AIR-25-04 §4.2 — Reiterated Urgent Recommendations A-18-30 & A-24-9
  drop5:        b(53),    // 33.1250  loupe lands on air_p140 (§4.2 Reiterated Recommendations)
  dive5:        b(54),    // 33.7500  push into §4.2
  litA1830:     b(55),    // 34.3750  A-18-30 (newly manufactured · 25 hours) lights verbatim
  litA249:      b(58),    // 36.2500  A-24-9 (retrofit existing fleets · 25 hours) lights + OPEN—UNACCEPTABLE

  // Beat 7 (39.375–46.250): SIGNATURE COMPARISON — 2-Hour Ring vs. 25-Hour Mandate (12.5x Scale Reveal)
  compare:      b(61),    // 38.1250  twin calibrated optical ring comparison plates lock side by side
  hush2:        40.60,    // 40.6000  Near-Silence #2 (0.65 s breath before crimson verdict strike)
  strike2h:     b(66),    // 41.2500  crimson strike slashes 2 HRS -> "12.5× CAPACITY · PRESERVED"
  rise5:        b(72),    // 45.0000  rise begins under clearing comparison
  lift5:        b(73),    // 45.6250  loupe lifts off air_p140

  // Beat 8 (46.250–53.125): Factory Paper Trail & Institutional Collapse (p108 -> Fig.19 -> §3.2 Probable Cause)
  litRev11:     b(75),    // 46.8750  air_p108: 11 BPI revisions & 16 regulatory compliance issues light
  ringFaa:      b(77),    // 48.1250  air_p080: Fig. 19 FAA CMO AIR-582A Renton oversight rings
  drop6:        b(79),    // 49.3750  loupe lands on air_p136 (§3.2 Probable Cause)
  dive6:        b(80),    // 50.0000  push into §3.2 Probable Cause
  litBoeing:    b(81),    // 50.6250  "failure to provide adequate training, guidance, and oversight" lights
  litSystemic:  b(83),    // 51.8750  "repetitive and systemic nonconformance issues" lights crimson

  // Beat 9 (53.125–60.000): Full-Table Pull-Back, Paper-Trail Spotlight & 6-Row Archive Index
  rise6:        b(85),    // 53.1250  rise out of §3.2 Probable Cause
  lift6:        b(86),    // 53.7500  loupe lifts; overhead pull-back to full backlit table
  index:        b(87),    // 54.3750  forensic thread glows + 6 tags fly into CVR & OVERSIGHT INDEX
  endCard:      b(88),    // 55.0000  closing documentary title plate holds 5.00 s (>= 4.0 s)
  dimCvr:       b(92),    // 57.5000  left CVR audio zone dims softly, spotlighting the factory paper trail
};

// Verbatim narration (en-US-BrianMultilingualNeural); start times verified against measured WAV durations
export const VO = [
  {
    id: 'v01',
    t: 0.35,
    rate: '-4%',
    text: 'When the NTSB pulled the Cockpit Voice Recorder, the emergency was gone.',
    say: 'When the NTSB pulled the Cockpit Voice Recorder, the emergency was gone.',
    subs: [
      { frac: 0.0, text: 'When the NTSB pulled the Cockpit Voice Recorder, the emergency was gone.' },
    ],
  },
  {
    id: 'v02',
    t: 7.20,
    rate: '-4%',
    text: 'US rules only required a two-hour recording loop—',
    say: 'U.S. rules only required a two-hour recording loop,',
    subs: [
      { frac: 0.0, text: 'US rules only required a two-hour recording loop—' },
    ],
  },
  {
    id: 'v03',
    t: 13.75,
    rate: '-4%',
    text: 'and because power stayed on after landing before anyone pulled the breaker,',
    say: 'and because power stayed on after landing before anyone pulled the breaker,',
    subs: [
      { frac: 0.0, text: 'and because power stayed on after landing before anyone pulled the breaker,' },
    ],
  },
  {
    id: 'v04',
    t: 20.00,
    rate: '-5%',
    text: 'the entire decompression audio was overwritten.',
    say: 'the entire decompression audio was overwritten.',
    subs: [
      { frac: 0.0, text: 'the entire decompression audio was overwritten.' },
    ],
  },
  {
    id: 'v05',
    t: 29.80,
    rate: '-4%',
    text: 'The NTSB renewed its urgent demand that the FAA mandate 25-hour recorders across both new and existing fleets.',
    say: 'The NTSB renewed its urgent demand that the F.A.A. mandate twenty-five-hour recorders across both new and existing fleets.',
    subs: [
      { frac: 0.0, text: 'The NTSB renewed its urgent demand that the FAA mandate 25-hour recorders' },
      { frac: 0.65, from: 'across', text: 'across both new and existing fleets.' },
    ],
  },
  {
    id: 'v06',
    t: 45.60,
    rate: '-4%',
    text: 'Even without cockpit audio, however, the factory paper trail pointed straight to an institutional collapse.',
    say: 'Even without cockpit audio, however, the factory paper trail pointed straight to an institutional collapse.',
    subs: [
      { frac: 0.0, text: 'Even without cockpit audio, however,' },
      { frac: 0.34, from: 'factory', text: 'the factory paper trail pointed straight to an institutional collapse.' },
    ],
  },
];
