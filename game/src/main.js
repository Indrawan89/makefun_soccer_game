// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The match moves between four screens: title, play, paused and full time.
//
// ?seed=N fixes the crowd and the bounces. ?shot=start|play|end|goal (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. window.__shot names the staged shot, and
// window.__errors collects anything that goes wrong, so a headless check can read
// both plus the state summary in the hidden #debug element.
import { GOAL_PAUSE, KICK, MATCH_SECONDS, PITCH, PITCH_CX, PITCH_CY, PLAYER, STEP, TEAM } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_OVER, PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, distance } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_RESTART, ACTION_SHOOT, createInput } from './input.js';
import { clampPlayer, pickChasers, steerPlayer } from './ai.js';
import { nearestTeammate, separatePlayers, shootBall, stepBall, touchBall } from './physics.js';
import { playCheer, playKick, playWhistle, unlockSound } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
/** How much closer another red shirt must be to the ball to take control from you. */
const SWITCH_MARGIN = 40;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

window.__errors = [];
window.__shot = shot ?? '';
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message ?? event.error ?? 'unknown error'));
});

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const debug = document.getElementById('debug');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const state = world.state;

/** Write a small state summary where a headless check can read it. */
function writeDebug(screen) {
  if (!debug) return;
  debug.textContent = JSON.stringify({
    shot: window.__shot,
    screen,
    phase: state.phase,
    score: { red: state.score.red, blue: state.score.blue },
    clock: Math.round(state.clock * 10) / 10,
    ball: { x: Math.round(state.ball.x), y: Math.round(state.ball.y) },
    players: state.players.length,
    errors: window.__errors.length,
  });
}

/** The red shirt nearest the ball wears the yellow ring; control only switches when
 *  another red shirt is clearly closer, so it never flickers between two players. */
function chooseControlled() {
  const reds = state.players.filter((p) => p.team === 'red');
  const current = reds.find((p) => p.controlled);
  let nearest = reds[0];
  for (const p of reds) {
    if (distance(p.x, p.y, state.ball.x, state.ball.y) < distance(nearest.x, nearest.y, state.ball.x, state.ball.y)) nearest = p;
  }
  if (!current) {
    nearest.controlled = true;
    return nearest;
  }
  const currentDist = distance(current.x, current.y, state.ball.x, state.ball.y);
  const nearestDist = distance(nearest.x, nearest.y, state.ball.x, state.ball.y);
  if (nearest !== current && nearestDist + SWITCH_MARGIN < currentDist) {
    current.controlled = false;
    nearest.controlled = true;
    return nearest;
  }
  return current;
}

/**
 * One fixed step of the match. `control` is { move: [dx, dy], sprint, shootAt, pass,
 * shootClick }; `silent` skips sounds (the screenshot scenes never play them).
 * Returns EVENT_GOAL or EVENT_OVER when the step ends the phase.
 */
function stepWorld(dt, control, silent) {
  state.time += dt;
  if (state.excitement > 0) state.excitement = Math.max(0, state.excitement - dt * 0.25);

  if (state.phase === PHASE_GOAL) {
    stepBall(state, dt);
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) world.kickoff(state.goalTeam);
    return 0;
  }
  if (state.phase !== PHASE_PLAY) return 0;

  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = PHASE_OVER;
    if (!silent) playWhistle(true);
    return EVENT_OVER;
  }

  const controlled = chooseControlled();
  // The controlled player runs where the input points, sprinting while stamina lasts.
  const speed = control.sprint && controlled.stamina > 0 ? PLAYER.sprint : PLAYER.walk;
  controlled.sprinting = control.sprint && controlled.stamina > 0 && (control.move[0] !== 0 || control.move[1] !== 0);
  if (controlled.sprinting) controlled.stamina = Math.max(0, controlled.stamina - PLAYER.drain * dt);
  else controlled.stamina = Math.min(PLAYER.maxStamina, controlled.stamina + PLAYER.refill * dt);
  controlled.vx = control.move[0] * speed;
  controlled.vy = control.move[1] * speed;
  if (control.move[0] !== 0 || control.move[1] !== 0) {
    controlled.facing = control.move[0] >= 0 ? 1 : -1;
  }
  controlled.x += controlled.vx * dt;
  controlled.y += controlled.vy * dt;

  // Everyone else: the AI drives them.
  const chasers = pickChasers(state.players, state.ball);
  for (const player of state.players) {
    if (player.controlled) continue;
    const chaser = player.team === 'red' ? chasers.red : chasers.blue;
    steerPlayer(player, state, dt, chaser);
  }
  for (const player of state.players) clampPlayer(player);
  separatePlayers(state.players);

  // Contact with the ball: dribbling, then a shot or a pass on command.
  for (const player of state.players) touchBall(player, state);
  const ballDist = distance(controlled.x, controlled.y, state.ball.x, state.ball.y);
  if (control.shootAt && ballDist < KICK.shootReach) {
    shootBall(state, controlled.x, controlled.y, control.shootAt.x, control.shootAt.y, KICK.shootSpeed);
    if (!silent) playKick(true);
  } else if (control.pass && ballDist < KICK.passReach) {
    const mate = nearestTeammate(state.players, controlled, controlled.x + controlled.facing * 60, controlled.y);
    if (mate) {
      shootBall(state, controlled.x, controlled.y, mate.x, mate.y, KICK.passSpeed);
      if (!silent) playKick(false);
    }
  }

  const event = stepBall(state, dt);
  if (event === EVENT_GOAL) {
    const scoredOn = state.ball.x < PITCH.left ? 'red' : 'blue';
    const scorer = scoredOn === 'red' ? 'blue' : 'red';
    state.score[scorer] += 1;
    state.goalTeam = scorer;
    state.phase = PHASE_GOAL;
    state.goalTimer = GOAL_PAUSE;
    state.excitement = 1;
    if (!silent) {
      playCheer();
      playWhistle(false);
    }
    return EVENT_GOAL;
  }
  return 0;
}

function runShot(name) {
  const scene = stageShot(name, world, (dt, control, silent) => stepWorld(dt, control, silent));
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    writeDebug(scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  window.addEventListener('keydown', unlockSound);
  canvas.addEventListener('mousedown', unlockSound);

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset();
    state.phase = PHASE_PLAY;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Red attacks the right goal.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    announce(`Full time. Red ${state.score.red}, blue ${state.score.blue}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_RESTART && screen === SCREEN_OVER) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function readControl(actions) {
    const [mx, my] = input.direction();
    const click = input.takeClick();
    let shootAt = null;
    if (actions & ACTION_SHOOT) {
      if (click.fresh && click.point) shootAt = click.point;
      else {
        const controlled = state.players.find((p) => p.controlled);
        const targetX = controlled && TEAM[controlled.team].attack < 0 ? PITCH.left : PITCH.right;
        shootAt = { x: targetX, y: PITCH_CY };
      }
    }
    return {
      move: [mx, my],
      sprint: input.sprinting(),
      shootAt,
      pass: Boolean(actions & ACTION_PASS),
    };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Actions are read once per frame and shared: handleActions takes the screen
    // changes, readControl takes the in-play commands.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_PLAY) {
      const control = readControl(actions);
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const event = stepWorld(STEP, control, false);
        accumulator -= STEP;
        if (event === EVENT_OVER) endMatch();
      }
    } else {
      accumulator = 0;
      if (screen === SCREEN_TITLE) {
        // The title screen idles: the crowd sways, nobody moves.
        state.time += STEP;
      }
    }
    renderer.draw(state, screen);
    writeDebug(screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Garuda Strikers. Press Enter to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
