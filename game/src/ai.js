// The other nine players: teammates hold their shape and chase a loose ball when they
// are the closest to it, opponents press the ball, and each keeper shadows the ball
// along their own goal line. The controlled player is never steered here.

import { GOAL, PITCH, PITCH_CX, PITCH_CY, PLAYER } from './config.js';
import { distance } from './world.js';

/** Move a player toward a point, at most `speed`, and face where they are going. */
function seek(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.facing = dx >= 0 ? 1 : -1;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

/** The nearest player of a team to a point. */
function nearestOf(team, players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = distance(p.x, p.y, x, y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** A keeper's spot: just off their goal line, level with the ball. */
function keeperSpot(player, ball) {
  const ownLine = player.team === 'red' ? PITCH.left : PITCH.right;
  const inFront = player.team === 'red' ? ownLine + 34 : ownLine - 34;
  const top = PITCH_CY - GOAL.halfHeight + 18;
  const bottom = PITCH_CY + GOAL.halfHeight - 18;
  return { x: inFront, y: Math.max(top, Math.min(bottom, ball.y)) };
}

/**
 * Steer one uncontrolled player for a step. `chaser` is the one player of their team
 * allowed to press the ball right now; everyone else drifts back toward their home
 * spot, leaning a little toward the ball so the shape stays alive.
 */
export function steerPlayer(player, state, dt, chaser) {
  const ball = state.ball;
  const walk = PLAYER.walk * 0.82;
  if (player.role === 'keeper') {
    const spot = keeperSpot(player, ball);
    const ballNear = distance(player.x, player.y, ball.x, ball.y) < 120;
    if (ballNear) seek(player, ball.x, ball.y, PLAYER.walk, dt);
    else seek(player, spot.x, spot.y, walk, dt);
    return;
  }
  if (player === chaser) {
    seek(player, ball.x, ball.y, PLAYER.walk, dt);
    return;
  }
  // Hold shape, but lean toward the ball so the team shifts as a unit.
  const lean = 0.22;
  const tx = player.homeX + (ball.x - player.homeX) * lean;
  const ty = player.homeY + (ball.y - player.homeY) * lean;
  seek(player, tx, ty, walk * 0.85, dt);
}

/** For each team, the outfield player closest to the ball is its chaser. */
export function pickChasers(players, ball) {
  const chasers = { red: null, blue: null };
  for (const team of ['red', 'blue']) {
    let best = null;
    let bestDist = Infinity;
    for (const p of players) {
      if (p.team !== team || p.role === 'keeper' || p.controlled) continue;
      const d = distance(p.x, p.y, ball.x, ball.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    chasers[team] = best;
  }
  return chasers;
}

/** Keep every player inside the pitch (keepers may step a little past their line). */
export function clampPlayer(player) {
  const margin = PLAYER.radius;
  player.x = Math.max(PITCH.left - 20, Math.min(PITCH.right + 20, player.x));
  player.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, player.y));
}

export { nearestOf };
