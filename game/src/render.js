// Everything the eye sees: the striped pitch and its markings, the goals, the
// players and the ball, the scoreboard and clock, and the title, goal,
// pause and full-time screens drawn over the match.

import { FONT, PALETTE, PITCH, TEAMS, VIEW } from './config.js';

const MID_Y = (PITCH.top + PITCH.bottom) / 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, state) {
  // Mowing stripes.
  const stripes = 10;
  const stripeW = (PITCH.right - PITCH.left) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.bottom - PITCH.top);
  }
  // Crowd dots in the stands above and below the pitch.
  for (let i = 0; i < 90; i += 1) {
    const dot = state.crowd[i];
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  const midX = (PITCH.left + PITCH.right) / 2;
  ctx.beginPath();
  ctx.moveTo(midX, PITCH.top);
  ctx.lineTo(midX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, MID_Y, PITCH.centreRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(midX, MID_Y, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and corner arcs, both ends.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.left : PITCH.right;
    const boxX = side < 0 ? edge : edge - PITCH.boxDepth;
    ctx.strokeRect(boxX, MID_Y - PITCH.boxHalfHeight, PITCH.boxDepth, PITCH.boxHalfHeight * 2);
    const sixX = side < 0 ? edge : edge - PITCH.sixYardDepth;
    ctx.strokeRect(sixX, MID_Y - PITCH.sixYardHalfHeight, PITCH.sixYardDepth, PITCH.sixYardHalfHeight * 2);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side < 0 ? edge + 118 : edge - 118, MID_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cornerY of [PITCH.top, PITCH.bottom]) {
      ctx.beginPath();
      ctx.arc(edge, cornerY, PITCH.cornerRadius, side < 0 ? 0 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
    }
  }
}

function drawGoal(ctx, side) {
  const edge = side < 0 ? PITCH.left : PITCH.right;
  const depth = PITCH.goalDepth;
  const x0 = side < 0 ? edge - depth : edge;
  const y0 = MID_Y - PITCH.goalHalfHeight;
  const y1 = MID_Y + PITCH.goalHalfHeight;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x0, y0, depth, y1 - y0);
  ctx.strokeStyle = PALETTE.net;
  ctx.lineWidth = 1;
  for (let x = x0; x <= x0 + depth; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
  for (let y = y0; y <= y1; y += 7) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + depth, y);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(edge, y0);
  ctx.lineTo(edge, y1);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(edge, y0, 5, 0, Math.PI * 2);
  ctx.arc(edge, y1, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, state) {
  const team = TEAMS[player.side];
  const isKeeper = player.role === 'GK';
  const radius = isKeeper ? 15 : 13;
  const kit = isKeeper ? team.keeperKit : team.kit;
  const trim = isKeeper ? team.keeperTrim : team.kitTrim;

  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + radius * 0.8, radius, radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Controlled player: amber ring and name tag.
  if (player.controlled) {
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(player.name, player.x, player.y - radius - 12);
    // Stamina bar under the controlled player.
    const barW = 34;
    const barX = player.x - barW / 2;
    const barY = player.y + radius + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, barX - 1, barY - 1, barW + 2, 6, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
    roundRect(ctx, barX, barY, barW * (player.stamina / 100), 4, 2);
    ctx.fill();
  }

  // Body: kit circle with trim ring and shirt number.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = isKeeper ? '#101820' : '#ffffff';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);

  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facing.x * radius * 0.6, player.y + player.facing.y * radius * 0.6);
  ctx.lineTo(player.x + player.facing.x * (radius + 5), player.y + player.facing.y * (radius + 5));
  ctx.stroke();
  ctx.textBaseline = 'alphabetic';
}

function drawBall(ctx, ball) {
  const { x, y, z } = ball;
  // Shadow on the turf, shrinking as the ball rises.
  const shadowScale = Math.max(0.35, 1 - z / 260);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 10 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = y - z;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(x, by, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagons, simplified to a dark patch and seams.
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(x, by, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,41,59,0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 3.5, by + Math.sin(a) * 3.5);
    ctx.lineTo(x + Math.cos(a) * 8, by + Math.sin(a) * 8);
    ctx.stroke();
  }
}

