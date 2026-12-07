// The screenshot scenes behind ?shot=kickoff|action|goal|fulltime. Each one
// plays the real rules forward from a fresh world for a fixed number of steps,
// steered by the same autopilot that plays the user's side, so the frame is
// what a short game really looks like and the same seed always gives the same
// frame.

import { STEP } from './config.js';
import { resetKickoff, stepWorld } from './main.js';
import { shootAtGoal } from './ai.js';

/** Step the world while the autopilot drives the user's side. */
function simulate(state, seconds, stopWhen) {
  state.autopilot = true;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, null);
    if (stopWhen && stopWhen(state)) break;
  }
  state.autopilot = false;
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * The caller renders one frame after this returns.
 */
export function stageShot(name, state) {
  if (name === 'action') {
    // Kick off, then 18 seconds of open play.
    state.screen = 'kickoff';
    state.kickoffTimer = 0.01;
    simulate(state, 20, (s) => s.screen === 'play' && s.elapsed > 16);
    if (state.screen === 'goal') simulate(state, 4);
    if (state.screen === 'kickoff') simulate(state, 2);
    return;
  }
  if (name === 'goal') {
    // Play until someone scores; if the autopilot cannot find the net in 45
    // seconds, walk the ball up to the goal and finish it by hand.
    state.screen = 'kickoff';
    state.kickoffTimer = 0.01;
    simulate(state, 45, (s) => s.screen === 'goal');
    if (state.screen !== 'goal') {
      const forward = state.vale.find((p) => p.role === 'FW');
      resetKickoff(state, 'vale');
      state.screen = 'play';
      state.ball.owner = forward;
      forward.x = 1080;
      forward.y = 424;
      forward.facing = { x: 1, y: 0 };
      state.ball.x = 1100;
      state.ball.y = 424;
      // A close-range finish into the far corner, stepping until it goes in.
      const ctx = { dt: STEP, ball: state.ball, vale: state.vale, reef: state.reef, random: state.random, audio: state.audio };
      shootAtGoal(ctx, forward, { x: 1240, y: 360 });
      simulate(state, 3, (s) => s.screen === 'goal');
    }
    // Hold the celebration mid-banner.
    state.goalTimer = Math.max(state.goalTimer, 1.6);
    return;
  }
  if (name === 'fulltime') {
    // A whole short match, so the full-time screen shows a real final score.
    state.matchSeconds = 20;
    state.screen = 'kickoff';
    state.kickoffTimer = 0.01;
    simulate(state, 40, (s) => s.screen === 'fulltime');
    return;
  }
  // 'kickoff' and anything else: the title screen over the lined-up teams.
  state.screen = 'title';
}
