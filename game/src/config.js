// Sunspill Atrium: level definitions, palettes and tuning constants.
export const VIEW = { w: 1280, h: 720, hudH: 66, mazeX: 18, mazeY: 82, mazeW: 852, mazeH: 620, panelX: 888, panelW: 374 };

export const LEVELS = [
  {
    name: 'The Sunspill Atrium', short: 'ATRIUM', cols: 21, rows: 15, seeds: 3, bees: 2, gates: 3,
    gatePeriod: 16, par: 70, braid: 0.16,
    palette: { sky: '#fdf3d8', floor: '#f7e8bd', floorAlt: '#f1dcab', wall: '#1e7a46', wallTop: '#35a862', wallDark: '#14532d', accent: '#f59e0b', ink: '#1c2b1a', panel: '#fff8e6' },
  },
  {
    name: 'Tidepool Conservatory', short: 'TIDEPOOL', cols: 25, rows: 17, seeds: 3, bees: 3, gates: 4,
    gatePeriod: 14, par: 85, braid: 0.13,
    palette: { sky: '#e0f7f4', floor: '#fdf0d5', floorAlt: '#f6e3ba', wall: '#0e7490', wallTop: '#22a7c4', wallDark: '#155e6b', accent: '#f97316', ink: '#12303a', panel: '#effcfb' },
  },
  {
    name: 'Violet Observatory Hedge', short: 'OBSERVATORY', cols: 29, rows: 19, seeds: 4, bees: 4, gates: 5,
    gatePeriod: 12, par: 120, braid: 0.11,
    palette: { sky: '#efe7ff', floor: '#f3e8ff', floorAlt: '#e6d5fb', wall: '#5b3a9e', wallTop: '#8459d6', wallDark: '#3b2566', accent: '#fbbf24', ink: '#2a1b4a', panel: '#f7f1ff' },
  },
];

export const TUNING = {
  playerSpeed: 3.55,       // cells per second
  sprintSpeed: 5.1,
  playerRadius: 0.26,      // in cells
  beeSpeed: 1.55,
  stingPenalty: 5,         // seconds added
  hintPenalty: 3,
  hintCharges: 3,
  chalkMarks: 12,
  revealRadius: 2.6,       // cells of clear sight around the keeper
  gateWarn: 3,             // seconds of warning before vine gates swing
};
