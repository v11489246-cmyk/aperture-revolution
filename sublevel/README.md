# SUBLEVEL

An original multiplayer VR horror game with arm-based locomotion. You play as an ape crawling through an abandoned underground mine. All names, characters, art, audio and levels in this game are original.

It is built for **WebXR**: it runs in the **Meta Quest Browser** with no APK and no store submission. It also runs in desktop browsers with mouse and keyboard. A **Node.js server** runs every online match.

## Game modes
| Mode | What happens |
|---|---|
| **The Base** (Roam) | Explore a large abandoned facility with a hub, corridors, storage, mines, security, a cavern, a pump hall, a vault and hidden rooms. Mine ore deposits with your pickaxe and carry loot in your backpack. Recycle valuables into **bolts**. Keycard doors go from L1 to L3, and hazard blast doors can crush you. Three AI monsters roam the facility. **Gaunt** hunts by sound and by your lamp. **Still** moves only when nobody is looking at it. **Drowner** lurks in the flooded areas. |
| **Hunt** (Be the Monster) | One player becomes the monster: **Brute**, **Crawler** or **Shapeshifter**. The other players survive for 2 minutes while sonar pings reveal them. Caught players spectate. Rewards are given, then the next round starts automatically. |
| **Infection** | Caught survivors turn into infected monsters, of a type they choose or a random type. The host sets the starting infected count, the timer, the map and whether monster types are random. |
| **Don't Splash** | Cross a flooded reservoir over 7 rounds that get harder. Platforms sink once you touch them, sweeper pipes swing across the course, and the Drowner rams platforms from round 3. If you touch the water, you are out. |

### Monsters (Hunt and Infection)
* **Brute** (Monster 1) is slow and heavy. *Charge* gives a burst of speed and a longer catch reach. *Roar* reveals every survivor within 22 m.
* **Crawler** (Monster 2) is fast and climbs walls. *Pounce* is a long leap. *Echo* reveals survivors who are talking or moving fast within 38 m.
* **Shapeshifter** can *Disguise* itself only as a player it has caught this round, wearing their body, fur, cosmetics and name tag (the server checks this; with several victims, each use cycles to the next one). Before its first catch it has no disguise. While disguised it cannot catch anyone. *Decoy* creates a fake survivor that runs away. *Reveal* plays a 0.45 s transformation and then a lunge.

The server owns every cooldown, every reveal and every catch. A catch only counts if the server checks the distance between the two players.

## Progression and economy
Everything is stored and checked on the server: XP, levels 1–100, bolts, the shop, cosmetics, stats and daily quests. The **Level Shop** sells the next level for bolts. The price goes up with each level and you have to confirm on a separate screen. The server rejects a purchase you can't afford, and it rejects a stale or duplicate confirmation. Milestone rewards come at levels 10, 25, 50, 75 and 100.

### Mod Menu
The Mod Menu unlocks at **level 50**, with an unlock animation the first time. More categories unlock at 75 (World FX) and 100 (Monster Lab).

* **It opens only in the main lobby.** Press **left X** on a Quest controller or **M** on desktop. Anywhere else the button does nothing: The Base, Hunt, Infection and Don't Splash, in public and private matches alike.
* The menu closes and **every effect is reset** before you join or create any match. Effects include low gravity, super jump, arm power, ice, speed, big head, size, rainbow fur, glowing eyes, disco, fog and confetti.
* **Match Rules** are only a preset that fills in the normal host settings when *you create a private room*. These are the same settings any host can already change. Nothing in the Mod Menu gives an advantage inside a match.

### Owner access
The owner account can open every Mod Menu from level 1. This works through a secret key:
1. Start the server with `OWNER_KEY=<a long random secret>`. You can list several keys separated by commas.
2. On your device, open the game once with `?owner=<that secret>` added to the URL, or type the key into **Owner key** on the start screen.

The key is saved to your account on the server. All other players progress normally.

## Controls
**VR (Meta Quest)**
* Push the floor and walls with your hands to move. Swing your arms and let go to jump. Climb walls and wall-jump.
* **Grip**: climb ledges, pipes and bars, or grab items.
* Grip at your hip draws the pickaxe. Reach over your shoulder to put an item in your backpack.
* **Trigger**: point at a menu panel and click it.
* **Right stick**: snap or smooth turn.
* **Left stick click**: headlamp.
* **Left trigger**: push-to-talk, if you turned PTT on.
* **Left Y**: menu.
* **Left X**: Mod Menu (main lobby only).
* **A / B**: monster abilities.

**Desktop**
* Click to look around. **WASD** moves, **Space** jumps or climbs walls, **Shift** sprints.
* **E**: grab or throw. **R**: put in backpack. **T**: take out of backpack. **1**: pickaxe.
* **Click**: swing or use a panel.
* **F**: headlamp. **V**: push-to-talk.
* **Tab**: menu. **M**: Mod Menu (main lobby only).
* **Q / G**: monster abilities. **1 / 2 / 3**: pick a monster. **[ ]**: switch which player you spectate.

