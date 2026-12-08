// Garuda Strikers: every tuning number and colour in one place. The match is played on a
// fixed 1280x720 logical pitch; the renderer scales it to the browser window, so no rule
// below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** A full match lasts two minutes of play. */
export const MATCH_SECONDS = 120;

/** Seconds the GOAL banner stays up before the next kick-off. */
export const GOAL_PAUSE = 2.0;

/** The pitch rectangle, in logical pixels. The crowd sits outside it. */
export const PITCH = { left: 96, top: 96, right: 1184, bottom: 624 };
export const PITCH_CX = (PITCH.left + PITCH.right) / 2;
export const PITCH_CY = (PITCH.top + PITCH.bottom) / 2;

/** Each goal mouth, centred on the pitch's middle line. */
export const GOAL = { halfHeight: 64, depth: 30 };

/** Penalty boxes, measured in from each goal line. */
export const BOX = { depth: 150, halfHeight: 130 };

export const BALL = {
  radius: 9,
  /** Fraction of speed kept each second while rolling (friction). */
  keepPerSecond: 0.42,
  /** Upward speed a hard shot gives the ball, so it briefly leaves the ground. */
  lift: 260,
  /** Downward pull on a lifted ball. */
  gravity: 900,
};

export const PLAYER = {
  radius: 15,
  walk: 235,
  sprint: 335,
  /** Stamina drained per second of sprinting, and refilled per second at rest. */
  drain: 40,
  refill: 24,
  maxStamina: 100,
};

export const KICK = {
  /** How fast the ball leaves a shot, and how close the shooter must be to strike it. */
  shootSpeed: 760,
  shootReach: 34,
  passSpeed: 520,
  passReach: 30,
  /** A gentle nudge when a running player dribbles into the ball. */
  dribble: 260,
};

export const TEAM = {
  red: {
    name: 'MERAH',
    shirt: '#e5484d',
    trim: '#7f1d1d',
    number: '#ffffff',
    /** Red attacks the right-hand goal. */
    attack: 1,
  },
  blue: {
    name: 'BIRU',
    shirt: '#3b82f6',
    trim: '#1e3a8a',
    number: '#ffffff',
    /** Blue attacks the left-hand goal. */
    attack: -1,
  },
};

/** Kick-off spots, as fractions of the pitch from each team's own goal line. */
export const FORMATION = [
  { fx: 0.04, fy: 0.5, role: 'keeper' },
  { fx: 0.22, fy: 0.22, role: 'defender' },
  { fx: 0.22, fy: 0.78, role: 'defender' },
  { fx: 0.44, fy: 0.38, role: 'midfield' },
  { fx: 0.46, fy: 0.62, role: 'forward' },
];

export const PALETTE = {
  surround: '#0d2b16',
  grassA: '#2f9e44',
  grassB: '#2a8f3d',
  line: 'rgba(255,255,255,0.92)',
  crowdA: '#f2c94c',
  crowdB: '#e5484d',
  crowdC: '#3b82f6',
  crowdD: '#f8f9fa',
  hud: 'rgba(10, 20, 12, 0.82)',
  text: '#f8f9fa',
  muted: '#b7c4b9',
  banner: '#ffd43b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
