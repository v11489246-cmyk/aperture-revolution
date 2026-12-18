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
* **Shapeshifter** can *Disguise* itself as another player, copying their look and name tag. While disguised it cannot catch anyone. *Decoy* creates a fake survivor that runs away. *Reveal* plays a 0.45 s transformation and then a lunge.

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

## Tests
With the server running (`npm start`), run:

```bash
npm test
```

The browser tests use real headless Chromium clients connected through the real server:
* `accounts.mjs`: economy checks, including level purchase, duplicate-purchase rejection, the level-50 unlock and owner keys.
* `smoke.mjs`: the page loads, connects and has no errors.
* `hunt.mjs`: 3 networked players play a full Hunt round, including monster selection, a rejected out-of-range catch, a real catch, the win, rewards, the automatic restart and a Mod Menu toggle that is refused mid-match.
* `modes.mjs`: Mod Menu gating (owner unlocked, normal player locked, menu closed and effects reset when entering a match, the M key ignored in a match), Don't Splash rounds and splashing out, loot in The Base and recycling for bolts on the server.
* `extra.mjs`: arm locomotion with simulated VR hands, Infection conversion and win, reconnection mid-round, and two-way WebRTC voice with a fake microphone where the remote audio level is measured.

### Honest status
* **Tested:** everything listed above passes in headless Chromium on Linux.
* **Not tested:** this has **not been tested on a physical Meta Quest headset**. The VR input path (controller grips, buttons, haptics) uses the standard WebXR gamepad layout, but in testing it was only driven through a simulated-input hook. Expect some tuning of arm feel, comfort and performance on real hardware.
* **Performance:** this was measured on desktop. After the optimisation pass the draw calls per eye are about 20–50: lighting is baked into vertices, static geometry is merged, the platforms are instanced and the far plane is set by the fog distance.
* **Voice:** voice was tested between two browsers on the same machine. Across the internet, some networks need a TURN server (see `ICE_SERVERS`).
* **Not Unity:** this is not a Unity project or an APK, because no Unity or Android toolchain was available. WebXR in the Quest Browser is the delivery route instead.
