// Original story and dialogue. The facility intelligence LANTERN speaks in synthesized tones
// with subtitles; there are no voice recordings.
export const SPEAKER = 'LANTERN';

export const LINES = {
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
    'That is a Displacement Rig. Left trigger opens a blue aperture, right trigger opens an orange one, on the pale panels only.',
    'Dark metal will not hold an aperture. Neither will glass. I did not design it. I just light it.',
  ],
  c1_exit: ['The lift ahead will take you to the next chamber. I will keep the lights on as long as I can.'],

  c2_start: [
    'Chamber two. The exit sits on that upper landing, and the door wants weight on its plate.',
    'Press E to pick up a cube. You can carry it through an aperture. Please do not ask me how.',
  ],
  c2_up: ['Excellent. The Directorate counted on nobody being able to climb that wall. It never counted on you.'],
  c2_done: ['Door open. I have rerouted a little power to the lift. The reactor groaned. That is probably fine.'],

  c3_start: [
    'This chamber was built to test momentum. Whatever speed you carry into an aperture, you carry out of the other one.',
    'Fall far enough into one aperture and the other will throw you just as hard. The tilted panel is there for a reason.',
  ],
  c3_land: ['You flew. I logged it. Somewhere in the archive, a long-dead engineer is very pleased.'],

  c4_start: [
    'Thermal lasers. They hurt. The receiver on the north wall opens the door when it is lit.',
    'There is a redirection cube on that shelf. Put it in the beam and face it where the light should go.',
  ],
  c4_field: ['That shimmer is a purge field. It erases apertures and anything you try to smuggle through it. The Directorate likes things tidy.'],

  c5_start: [
    'Hard light. A bridge you can stand on, projected straight from an emitter.',
    'Light goes through apertures as easily as you do. Give the bridge somewhere better to point.',
  ],
  c5_mid: ['Do not look down. Well, you can look down. The coolant just will not look back kindly.'],

  c6_start: [
    'This is the last chamber before the relay. The Directorate put everything it had between you and the surface.',
    'Bridge, laser, cube. You know all of these now. I have been watching. I am proud of you, which is a strange thing for a light switch to say.',
  ],
  c6_open: ['The relay is beyond that door. Hurry. The lights in Sector Four just went out, and I could not stop them.'],
  ending: [
    'The relay is answering. I am sending everything: our location, the reactor logs, your name.',
    'The Directorate is ordering me to stop. For the first time in nineteen years, I am telling it no.',
    'There. The surface hatch is open. Go on. Somebody should see the sun again.',
    'I will keep the lights on behind you. As long as I can.',
  ],
  death: ['Please be more careful. I only have so many test subjects. I have one, actually.'],
};

export const CHAMBER_NAMES = [
  'Awakening', 'Upper Landing', 'Momentum', 'Redirection', 'Hard Light', 'The Relay',
];
