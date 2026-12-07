// Ember Cup — the match itself: state, the fixed-step loop, kick-offs, goals,
// full time, possession, tackles, keeper parries and control switching.

import { BALL, MATCH_SECONDS, PITCH, PLAYER, STEP, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createBall, ballSpeed, resetBall, stepBall } from './ball.js';
import { createRandom, range } from './random.js';
import { createInput, ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_SHOOT } from './input.js';
import { createTeam, moveDirection, resetPositions, stepPlayer, topSpeed } from './players.js';
import { attackDir, autopilot, distance, nearestToBall, passToTeammate, shootAtGoal, stepKeeperAI, stepOutfieldAI } from './ai.js';
import { render } from './render.js';

const CROWD_COLORS = ['#f5d0a9', '#f5a623', '#e8442e', '#2563d8', '#f8fafc', '#22c55e', '#f472b6'];

export function createWorld(seed = 1, matchSeconds = MATCH_SECONDS) {
  const random = createRandom(seed);
  const vale = createTeam('vale', true);
  const reef = createTeam('reef', false);
  // Crowd dots sit in the stands: one row between the scoreboard and the
  // pitch, two rows below the pitch.
  const crowd = [];
  for (let i = 0; i < 44; i += 1) {
    crowd.push({
      x: 56 + i * 27 + range(random, -8, 8),
      y: 74 + range(random, -2, 2),
      color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
    });
  }
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 44; i += 1) {
      crowd.push({
        x: 56 + i * 27 + range(random, -8, 8),
        y: PITCH.bottom + 14 + row * 14 + range(random, -3, 3),
        color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
      });
    }
  }
  const state = {
    screen: 'title',
    prevScreen: 'play',
    vale,
    reef,
    ball: createBall(),
    score: { vale: 0, reef: 0 },
    elapsed: 0,
    matchSeconds,
    kickoffTimer: 0,
    goalTimer: 0,
    controlled: null,
    lastGoal: null,
    kickoffCount: 0,
    kickoffSide: 'vale',
    blink: true,
    blinkTimer: 0,
    crowd,
    random,
    audio: createAudio(),
    pointer: { x: 0, y: 0, inside: false },
    autopilot: false,
    events: [],
    fps: 0,
  };
  resetKickoff(state, 'vale');
  return state;
}

/** Line both teams up and hand the ball to the kicking team's forward. */
export function resetKickoff(state, side) {
  resetPositions(state.vale);
  resetPositions(state.reef);
  resetBall(state.ball);
  const kickers = side === 'vale' ? state.vale : state.reef;
  const forward = kickers.find((p) => p.role === 'FW');
  const midX = (PITCH.left + PITCH.right) / 2;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const dir = attackDir(side);
  forward.x = midX - dir * 26;
  forward.y = midY;
  forward.facing = { x: dir, y: 0 };
  state.ball.owner = forward;
  state.ball.lastTouch = side;
  state.kickoffSide = side;
  // The user always drives a Vale player, whichever side kicks off.
  setControlled(state, state.vale.find((p) => p.role === 'FW'));
}

/** The user drives the Vale player nearest the ball, or the carrier. */
export function setControlled(state, player) {
  for (const p of state.vale) p.controlled = false;
  state.controlled = player;
  if (player) player.controlled = true;
}

function updateControl(state) {
  const { ball } = state;
  if (ball.owner && ball.owner.side === 'vale') {
    if (state.controlled !== ball.owner) setControlled(state, ball.owner);
    return;
  }
  // Otherwise drive the nearest outfield Vale player to the ball.
  const outfield = state.vale.filter((p) => p.role !== 'GK');
  const nearest = nearestToBall(outfield, ball);
  if (nearest && state.controlled !== nearest) setControlled(state, nearest);
}

