// The ball: position, velocity, height above the turf (shots rise and fall),
// and who, if anyone, is carrying it.

import { BALL, PITCH } from './config.js';

export function createBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    vx: 0,
    vy: 0,
    z: 0, // height above the turf, in px
    vz: 0,
    owner: null, // the player carrying it, or null when loose
    lastTouch: null, // the team that touched it last ('vale' | 'reef')
    passTarget: null, // the teammate a pass is meant for
    shotBy: null, // the team that shot, while the ball is a shot
  };
}

export function resetBall(ball) {
  ball.x = (PITCH.left + PITCH.right) / 2;
  ball.y = (PITCH.top + PITCH.bottom) / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.passTarget = null;
  ball.shotBy = null;
}

/** Launch the ball from (x, y) toward (tx, ty) at `speed`, optionally rising. */
export function kickBall(ball, x, y, tx, ty, speed, rise = 0) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = rise;
  ball.owner = null;
  ball.passTarget = null;
}

/** Step the free ball forward one fixed step. Returns 'goal-vale' | 'goal-reef' | null. */
export function stepBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its carrier.
    const carrier = ball.owner;
    ball.x = carrier.x + carrier.facing.x * BALL.dribbleOffset;
    ball.y = carrier.y + carrier.facing.y * BALL.dribbleOffset;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.max(0, 1 - BALL.friction * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;

  // Height: shots arc up and fall back to the turf.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const midY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(ball.y - midY) < PITCH.goalHalfHeight;

  // Goal lines: a low ball inside the mouth is a goal; anything else bounces
  // off the goal frame or the touchline boards and stays in play.
  if (ball.x < PITCH.left) {
    if (inMouth && ball.z < BALL.crossbarHeight) return 'goal-reef';
    ball.x = PITCH.left;
    ball.vx = Math.abs(ball.vx) * 0.45;
  } else if (ball.x > PITCH.right) {
    if (inMouth && ball.z < BALL.crossbarHeight) return 'goal-vale';
    ball.x = PITCH.right;
    ball.vx = -Math.abs(ball.vx) * 0.45;
  }
  if (ball.y < PITCH.top) {
    ball.y = PITCH.top;
    ball.vy = Math.abs(ball.vy) * 0.45;
  } else if (ball.y > PITCH.bottom) {
    ball.y = PITCH.bottom;
    ball.vy = -Math.abs(ball.vy) * 0.45;
  }
  // The goal frame: a high ball in the mouth rattles the bar and stays out.
  if (inMouth && ball.z >= BALL.crossbarHeight && ball.z < BALL.crossbarHeight + 26
    && (ball.x < PITCH.left + 6 || ball.x > PITCH.right - 6)) {
    ball.vx = -ball.vx * 0.4;
    ball.vz = Math.abs(ball.vz) * 0.3;
  }
  return null;
}

/** How fast the ball is moving across the turf, px/s. */
export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
