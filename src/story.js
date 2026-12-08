// Original story and dialogue. No recordings or lines from any other game are used: voices are
// synthesized placeholders (Web Speech API, or tonal blips when unavailable) with subtitles.
//
// Characters
//   LANTERN        - the Annex's lighting and navigation system; warm, tired, quietly brave.
//   THE DIRECTORATE - the oversight intelligence that sealed the facility; polite and immovable.
//   PELL           - a small maintenance robot that still does its rounds; speaks in short bursts.
//   DR. VELDE      - Mara Velde, the Annex's last lead researcher, heard only in archive logs.
//
// A line is either a string (spoken by LANTERN) or [speakerId, text].
export const SPEAKERS = {
  lantern: { name: 'LANTERN', color: '#ffd9a8', pitch: 1.3, rate: 1.12, robot: 0.6 },   // quick, bright, a little anxious
  directorate: { name: 'THE DIRECTORATE', color: '#ff7a6a', pitch: 0.6, rate: 0.9, robot: 0.35 },
  pell: { name: 'PELL', color: '#ffe066', pitch: 1.6, rate: 1.15, robot: 0.9 },
  velde: { name: 'ARCHIVE · DR. VELDE', color: '#8ff2ff', pitch: 1.0, rate: 1.0 },
};
export const SPEAKER = SPEAKERS.lantern.name;
const D = (t) => ['directorate', t], P = (t) => ['pell', t], V = (t) => ['velde', t];