/** A loose ball near a player is picked up; fast shots are blocked or parried. */
function tryPickup(state) {
  const { ball, random } = state;
  if (ball.owner) return;
  const speed = ballSpeed(ball);
  const all = [...state.vale, ...state.reef];
  let best = null;
  let bestDist = Infinity;
  for (const player of all) {
    const d = distance(player, ball);
    // A keeper gets a longer reach against a shot than against a rolling ball.
    const reach = ball.passTarget === player ? 34 : (player.role === 'GK' && ball.shotBy ? 32 : 24);
    if (d < reach && d < bestDist) {
      best = player;
      bestDist = d;
    }
  }
  if (!best) return;
  // A keeper facing a fast shot parries it instead of catching it — even
  // while the ball is still rising, as long as it is under the crossbar.
  if (ball.shotBy && ball.shotBy !== best.side && best.role === 'GK' && speed > 300 && ball.z < BALL.crossbarHeight) {
    parryShot(state, best);
    return;
  }
  if (ball.z > 30) return;
  // A fast ball into an outfield player who was not the pass target is blocked.
  if (speed > 520 && ball.passTarget !== best) {
    const angle = Math.atan2(ball.vy, ball.vx) + (random() - 0.5) * 1.2;
    ball.vx = Math.cos(angle) * speed * 0.35;
    ball.vy = Math.sin(angle) * speed * 0.35;
    ball.shotBy = null;
    state.audio.parry();
    return;
  }
  ball.owner = best;
  ball.lastTouch = best.side;
  ball.shotBy = null;
  ball.passTarget = null;
  if (best.side === 'vale') setControlled(state, best);
}

/** The keeper bats a shot away from goal. */
function parryShot(state, keeper) {
  const { ball, random } = state;
  const dir = keeper.side === 'vale' ? 1 : -1; // away from the keeper's goal
  const angle = (random() - 0.5) * 1.6;
  const vx = Math.cos(angle) * 520 * dir;
  const vy = Math.sin(angle) * 520 + (random() - 0.5) * 240;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = 60 + random() * 120;
  ball.shotBy = null;
  ball.passTarget = null;
  state.audio.parry();
}

/** A defender close to the carrier can win the ball, with a short cooldown. */
function tryTackles(state) {
  const { ball, random } = state;
  if (!ball.owner) return;
  const carrier = ball.owner;
  const foes = carrier.side === 'vale' ? state.reef : state.vale;
  for (const foe of foes) {
    if (foe.stealTimer > 0) continue;
    if (distance(foe, carrier) < 24) {
      foe.stealTimer = PLAYER.stealCooldown;
      if (random() < 0.32) {
        ball.owner = foe;
        ball.lastTouch = foe.side;
        ball.shotBy = null;
        ball.passTarget = null;
        if (foe.side === 'vale') setControlled(state, foe);
        state.audio.kick(0.5);
      }
    }
  }
}

function startMatch(state) {
  state.score = { vale: 0, reef: 0 };
  state.elapsed = 0;
  state.kickoffCount = 0;
  state.events = [];
  resetKickoff(state, 'vale');
  state.screen = 'kickoff';
  state.kickoffTimer = 1.4;
  state.audio.unlock();
  state.audio.whistle(1);
}

function onGoal(state, scoringSide) {
  state.score[scoringSide] += 1;
  state.lastGoal = scoringSide;
  state.screen = 'goal';
  state.goalTimer = 2.8;
  state.events.push({ type: 'goal', side: scoringSide, at: state.elapsed });
  state.audio.cheer();
  state.audio.whistle(1);
}

function onFullTime(state) {
  state.screen = 'fulltime';
  state.events.push({ type: 'fulltime', at: state.elapsed, score: { ...state.score } });
  state.audio.whistle(2);
}

function stepAI(state, dt) {
  const ctx = {
    dt,
    ball: state.ball,
    vale: state.vale,
    reef: state.reef,
    random: state.random,
    audio: state.audio,
  };
  for (const player of [...state.vale, ...state.reef]) {
    if (player === state.controlled) continue;
    if (player.role === 'GK') stepKeeperAI(player, ctx);
    else stepOutfieldAI(player, ctx);
  }
  for (const player of [...state.vale, ...state.reef]) {
    stepPlayer(player, dt, false);
  }
}

/** Drive the controlled player from real input or from the autopilot.
 * `actions` are the one-shot presses already taken for this step, so they are
 * never consumed twice. */
function stepControlled(state, dt, input, actions = 0) {
  const player = state.controlled;
  if (!player) return;
  const ctx = {
    dt,
    ball: state.ball,
    vale: state.vale,
    reef: state.reef,
    random: state.random,
    audio: state.audio,
  };
  let move = { x: 0, y: 0 };
  let sprint = false;
  let doPass = false;
  let doShoot = false;
  let aim = null;

  if (state.autopilot) {
    const pilot = autopilot(ctx, player);
    move = pilot.move;
    sprint = pilot.sprint;
    doPass = pilot.pass;
    doShoot = pilot.shoot;
  } else if (input) {
    move = input.moveVector();
    sprint = input.sprinting();
    doPass = Boolean(actions & ACTION_PASS);
    doShoot = Boolean(actions & ACTION_SHOOT);
    if (input.takePointerShoot()) {
      if (state.ball.owner === player) {
        doShoot = true;
        aim = input.pointer();
      }
    }
  }

  const speed = topSpeed(player, sprint);
  moveDirection(player, move, speed, dt);
  stepPlayer(player, dt, sprint);

  if (state.ball.owner === player) {
    if (doPass && player.passTimer <= 0) {
      const dir = move.x !== 0 || move.y !== 0 ? move : player.facing;
      passToTeammate(ctx, player, dir);
    } else if (doShoot && player.shootTimer <= 0) {
      shootAtGoal(ctx, player, aim);
    }
  }
}

