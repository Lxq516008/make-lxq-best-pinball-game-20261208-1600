// Keyboard, mouse and touch controls mapped to the game's actions: flippers, plunger, nudge,
// start, pause and mute. Touch: left half flips left, right half flips right, the bottom-right
// corner pulls the plunger.
import { KEYS } from './config.js';

export function bindInput(target, actions) {
  const held = new Set();
  const has = (list, code) => list.includes(code);

  window.addEventListener('keydown', (e) => {
    const c = e.code;
    actions.any();
    if (has(KEYS.left, c) || has(KEYS.right, c) || has(KEYS.launch, c) || has(KEYS.nudge, c)) e.preventDefault();
    if (held.has(c)) return;
    held.add(c);
    if (has(KEYS.pause, c)) return actions.pause();
    if (has(KEYS.mute, c)) return actions.mute();
    if (actions.isIdle() && has(KEYS.start, c)) return actions.start();
    if (has(KEYS.left, c)) actions.flipper('left', true);
    if (has(KEYS.right, c)) actions.flipper('right', true);
    if (has(KEYS.launch, c)) actions.plunger(true);
    if (has(KEYS.nudge, c)) actions.nudge();
  });
  window.addEventListener('keyup', (e) => {
    const c = e.code;
    held.delete(c);
    if (has(KEYS.left, c)) actions.flipper('left', false);
    if (has(KEYS.right, c)) actions.flipper('right', false);
    if (has(KEYS.launch, c)) actions.plunger(false);
  });
  window.addEventListener('blur', () => {
    held.clear();
    actions.flipper('left', false);
    actions.flipper('right', false);
    actions.plunger(false);
  });

  target.addEventListener('contextmenu', (e) => e.preventDefault());
  const pointers = new Map();
  target.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    actions.any();
    if (actions.isIdle()) return actions.start();
    const rect = target.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    let role;
    if (e.pointerType === 'mouse') role = e.button === 2 ? 'right' : e.button === 0 && fx > 0.62 && fy > 0.7 ? 'plunger' : 'left';
    else role = fx > 0.82 && fy > 0.7 ? 'plunger' : fx < 0.5 ? 'left' : 'right';
    pointers.set(e.pointerId, role);
    if (role === 'plunger') actions.plunger(true);
    else actions.flipper(role, true);
  });
  const up = (e) => {
    const role = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (!role) return;
    if (role === 'plunger') actions.plunger(false);
    else actions.flipper(role, false);
  };
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
}
