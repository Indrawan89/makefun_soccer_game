// The screenshot scenes behind ?shot=start|play|end|goal. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (the controlled player chases the ball and shoots when close), and then
// the score, clock and ball are set to the exact frame the shot promises, so the
// same seed always gives the same frame.

import { GOAL, MATCH_SECONDS, PITCH, PITCH_CX, PITCH_CY, PLAYER, STEP, TEAM } from './config.js';
import { clampPlayer } from './ai.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 38;
const END_SECONDS = 112;
const GOAL_SECONDS = 30;
const SAMPLE = 1 / 30;

/** The autopilot's idea of a good move: chase the ball, shoot when in range. */
function autopilotStep(world, step) {
  const state = world.state;
  const controlled = state.players.find((p) => p.controlled);
  if (!controlled) return;
  const dx = state.ball.x - controlled.x;
  const dy = state.ball.y - controlled.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 40) {
    const goalX = TEAM[controlled.team].attack > 0 ? PITCH.right : PITCH.left;
    step.shootAt = { x: goalX, y: PITCH_CY };
  }
  step.move = dist < 6 ? [0, 0] : [dx / dist, dy / dist];
}

/**
 * Advance the world `seconds` forward with the autopilot driving the controlled
 * player and the AI driving everyone else. `step` is the shared stepper from main.
 */
function simulate(world, step, seconds) {
  const frames = Math.floor(seconds / STEP);
  for (let i = 0; i < frames; i += 1) {
    const move = { move: [0, 0], shootAt: null };
    autopilotStep(world, move);
    step(STEP, move, true);
    if (world.state.phase === PHASE_OVER) break;
  }
}

/**
 * The autopilot chases one ball, so a simulated scene can end with three shirts
 * stacked on one spot. Spread any pair closer than a shirt-width apart, a few
 * passes, so every player in the frame reads as their own player.
 */
function tidy(state) {
  for (let round = 0; round < 4; round += 1) {
    for (let i = 0; i < state.players.length; i += 1) {
      for (let j = i + 1; j < state.players.length; j += 1) {
        const a = state.players[i];
        const b = state.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 56) {
          const push = (56 - dist) / 2;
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
  for (const player of state.players) clampPlayer(player);
}

/** Put the red forward beside the ball, ready to strike, and a blue defender near. */
function placeAttack(state) {
  const forward = state.players.find((p) => p.team === 'red' && p.role === 'forward');
  const defender = state.players.find((p) => p.team === 'blue' && p.role === 'defender');
  state.ball.x = PITCH.right - 190;
  state.ball.y = PITCH_CY - 46;
  state.ball.vx = 40;
  state.ball.vy = 20;
  if (forward) {
    forward.x = state.ball.x - 42;
    forward.y = state.ball.y + 26;
    forward.controlled = true;
  }
  if (defender) {
    defender.x = state.ball.x + 70;
    defender.y = state.ball.y - 60;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it. Any unknown
 * name stages the kick-off scene.
 */
export function stageShot(name, world, step) {
  const state = world.state;
  world.reset();
  if (name === 'play') {
    state.phase = PHASE_PLAY;
    simulate(world, step, PLAY_SECONDS);
    state.score.red = 1;
    state.score.blue = 0;
    state.clock = 72;
    state.phase = PHASE_PLAY;
    placeAttack(state);
    tidy(state);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.phase = PHASE_PLAY;
    simulate(world, step, END_SECONDS);
    state.score.red = 2;
    state.score.blue = 1;
    state.clock = 0;
    state.phase = PHASE_OVER;
    state.excitement = 1;
    tidy(state);
    return { screen: SCREEN_OVER };
  }
  if (name === 'goal') {
    state.phase = PHASE_PLAY;
    simulate(world, step, GOAL_SECONDS);
    state.score.red = 1;
    state.score.blue = 0;
    state.clock = 96;
    state.phase = PHASE_GOAL;
    state.goalTeam = 'red';
    state.goalTimer = 1.4;
    state.excitement = 1;
    state.ball.x = PITCH.right - 10;
    state.ball.y = PITCH_CY + 8;
    tidy(state);
    return { screen: SCREEN_PLAY };
  }
  // start: a few seconds of the title screen's idle drift, then the kick-off overlay.
  state.phase = PHASE_TITLE;
  for (let i = 0; i < Math.floor(START_SECONDS / STEP); i += 1) {
    step(STEP, { move: [0, 0], shootAt: null }, true);
  }
  state.phase = PHASE_TITLE;
  state.clock = MATCH_SECONDS;
  return { screen: SCREEN_TITLE };
}
