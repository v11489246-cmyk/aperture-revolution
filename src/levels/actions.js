// Data actions run by triggers and dialogue callbacks. An action is a plain object; any
// combination of keys may be present:
//   { say: 'lineKey', then: <action> }   play dialogue, run `then` when it finishes
//   { signal: 'name' }                   set a world signal on
//   { checkpoint: { pos, yaw } }         save a respawn point
//   { toast: 'TEXT' }                    show a HUD toast
//   { secret: 'id' }  { event: 'id' }    record a secret / fire a story event
//   { ending: true }                     run the campaign ending
export function runAction(game, a) {
  if (!a) return;
  if (Array.isArray(a)) { a.forEach(x => runAction(game, x)); return; }
  if (a.signal) game.world.signals.set(a.signal, true);
  if (a.checkpoint) game.setCheckpoint(a.checkpoint);
  if (a.toast) game.toast(a.toast);
  if (a.secret) game.foundSecret(a.secret);
  if (a.event) game.storyEvent?.(a.event);
  if (a.ending) game.startEnding();
  if (a.say) game.dialogue.play(a.say, a.then ? () => runAction(game, a.then) : undefined);
  else if (a.then) runAction(game, a.then);
}
