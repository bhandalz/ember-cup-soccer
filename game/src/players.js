// Players: who they are, where they stand at kick-off, how they run, and the
// stamina that makes sprinting a choice instead of a default.

import { FORMATION, NAMES, PITCH, PLAYER, TEAMS } from './config.js';

export function createTeam(side, attackRight) {
  const team = TEAMS[side];
  const players = FORMATION.map((spot, index) => {
    const fx = attackRight ? spot.x : 1 - spot.x;
    return {
      id: `${side}-${index}`,
      side,
      role: spot.role,
      number: index + 1,
      name: NAMES[side][index],
      homeX: PITCH.left + fx * (PITCH.right - PITCH.left),
      homeY: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: attackRight ? { x: 1, y: 0 } : { x: -1, y: 0 },
      stamina: 100,
      sprinting: false,
      stealTimer: 0,
      passTimer: 0,
      shootTimer: 0,
      controlled: false,
    };
  });
  for (const player of players) {
    player.x = player.homeX;
    player.y = player.homeY;
  }
  return players;
}

/** Send every player back to their kick-off spot. */
export function resetPositions(players) {
  for (const player of players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stealTimer = 0;
    player.passTimer = 0;
    player.shootTimer = 0;
    player.stamina = Math.max(player.stamina, 60);
  }
}

/** Move a player toward a target at up to `speed`, with smooth acceleration. */
export function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const wantX = (dx / dist) * speed;
  const wantY = (dy / dist) * speed;
  player.vx += (wantX - player.vx) * Math.min(1, PLAYER.accel * dt / speed);
  player.vy += (wantY - player.vy) * Math.min(1, PLAYER.accel * dt / speed);
  player.facing = { x: dx / dist, y: dy / dist };
}

/** Move a player along a direction vector at up to `speed`. */
export function moveDirection(player, dir, speed, dt) {
  if (dir.x === 0 && dir.y === 0) {
    player.vx *= Math.max(0, 1 - 8 * dt);
    player.vy *= Math.max(0, 1 - 8 * dt);
    return;
  }
  const wantX = dir.x * speed;
  const wantY = dir.y * speed;
  player.vx += (wantX - player.vx) * Math.min(1, PLAYER.accel * dt / speed);
  player.vy += (wantY - player.vy) * Math.min(1, PLAYER.accel * dt / speed);
  player.facing = { x: dir.x, y: dir.y };
}

/** Apply velocity, clamp to the pitch, and tick stamina and cooldown timers. */
export function stepPlayer(player, dt, sprintWanted) {
  const speed = Math.hypot(player.vx, player.vy);
  const wantSprint = sprintWanted && speed > 40 && player.stamina > PLAYER.staminaMinSprint;
  player.sprinting = wantSprint;
  if (wantSprint) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PLAYER.staminaRefill * dt);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.min(PITCH.right - 4, Math.max(PITCH.left + 4, player.x));
  player.y = Math.min(PITCH.bottom - 4, Math.max(PITCH.top + 4, player.y));
  if (player.stealTimer > 0) player.stealTimer -= dt;
  if (player.passTimer > 0) player.passTimer -= dt;
  if (player.shootTimer > 0) player.shootTimer -= dt;
}

/** The effective top speed of a player right now (sprint costs stamina). */
export function topSpeed(player, sprintWanted) {
  const sprinting = sprintWanted && player.stamina > PLAYER.staminaMinSprint;
  return sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
}
