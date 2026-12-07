// Ember Cup — every tuning number, colour and formation in one place.
// The pitch lives in a fixed 1280x800 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full 90-minute match compressed into 150 seconds of real time. */
export const MATCH_SECONDS = 150;

/** The pitch rectangle and the goals that sit on its two ends. */
export const PITCH = {
  left: 40,
  top: 84,
  right: 1240,
  bottom: 764,
  goalDepth: 30,
  goalHalfHeight: 92,
  centreRadius: 92,
  boxDepth: 168,
  boxHalfHeight: 210,
  sixYardDepth: 66,
  sixYardHalfHeight: 128,
  cornerRadius: 22,
};

export const BALL = {
  radius: 9,
  friction: 0.55, // per-second velocity decay while rolling
  maxSpeed: 980,
  passSpeed: 640,
  shotSpeed: 880,
  dribbleOffset: 20, // how far ahead of its carrier the ball sits
  crossbarHeight: 64, // a shot must stay under this to count as a goal
  gravity: 520, // pull on a shot's height, px/s^2
};

export const PLAYER = {
  radius: 13,
  keeperRadius: 15,
  walkSpeed: 215,
  sprintSpeed: 315,
  accel: 1500,
  staminaDrain: 26, // per second while sprinting
  staminaRefill: 13, // per second while not sprinting
  staminaMinSprint: 6, // need at least this much to start a sprint
  stealCooldown: 0.9, // seconds between tackle attempts on the same carrier
  passCooldown: 0.35,
  shootCooldown: 0.5,
};

/** 7-a-side: one keeper, two defenders, three midfielders, one forward. */
export const FORMATION = [
  { role: 'GK', x: 0.055, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.24 },
  { role: 'DF', x: 0.26, y: 0.76 },
  { role: 'MF', x: 0.46, y: 0.18 },
  { role: 'MF', x: 0.46, y: 0.5 },
  { role: 'MF', x: 0.46, y: 0.82 },
  { role: 'FW', x: 0.64, y: 0.5 },
];

export const TEAMS = {
  vale: {
    name: 'Ember Vale',
    short: 'VAL',
    kit: '#e8442e',
    kitTrim: '#f5a623',
    socks: '#7a1d12',
    keeperKit: '#f5c518',
    keeperTrim: '#1d2733',
  },
  reef: {
    name: 'Cobalt Reef',
    short: 'RFT',
    kit: '#2563d8',
    kitTrim: '#7dd3fc',
    socks: '#12294d',
    keeperKit: '#22c55e',
    keeperTrim: '#0f2a1a',
  },
};

export const NAMES = {
  vale: ['Ash', 'Bram', 'Cinder', 'Dale', 'Ember', 'Flint', 'Gage'],
  reef: ['Coral', 'Dune', 'Kelso', 'Marlin', 'Pike', 'Reed', 'Tide'],
};

export const PALETTE = {
  grassA: '#3f9e4d',
  grassB: '#379144',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  net: 'rgba(255,255,255,0.75)',
  hud: '#101820',
  hudPanel: 'rgba(10,16,22,0.88)',
  text: '#f4f7f5',
  muted: '#aebfc0',
  amber: '#f5a623',
  ball: '#f8fafc',
  shadow: 'rgba(0,0,0,0.35)',
  banner: 'rgba(16,24,32,0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Crowd dots drawn along the stands, purely decorative. */
export const CROWD = { rows: 2, gap: 26, jitter: 9 };
