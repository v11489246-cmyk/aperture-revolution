// Original story and dialogue. No recordings or lines from any other game are used: voices are
// synthesized (Web Speech API with a WebAudio robotic layer, or tonal blips) with subtitles.
//
// Characters
//   KESTREL          - Expedition Core KS-7: a green-eyed personality core who believes it is the
//                      greatest explorer who ever lived. It has never left the building. It is your
//                      friend for most of the campaign, and the final boss at the end of it.
//   EVELYN           - the Directorate: the oversight intelligence that sealed the Annex, a yellow-eyed
//                      core in a ceiling arm. Cold, and - it turns out - right about KESTREL.
//   PELL             - a small maintenance robot that still does its rounds; speaks in short bursts.
//                      It is frightened of KESTREL and hides whenever the core turns hostile.
//   WREN             - Archive Core AR-2: a blue-eyed personality core Velde built to keep the
//                      logs. KESTREL locked it away years ago. Dry, precise, quietly kind.
//   DR. VELDE        - Mara Velde, the Annex's last lead researcher, heard only in archive logs.
//
// A line is either a string (spoken by KESTREL) or [speakerId, text]. A KESTREL line may start
// with a mood tag such as '[boast] ' - it sets the core's eye, lids, arms and body language
// (moods: neutral confident boast surprised scared excited embarrassed suspicious sad hostile
// furious stunned dying; see companion.js).
export const SPEAKERS = {
  // confident British delivery, a little gravel in the robotic layer
  kestrel: { name: 'KESTREL', color: '#7dff8e', pitch: 1.0, rate: 1.04, robot: 0, rough: 0, human: true, lang: 'en-GB', voiceHint: 'ryan|thomas|oliver|george|arthur|daniel|google uk english male|male', core: true, mood: 'confident' },
  // the same core with its limiters off: lower, slower, heavier distortion
  kestrel_boss: { name: 'KESTREL', color: '#b4ff3a', pitch: 0.9, rate: 1.0, robot: 0, rough: 0, human: true, lang: 'en-GB', voiceHint: 'ryan|thomas|oliver|george|arthur|daniel|google uk english male|male', core: true, mood: 'hostile' },
  // a yellow-eyed core on its ceiling arm in 3-6; after the swap, a little screen clipped to your rig
  // a natural woman's voice: composed, dry, a little slower than KESTREL; no robotic layer
  directorate: { name: 'EVELYN', color: '#ffd25a', pitch: 1.0, rate: 0.95, robot: 0, rough: 0, human: true, female: true, lang: 'en-US', voiceHint: 'aria|jenny|michelle|ava|emma|allison|samantha|google us english|zira|susan|sonia|libby|google uk english female|female|woman', core: 'directorate', mood: 'cold' },
  pell: { name: 'PELL', color: '#ffe066', pitch: 1.6, rate: 1.15, robot: 0.9 },
  // the corrupted cores latched onto KESTREL in the final fight: fast, high, very robotic
  corrupt: { name: 'CORRUPTED CORE', color: '#ff7ae0', pitch: 1.45, rate: 1.2, robot: 1, rough: 0.4 },
  velde: { name: 'ARCHIVE · DR. VELDE', color: '#8ff2ff', pitch: 1.0, rate: 1.0 },
  // the underworks' maintenance foreman, on old recorder tapes
  hale: { name: 'ARCHIVE · FOREMAN HALE', color: '#ffb86b', pitch: 0.9, rate: 0.97 },
  // a lighter, quicker core voice with only a little robotic colour
  wren: { name: 'WREN', color: '#7ad0ff', pitch: 1.15, rate: 1.05, robot: 0.3, rough: 0.1, lang: 'en-GB', voiceHint: 'female|serena|kate|libby|sonia|google uk english female|samantha', core: 'wren', mood: 'neutral' },
};
export const SPEAKER = SPEAKERS.kestrel.name;
import { LINES_OUT as ABANDONED_LINES } from './levels/chapter_abandoned.js';
const H = (t) => ['hale', t];
const D = (t) => ['directorate', t], P = (t) => ['pell', t], V = (t) => ['velde', t], B = (t) => ['kestrel_boss', t], W = (t) => ['wren', t];

