// The match state: ten players, one ball, the score, the clock, and the crowd around
// the pitch. Everything the renderer draws and the physics moves lives here, so a
// screenshot scene is just a world set to a known state.

import {
  FORMATION,
  GOAL,
  MATCH_SECONDS,
  PITCH,
  PITCH_CX,
  PITCH_CY,
  PLAYER,
  TEAM,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;

/** How many dots make up the crowd ringing the pitch. */
const CROWD_COUNT = 420;

function teamColour(index) {
  return ['#f2c94c', '#e5484d', '#3b82f6', '#f8f9fa'][index % 4];
}

/** A player standing on their kick-off spot, facing the opponents' goal. */
function makePlayer(teamKey, slot, index, random) {
  const team = TEAM[teamKey];
  const spot = FORMATION[slot];
  const fromOwnLine = team.attack > 0
    ? PITCH.left + spot.fx * (PITCH.right - PITCH.left)
    : PITCH.right - spot.fx * (PITCH.right - PITCH.left);
  const y = PITCH.top + spot.fy * (PITCH.bottom - PITCH.top);
  return {
    team: teamKey,
    number: index + 1,
    role: spot.role,
    x: fromOwnLine,
    y,
    homeX: fromOwnLine,
    homeY: y,
    vx: 0,
    vy: 0,
    facing: team.attack,
    stamina: PLAYER.maxStamina,
    sprinting: false,
    controlled: false,
    wobble: random() * Math.PI * 2,
  };
}

/** The crowd: dots just outside the pitch, each with its own colour and bounce phase. */
function makeCrowd(random) {
  const crowd = [];
  const margin = 26;
  for (let i = 0; i < CROWD_COUNT; i += 1) {
    const side = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = PITCH.left + random() * (PITCH.right - PITCH.left);
      y = PITCH.top - margin - random() * 34;
    } else if (side === 1) {
      x = PITCH.left + random() * (PITCH.right - PITCH.left);
      y = PITCH.bottom + margin + random() * 34;
    } else if (side === 2) {
      x = PITCH.left - margin - random() * 34;
      y = PITCH.top + random() * (PITCH.bottom - PITCH.top);
    } else {
      x = PITCH.right + margin + random() * 34;
      y = PITCH.top + random() * (PITCH.bottom - PITCH.top);
    }
    crowd.push({ x, y, colour: teamColour(i), phase: random() * Math.PI * 2 });
  }
  return crowd;
}

export function createWorld(random) {
  const state = {
    players: [],
    ball: { x: PITCH_CX, y: PITCH_CY, vx: 0, vy: 0, z: 0, vz: 0 },
    score: { red: 0, blue: 0 },
    clock: MATCH_SECONDS,
    phase: PHASE_TITLE,
    /** Seconds left on the GOAL banner, and which team just scored. */
    goalTimer: 0,
    goalTeam: 'red',
    /** 0 when the crowd sits still, 1 when it jumps for a goal. */
    excitement: 0,
    time: 0,
    crowd: makeCrowd(random),
  };

  /** Everyone back to kick-off spots, ball on the centre spot. */
  function resetPositions(kickoffTeam) {
    state.players = [];
    for (let index = 0; index < 5; index += 1) {
      state.players.push(makePlayer('red', index, index, random));
      state.players.push(makePlayer('blue', index, index, random));
    }
    // The kick-off team puts its forward beside the ball.
    const forward = state.players.find((p) => p.team === kickoffTeam && p.role === 'forward');
    if (forward) {
      forward.x = PITCH_CX - TEAM[kickoffTeam].attack * 26;
      forward.y = PITCH_CY + 14;
    }
    state.ball.x = PITCH_CX;
    state.ball.y = PITCH_CY;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.ball.vz = 0;
    state.excitement = 0;
  }

  function reset() {
    state.score.red = 0;
    state.score.blue = 0;
    state.clock = MATCH_SECONDS;
    state.phase = PHASE_TITLE;
    state.goalTimer = 0;
    state.goalTeam = 'red';
    state.time = 0;
    resetPositions('red');
  }

  /** After a goal, back to kick-off; the team that conceded restarts. */
  function kickoff(afterTeam) {
    resetPositions(afterTeam === 'red' ? 'blue' : 'red');
    state.phase = PHASE_PLAY;
    state.goalTimer = 0;
  }

  reset();
  return { state, reset, resetPositions, kickoff };
}

/** Which goal line the ball crossed, if any: 'red' means the red goal was scored on. */
export function goalSide(ball) {
  if (ball.x < PITCH.left && Math.abs(ball.y - PITCH_CY) < GOAL.halfHeight) return 'red';
  if (ball.x > PITCH.right && Math.abs(ball.y - PITCH_CY) < GOAL.halfHeight) return 'blue';
  return null;
}

/** Distance between two points on the pitch. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
