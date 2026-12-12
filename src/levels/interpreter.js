// Level interpreter: turns a chamber definition (plain data) into a live chamber.
//
// A chamber definition looks like:
//   { id: '2-1', name: 'Momentum', theme: 'damaged', gun: true,
//     spawn: { pos: [x,y,z], yaw }          // optional if an 'arrival' op provides one
//     ops: [ ['hall', {...}], ['cube', [x,y,z], { type: 'redirect' }], ['on', min, max, { say: 'key' }], ... ] }
//
// Each op is [builderMethod, ...args]; see builder.js for the vocabulary. Adding a chamber is
// adding data to a chapter file - no engine changes. Unknown ops raise a descriptive error.
import { Builder } from './builder.js';
import { addDetail } from '../detail.js';

export function buildChamber(game, world, def) {
  const b = new Builder(game, world, def);
  b.batching = true;   // static decor is merged once the chamber is built (builder.flushProps)
  let spawn = def.spawn || null;
  def.ops.forEach((op, i) => {
    const [name, ...args] = op;
    if (typeof b[name] !== 'function') throw new Error(`Chamber ${def.id}: unknown op "${name}" at index ${i}`);
    const r = b[name](...args);
    if ((name === 'arrival' || name === 'landing') && !spawn) spawn = r;
  });
  if (!spawn) throw new Error(`Chamber ${def.id}: no spawn point`);
  // the founders' wing falls apart round you (themes.js `crumble`), unless the chamber opts out or sets its own
  if (game.themeDef?.crumble && def.crumble !== false && !def.ops.some(o => o[0] === 'crumble')) b.crumble(def.crumble || {});
  // KESTREL floats along with the player in every chamber unless the chamber places it or opts out
  if (!game.companion && def.companion !== false && !location.search.includes('nocompanion')) {
    const [x, y, z] = spawn.pos;
    b.companion([x, y + 1.6, z - 1.5], { follow: true, mood: def.companionMood, ...(def.companionOpts || {}) });
  }
  // WREN travels with you from the moment she is freed (chapter 4)
  if (def.wren && !game.wren) {
    const [x, y, z] = spawn.pos;
    b.wren([x - 1, y + 1.4, z - 1.5], { follow: true, mood: def.wrenMood || 'neutral' });
  }
  // trim, ribs, conduits, beams, fittings and floor seams on the level's own architecture (src/detail.js)
  world.detailInfo = addDetail(game, world, def, (b.staticProps || []).map(m => m.position.toArray()));
  b.flushProps();
  return { spawn, gun: def.gun !== false };
}