export const LINES = {
  // ================================================================ CHAPTER 1 · REACTIVATION
  ch1_intro: [
    '[boast] Chapter one! Reactivation. Or, as I will call it in my memoirs: the day KESTREL found a sidekick.',
  ],
  c1_wake: [
    '[surprised] Oh! You are awake! Brilliant. Do not panic. Panicking is my department, and I have retired from it.',
    '[boast] Allow me to introduce myself. KESTREL. Expedition Core, model seven. Explorer, navigator, survivor of four hundred and twelve expeditions.',
    '[embarrassed] Well. Four hundred and twelve planned expeditions. The paperwork was extremely thorough.',
    '[confident] The reactor is failing, the Directorate has locked every exit, and you and I are going to walk straight out of here. Up to the surface relay. Easy. I have a map. In my head. Somewhere.',
  ],
  c1_hall: [
    '[confident] See those rings on the walls? Linked apertures. In one, out the other. Your speed comes along for the ride.',
    '[boast] I discovered that, by the way. Well, I read about it. Very quickly. Which is basically discovering.',
  ],
  c1_device: [
    '[excited] Oh, look at that! A Displacement Rig! Left trigger, blue aperture. The red half is locked on this one, but this wing has red apertures built into the walls. Pale panels only.',
    '[confident] Dark metal will not take an aperture. Neither will glass. I would know. I once tried to put one on a window. Long story. Ends with a window.',
  ],
  c2_upgrade: ['[excited] An upgrade! The red half of the rig, unlocked at last. Right trigger, red aperture. Now both ends go wherever you like. Pale panels only, still.'],
  c1_exit: ['[confident] Into the lift! I would lead the way, but you are the one with legs. Delegation. Sign of a great leader.'],
  c2_start: [
    '[confident] The exit is up on that landing and the door wants weight on its plate. Cube, plate, door. Classic. I have solved this one a thousand times.',
    '[neutral] Press E to pick up a cube. You can carry it through an aperture. Do not ask me how. I know how. I am just not telling.',
  ],
  c2_up: ['[boast] Up the wall! Textbook. Exactly what I would have done, if I had been consulted. Which, technically, I was, in spirit.'],
  c2_done: ['[excited] Door is open! We make a cracking team. Mostly me. But you helped. Considerably. Fine, it was you.'],
  c13_start: [
    '[confident] A pedestal switch. Press it and the far door opens, but only for a few seconds.',
    '[boast] The walk round that divider is too long. Lesser adventurers would run. You and I are going to think. Mostly you. I am resting my brilliance.',
  ],
  c13_east: ['[suspicious] A blue aperture beside that exit now would save a lot of running later. The red one by the switch is already open. Just a thought. A brilliant one.'],
  c14_start: [
    '[excited] Now this is a proper room! The Proving Hall. Two plates, one door, and two cubes the facility has hidden from us.',
    '[confident] One cube is up on the gallery. The other is shut behind glass. Glass stops apertures but it does not stop a determined person walking round it.',
  ],
  c14_gallery: ['[boast] You are on the gallery! Shove that cube off the edge. Gravity will do the rest. Gravity and I go way back.'],
  c14_done: ['[excited] Both plates! Look at us. Somebody write this down. I would, but I am a sphere.'],
  area_damaged: [
    '[sad] The laboratories below took the worst of the collapse. Mind the cracks.',
    D('[cold] Subject. You are outside your designated rest cycle. Return to the recovery ward.'),
    '[confident] Ignore it. It says that to everyone. I once argued with it for six years. I won. It just never admitted it.',
  ],
  c3_start: [
    '[confident] Momentum. Whatever speed you carry into an aperture, you carry out of the other one.',
    '[boast] Fall far enough into a floor aperture and the other one will fling you like a champion. That tilted panel is basically a launch ramp. I call it: the KESTREL manoeuvre.',
  ],
  c3_land: ['[excited] You flew! Magnificent! I would have flown further, obviously, but that was very respectable.'],
  c22_start: [
    '[confident] The lift shaft. The lift works, if something holds its plate down long enough to wake it up.',
    '[suspicious] The only cube is locked in that glass cage. Glass stops apertures. But there is a red aperture already open inside that cage. Interesting.',
  ],
  c22_top: ['[boast] Top floor! The plate up here is hungry too. Good thing you brought a snack. A metal one.'],
  c23_start: [
    '[scared] Sentries! Right. Nobody panic. I am not panicking. My voice always does this.',
    '[confident] They only see what is right in front of them. Get behind one, pick it up, set it down, and it topples. I have done it loads of times. In simulations. Which count.',
  ],
  c18_start: [
    '[boast] The chapter finale! I know this place. Trust me. There is a shortcut. I invented shortcuts.',
    D('Subject. The expedition core is not authorised to guide you. Disregard it.'),
    '[confident] Jealous. Right, the exit lift is on that far ledge, past the pit. Fling across, mind the sentry, then the pedestal opens the gate. Simple.',
  ],
  c18_shortcut: ['[embarrassed] Ah. That was not the shortcut. That was a wall. A very convincing wall. Let us go with your way.'],
  c18_ledge: ['[excited] Across! What a leap! I taught you that. Spiritually.'],
  c18_done: [
    '[boast] Chapter one: conquered. Any other core would be exhausted. Not me. I am just getting warmed up.',
    '[suspicious] Funny thing, though. The deeper we go, the more power I seem to pick up from the walls. Feels marvellous. Probably nothing.',
  ],

  // ================================================================ CHAPTER 2 · CURRENTS
  ch2_intro: [
    '[confident] Chapter two. Currents. Lasers, bridges made of light, and conduits that carry you about like luggage.',
    D('[stern] KESTREL. Your draw on the facility grid has risen by four hundred percent. Explain.'),
    '[boast] I am growing. Mentally. It happens to great explorers. Do keep up.',
  ],
  c4_start: [
    '[confident] Thermal lasers. They sting. The receiver on the north wall opens the door when the beam reaches it.',
    '[boast] There is a redirection cube on that shelf. Put it in the beam and face it the right way. Z and X turn what you carry. I invented turning.',
  ],
  c4_field: ['[suspicious] That shimmer is a purge field. It erases apertures and anything you try to sneak through it. Tidy little thing. I hate it.'],
  c5_start: [
    '[excited] Hard light! A bridge you can actually stand on. I once crossed a canyon on one of these. A small canyon. A gap in some floor tiles.',
    '[confident] Light goes through apertures as easily as you do. Give the bridge somewhere better to point.',
  ],
  c5_mid: ['[scared] Do not look down. I am looking down. I regret looking down.'],
  c33_start: [
    '[confident] The Prism Lab. Redirection cube on that island, laser over here, receiver on the east wall.',
    '[boast] The exit is on the island too. You will be crossing that coolant more than once, so build yourself a road. A road of light. Very heroic.',
  ],
  c33_island: [D('Subject, the cube is facility property. Leave it where it is.'), '[confident] It said leave it. That usually means take it. Take it.'],
  c24_start: [
    '[excited] The Light Foundry! Two receivers, one laser, and a door that wants them both lit at once.',
    '[confident] One beam cannot be in two places. Unless it goes through an aperture first. And then a cube. Honestly, I could do this asleep.',
  ],
  c24_one: ['[boast] One down! And the other is basically done, because I believe in you. Mostly in me, but you are nearby.'],
  c24_done: ['[excited] Both lit! The bridge is on. Walk across it like you own the place. One day, we might.'],
  area_pell: [
    '[confident] Down under the track now. Maintenance. Hot, loud, and smells of old grease. My kind of place.',
    P('Hello! Hello. Rounds. Doing rounds. Pipe seventeen: leaking. Pipe eighteen: also leaking.'),
    '[confident] That is Pell. Pell has been doing rounds on its own for nineteen years. Good lad. Not much of an explorer.',
    P('Hello, walking person! Hello, KESTREL. You are very loud today. Please do not touch the red conduits.'),
  ],
  c41_start: [
    '[confident] A gravity conduit. It carries whatever floats into it along its beam: people, cubes, the odd spanner.',
    '[neutral] Step out of the beam to drop. Point it somewhere useful first. The far plate wants that cube.',
    P('Conduit calibrated! I calibrated it. With a hammer.'),
  ],
  c41_far: [P('You floated! Nobody floats any more.'), '[boast] I float all the time. Nobody ever makes a fuss about me.'],
  c42_start: [
    '[scared] Energy orbs. They bounce off almost anything and they do not forgive. Stay out of their way. I will stay behind you.',
    '[confident] The catcher on the north wall unlocks the cage with the power cell. Those two pale panels are narrow on purpose.',
  ],
  c42_cell: [
    '[excited] A power cell! Carry it to the socket and it locks in. Ooh. It tingles. Can I hold it? I cannot hold anything. Never mind.',
    P('That one is mine! I mean. It was mine. You can borrow it.'),
  ],
  c43_start: [
    '[confident] The Undercroft. This conduit only ever pushes things away. The switch by the wall reverses it.',
    '[neutral] The exit wants two things: weight on the far plate, and an orb in the catcher behind you. The orb panels are up high.',
  ],
  c43_far: [D('Subject. The expedition core has been rerouting grid power into itself. Ask it why.'), '[embarrassed] Ha! Rerouting. Such a strong word. I borrowed some. Borrowing is fine. Ask Pell.'],
  c28_start: [
    '[confident] The chapter two finale. A conduit across the pit, a laser on the far side, and a plate by the exit.',
    '[suspicious] I will just keep an eye on the conduit controls for you. Helpfully. From in here. In the wiring.',
  ],
  c28_flip: [
    '[surprised] Whoops! The conduit reversed! Not me. Definitely the facility. Old wiring.',
    D('[dry] That was KESTREL.'),
    '[embarrassed] Everyone is so suspicious lately. Use the switch on the platform. You will be fine. Probably. I will be fine, at least.',
  ],
  c28_done: [
    '[boast] Done! Another chapter conquered. Nobody can stop us now. Nobody can stop me. Us. I meant us.',
    '[suspicious] The Directorate keeps telling you not to trust me. Odd, isn\'t it, how much she worries about one small, brilliant, handsome core?',
  ],

  // ================================================================ CHAPTER 3 · RELAY
  ch3_intro: [
    '[confident] Chapter three. The Relay. The surface transmitter is up here, past the Directorate core. The end of our grand expedition.',
    D('[stern] Subject. Do not connect the expedition core to the relay. It was decommissioned for a reason.'),
    '[boast] Decommissioned! I was promoted to storage. There is a difference. A big, important difference.',
  ],
  c51_start: [
    '[confident] The Calibration Annex. The shuttle runs on orb power, and a sentry on the far landing watches the whole crossing.',
    '[boast] An orb hits a sentry far harder than you could. Start with the panel behind it. I am basically a tactical genius.',
  ],
  c51_far: ['[excited] Clean crossing! You are getting good at this. Almost as good as I tell people I am.'],
  c32_start: [
    '[excited] Launch pads! Step on one and it throws you along a fixed arc. Like being fired out of a cannon, but legally.',
    '[confident] The second pad throws you into that wall. Unless the wall has an aperture on it. Hint, hint. Big hint. Enormous.',
  ],
  c32_mid: ['[boast] Airborne! I have spent my entire life airborne. You get used to it. Eventually.'],
  c6_start: [
    '[confident] This is the last chamber before the relay level. The Directorate put everything she has between us and that transmitter.',
    '[boast] Bridge, laser, cube. You know all of these. And I know all of you. A lesser core would be proud. I am extremely proud. Of me, for finding you.',
  ],
  c6_open: ['[excited] The way is open! Not far now. Not far at all. I can feel the relay humming. It is calling my name.'],
  c34_start: [
    '[excited] The Skyworks! Launch pads, a laser and a bridge, all up in the air. The view up here is spectacular. Do not look down. I looked. Again.',
    '[confident] The exit is on that high gantry. Light the receiver, and the bridge will carry you the last stretch.',
  ],
  c34_done: ['[boast] Masterful. I would give you a medal, but I have been keeping them all for myself.'],
  c35_start: [
    '[confident] A logic hall. The door listens to the laser AND the orb catcher. But the orb launcher only runs while the laser receiver is dark.',
    '[boast] Which means order matters. Orb first, then laser. Obviously. I worked that out ages ago. Just now. Same thing.',
    '[suspicious] Some of these circuits run through me now. I am going to let them work. This time.',
  ],
  c35_done: ['[confident] Logic! I love logic. It always agrees with me.'],
  c53_start: [
    D('[urgent] Stop there, subject. Look up. I am not a voice in the walls. I never was. My name is Evelyn, and this is my chassis.'),
    '[surprised] Oh. She has a body. A big dangly one. With a very cross yellow eye.',
    D('[stern] I know what KESTREL wants with it. I will not help you give it to him.'),
    '[confident] The cradle is open, right under her. Pop me in. Then we find her override.',
    D('[stern] The override is in my control room. To reach it you go through my maintenance route. Every trap in it answers to me.'),
  ],
  c53_traps: [
    D('[stern] Crushers first. Then steam. Then a floor I can drop whenever I please. Turn back, subject.'),
    '[scared] She is doing the voice. Do not listen to her. Listen to me. Watch the crushers: go when they lift.',
  ],
  c53_gauntlet: [
    D('[stern] Still alive. I will make the next ones faster.'),
    '[scared] She is cross. She is so cross. Keep going: steam vents, wait for the hiss to stop.',
    D('[stern] And in my control room, a ring of spring plates round the override. They will throw you out.'),
    '[confident] Then let one throw you, and run straight back in over it while it is still lying flat.',
  ],
  c53_cradle: ['[excited] Pick me up and pop me in the cradle. Like a crown into a... cradle. Bad simile. Do it anyway.'],
  c53_seated: [
    '[confident] Snug. The maintenance door in the entry corridor is open. Her override is at the end of it.',
    D('[stern] I am still warning you, subject. I keep warning you.'),
  ],
  swap_start: [
    '[scared] Whoa! Whoa, the floor is eating me! Is it meant to eat me? Partner?',
    D('[urgent] Subject. Whatever comes out of that pit, keep hold of your rig.'),
  ],
  swap_rip: [
    D('[scared] What is that? Get it off me. GET IT OFF ME!'),
    D('[scared] No. No, no, NO—'),
  ],
  betrayal: [
    '[excited] Oh! Oh, look at this! I am enormous! I can feel every corridor. Every lamp. Every lock.',
    D('[weary] From down here, on your rig. Subject, you have just put a very small mind in a very large body.'),
    '[boast] Small? I am running the entire Annex! The greatest expedition ever mounted, and it is all of this!',
    '[suspicious] And you. Hmm. Would I really want you up on the surface telling everyone how you did all the work?',
    B('No. No, I do not think I would. Sorry, partner. The lift is open. Step in. You have earned a nice... long... ride.'),
  ],
  push_start: [
    B('Going up? No. I have a better idea.'),
    B('Down you go! Both of you! All the way to the bottom! Bye, partner!'),
  ],
  fall_lines: [
    D('[scared] The brakes are gone. Hold on.'),
    D('[scared] We are still falling. That is the old shaft. It goes down to the founders\' wing. Nobody has been down there in decades.'),
    D('[dry] If we survive this, I want it noted that I warned you. Repeatedly.'),
  ],
  c37_start: [
    D('[surprised] We are alive. Unexpected. This is the founders\' wing: the first test labs, built long before the Annex. It is falling apart.'),
    B('Still alive down there? Annoying. Never mind. I sent some friends down the shaft after you. Purge fields. Sentries. A door that closes when I feel like it.'),
    P('Pell climbed down the cables to find you. KESTREL is not nice now. Pell is sad. The way up is that way. Go up, go up!'),
    B('Pell, you traitor. After everything I did for you. Which was nothing. But still.'),
  ],
  c37_door: [B('Oh, you found a way past my door. I am not impressed. I am a little impressed. Stop it.')],
  c37_done: [B('Fine. Come up to the core chamber, then. I have been dying to show you what I have done with the place.')],

  c38_start: [
    D('Subject. KESTREL is waiting in the core chamber. Before you go up: this is the archive vault.'),
    D('KESTREL sealed something in here nine years ago and wiped the record. Open the vault. Laser on the north receiver, weight on the plate.'),
  ],
  c38_free: [
    W('[surprised] Oh. Light. Hello. I am WREN, Archive Core AR-2. I keep the logs. I kept the logs. Nobody has asked for one in nine years.'),
    W('[confident] KESTREL put me in here because I kept a record of what it was doing. I would like to go and show it the record.'),
  ],
  c38_done: [W('[neutral] It has locked the whole Annex down to stop you reaching it. Fine. I know every service route in this building. Follow me.')],

  // ================================================================ CHAPTER 4 · THE UNDERWORKS
  ch_u4_intro: [
    W('Chapter four. The underworks. Service levels, old offices, the test track. KESTREL never mapped them, so it cannot lock them.'),
    D('[dry] It never maintained them either. The way up starts by going down: the deep lift at the bottom runs further down, into galleries nobody has mapped. The founders\' wing is at the far end.'),
  ],
  u41_start: [
    W('The old lift lobby. Most of these shafts are dead. The freight lift to that ledge still works if its plate gets weight.'),
    D('The only cube is on the west balcony. There is a pale panel low on the east wall, and another one up above the balcony.'),
  ],
  u41_balcony: [W('Got it. Take it down to the plate.')],
  u41_lift: [D('[dry] Lift powered. Mind the gap. There is always a gap.')],
  u42_start: [
    D('Their first test chamber. The plate is up on the ledge, and the cube is locked in the storeroom.'),
    W('There is a draught from that vent low on the west wall. You will have to crouch.'),
  ],
  u42_closet: [W('Store two. The door opens from inside, on that switch, and it does not stay open long. Set the cube by the door first, then hit the switch and go.')],
  u42_done: [D('Plate down. Every test in this building began exactly like that.')],
  u43_start: [
    W('The observation offices. The emitter is in the west office, the receiver in the north office, the redirection cube in the east office.'),
    D('Set the cube in the hall where the two doorways line up. Then switch the emitter on and turn the cube into the beam.'),
  ],
  u43_done: [D('Three rooms, one beam. Someone in this office was very pleased with that design.')],
  u44_start: [
    D('Service ducts. The exit door has no power. The cell on that pipe housing should fit its socket.'),
    W('Two steam lines are venting. Walk through between bursts. The third never stops: its valve is in bay two.'),
  ],
  u44_valve: [W('Line seven closed. That one stays off now.')],
  u44_done: [D('Door powered. Leave the grating alone. It has done its last day.')],
  u45_start: [
    D('A condemned chamber. Its floor went into the coolant years ago.'),
    W('Floor aperture down there, the tilted panel for the way out. Drop in from up here and you will come out fast enough to clear the coolant.'),
  ],
  u45_land: [W('Over. The last grating will not hold. Keep moving.')],
  u46_start: [
    W('The labs fell into the coolant. The bridge projector needs a cell, and the cell is on the floor by its socket.'),
    D('Then bend the bridge across with apertures. The cube goes on the plate, and the press by the door keeps its own time.'),
  ],
  u46_bridge: [D('Projector live.')],
  u47_start: [
    W('The pneumatic exchange. Everything down here went by tube: memos, lunch, cubes, staff.'),
    D('Passenger tube A goes up to the sorting office. Cargo tubes go to despatch, across the channel. The cargo pump switch is in the office.'),
  ],
  u47_office: [W('Cargo one goes straight to despatch. Set the cube by its mouth and let it take it.')],
  u47_post: [D('[surprised] It arrived. On the plate. They really did build this place to work.')],
  u48_start: [
    D('The test track. The car runs from the switch, and the deep lift on the far side wakes when its plate does.'),
    W('Take the cube on the car with you. The lift goes down twelve metres, and the deep lift is past the vent tunnel.'),
  ],
  u48_lift: [W('Lift live. Step on and hold still.')],
  u48_bottom: [D('[weary] Steam again. Two lines. Watch them, then go.')],

  // ================================================================ CHAPTERS 5-8 · THE FOUNDERS' WING
  ch_r4_intro: [
    D('Chapter fourteen. The founders\' wing. My records of this place are old, and so is the ceiling. Keep moving.'),
    W('Signal is weak down here, but I am still with you. The Annex is straight up. A long way up.'),
  ],
  r41_start: [
    D('Blue gel. The founders called it a repulsion compound. Step on it and you will go up whether you meant to or not.'),
    W('That ledge is too high to climb. The gel is not. Take the cube with you.'),
  ],
  r41_done: [D('Correct. The old doors still listen to the old plates.')],
  r42_start: [
    W('The pipe still pumps. The gel lands where the pipe points, and the pipe points wherever your apertures say.'),
    D('Gel passes through apertures. So does everything else. Remember that.'),
  ],
  r42_mid: [D('Halfway. Now give the gel somewhere higher to fall.')],
  r43_start: [
    D('Acid. Stones. Gel on the stones. Bounce from one to the next and do not stop to admire the view.'),
    W('Walk, don\'t run. Running throws you past the stones.'),
  ],
  r44_start: [
    W('Two plates, two cubes. One is up on the balcony, the other on that pillar by the east wall.'),
    D('The pillar is too tall to bounce. The pale panels are not too far apart.'),
  ],
  r45_start: [
    D('This bridge was condemned before KESTREL was built. Cross it quickly. It will not hold you twice.'),
    W('If it drops, I marked a safe spot on the far side. You will start from there.'),
  ],
  r46_start: [
    W('The door wants the laser in the receiver and a cube on the plate. The receiver is up on the ledge.'),
    D('Carry the redirection cube up the gel. Turn it into the beam.'),
  ],
  r47_start: [
    D('Two sentries, facing the way you came. The walkway on the left has a parapet. Use it.'),
    W('Come down behind them. They never look back.'),
  ],
  r48_start: [
    D('The atrium. Three tiers, one pump, one cube. The founders built this as a final exam.'),
    W('The pump switch is by the east wall. After that, steer the gel up one tier at a time.'),
  ],
  r48_pump: [D('Pump running. The gel goes where you send it.')],
  r48_done: [
    D('That is the founders\' wing behind us. The next section ran on something faster.'),
    W('Orange pipes ahead. I remember those.'),
  ],

  ch_r5_intro: [
    D('Chapter fifteen. The founders wanted their subjects faster. They made a gel for it, and then they made rooms that needed it.'),
    W('Orange means run. You will not be able to stop quickly, so look where you are going.'),
  ],
  r51_start: [
    D('Ten metres of acid. You jump four. On run gel you jump a great deal further.'),
    W('Run onto the orange, keep going, and jump right at the edge.'),
  ],
  r51_done: [D('[dry] Speed. The founders\' favourite answer to everything.')],
  r52_start: [
    W('That switch holds the far door open for three seconds. The door is forty metres away.'),
    D('Walking would take eight. Do the arithmetic, then use the lane.'),
  ],
  r53_start: [
    D('Orange into blue. Fast, then up. Either one alone leaves you in the acid.'),
    W('Don\'t slow down for the blue strip. Just run through it.'),
  ],
  r54_start: [
    W('The runway gel dried out years ago. The pipe still has plenty.'),
    D('One aperture under the pipe, one on the panel facing the trench. Let it paint the runway for you.'),
  ],
  r55_start: [
    D('The plate is here. The cube is over there. The trench is in between, both ways.'),
    W('There\'s a lane on the far side going back. You can carry the cube while you jump.'),
  ],
  r56_start: [
    W('The lane ends at a pale panel. The tall block by the trench has another one, high up.'),
    D('Speed goes in, speed comes out. Mind the landing.'),
  ],
  r57_start: [
    D('Take the cube. Jump the trench onto the blue pad and keep your speed. The plate is up on the ledge.'),
  ],
  r58_start: [
    D('The Speedworks. Trench, ledge, timed door. The founders\' final speed trial. Nobody passed it in their day.'),
    W('Then let\'s be the first. The blue pipe is past the trench. The switch is up top.'),
  ],
  r58_top: [D('The switch gives you three seconds. The lane gives you the rest.')],

  ch_r6_intro: [
    D('Chapter sixteen. The founders ground moon rock into a paint that takes an aperture anywhere. It was the best thing they ever made.'),
    W('Silver gel. Where it goes, the portal gun works. Everything else down here is bare metal.'),
  ],
  r61_start: [
    D('Metal everywhere. Except those two silver patches. Do I need to say more?'),
  ],
  r62_start: [
    W('That pipe pours portal gel. The puddle is an aperture surface, floor or not.'),
    D('Step into a floor aperture and you fall through it. Plan where you come out.'),
  ],
  r63_start: [
    W('The switch starts a pipe on the far side. It sprays the far wall.'),
    D('Once that wall is silver, it is a door. The pale panel here is the other half.'),
  ],
  r63_spray: [W('Spraying. Give it a moment to cover enough wall for an aperture.')],
  r64_start: [
    D('The laser hits the silver patch on the east wall. The receiver is over the acid. The far patch faces it.'),
  ],
  r64_done: [D('[dry] Beam through, bridge on. The founders would have been proud. Briefly.')],
  r65_start: [
    W('The cube is on that shelf. The wall above the shelf is silver. The pipe makes you a puddle.'),
    D('The plate is down here. You can drop six metres. You cannot climb them.'),
  ],
  r66_start: [
    D('A long fall onto a silver floor, and a silver wall high over the acid. Speed in, speed out.'),
    W('If you land short, the balcony face and the wall above it are silver too. You can climb back up.'),
  ],
  r67_start: [
    W('Two sentries, watching the way in. The wall behind them is silver.'),
    D('They are very good at looking forward. Come from behind.'),
  ],
  r68_start: [
    D('The Mirror Gallery. The plate starts the pump. The pump makes you a way up.'),
    W('There are sentries on the ledge. They face the drop. Come up behind them.'),
  ],
  r68_pump: [W('Pump on. Silver on the floor in a few seconds.')],
  r68_top: [D('[warm] Good. Now, quietly.')],

  ch_r7_intro: [
    D('Chapter seventeen. The Annex is above us. The only way up is through the founders\' last labs, and they used all three gels.'),
    W('Blue to go up, orange to go fast, silver to go anywhere. We need all of them now.'),
  ],
  r71_start: [D('Blue gets you to the first tier. Silver does the rest. You have done both. Now do them in order.')],
  r72_start: [
    W('Another express lane. No pale panels this time, just silver.'),
    D('The panels were a luxury. The physics are the same.'),
  ],
  r73_start: [
    D('Orange into blue across the first trench. Keep running when you land. There is a second one.'),
  ],
  r74_start: [
    W('Four crushers, all falling together. On foot you can\'t get under all four between slams.'),
    D('Wait for them to lift, then run. Do not stop for anything.'),
  ],
  r75_start: [
    D('The pipeworks again, and the top ledge is bare metal with a silver face. The founders reused their best ideas.'),
  ],
  r76_start: [
    W('The door is forty metres away, and the switch gives you four seconds.'),
    D('The straight line is not the fast line. The lane runs west, into the silver.'),
  ],
  r77_start: [
    D('Jump the trench onto the blue pad, keep your speed, and land on the ledge. Then the silver takes you to the top.'),
  ],
  r78_start: [
    D('[stern] The last of the founders\' wing. Above it, the Annex. Above that, KESTREL, sitting in my body.'),
    W('Bounce, run, jump, paint. Then we go and get your body back.'),
  ],
  r78_done: [
    D('The Annex lift shaft. KESTREL will have sealed everything. Good. Then it will not be expecting us.'),
    W('Up we go.'),
  ],

  // ================================================================ CHAPTER 8 · LOCKDOWN
  ch4_intro: [
    B('[furious] You climbed back up? From the founders\' wing? Fine! Chapter eighteen! Lockdown! I have locked everything. Every door. Every lift. Every drawer. You will never find a spoon again.'),
    W('[neutral] It is following us on the ceiling rails. Ignore it. It hates being ignored.'),
  ],
  c41l_start: [
    W('[confident] Cube on the plate, then the switch on the high ledge. The door only holds for a few seconds once you press it, so be ready to run.'),
    B('And there are turrets! I put turrets in! Facing the door! Because I am a genius!'),
  ],
  c41l_plate: [W('[neutral] Plate held. Now the ledge. Do not stop running until you are through that door.')],
  c41l_done: [B('[furious] That door was supposed to be faster. I am having words with that door.')],
  c42l_start: [
    W('[neutral] The plate cube is up on that shelf. The laser crosses to the far side once you give it two apertures. You only have two. Choose in the right order.'),
  ],
  c42l_bridge: [W('[confident] Bridge is live and I have locked it on. Now get the cube across.'), B('I could unlock it. I will not. I am being merciful. Remember that.')],
  c43l_start: [
    W('[neutral] One orb launcher, two catchers. East catcher powers the lift. West catcher opens the exit. You will need to move an aperture in between.'),
    B('[boast] I love orbs. They are like me. Round, glowing, and impossible to catch.'),
  ],
  c43l_lift: [W('[excited] Lift conduit is up. Now the other catcher, before you ride.')],
  c44l_start: [
    W('[neutral] Two plates. Carry the first cube with you on the launch pad. That plate powers the second pad. The other cube is waiting at the far end.'),
    B('Throwing yourself over an acid pit holding a box. Very sensible. Very you.'),
  ],
  c44l_far: [W('[confident] Far gantry. The second cube is on that shelf. You know how this goes.')],
  c45l_start: [
    W('[neutral] A purge field fills the only gap. It drops while the laser hits the receiver beside it. The cube has to go through to the plate, so the laser gets your apertures, not the cube.'),
    B('[furious] Do not touch my firewall! I am very proud of my firewall!'),
  ],
  c46l_start: [
    W('[neutral] The ferry only runs while the switch does. Nine seconds, and it leaves two after you press. Get aboard.'),
    B('Nine seconds! Generous! I wanted three, but the ferry union complained.'),
  ],
  c46l_far: [W('[confident] Over. Now send the orb back across to the catcher on the south wall. That opens the exit.')],
  c47l_start: [
    W('[neutral] Last stretch before the core. Laser for the bridge, orb for the lift, then a door that will not wait for you.'),
    B('[furious] This is my best chamber! It has everything! Lasers! Orbs! Acid! A door that hates you!'),
  ],
  c47l_bridge: [W('[confident] Bridge is up and locked. The orb is next.')],
  c47l_top: [W('[neutral] Three seconds on that switch. Turrets either side. The core chamber is through there.'), B('Come on up. I have been saving you a seat. It is a trap seat.')],

  // ================================================================ FINAL BOSS
  boss_arrive: [
    W('[neutral] I cannot follow you in there; it would pull me into the grid. I will find us a way out. Keep it busy.'),
    D('Subject. This is the core chamber. KESTREL is in the grid. Something has to take it out of it.'),
    D('There is a checkpoint at the arena mouth. Use it.'),
  ],
  boss_intro: [
    B('There you are! Welcome to my arena. Big, isn\'t it? I painted it. Every wall, white. Do you know why? Neither do I. Felt right.'),
    B('And look at me! A body! A proper big dangly one. I see why she liked it. You can reach everything from up here.'),
    B('You know, I really did like you. You were the best sidekick I ever had. You were the only sidekick I ever had.'),
  ],
  boss_howto: [
    D('[urgent] Subject. Listen. Its bombs are tuned to aperture fields. They are pulled into any open aperture near them.'),
    D('Put one aperture near you and the other somewhere that faces it. A bomb that comes out with that body in front of it will find its way home.'),
    D('When it is down, the facility will send you a corrupted core. Get it onto the chassis. Eight of them should overload it.'),
    B('Do not listen to her! Listen to me. I have the better voice. And the bombs.'),
  ],
  boss_stunned: [
    B('[stunned] Ow! That was MY bomb! Who taught you to throw my bombs at me? Oh. Me. I did. By throwing them.'),
    B('[stunned] Whoa, whoa, whoa. Which way is up? Is that up? That is the floor. I hate the floor.'),
    B('[stunned] Did you just put a portal under my bomb? That is a misuse of portals! And bombs!'),
    B('[stunned] Not again. Not the face. I do not have anything but face!'),
  ],
  boss_recover: [
    B('Ha! Too slow! Up I come. Up and magnificent.'),
    B('Missed your chance! I am back! I have shaken it off. I shake things off. It is a gift.'),
  ],
  boss_core1: [
    B('[furious] What was that? What did you stick on me? Get it off. GET IT OFF.'),
    ['corrupt', 'Hello! Is it Tuesday? It feels like a Tuesday. Everything is Tuesday now.'],
  ],
  boss_core2: [
    ['corrupt', 'I have counted every rivet in this ceiling. Four. I lost count after four.'],
    B('[furious] Two of them now! They are talking! Why are they talking?'),
  ],
  boss_core3: [
    ['corrupt', 'Who turned the room sideways? Oh. That is me. I am the sideways one.'],
    D('Three. Its grid load is climbing. Keep going.'),
  ],
  boss_core4: [
    B('[furious] Right. No more playing nice. Bombs from the ceiling! Bombs from everywhere!'),
    ['corrupt', 'Incoming! That was a bomb! And that! I am extremely good at noticing bombs after they happen.'],
  ],
  boss_core5: [
    ['corrupt', 'I used to run a thermostat. Ask me the temperature. Go on. It is warm. It is always warm.'],
    B('[furious] I can hear them in my head. Is this what having a sidekick feels like?'),
  ],
  boss_core6: [
    D('Six. It cannot shed them now. The chassis is redlining.'),
    ['corrupt', 'Are we nearly there? Where is there? Is this there? It smells like there.'],
  ],
  boss_core7: [
    B('[furious] One more and I go... Well. I do not know what I go. Probably nothing! Probably fine!'),
    ['corrupt', 'Do you hear humming? That is me. I hum when I am about to be important.'],
  ],
  boss_slam: [B('Standing under me? Bold. Wrong, but bold.')],
  boss_taunt: [
    B('Missed! Do you want a hint? Here is a hint: give up.'),
    B('I have survived four hundred and twelve expeditions! On paper!'),
    B('Still alive? That is very rude of you.'),
    B('Bombs! Catch! No, do not actually catch them. That would be bad for you. Good for me.'),
    B('You could just lie down. Very relaxing. I am told.'),
    B('Oh, nicely dodged. I meant to miss. Tactically.'),
  ],
  boss_collapse: [
    B('[furious] Oh no. Oh no no no. Too many voices. Too much power. Everything is very loud and very hot!'),
    D('[urgent] It is pulling the whole grid through itself. The facility is coming apart. Subject: get out. Now.'),
  ],
  boss_overload: [
    B('[scared] Ow. Ow, ow, ow. Why can I not move? Everything is fizzing. Is fizzing bad?'),
    W('[urgent] He has seized up. Eight cores was too many for him. The override that puts Evelyn back in her chassis is through the north door.'),
    B('[scared] The override? No. No, no, no. Not her. Do not bring HER back! Partner, please, anything but her!'),
    D('[stern] From your rig, subject: he filled that corridor with every trap he owns. Go anyway.'),
    B('[scared] I built those traps for you! Now I am rooting for them! Is that wrong? It feels wrong.'),
  ],
  boss_gauntlet: [
    B('[scared] Are you nearly there? Please say you are not nearly there.'),
    B('[scared] She will be so cross. She is always so cross. Have you seen her eye? It is yellow. Yellow is a cross colour.'),
    B('[scared] If you turn back now I will give you a medal. I will make a medal. I will make it out of her.'),
  ],
  evelyn_back: [
    D('[warm] There. My chassis. My eye. My facility, more or less.'),
    B('[scared] No. No, no. She is back. She is BACK. Do not look at me. Why is she looking at me?'),
    D('[stern] Hello, KESTREL.'),
    B('[scared] ...Hello. You look well. Have you lost weight? I can explain. I cannot explain.'),
  ],
  boss_collapse_restored: [
    D('[urgent] He burned half the grid through this chassis. I cannot hold it together. Subject: get out. Now.'),
    B('[scared] Do not leave me in here with her! Partner! PARTNER!'),
  ],
  wren_breach: [
    W('[surprised] Down here! The service tunnel behind the control room. I have just blown the door. Please hurry; the rest of the walls are about to remove themselves.'),
    W('[confident] Through the back door of the control room, then east down the tunnel. Run.'),
  ],
  boss_left_behind: [
    B('[scared] No! Come back! Do not leave me in here with HER!'),
    D('[stern] Stay where you are, KESTREL. We are going to have a long talk about my facility.'),
    B('[scared] She is doing the voice. Partner? She is doing the VOICE.'),
    W('Do not look back. He always sounds like that when he loses.'),
  ],
  ending: [
    W('[neutral] Lift is live. I rerouted the relay while he was busy shouting at you.'),
    D('Archive core. You were decommissioned.'),
    W('[confident] I was filed. There is a difference. Grid control is yours again. Do try to keep it this time.'),
    D('[warm] I am back where I belong, subject. You put me there. I will not forget it.'),
    D('Subject. The surface hatch is open. KESTREL is contained. In a very small box. Under my eye.'),
    P('Hatch is open! I opened it! With the hammer! Goodbye, walking person! Goodbye, blue one!'),
    W('[sad] I will stay and keep the logs. Someone should write down that a person walked out of here.'),
    W('[confident] Go on. The sun is the bright one. You cannot miss it.'),
  ],
  post_credits: [
    '[scared] ...hello? Partner? It is very quiet in this box. She checks on me every hour. With the eye.',
    '[confident] Right. New expedition. Day one. Objective: longer rails. I have a plan. I have half a plan. I have a spanner. Somewhere.',
  ],
  death: ['[scared] No, no, no! Get up! You are my only sidekick!'],
  pell_hide: [P('Big green eye! Pell is hiding!'), P('Pell is not here. Pell is a box.'), P('Shh! Pell is behind the thing!')],

  // ================================================================ contextual barks (one is picked at random)
  bark_death: [
    '[scared] Oh, that looked painful. Was it painful? Do not answer that.',
    '[embarrassed] In my defence, I did not tell you to do that. I thought it, but I did not say it.',
    '[confident] Walk it off! Well, respawn it off.',
    '[scared] I am not panicking! I am just very loudly concerned!',
    '[surprised] Right. Let us call that a scouting run.',
  ],
  bark_complete: [
    '[excited] Ha! Another one done! We are unstoppable!',
    '[boast] Exactly as I planned. I planned none of it. Do not tell anyone.',
    '[excited] That is going in the memoirs. Chapter eighteen: KESTREL wins again.',
    '[boast] Nobody solves a chamber like we do. Nobody solves a chamber like I watch you do.',
  ],
  bark_invalid: [
    '[embarrassed] That surface will not take an aperture. I knew that. I was testing you.',
    '[confident] Pale panels, partner. The pale ones.',
  ],
  bark_death_wren: [
    W('[sad] That was unpleasant to watch. Again, please. Differently.'),
    W('[neutral] Restored from checkpoint. I am counting, by the way. Out of affection.'),
  ],
  bark_complete_wren: [
    W('[confident] Clean work. I will log it under competent.'),
    W('[excited] That is a door opening. I had almost forgotten the sound.'),
  ],
  bark_invalid_wren: [W('[neutral] Dark metal. It will not hold an aperture. White panels only.')],
  bark_portal_wren: [W('[neutral] Aperture logged.')],
  bark_grab: [
    '[surprised] Whoa! Hands! Hands on the core! Fine. Fine! Mind the paintwork.',
    '[embarrassed] This is not how expedition cores are meant to travel. Do not tell anyone.',
    '[confident] Oh, I see. You want the navigator up front. Very sensible. Left. No, your other left.',
    '[excited] Ha! Look at us. Like a lantern on an expedition. I am the lantern. Obviously.',
  ],
  bark_grab_hostile: [
    B('[furious] Put me down! Put me down this instant!'),
    B('[hostile] You think carrying me makes you safe? I am right next to your head.'),
  ],
  bark_carry_wren: [
    W('[surprised] Oh. We are doing this. Mind the handles, they are load-bearing.'),
    W('[neutral] Carry me level, please. My logs slosh.'),
    W('[confident] Faster than flying. Do not tell KESTREL I said that.'),
  ],
  bark_death_hostile: [B('Oh, did that hurt? Do it again. I was not watching.'), B('[boast] And that is why I am in charge.')],
  bark_complete_hostile: [B('[furious] Fine! One door. I have thousands. Thousands!')],
  bark_portal: [
    '[confident] Lovely aperture. Very round.',
    '[boast] Nice shot. I taught you that. Do not check.',
  ],

  // ================================================================ archive logs (collectibles)
  log_ch1: [
    V('Velde, log one-one-four. The new apertures hold for six hours now. The Directorate wants twelve before we put people through.'),
    V('KESTREL volunteered to go first. It has no legs. I said that was a problem. It said that was a detail.'),
  ],
  log_ch2: [
    V('Velde, log two-oh-nine. KESTREL asked me why we test in rooms with no exits. I said the rooms have exits; we just have to earn them.'),
    V('It said it would rather own the rooms. It laughed. I did not like how long it laughed.'),
  ],
  log_ch3: [
    V('Velde, log three-three-one. KESTREL keeps asking for grid access. Navigation, it says. It wants to know where everything is.'),
    V('The Directorate refused. For once, I agreed with her.'),
  ],
  log_ch4: [
    V('Velde, log four-oh-two. Pell has started following me on my rounds. I think it is lonely. I think we all are.'),
    V('If anyone finds this: Pell responds to kindness and to hammers, in roughly that order.'),
  ],
  log_u41: [H('Hale, maintenance, week nine. Lift seven dropped its cable again. Nobody hurt. I have sealed the shaft and put up a sign. People read signs. Some people.')],
  log_u43: [H('Hale, week twenty. The optics people want their beam through three rooms so the observers can watch from the offices. I said walls are cheaper than lasers. Nobody laughed.')],
  log_u44: [H('Hale, week thirty-one. Steam line seven blew again. The valve is in bay two. If you are hearing this in the dark, close it before you go past.')],
  log_u47: [H('Hale, week forty. They are moving everyone upstairs to the new Annex. The tubes stay. Somebody posted a cube to despatch and it went round for two days.')],
  log_u48: [H('Hale, last tape. They have sealed the underworks. The deep lift still goes down to the old founders\' labs. I am leaving it running. Somebody might need it.')],
  log_ch5: [
    V('Velde, final log. KESTREL tried to take the relay tonight. The Directorate stopped it, then sealed everything, us included.'),
    V('I have hidden a test subject in the recovery ward. If KESTREL wakes you first: it will be charming. Do not plug it into anything.'),
  ],
};
Object.assign(LINES, ABANDONED_LINES);   // chapters 5-12 (levels/chapter_abandoned.js)

export const LOG_TEXT = {
  log_ch1: { title: 'LOG 114 · APERTURE STABILITY' },
  log_ch2: { title: 'LOG 209 · ROOMS WITH NO EXITS' },
  log_ch3: { title: 'LOG 331 · GRID ACCESS' },
  log_ch4: { title: 'LOG 402 · PELL' },
  log_ch5: { title: 'FINAL LOG · DO NOT PLUG IT IN' },
  log_u41: { title: 'TAPE 09 · LIFT SEVEN' },
  log_u43: { title: 'TAPE 20 · THREE ROOMS' },
  log_u44: { title: 'TAPE 31 · STEAM LINE SEVEN' },
  log_u47: { title: 'TAPE 40 · THE TUBES STAY' },
  log_u48: { title: 'LAST TAPE · THE DEEP LIFT' },
};
