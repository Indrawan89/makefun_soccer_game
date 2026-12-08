// Ball physics and contact: the ball rolls with friction, bounces off the pitch walls
// except through a goal mouth, and players push it when they run into it. A shot or a
// pass gives it a hard kick, and a hard kick lifts it briefly off the ground.

import { BALL, GOAL, KICK, PITCH, PITCH_CX, PITCH_CY, PLAYER } from './config.js';
import { EVENT_GOAL, EVENT_NONE, goalSide } from './world.js';

/** Roll the ball one step: friction, lift, and the walls. Returns an event, if any. */
export function stepBall(state, dt) {
  const ball = state.ball;
  const keep = Math.pow(BALL.keepPerSecond, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const side = goalSide(ball);
  if (side !== null) return EVENT_GOAL;

  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL.halfHeight;
  if (ball.x < PITCH.left + BALL.radius && !inMouth) {
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > PITCH.right - BALL.radius && !inMouth) {
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  // A ball that rolls behind a goal line without scoring is out of reach: nudge it back.
  if (ball.x < PITCH.left - GOAL.depth) {
    ball.x = PITCH.left - GOAL.depth;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > PITCH.right + GOAL.depth) {
    ball.x = PITCH.right + GOAL.depth;
    ball.vx = -Math.abs(ball.vx);
  }
  return EVENT_NONE;
}

/** Players keep out of each other's space, so they never stack on one spot. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

/**
 * A player running into the ball pushes it out of the way and carries it at their own
 * pace while they stay in contact: that is how dribbling works. Returns true when this
 * player touched the ball this step.
 */
export function touchBall(player, state) {
  const ball = state.ball;
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius + BALL.radius;
  if (dist >= min || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = min - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;
  const playerSpeed = Math.hypot(player.vx, player.vy);
  const along = ball.vx * nx + ball.vy * ny;
  const target = Math.max(along, playerSpeed * 1.05);
  ball.vx += nx * (target - along);
  ball.vy += ny * (target - along);
  return true;
}

/** A shot: the ball flies toward a point on the pitch, hard enough to lift slightly. */
export function shootBall(state, fromX, fromY, targetX, targetY, speed) {
  const ball = state.ball;
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  if (speed >= KICK.shootSpeed * 0.9) {
    ball.vz = BALL.lift;
  }
}

/** The closest teammate to a point, other than the player given. */
export function nearestTeammate(players, player, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const other of players) {
    if (other === player || other.team !== player.team) continue;
    const d = Math.hypot(other.x - x, other.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = other;
    }
  }
  return best;
}
