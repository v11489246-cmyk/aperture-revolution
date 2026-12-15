# Character Status

Every character, name, line and voice in the game is original. Voices are produced at run time by the browser's speech synthesis (with a synthesized robotic layer for some characters, `src/audio.js`); there are no recorded or extracted voice files. Lines live in `src/story.js` and `src/levels/chapter_abandoned.js` (`LINES_OUT`), speakers in `SPEAKERS` (`src/story.js`).

| Character | Role | Model / presence | Voice | Status |
|---|---|---|---|---|
| **KESTREL** | Companion core: wakes you, guides you through chapters 1–3, turns on you after the 3-6 swap, then hunts you from the ceiling rails and becomes the final boss (18-18). Thrown out of her body at the end, he is scared of EVELYN and only calls her "her" | Spherical core shell (CC BY model, see ASSET_INVENTORY.md) with a live 16×16 LED eye, eyelids, moods (`src/companion.js`); in the boss fight it sits in a hanging chassis 3.4× scale (`src/boss.js`, `src/chassis.js`) | British male, human-sounding; boss variant lower and slower | Done. Details: COMPANION_STATUS.md, BOSS_STATUS.md |
| **EVELYN (the Directorate)** | The facility's central system. Dry and cold, warns you about KESTREL. In 3-6 her head tracks you round a circular arena; a ripper machine tears her head off into the pit and KESTREL takes her body. After that she rides along as a small screen clipped to your rig, and in 18-18 the override puts her back in control of her chassis | Original hanging chassis (`src/chassis.js`): white panels on black joints, long snake-like neck, sleek torso, teardrop head with a big yellow eye, big ceiling crown with three service arms; tilts her head while she talks (`src/directorate.js`, `DirectorateArm`) | Composed female voice, no robotic layer | Done (3-6 tested in `solve_new` 5-3) |
| **WREN** | Archive core KESTREL locked away for keeping a record. Freed in 3-8, guides you through the underworks, the abandoned area and the salt mine, and opens the control room's back door for the escape | Blue-eyed core (`coreFor('wren')`) | Light, quick, a little robotic colour | Done |
| **PELL** | Little maintenance robot, terrified of KESTREL: hides when the hostile core comes near and squeaks a line | `src/pell.js` | High, fast, very robotic | Done |
| **Foreman HALE** | Underworks maintenance foreman, heard on old recorder tapes through the underworks, abandoned area and salt mine | Voice only (archive tapes) | Lower, slower | Done |
| **Dr. VELDE** | Founder-era researcher on archive logs | Voice only | Neutral | Done |
| **Corrupted cores** | The 8 cores you attach to KESTREL in the final fight; each blurts its own original line | Companion-model cores with corrupt eye palettes (`src/props.js`) | Fast, high, very robotic | Done |

## Story arc (short)

1. KESTREL wakes you and leads you to the surface relay (chapters 1–3), with EVELYN warning against it.
2. 3-6: you seat KESTREL in the cradle, run her maintenance route of traps and fight past the spring plates to the override; a machine rips EVELYN's head off and KESTREL takes her place, turns on you and drops your lift.
3. 3-8: you free WREN. Chapters 4–13: WREN leads you down through the underworks, the abandoned area and the **salt mine**, then up the great shaft.
4. Chapters 14–17: the founders' wing and its gels. Chapter 18: KESTREL's lockdown and the final fight; a harder trap run to the override, EVELYN back in her body, KESTREL ejected and afraid of her; WREN opens the way out and you escape.

## Not done

- No lip-synced or performed voice acting: speech synthesis quality depends on the voices the browser offers (Chrome OS ships several).
