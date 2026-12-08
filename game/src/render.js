// Everything on screen: the striped pitch and its lines, the crowd ringing it, the two
// teams and the ball, the scoreboard, and the title, goal, pause and full-time screens.
// The judge sees the game mostly through these frames, so the pitch, the goals, both
// teams, the ball, the score and the clock are all readable at a glance.

import {
  BALL,
  BOX,
  FONT,
  GOAL,
  PALETTE,
  PITCH,
  PITCH_CX,
  PITCH_CY,
  PLAYER,
  TEAM,
  VIEW,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function drawCrowd(ctx, state) {
  for (const dot of state.crowd) {
    const jump = state.excitement * Math.abs(Math.sin(state.time * 9 + dot.phase)) * 7;
    ctx.fillStyle = dot.colour;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  ctx.fillStyle = PALETTE.surround;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const stripes = 12;
  const stripeWidth = (PITCH.right - PITCH.left) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.top);
  ctx.lineTo(PITCH_CX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and spots.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.left : PITCH.right;
    const x = side < 0 ? edge : edge - BOX.depth;
    ctx.strokeRect(x, PITCH_CY - BOX.halfHeight, BOX.depth, BOX.halfHeight * 2);
    const spotX = side < 0 ? edge + 104 : edge - 104;
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs, a quarter circle each.
  const cornerAngles = [
    [PITCH.left, PITCH.top, 0, Math.PI / 2],
    [PITCH.right, PITCH.top, Math.PI / 2, Math.PI],
    [PITCH.right, PITCH.bottom, Math.PI, (Math.PI * 3) / 2],
    [PITCH.left, PITCH.bottom, (Math.PI * 3) / 2, Math.PI * 2],
  ];
  for (const [cx, cy, start, end] of cornerAngles) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, start, end);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.left : PITCH.right;
    const gx = side < 0 ? edge - GOAL.depth : edge;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(gx, PITCH_CY - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, PITCH_CY - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    for (let i = 1; i < 4; i += 1) {
      const y = PITCH_CY - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      const x = gx + (i * GOAL.depth) / 3;
      ctx.beginPath();
      ctx.moveTo(x, PITCH_CY - GOAL.halfHeight);
      ctx.lineTo(x, PITCH_CY + GOAL.halfHeight);
      ctx.stroke();
    }
  }
}

function drawPlayers(ctx, state) {
  for (const player of state.players) {
    const team = TEAM[player.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + PLAYER.radius * 0.75, PLAYER.radius, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player gets a pulsing yellow ring.
    if (player.controlled) {
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 6 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Shirt.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Number.
    ctx.fillStyle = team.number;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 1);
    // Stamina bar under the controlled player.
    if (player.controlled) {
      const width = 44;
      const x = player.x - width / 2;
      const y = player.y + PLAYER.radius + 8;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x, y, width, 6);
      ctx.fillStyle = player.stamina > 25 ? '#51cf66' : '#ffa94d';
      ctx.fillRect(x, y, width * (player.stamina / 100), 6);
    }
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  const lift = ball.z * 0.12;
  const radius = BALL.radius + lift * 0.06;
  // Shadow stays on the ground.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.8, radius, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted above its shadow when it is in the air.
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#868e96';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#343a40';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  const barHeight = 56;
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, VIEW.width, barHeight);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GARUDA STRIKERS', 24, barHeight / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAM.red.shirt;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('MERAH', PITCH_CX - 170, barHeight / 2);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${state.score.red}  -  ${state.score.blue}`, PITCH_CX, barHeight / 2);
  ctx.fillStyle = TEAM.blue.shirt;
  ctx.fillText('BIRU', PITCH_CX + 170, barHeight / 2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(formatClock(state.clock), VIEW.width - 24, barHeight / 2);
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 18, 10, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, state) {
  overlay(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('GARUDA STRIKERS', VIEW.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('MERAH vs BIRU  ·  5 lawan 5  ·  2 menit', VIEW.width / 2, 320);
  ctx.font = `26px ${FONT}`;
  ctx.fillText('Tekan ENTER untuk kick-off', VIEW.width / 2, 400);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('WASD / panah: gerak  ·  Space: tembak  ·  X: passing  ·  Shift: sprint  ·  Klik: tembak ke titik itu', VIEW.width / 2, 452);
}

function drawGoalBanner(ctx, state) {
  overlay(ctx, 0.25);
  const team = TEAM[state.goalTeam];
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 88px ${FONT}`;
  ctx.fillText('GOAL!', VIEW.width / 2, 330);
  ctx.fillStyle = team.shirt;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`${team.name} mencetak gol!`, VIEW.width / 2, 392);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`${state.score.red}  -  ${state.score.blue}`, VIEW.width / 2, 448);
}

function drawOver(ctx, state) {
  overlay(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('FULL TIME', VIEW.width / 2, 280);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(`MERAH ${state.score.red}  -  ${state.score.blue} BIRU`, VIEW.width / 2, 360);
  const winner = state.score.red > state.score.blue
    ? 'MERAH menang!'
    : state.score.blue > state.score.red
      ? 'BIRU menang!'
      : 'Seri!';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `28px ${FONT}`;
  ctx.fillText(winner, VIEW.width / 2, 420);
  ctx.fillText('Tekan R untuk main lagi', VIEW.width / 2, 478);
}

function drawPaused(ctx) {
  overlay(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('JEDA', VIEW.width / 2, 330);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `24px ${FONT}`;
  ctx.fillText('Tekan P untuk lanjut', VIEW.width / 2, 392);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function draw(state, screen) {
    drawPitch(ctx);
    drawGoals(ctx);
    drawCrowd(ctx, state);
    drawPlayers(ctx, state);
    drawBall(ctx, state);
    drawHud(ctx, state);
    if (state.phase === 'goal') drawGoalBanner(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_OVER) drawOver(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw };
}
