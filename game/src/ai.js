// The brains of the match: teammates holding a formation that shifts with the
// ball, defenders pressing the carrier, keepers tracking the ball and parrying
// shots, the opposition hunting for a goal, and the autopilot that plays the
// user's side when a screenshot is staged or nobody is at the keyboard.

import { BALL, PITCH, PLAYER } from './config.js';
import { moveDirection, moveToward, topSpeed } from './players.js';
import { ballSpeed, kickBall } from './ball.js';

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The player on `team` nearest the ball. */
export function nearestToBall(team, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const player of team) {
    const d = distance(player, ball);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

/** Which way this team attacks: +1 toward the right goal, -1 toward the left. */
export function attackDir(side) {
  return side === 'vale' ? 1 : -1;
}

/** The x of the goal this team attacks. */
export function attackGoalX(side) {
  return side === 'vale' ? PITCH.right : PITCH.left;
}

/** The x of the goal this team defends. */
export function defendGoalX(side) {
  return side === 'vale' ? PITCH.left : PITCH.right;
}

/** Where a keeper should stand: on the line, level with the ball, edging out. */
export function keeperSpot(keeper, ball) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const goalX = defendGoalX(keeper.side);
  const dir = attackDir(keeper.side);
  const ballThreat = Math.min(1, Math.abs(ball.x - goalX) / 700);
  const x = goalX + dir * (26 + (1 - ballThreat) * 40);
  const y = midY + (ball.y - midY) * 0.42;
  return { x, y };
}

/**
 * One AI step for a single outfield player who is not user-controlled.
 * `ctx` carries the world: ball, both teams, the match clock and the RNG.
 */
export function stepOutfieldAI(player, ctx) {
  const { ball, vale, reef, random } = ctx;
  const myTeam = player.side === 'vale' ? vale : reef;
  const foes = player.side === 'vale' ? reef : vale;
  const dir = attackDir(player.side);
  const goalX = attackGoalX(player.side);
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const speed = topSpeed(player, false);

  // If I have the ball, carry it upfield — sprinting when I have space — and
  // shoot or pass when the moment comes.
  if (ball.owner === player) {
    const goalDist = Math.hypot(goalX - player.x, midY - player.y);
    const nearestFoe = nearestToBall(foes, player);
    const foeDist = nearestFoe ? distance(player, nearestFoe) : 999;
    if (goalDist < 300 && player.shootTimer <= 0) {
      shootAtGoal(ctx, player);
      return;
    }
    if (foeDist < 60 && player.passTimer <= 0 && random() < 0.6) {
      passToTeammate(ctx, player);
      return;
    }
    // Dribble toward goal, steering away from the nearest defender, sprinting
    // to burst past one who closes in.
    const sprint = foeDist < 130;
    const carrySpeed = topSpeed(player, sprint);
    let tx = player.x + dir * 120;
    let ty = midY + (player.y - midY) * 0.6;
    if (nearestFoe && foeDist < 110) {
      ty += player.y < nearestFoe.y ? -70 : 70;
    }
    moveToward(player, tx, ty, carrySpeed, ctx.dt);
    return;
  }

  const myNearest = nearestToBall(myTeam, ball);
  const ballMine = ball.owner && ball.owner.side === player.side;
  const ballLoose = !ball.owner;

  // Chase the loose ball when I am the closest teammate to it.
  if ((ballLoose || (ball.owner && ball.owner.side !== player.side)) && myNearest === player) {
    const chaseSpeed = ballLoose ? speed : speed * 1.04;
    moveToward(player, ball.x, ball.y, chaseSpeed, ctx.dt);
    return;
  }

  // When we have the ball, push up and offer a passing lane.
  if (ballMine) {
    const shift = (ball.x - player.homeX) * 0.35;
    const tx = player.homeX + shift + dir * 60;
    const ty = player.homeY + (ball.y - player.homeY) * 0.25;
    moveToward(player, tx, ty, speed * 0.85, ctx.dt);
    return;
  }

  // Otherwise hold the shape, shifted toward the ball, and press when it is close.
  const pressRange = player.role === 'DF' ? 260 : 170;
  const ballDist = distance(player, ball);
  if (ballDist < pressRange && ball.owner && ball.owner.side !== player.side) {
    moveToward(player, ball.x, ball.y, speed * 1.05, ctx.dt);
    return;
  }
  const shift = (ball.x - (PITCH.left + PITCH.right) / 2) * 0.22;
  const tx = player.homeX + shift;
  const ty = player.homeY + (ball.y - player.homeY) * 0.18;
  moveToward(player, tx, ty, speed * 0.8, ctx.dt);
}