/** Aim guide: a dashed line from the carrier toward the pointer. */
function drawAimGuide(ctx, state) {
  if (state.screen !== 'play' || !state.ball.owner || state.ball.owner.side !== 'vale') return;
  const carrier = state.ball.owner;
  if (!carrier.controlled) return;
  const pointer = state.pointer;
  if (!pointer.inside) return;
  const dx = pointer.x - carrier.x;
  const dy = pointer.y - carrier.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return;
  const len = Math.min(dist, 190);
  ctx.strokeStyle = 'rgba(245,166,35,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(carrier.x + (dx / dist) * 24, carrier.y + (dy / dist) * 24);
  ctx.lineTo(carrier.x + (dx / dist) * len, carrier.y + (dy / dist) * len);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(245,166,35,0.9)';
  ctx.beginPath();
  ctx.arc(carrier.x + (dx / dist) * len, carrier.y + (dy / dist) * len, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function clockText(state) {
  const minutes = Math.floor((state.elapsed / state.matchSeconds) * 90);
  const shown = Math.min(90, minutes);
  const half = shown < 45 ? '1st Half' : shown === 45 && state.elapsed < state.matchSeconds / 2 ? '1st Half' : '2nd Half';
  return { text: `${String(shown).padStart(2, '0')}'`, half };
}

function drawHud(ctx, state) {
  const barH = 64;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(0, 0, VIEW.width, barH);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, barH - 2, VIEW.width, 2);

  ctx.textBaseline = 'middle';
  // Row 1: team names and the score.
  ctx.fillStyle = TEAMS.vale.kit;
  ctx.beginPath();
  ctx.arc(56, 24, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Ember Vale', 80, 24);
  ctx.font = `bold 32px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.vale}  –  ${state.score.reef}`, VIEW.width / 2, 24);
  ctx.fillStyle = TEAMS.reef.kit;
  ctx.beginPath();
  ctx.arc(VIEW.width - 56, 24, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText('Cobalt Reef', VIEW.width - 80, 24);
  // Row 2: competition, clock and half, controlled player.
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('EMBER CUP · FINAL', 80, 50);
  const clock = clockText(state);
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.fillText(clock.text, VIEW.width / 2, 50);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`· ${clock.half}`, VIEW.width / 2 + 34, 50);
  ctx.textAlign = 'right';
  ctx.fillText(state.controlled ? `You: ${state.controlled.name} #${state.controlled.number}` : '', VIEW.width - 80, 50);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = PALETTE.banner;
  ctx.fillRect(0, VIEW.height / 2 - 92, VIEW.width, 184);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, VIEW.height / 2 - 92, VIEW.width, 4);
  ctx.fillRect(0, VIEW.height / 2 + 88, VIEW.width, 4);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 28);
  ctx.font = `22px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(subtitle, VIEW.width / 2, VIEW.height / 2 + 34);
  ctx.textBaseline = 'alphabetic';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,18,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('THE FINAL · EMBER CUP', VIEW.width / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 96px ${FONT}`;
  ctx.fillText('EMBER CUP', VIEW.width / 2, 268);
  ctx.font = `26px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Ember Vale  vs  Cobalt Reef', VIEW.width / 2, 322);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${FONT}`;
  ctx.fillText('Seven-a-side arcade football · 90 minutes in 150 seconds', VIEW.width / 2, 362);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('WASD / Arrows — move      Shift — sprint (watch stamina)', VIEW.width / 2, 448);
  ctx.fillText('Space / J — pass      K / X — shoot      Click — shoot at pointer', VIEW.width / 2, 480);
  ctx.fillText('P — pause      Enter — kick off', VIEW.width / 2, 512);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(state.blink ? 'Press Enter or click to kick off' : '', VIEW.width / 2, 592);
  ctx.textAlign = 'left';
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,18,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('FULL TIME', VIEW.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText(`${state.score.vale}  –  ${state.score.reef}`, VIEW.width / 2, 292);
  ctx.font = `30px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  const result = state.score.vale > state.score.reef
    ? 'Ember Vale lift the Ember Cup!'
    : state.score.vale < state.score.reef
      ? 'Cobalt Reef take the Ember Cup.'
      : 'Honours even — the Cup is shared.';
  ctx.fillText(result, VIEW.width / 2, 352);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${FONT}`;
  ctx.fillText(`Ember Vale ${state.score.vale} · Cobalt Reef ${state.score.reef} · 90 minutes played`, VIEW.width / 2, 402);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(state.blink ? 'Press Enter or click to play again' : '', VIEW.width / 2, 500);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,14,18,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 56px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 44);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

/** Draw the whole game for the current state. */
export function render(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#0d1f13';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPitch(ctx, state);
  drawGoal(ctx, -1);
  drawGoal(ctx, 1);
  // Players, sorted so lower ones draw on top; the ball draws above them all.
  const all = [...state.vale, ...state.reef].sort((a, b) => a.y - b.y);
  for (const player of all) drawPlayer(ctx, player, state);
  drawAimGuide(ctx, state);
  drawBall(ctx, state.ball);
  drawHud(ctx, state);

  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'goal') {
    const scorer = state.lastGoal === 'vale' ? 'Ember Vale' : 'Cobalt Reef';
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${state.score.vale} : ${state.score.reef}`);
  } else if (state.screen === 'fulltime') drawFullTime(ctx, state);
  else if (state.screen === 'paused') drawPaused(ctx);
  else if (state.screen === 'kickoff') {
    drawBanner(ctx, state.kickoffCount > 1 ? 'KICK-OFF' : 'KICK-OFF', 'Ember Vale to start the match');
  }
}