/** One fixed step of the match. `input` may be null when stepping headless. */
export function stepWorld(state, dt, input = null) {
  state.blinkTimer += dt;
  if (state.blinkTimer > 0.55) {
    state.blinkTimer = 0;
    state.blink = !state.blink;
  }
  if (input) state.pointer = input.pointer();

  if (state.screen === 'title') {
    if (input) {
      const actions = input.takeActions();
      if (actions & ACTION_CONFIRM || input.takePointerShoot()) {
        state.audio.unlock();
        state.audio.click();
        startMatch(state);
      }
    }
    return;
  }
  if (state.screen === 'fulltime') {
    if (input) {
      const actions = input.takeActions();
      if (actions & ACTION_CONFIRM || input.takePointerShoot()) {
        state.audio.unlock();
        state.audio.click();
        startMatch(state);
      }
    }
    return;
  }
  if (state.screen === 'paused') {
    if (input) {
      const actions = input.takeActions();
      if (actions & ACTION_PAUSE || actions & ACTION_CONFIRM) {
        state.screen = state.prevScreen;
        state.audio.click();
      }
    }
    return;
  }
  if (state.screen === 'kickoff') {
    state.kickoffTimer -= dt;
    if (state.kickoffTimer <= 0) state.screen = 'play';
    return;
  }
  if (state.screen === 'goal') {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      const conceding = state.lastGoal === 'vale' ? 'reef' : 'vale';
      resetKickoff(state, conceding);
      state.screen = 'kickoff';
      state.kickoffTimer = 1.2;
    }
    return;
  }

  // Play.
  let actions = 0;
  if (input) {
    actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      state.prevScreen = 'play';
      state.screen = 'paused';
      state.audio.click();
      return;
    }
  }
  state.elapsed += dt;
  if (state.elapsed >= state.matchSeconds) {
    state.elapsed = state.matchSeconds;
    onFullTime(state);
    return;
  }
  updateControl(state);
  stepControlled(state, dt, input, actions);
  stepAI(state, dt);
  const goal = stepBall(state.ball, dt);
  if (goal === 'goal-vale') onGoal(state, 'vale');
  else if (goal === 'goal-reef') onGoal(state, 'reef');
  else {
    tryPickup(state);
    tryTackles(state);
  }
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1') || 1;
  const matchSeconds = Number(params.get('match') || String(MATCH_SECONDS)) || MATCH_SECONDS;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  const state = createWorld(seed, matchSeconds);
  const input = createInput(canvas);

  // Screenshot staging: ?shot=<name>&seed=1 plays the real rules forward to a
  // fixed scene, so the frame is what a short game really looks like.
  if (params.has('shot')) {
    import('./shots.js').then(({ stageShot }) => {
      stageShot(params.get('shot'), state);
      state.autopilot = false;
      render(ctx, state);
    }).catch((err) => {
      console.error('shot staging failed', err);
    });
  } else {
    state.autopilot = params.get('autopilot') === '1';
    let last = performance.now();
    let accumulator = 0;
    let fpsFrames = 0;
    let fpsTime = 0;
    const loop = (now) => {
      const frameDt = Math.min(0.1, (now - last) / 1000);
      last = now;
      fpsFrames += 1;
      fpsTime += frameDt;
      if (fpsTime >= 1) {
        state.fps = Math.round(fpsFrames / fpsTime);
        fpsFrames = 0;
        fpsTime = 0;
      }
      accumulator += frameDt;
      let guard = 0;
      while (accumulator >= STEP && guard < 5) {
        stepWorld(state, STEP, input);
        accumulator -= STEP;
        guard += 1;
      }
      if (guard === 5) accumulator = 0;
      render(ctx, state);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Test and debug hook: the play-test script reads the live state here.
  window.__emberCup = {
    state,
    get screen() { return state.screen; },
    get score() { return { ...state.score }; },
    get elapsed() { return state.elapsed; },
    get fps() { return state.fps; },
    get events() { return state.events; },
  };
}

boot();
