// Rebindable input: actions map to up to two physical inputs (keyboard codes or Mouse0/1/2,
// WheelUp/WheelDown). Bindings persist in settings.
import { settings, saveSettings } from './settings.js';

export const ACTIONS = [
  ['forward', 'Move forward', ['KeyW', 'ArrowUp']],
  ['back', 'Move back', ['KeyS', 'ArrowDown']],
  ['left', 'Strafe left', ['KeyA', 'ArrowLeft']],
  ['right', 'Strafe right', ['KeyD', 'ArrowRight']],
  ['jump', 'Jump', ['Space', '']],
  ['crouch', 'Crouch', ['ControlLeft', 'KeyC']],
  ['sprint', 'Sprint', ['ShiftLeft', 'ShiftRight']],
  ['portal0', 'Blue portal', ['Mouse0', 'KeyQ']],
  ['portal1', 'Red portal', ['Mouse2', 'KeyF']],
  ['use', 'Use / pick up', ['KeyE', '']],
  ['throw', 'Throw held object', ['KeyG', '']],
  ['rotL', 'Rotate held object left', ['KeyZ', 'WheelUp']],
  ['rotR', 'Rotate held object right', ['KeyX', 'WheelDown']],
  ['reset', 'Restart from checkpoint', ['KeyR', '']],
  ['skip', 'Skip dialogue line', ['Enter', '']],
  ['pause', 'Pause', ['KeyP', '']],
];

export function defaultBindings() {
  return Object.fromEntries(ACTIONS.map(([id, , keys]) => [id, [...keys]]));
}
export function bindings() {
  const def = defaultBindings();
  settings.bindings = { ...def, ...(settings.bindings || {}) };
  return settings.bindings;
}
export function setBinding(action, slot, code) {
  const b = bindings();
  // a physical input may only drive one action
  for (const k of Object.keys(b)) b[k] = b[k].map(c => (c === code ? '' : c));
  b[action][slot] = code;
  saveSettings();
}
export function resetBindings() { settings.bindings = defaultBindings(); saveSettings(); }
export function labelFor(code) {
  if (!code) return '—';
  const names = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', WheelUp: 'Wheel up', WheelDown: 'Wheel down', Space: 'Space', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', Enter: 'Enter' };
  if (names[code]) return names[code];
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '↑→↓←'.includes(code) ? '' : 'Arrow ');
}

export class Input {
  constructor() {
    this.down = new Set();
    this.edges = new Set();   // inputs pressed since the last consume()
    this.capture = null;      // rebinding callback
  }
  press(code) {
    if (this.capture) { const cb = this.capture; this.capture = null; cb(code); return false; }
    if (!this.down.has(code)) this.edges.add(code);
    this.down.add(code);
    return true;
  }
  release(code) { this.down.delete(code); }
  clear() { this.down.clear(); this.edges.clear(); }
  // 'XR:<action>' codes come from VR controllers (vr.js)
  held(action) { return this.down.has('XR:' + action) || bindings()[action].some(c => c && this.down.has(c)); }
  // edge-triggered: true once per physical press
  pressed(action) {
    const b = bindings()[action];
    let hit = this.edges.delete('XR:' + action);
    for (const c of b) if (c && this.edges.has(c)) { this.edges.delete(c); hit = true; }
    return hit;
  }
  consumeWheel() { this.down.delete('WheelUp'); this.down.delete('WheelDown'); }
}
