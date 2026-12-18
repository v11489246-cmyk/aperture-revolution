// MAIN LOBBY mode: not a match. Terminals, practice gym, and the only place the
// Mod Menu works.
import { Mode } from './base.js';

export class LobbyMode extends Mode {
  enter() {
    const g = this.game, w = g.world;
    g.menus.attachLobby(w.panels);
    g.player.teleport(w.spawn, w.spawnYaw);
    g.hud.setTimer(null); g.hud.setRole(null);
    g.modMenu.apply();
  }
  exit() { super.exit(); this.game.modMenu.shutdown(); this.game.items.clear(); }
  allowItems() { return true; }
  respawn() { super.respawn(); }
  update(dt) {
    const g = this.game;
    g.hud.setTop(g.net.connected ? 'MAIN LOBBY' : 'MAIN LOBBY · CONNECTING...');
    if (g.player.headWorld.y < -10) this.respawn();
    if (this.refreshT === undefined || (this.refreshT -= dt) <= 0) { this.refreshT = 1; g.menus.panels?.play.refresh(); }
  }
}
