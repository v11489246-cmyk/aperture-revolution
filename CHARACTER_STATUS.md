# Character Status

Every character, name, line and voice in the game is original. Voices are produced at run time by the browser's speech synthesis (with a synthesized robotic layer for some characters, `src/audio.js`); there are no recorded or extracted voice files. Lines live in `src/story.js` and `src/levels/chapter_abandoned.js` (`LINES_OUT`), speakers in `SPEAKERS` (`src/story.js`).

| Character | Role | Model / presence | Voice | Status |
|---|---|---|---|---|
| **KESTREL** | Companion core: wakes you, guides you through chapters 1–3, turns on you after the 3-6 swap, then hunts you from the ceiling rails and becomes the final boss (19-8) | Spherical core shell (CC BY model, see ASSET_INVENTORY.md) with a live 16×16 LED eye, eyelids, moods (`src/companion.js`); in the boss fight it sits in a hanging chassis 3.4× scale (`src/boss.js`, `src/chassis.js`) | British male, human-sounding; boss variant lower and slower | Done. Details: COMPANION_STATUS.md, BOSS_STATUS.md |
| **EVELYN (the Directorate)** | The facility's central system. Dry and cold, warns you about KESTREL. In 3-6 she is hostile: her head tracks you and she fires bolts; you knock off and burn her 10 backup cores, then she is swapped out. After that she rides along as a small screen clipped to your rig | Blue-eyed core on a ceiling arm (`src/directorate.js`, `DirectorateArm`), boss bar with 10 pips and 3 phases | Composed female voice, no robotic layer | Done (3-6 boss fight tested in `solve_new` 5-3) |
| **WREN** | Archive core KESTREL locked away for keeping a record. Freed in 3-8, guides you through the underworks, the abandoned area and the salt mine, and blows the hole in the arena wall for the escape | Blue-eyed core (`coreFor('wren')`) | Light, quick, a little robotic colour | Done |
| **PELL** | Little maintenance robot, terrified of KESTREL: hides when the hostile core comes near and squeaks a line | `src/pell.js` | High, fast, very robotic | Done |
| **Foreman HALE** | Underworks maintenance foreman, heard on old recorder tapes through the underworks, abandoned area and salt mine | Voice only (archive tapes) | Lower, slower | Done |
| **Dr. VELDE** | Founder-era researcher on archive logs | Voice only | Neutral | Done |
| **Corrupted cores** | The 8 cores you attach to KESTREL in the final fight; each blurts its own original line | Companion-model cores with corrupt eye palettes (`src/props.js`) | Fast, high, very robotic | Done |

## Story arc (short)

1. KESTREL wakes you and leads you to the surface relay (chapters 1–3), with EVELYN warning against it.
2. 3-6: EVELYN tries to kill you. You burn her ten cores and press the trapped override; KESTREL takes her place and turns on you, and drops your lift.
3. 3-8: you free WREN. Chapters 4–14: WREN leads you down through the underworks, the abandoned area, the **salt mine** and up the great shaft and tube network.
4. Chapters 15–18: the founders' wing and its gels. Chapter 19: KESTREL's lockdown and the final fight; WREN's wall breach and the escape.

## Not done

- No lip-synced or performed voice acting: speech synthesis quality depends on the voices the browser offers (Chrome OS ships several).