## Play from one HTML file (PC browser, no install)

`sublevel.html` (in this folder) is the whole game in a single file: code, procedural art, sounds and the game server. Download it and open it in Chrome, Edge or Firefox on a computer.

* **Offline (default):** the server runs inside the page, so you can play solo: The Base, Don't Splash, the lobby, the shop and levels. Progress is saved in that browser. Hunt and Infection need at least 2 players, so they wait for a second player.
* **Online with other people:** on the start screen, type the address of a running SUBLEVEL server under ONLINE SERVER (see *Running it* below), then press SAVE + RELOAD. You can then play with anyone connected to that server, whether they are on PC, on a Quest, or using the HTML file. Leave the box empty to go back to offline.
* **PC controls:** click to look, WASD to move and Space to jump or climb. All controls are listed under *Controls* below.
* **Rebuild the file** with `npm run build:html`.
* **Limits of offline play:** owner keys only work against a real server, because the in-page server has no `OWNER_KEY`. VR in the file depends on the browser. The Meta Quest Browser needs the game served over HTTPS.

## The lobby computer

The lobby has a desk computer with a green-screen monitor and a keyboard. In VR, poke the keys or point at them and pull the trigger. On a PC, click a key, or click the computer once and type on your real keyboard. Enter confirms, Esc stops typing and Tab switches program.

* **ROOM CODE:** type any code of 3–8 letters or numbers. If nobody is using it, you start a private room with that code in the mode you picked: The Base, Hunt, Infection or Don't Splash. Anyone who types the same code joins you.
* **NAME:** type your name, up to 16 characters.
* **COLOUR:** choose from 18 free fur colours, or go back to the fur you bought in the shop. The server only accepts colours from the palette, and buying or equipping a shop fur replaces the custom colour.

## Running it
Requires Node 18 or newer.

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

Then open `http://localhost:8080`. A single process serves the game and the WebSocket endpoint at `/ws`.

For development with hot reload, run `npm run dev`. This starts Vite on port 5173, which forwards `/ws` to the game server on port 8080.