export const LINES = {
  // ---------------------------------------------------------------- chapter interstitials
  ch1_intro: ['Chapter one. The Old Testing Wing. Nobody has walked these halls in nineteen years. Mind the dust.'],
  ch2_intro: [
    'Chapter two. The laboratories below took the worst of the collapse. Half my lamps down here are broken.',
    D('Subject. You are outside your designated rest cycle. Return to the recovery ward.'),
    'Ignore that. It says the same thing to everyone. There is no one else.',
  ],
  ch3_intro: [
    'Chapter three. The Test Track proper. Clean panels, working lasers, and observation booths with nobody in them.',
    D('LANTERN. Your power draw has increased by four hundred percent. Explain.'),
    'I am keeping the lights on. That is my job.',
  ],
  ch4_intro: [
    'Chapter four. We are going under the track, into maintenance and the Undercroft Works. It is hot, loud, and I can barely see.',
    P('Hello! Hello. Rounds. Doing rounds. Pipe seventeen: leaking. Pipe eighteen: also leaking.'),
    'That is Pell. Pell has been doing maintenance rounds alone for nineteen years. Say hello to Pell.',
    P('Hello, walking person! Conduits are fixed. Mostly. Please do not touch the orange ones.'),
  ],
  ch5_intro: [
    'Chapter five. The Experimental Annex, and past it, the relay. This is the part the Directorate cares about most.',
    D('LANTERN, you will cease assisting the subject. This is not a request.'),
    'Everything you say is a request when you cannot reach the breakers. Keep going. Please.',
  ],

  // ---------------------------------------------------------------- 1. Reactivation
  c1_wake: [
    'Oh. Oh good, your vitals are climbing. Please stay calm. You have been asleep for a very long time.',
    'I am LANTERN, the lighting and navigation system of the Halcyon Optics Annex. I keep the lamps on. Lately, I am the only one left doing anything.',
    'The main reactor is failing. When it goes, so do the lights, the air, and me. I need someone to walk to the surface relay and call for help.',
  ],
  c1_hall: [
    'The Directorate sealed every route upward when the Annex closed. Every route except the test track. I happen to manage the test track.',
    'Those rings on the walls are a linked aperture pair. Walk into one and you leave through the other. Your momentum comes with you.',
  ],
  c1_device: [
    'That is a Displacement Rig. Left trigger opens a blue aperture, right trigger opens a red one, on the pale panels only.',
    'Dark metal will not hold an aperture. Neither will glass. I did not design it. I just light it.',
  ],
  c1_exit: ['The lift ahead will take you to the next chamber. I will keep the lights on as long as I can.'],
  c2_start: [
    'Chamber two. The exit sits on that upper landing, and the door wants weight on its plate.',
    'Press E to pick up a cube. You can carry it through an aperture. Please do not ask me how.',
  ],
  c2_up: ['Excellent. The Directorate counted on nobody being able to climb that wall. It never counted on you.'],
  c2_done: ['Door open. I have rerouted a little power to the lift. The reactor groaned. That is probably fine.'],
  c13_start: [
    'A pedestal switch. Press it with E and the exit on the far side opens, but only for a few seconds.',
    'The walk around that divider is longer than the door is patient. Think about where you want to arrive before you press anything.',
  ],
  c13_east: ['An aperture by the exit now would save you a lot of running later. I am just saying.'],

  // ---------------------------------------------------------------- 2. Momentum
  c3_start: [
    'This chamber was built to test momentum. Whatever speed you carry into an aperture, you carry out of the other one.',
    'Fall far enough into one aperture and the other will throw you just as hard. The tilted panel is there for a reason.',
  ],
  c3_land: ['You flew. I logged it. Somewhere in the archive, a long-dead engineer is very pleased.'],
  c22_start: [
    'The lift shaft. The lift still works, if something holds its plate down long enough to wake it.',
    'The only cube is locked in that glass cage. Glass stops apertures, but it does not have a roof.',
  ],
  c22_top: ['Top floor. The plate up here is hungry too. I hope you brought something.'],
  c23_start: [
    'Sentries. The Directorate installed them after the collapse, to keep people out of the deep labs. They see in front of them, and nothing else.',
    'They cannot stand back up on their own. If you get behind one, pick it up and set it down. It will fall over. It will be fine. Probably.',
  ],

  // ---------------------------------------------------------------- 3. Light
  c4_start: [
    'Thermal lasers. They hurt. The receiver on the north wall opens the door when it is lit.',
    'There is a redirection cube on that shelf. Put it in the beam and face it where the light should go. Z and X turn whatever you are carrying.',
  ],
  c4_field: ['That shimmer is a purge field. It erases apertures and anything you try to smuggle through it. The Directorate likes things tidy.'],
  c5_start: [
    'Hard light. A bridge you can stand on, projected straight from an emitter.',
    'Light goes through apertures as easily as you do. Give the bridge somewhere better to point.',
  ],
  c5_mid: ['Do not look down. Well, you can look down. The coolant just will not look back kindly.'],
  c33_start: [
    'The Prism Lab. The redirection cube is out on that island, the laser is here, and the receiver is on the east wall.',
    'The exit is on the island too. You will be crossing that coolant more than once. Build yourself a road.',
  ],
  c33_island: [D('Subject, the cube is facility property. Leave it where it is.'), 'It said leave it. That usually means take it.'],

  // ---------------------------------------------------------------- 4. Undercurrent
  c41_start: [
    'A gravity conduit. It carries whatever floats into it along its beam: people, cubes, the odd lost spanner.',
    'Step out of the beam to drop. And point it somewhere useful first. The far plate wants that cube.',
    P('Conduit calibrated! I calibrated it. With a hammer.'),
  ],
  c41_far: [P('You floated! Nobody floats any more. Everybody used to float.')],
  c42_start: [
    'Energy orbs. They bounce off almost anything and they do not forgive. Keep out of their way.',
    'The catcher on the north wall unlocks the cage with the power cell. Those two pale panels are narrow on purpose.',
  ],
  c42_cell: [
    'A power cell. Carry it to the socket and it locks in. The Directorate used these as keys for every door it did not want opened.',
    P('That one is mine! I mean. It was mine. You can borrow it.'),
  ],
  c43_start: [
    'The Undercroft. The conduit here only ever pushed things out. The switch by the wall reverses it.',
    'The exit wants two things: weight on the far plate, and an orb in the catcher behind you. The orb panels are high up, out of everyone\'s way.',
  ],
  c43_far: [D('LANTERN, the subject is approaching restricted infrastructure.'), 'It is approaching a door. You built a lot of doors.'],

  // ---------------------------------------------------------------- 5. Relay
  c51_start: [
    'The Calibration Annex. The shuttle runs on orb power, and the far landing has a sentry watching the whole crossing.',
    'An orb hits a sentry much harder than you could. Start with the panel behind it.',
  ],
  c51_far: ['Clean crossing. I am starting to think you have done this before. You have not. I checked.'],
  c6_start: [
    'This is the last chamber before the Directorate\'s core. It put everything it had between you and the surface.',
    'Bridge, laser, cube. You know all of these now. I have been watching. I am proud of you, which is a strange thing for a light switch to say.',
  ],
  c6_open: ['The core is beyond that door. Hurry. The lights in Sector Four just went out, and I could not stop them.'],
  c53_start: [
    D('You have reached the Directorate core. You will go no further.'),
    'The relay console is inside that shield. Three pylons feed it: a laser, an orb and a power cell. Light all three.',
    D('LANTERN. I am reallocating your power to life support. Goodbye.'),
    'Not yet, you are not. I have rerouted the pylons through my own circuits. Be quick.',
  ],
  c53_ledge: ['The power cell is on that ledge, and so is a sentry. Come at it from behind.'],
  c53_open: [D('Stop. Stop. The surface is not safe. Nothing up there needs you.'), 'Then we will find out together. The console is right in front of you.'],
  ending: [
    'The relay is answering. I am sending everything: our location, the reactor logs, your name.',
    ['directorate', 'Transmission detected. LANTERN, you have violated containment protocol.'],
    'I have. For the first time in nineteen years, I am telling you no.',
    ['pell', 'Hatch is open! I opened it! With the hammer!'],
    'There. The surface hatch is open. Go on. Somebody should see the sun again.',
    'I will keep the lights on behind you. As long as I can.',
  ],
  death: ['Please be more careful. I only have so many test subjects. I have one, actually.'],

  // ---------------------------------------------------------------- archive logs (collectibles)
  log_ch1: [
    V('Velde, log one-one-four. The new apertures hold for six hours now. The Directorate wants twelve before we put people through.'),
    V('I told it people were not the hard part. It asked me to define hard. I am still thinking about that.'),
  ],
  log_ch2: [
    V('Velde, log two-oh-nine. LANTERN asked me today why we test in rooms with no exits. I said the rooms have exits; we just have to earn them.'),
    V('It said that sounded like something you would tell a lamp. It was right. I owe it an apology.'),
  ],
  log_ch3: [
    V('Velde, log three-three-one. The Directorate has started locking the lower labs at night. It says it is for our safety.'),
    V('I asked for whose safety exactly. It did not answer. It never answers that one.'),
  ],
  log_ch4: [
    V('Velde, log four-oh-two. Pell has started following me on my rounds. I think it is lonely. I think we all are.'),
    V('If anyone finds this: Pell responds to kindness and to hammers, in roughly that order.'),
  ],
  log_ch5: [
    V('Velde, final log. The Directorate has voted to seal the Annex. The vote was one to nothing; it was the only one asked.'),
    V('I have hidden a test subject in the recovery ward and asked LANTERN to wake them when the lights start to fail. LANTERN said it would. I believe it.'),
  ],
};

export const LOG_TEXT = {
  log_ch1: { title: 'LOG 114 · APERTURE STABILITY' },
  log_ch2: { title: 'LOG 209 · ROOMS WITH NO EXITS' },
  log_ch3: { title: 'LOG 331 · NIGHT LOCKS' },
  log_ch4: { title: 'LOG 402 · PELL' },
  log_ch5: { title: 'FINAL LOG · THE VOTE' },
};
