// Verified coordinates & geography helpers for Western Lake Erie (NTSB MIR-26-32 + USACE)
export const D2R = Math.PI / 180;
export const EX = 14.0;   // vertical land exaggeration (coastal plain; stated on screen)
export const DEX = 140.0; // bathymetric cross-section water depth exaggeration (stated on section)
export const FT_KM = 0.0003048;

export const PTS = {
  monroe:     [-83.3977, 41.9165], // Monroe, MI (6.05 mi NNW of WE08)
  monroeHarb: [-83.3360, 41.8920], // Monroe Harbor / River Raisin mouth
  bolles:     [-83.3810, 41.8730], // Bolles Harbor
  marinaBasin:[-83.4114, 41.8280], // Safe Harbor Toledo Beach basin
  marinaMouth:[-83.4045, 41.8255], // Safe Harbor Toledo Beach entrance
  lighthouse: [-83.3283, 41.7617], // Toledo Harbor Lighthouse
  outerLight: [-83.1940, 41.8260], // Toledo Outer Light (channel)
  we08:       [-83.355650, 41.834683], // 41°50.081' N, 83°21.339' W (fn. 9)
  noaaBuoy:   [-83.35452, 41.83678],   // ~275 yards (251.5 m) NNE of WE08 per Fig. 2
  // Toledo Harbor Entrance Channel (schematic 500 ft x 28 ft dredged corridor)
  chPts: [
    [-83.4650, 41.7020],
    [-83.3283, 41.7617],
    [-83.1940, 41.8260],
    [-83.0700, 41.8840],
  ],
};

// Captain's schematic track (MIR-26-32 Sec. 1.1.2 & Fig. 3):
//   Safe Harbor Toledo Beach -> SE/E toward Toledo Harbor Channel -> NE past lighthouse -> idle NE of WE08 ->
//   west then port turn onto exact 240° SW heading directly through WE08 back toward marina!
export function makeMerc(meta) {
  const n = 2 ** meta.z * 256;
  const [MX0, MY0] = meta.merc;
  const { width_km: WK, height_km: HK, km_px } = meta;
  const merc = (lon, lat) => [
    (lon + 180) / 360 * n,
    (1 - Math.asinh(Math.tan(lat * D2R)) / Math.PI) / 2 * n,
  ];
  const xz = (lon, lat) => {
    const [mx, my] = merc(lon, lat);
    return [(mx - MX0) * km_px - WK / 2, (my - MY0) * km_px - HK / 2];
  };
  return { merc, xz };
}

// Compute exact 240° SW unit vector in map world (x = east, z = south)
export const DIR_240 = {
  x: Math.sin(240 * D2R),  // -0.866025 (west)
  z: -Math.cos(240 * D2R), // +0.500000 (south)
};