### Playing on a Quest
WebXR and the microphone require **HTTPS**, except on `localhost`.
* **On your local network:** run `HTTPS=1 npm run dev` and open `https://<your-pc-ip>:5173` in the Quest Browser. Accept the self-signed certificate.
* **Hosted:** deploy the Node server to any host that supports WebSockets, such as a VPS, Fly.io, Render or Railway, and put it behind HTTPS (Caddy, nginx or the platform's TLS). You can also give the server a certificate directly with `SSL_CERT` and `SSL_KEY`. Players then open your URL in the Quest Browser and press **ENTER VR**.

### Server environment variables
| Variable | Purpose |
|---|---|
| `PORT` | Port to listen on (default 8080). |
| `OWNER_KEY` | Secret key or keys that grant owner Mod Menu access. |
| `ACCOUNTS_FILE` | Path to the accounts database (default `server/data/accounts.json`). Use persistent storage when hosting. |
| `SSL_CERT`, `SSL_KEY` | Serve HTTPS directly. |
| `ICE_SERVERS` | JSON list of WebRTC ICE servers for voice. The default is a public STUN server. For players behind strict NAT or on mobile networks, add a TURN server, for example coturn or a hosted TURN service: `[{"urls":"turn:turn.example.com:3478","username":"u","credential":"p"}]` |
| `QUIET` | Set to 1 to reduce logging. |

### Multiplayer and voice
* There are public matchmaking lobbies for each mode, plus private rooms with 5-digit codes. Rooms hold up to 10 players.
* The server is authoritative for rounds, roles, catches, rewards and the shared state of The Base: doors, deposits and items. One player's client runs the AI monsters and the server relays them to everyone else.
* If you disconnect, you can reconnect within 20 s and keep your place in the room.
* Voice chat is peer-to-peer WebRTC, with the server relaying the connection setup. It is positional 3D audio (HRTF). Settings include push-to-talk or open mic, muting yourself and muting other players (saved). The microphone is only requested when you turn voice on, and your audio is never sent to or stored on the server.
* Monsters can hear players who talk: the Crawler's *Echo* reveals survivors who are speaking or moving fast, and Gaunt hunts by sound in The Base.

## Graphics and audio

The look is our own (a dark, dirty industrial setting) and is not copied from any other game. Every texture, model and sound is generated in code at load time, and the project ships no third-party asset files.

* **Materials:** all procedural textures (concrete, rusty metal, painted steel, plaster, wood, cloth, rubber, fur, skin, hide and others) are rendered at 512 px. A normal map and a roughness/metalness map are derived from each one, so rust patches turn rough, bare metal reflects and painted surfaces chip. Wet floors, gloss and steel use their own material sets.
* **Lighting:** lighting is baked into vertices with falloff and a surface-angle term, and is combined with PBR shading and a dim environment map for reflections.
  * 4 pooled dynamic lights flicker, pulse or spark. Sparks throw particles and play a sound.
  * The player's headlamp casts real shadows on the high tier.
  * Fake light shafts hang under ceiling fixtures, with fog and ACES tone mapping.
* **Environment detail:** barrels, lockers, crates, pallets, gas cylinders, machines with gauges and blinking lamps, spinning vent fans, cable trays, barricades, fallen light fittings, abandoned camps, stencilled signs, puddles, stains, debris, steam vents and strings of caged bulbs are spread through every map.
* **Water:** animated wave normals, ripples from hands and bodies crossing the surface, splash droplets, reflections of the room lights and headlamp, and fresnel.
* **Characters:**
  * **Apes:** a fur-textured body, a face with muzzle, brow, nostrils, eyes with lids and a mouth driven by voice; a backpack with straps and a bedroll; hats; arms that follow the controllers through two-bone IK with shoulder and elbow joints; no legs, because apes move with their arms; breathing.
  * **Monsters:** textured hide, plaster or eel skin. Like the apes, none of them has legs: they hover, crawl on their arms or trail tendrils.
  * **Animations:** catches play an attack lunge. Caught players fall over and dissolve.
* **Items:** ore with metal flecks, a bevelled gold ingot, a cut diamond, printed keycards with a chip and barcode, and a pickaxe with a wood handle, a wrapped grip and a steel head. Rare loot glows with a halo sprite, not a real light.
* **Audio:**
  * Sound effects are positioned in 3D with HRTF, and room reverb changes by area: room, hall, tunnel, cave or water.
  * Machines, vents and buzzing lights have looping sounds.
  * Distant groans, pipe knocks and bangs play at random.
  * Monsters respond to voice and noise, as described under Monsters.
* **Menus:** buttons in VR menus glow and grow slightly on hover, sink and flash on press, play a hover tick and a press click, and send a small haptic pulse.
* **Quality tiers** (Settings → GRAPHICS; the change applies after a reload):
  * `low`: Lambert shading with baked light only.
  * `medium`: full PBR. This is the default on Quest 2.
  * `high`: PBR plus headlamp shadows and a 1.2× XR render scale. This is the default elsewhere.
* Detail is kept and the per-frame cost is cut instead:
  * Static geometry is merged into a few meshes per material.
  * Platforms are instanced, and avatar parts are merged per material.
  * There is no per-item light.
  * The far plane is clipped by the fog.

## Tests
With the server running (`npm start`), run:

```bash
npm test
```

The browser tests use real headless Chromium clients (on the `low` graphics tier, because they render on a CPU rasteriser; set `QUALITY=high` to override) connected through the real server:
* `accounts.mjs`: economy checks, including level purchase, duplicate-purchase rejection, the level-50 unlock and owner keys.
* `smoke.mjs`: the page loads, connects and has no errors.
* `hunt.mjs`: 3 networked players play a full Hunt round, including monster selection, a rejected out-of-range catch, a real catch, the win, rewards, the automatic restart and a Mod Menu toggle that is refused mid-match.
* `modes.mjs`: Mod Menu gating (owner unlocked, normal player locked, menu closed and effects reset when entering a match, the M key ignored in a match), Don't Splash rounds and splashing out, loot in The Base and recycling for bolts on the server.
* `shapeshift.mjs`: the Shapeshifter cannot disguise before a catch, or as anyone it has not caught. After a catch it wears the victim's body and name, and other players see them.
* `computer.mjs`: typing a name on the lobby computer with on-screen keys and with a real keyboard, picking a free colour (palette checked by the server), and two players typing the same room code to land in the same room.
* `extra.mjs`: arm locomotion with simulated VR hands, Infection conversion and win, reconnection mid-round, and two-way WebRTC voice with a fake microphone where the remote audio level is measured.

### Honest status
* **Tested:** everything listed above passes in headless Chromium on Linux.
* **Not tested:** this has **not been tested on a physical Meta Quest headset**. The VR input path (controller grips, buttons, haptics) uses the standard WebXR gamepad layout, but in testing it was only driven through a simulated-input hook. Expect some tuning of arm feel, comfort and performance on real hardware.
* **Performance:** this was measured on desktop only. With the detailed scenery there are about 40–190 draw calls per frame, counting the shadow pass on the high tier. The medium and high tiers were checked visually and for errors on every map, but their frame rate on a Quest is **not measured**. If the Quest drops frames, use `medium` or `low`.
* **Art:** the textures and models are procedural and low-to-mid poly, built in code. They are not hand-sculpted or photo-scanned assets.
* **Voice:** voice was tested between two browsers on the same machine. Across the internet, some networks need a TURN server (see `ICE_SERVERS`).
* **Not Unity:** this is not a Unity project or an APK, because no Unity or Android toolchain was available. WebXR in the Quest Browser is the delivery route instead.