/** One AI step for a goalkeeper. */
export function stepKeeperAI(keeper, ctx) {
  const { ball } = ctx;
  // A keeper who has caught the ball holds it a beat, then distributes it —
  // a keeper who never lets go would stall the whole match.
  if (ball.owner === keeper) {
    keeper.holdTimer = (keeper.holdTimer || 0) + ctx.dt;
    if (keeper.holdTimer > 1.1) {
      keeper.holdTimer = 0;
      const dir = { x: attackDir(keeper.side), y: 0 };
      if (!passToTeammate(ctx, keeper, dir)) {
        const midY = (PITCH.top + PITCH.bottom) / 2;
        kickBall(ball, keeper.x, keeper.y, keeper.x + dir.x * 500, midY + (keeper.y - midY) * 0.5, BALL.passSpeed, 90);
        ball.lastTouch = keeper.side;
        ctx.audio.kick(0.8);
      }
    }
    return;
  }
  keeper.holdTimer = 0;
  const spot = keeperSpot(keeper, ball);
  const speed = topSpeed(keeper, false);
  // A shot flying at the keeper's goal: step into its path and parry.
  if (ball.shotBy && ball.shotBy !== keeper.side && ballSpeed(ball) > 300) {
    const goalX = defendGoalX(keeper.side);
    const movingToward = keeper.side === 'vale' ? ball.vx < 0 : ball.vx > 0;
    if (movingToward) {
      const t = (goalX - ball.x) / (ball.vx || 1);
      if (t > 0 && t < 0.9) {
        const interceptY = ball.y + ball.vy * t;
        moveToward(keeper, spot.x, interceptY, speed * 1.35, ctx.dt);
        return;
      }
    }
  }
  moveToward(keeper, spot.x, spot.y, speed, ctx.dt);
}

/** Pick the best-placed teammate in `dir` and pass the ball to them. */
export function passToTeammate(ctx, player, dir = null) {
  const { ball, vale, reef, random } = ctx;
  const myTeam = player.side === 'vale' ? vale : reef;
  const moveDir = dir || player.facing;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of myTeam) {
    if (mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 620) continue;
    const alignment = (dx * moveDir.x + dy * moveDir.y) / dist;
    // Prefer teammates ahead of the play, in open space, upfield.
    const nearestFoe = nearestToBall(player.side === 'vale' ? reef : vale, mate);
    const space = nearestFoe ? distance(mate, nearestFoe) : 300;
    const upfield = (mate.x - player.x) * attackDir(player.side);
    const score = alignment * 2 + Math.min(1, space / 200) + Math.min(1, upfield / 300) * 0.5 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return false;
  // Lead the receiver slightly so the pass arrives at their feet.
  const lead = 0.35;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const dist = Math.hypot(tx - player.x, ty - player.y);
  const speed = Math.min(BALL.maxSpeed, BALL.passSpeed + dist * 0.35);
  kickBall(ball, player.x, player.y, tx, ty, speed);
  ball.lastTouch = player.side;
  ball.passTarget = best;
  player.passTimer = PLAYER.passCooldown;
  ctx.audio.kick(0.7);
  return true;
}

/** Shoot at the opposition goal: pick a corner, add rise and a little curve. */
export function shootAtGoal(ctx, player, aimPoint = null) {
  const { ball, random } = ctx;
  const goalX = attackGoalX(player.side);
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const corner = aimPoint || {
    x: goalX,
    y: midY + (random() < 0.5 ? -1 : 1) * (PITCH.goalHalfHeight * (0.45 + random() * 0.4)),
  };
  const dist = Math.hypot(corner.x - player.x, corner.y - player.y);
  const power = Math.min(1, 0.55 + dist / 900);
  const rise = 120 + random() * 190;
  // A touch of curve: aim slightly wide of the corner so the ball bends in.
  const curve = (random() - 0.5) * 60;
  kickBall(ball, player.x, player.y, corner.x, corner.y + curve, BALL.shotSpeed * power, rise);
  ball.lastTouch = player.side;
  ball.shotBy = player.side;
  player.shootTimer = PLAYER.shootCooldown;
  ctx.audio.kick(1);
}

/**
 * The autopilot: drives the controlled player the way a decent player would,
 * so screenshots and play-tests show a real match. Returns a virtual input:
 * { move: {x, y}, sprint, pass, shoot, aim }.
 */
export function autopilot(ctx, controlled) {
  const { ball, vale, reef } = ctx;
  const myTeam = controlled.side === 'vale' ? vale : reef;
  const foes = controlled.side === 'vale' ? reef : vale;
  const goalX = attackGoalX(controlled.side);
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const out = { move: { x: 0, y: 0 }, sprint: false, pass: false, shoot: false, aim: null };

  if (ball.owner === controlled) {
    const goalDist = Math.hypot(goalX - controlled.x, midY - controlled.y);
    const nearestFoe = nearestToBall(foes, controlled);
    const foeDist = nearestFoe ? distance(controlled, nearestFoe) : 999;
    if (goalDist < 290) {
      out.shoot = true;
      return out;
    }
    if (foeDist < 55 && controlled.passTimer <= 0) {
      out.pass = true;
      return out;
    }
    const dir = { x: (goalX - controlled.x) / (goalDist || 1), y: (midY - controlled.y) / (goalDist || 1) };
    out.move = dir;
    // Sprint to burst past a nearby defender, not to race an empty pitch.
    out.sprint = foeDist < 130;
    return out;
  }

  if (!ball.owner) {
    const nearest = nearestToBall(myTeam, ball);
    if (nearest === controlled) {
      const d = Math.hypot(ball.x - controlled.x, ball.y - controlled.y) || 1;
      out.move = { x: (ball.x - controlled.x) / d, y: (ball.y - controlled.y) / d };
      out.sprint = true;
      return out;
    }
  }

  // Off the ball: drift into space ahead of the play.
  const tx = controlled.homeX + (ball.x - controlled.homeX) * 0.3;
  const ty = controlled.homeY + (ball.y - controlled.homeY) * 0.3;
  const d = Math.hypot(tx - controlled.x, ty - controlled.y);
  if (d > 12) out.move = { x: (tx - controlled.x) / d, y: (ty - controlled.y) / d };
  return out;
}
