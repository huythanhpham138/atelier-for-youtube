// The sounds that go with a theme: what would be heard standing in its picture. Rain for the winter drizzle, cicadas
// and frogs for the summer pond, water on the shore for the ink-painted lake, a church bell across the snow.
// Where there is a recording of the real thing in src/content/sounds (see FILES), that is what is played. The rest,
// and anything whose file is missing, is made here from noise and plain tones. What keeps the made sounds from
// sounding like a machine: the noise is different in each ear, everything is heard in a space (an echo made here
// too), and what changes over time drifts at random instead of going round and round.
// One-off sounds (launch, boom, shoot) take the audio context, the node to play into, the moment to start and where
// the thing is from left (-1) to right (1). A bed is the sound that goes on for as long as its theme is shown.
RN.fxSound = (() => {
  const noises = new WeakMap(), rooms = new WeakMap(), spaces = new WeakMap(), loaded = new Map();
  // The recordings: one file for what goes round and round, a list of takes to choose among for a one-off sound.
  // Where each came from and under what licence is in src/content/sounds/CREDITS.md.
  const FILES = {
    rain: 'rain.ogg', desert: 'desert.ogg', leaves: 'leaves.ogg', birds: 'birds.ogg', sea: 'sea.ogg', chimes: 'chimes.ogg',
    crickets: 'crickets.ogg', cicadas: 'cicadas.ogg', frogs: 'frogs.ogg', lake: 'lake.ogg', arctic: 'arctic.ogg', howl: 'howl.ogg',
    snow: 'snow.ogg', sleigh: 'sleigh.ogg',
    boom: ['boom1.ogg', 'boom2.ogg', 'boom3.ogg', 'boom4.ogg', 'boom5.ogg', 'boom6.ogg', 'boom7.ogg', 'boom8.ogg', 'boom9.ogg'],
    crackle: ['crackle1.ogg', 'crackle2.ogg'], launch: ['launch1.ogg', 'launch2.ogg'], whistle: ['whistle1.ogg'],
    drum: ['drum1.ogg', 'drum2.ogg'], rim: ['rim1.ogg'], cymbal: ['cymbal1.ogg'],
    church: ['church1.ogg'], whale: ['whale1.ogg', 'whale2.ogg', 'whale3.ogg'],
  };
  // What a bed is when it is played from recordings. loops: what goes round, each with its share of the level.
  // also: the recordings of what comes and goes over that (see PASSING). A bed without an entry is always made.
  const SCENES = {
    lake: { loops: [['lake', 1], ['crickets', 0.15]] },                  // Noir: water on the shore under the moon
    chimes: { loops: [['chimes', 1]] },                                   // Sakura: wind chimes at the pagoda
    sea: { loops: [['sea', 1]], also: ['whale'] },                        // Ocean: under water, a whale singing far off
    desert: { loops: [['desert', 1]] },                                   // Dune: wind over the sand
    arctic: { loops: [['howl', 1], ['arctic', 0.6]] },                    // Aurora: cold wind over the frozen lake
    birds: { loops: [['birds', 1]] },                                     // Xuân: birdsong
    cicadas: { loops: [['cicadas', 1], ['frogs', 0.5]] },                 // Hạ: cicadas, and frogs in the lotus pond
    leaves: { loops: [['leaves', 1]] },                                   // Thu: wind in dry leaves
    rain: { loops: [['rain', 1]] },                                       // Đông: drizzle
    night: { loops: [['crickets', 1]] },                                  // Custom: a quiet night
    drums: { loops: [['crickets', 1]], also: ['drum', 'rim', 'cymbal'] }, // Trung Thu: a lion dance a few streets away
    bells: { loops: [['snow', 1]], also: ['church', 'sleigh'] },          // Giáng sinh: snow, a church bell, a sleigh
  };
  const listed = (name) => [].concat(FILES[name] || []);
  const filesOf = (name) => (SCENES[name] ? [...SCENES[name].loops.map(([part]) => part), ...(SCENES[name].also || [])].flatMap(listed) : listed(name));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // Five seconds of noise, different left and right, that can go round without a seam. White is every pitch alike,
  // a hiss; pink has more low than high, as wind, water and leaves do.
  function noise(ac, kind = 'pink') {
    const made = noises.get(ac) || {};
    noises.set(ac, made);
    if (!made[kind]) {
      const length = ac.sampleRate * 5, blend = Math.floor(ac.sampleRate * 0.08), buffer = ac.createBuffer(2, length, ac.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const raw = new Float32Array(length + blend), data = buffer.getChannelData(channel);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < raw.length; i++) {
          const white = Math.random() * 2 - 1;
          if (kind === 'white') { raw[i] = white; continue; }
          b0 = 0.99886 * b0 + white * 0.0555179; b1 = 0.99332 * b1 + white * 0.0750759; b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856; b4 = 0.55 * b4 + white * 0.5329522; b5 = -0.7616 * b5 - white * 0.016898;
          raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.22;
          b6 = white * 0.115926;
        }
        for (let i = 0; i < length; i++) data[i] = raw[i];
        // The start is mixed with what would have come after the end, so the end runs into it.
        for (let i = 0; i < blend; i++) { const a = i / blend; data[i] = raw[i] * Math.sqrt(a) + raw[length + i] * Math.sqrt(1 - a); }
      }
      made[kind] = buffer;
    }
    return made[kind];
  }
  // The echo of an open place: three seconds of noise dying away, the high part sooner than the low.
  function room(ac) {
    if (!rooms.has(ac)) {
      const length = Math.floor(ac.sampleRate * 3), buffer = ac.createBuffer(2, length, ac.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let low = 0;
        for (let i = 0; i < length; i++) {
          const t = i / ac.sampleRate;
          low += (0.4 * Math.exp(-t * 1.5) + 0.04) * (Math.random() * 2 - 1 - low);
          data[i] = low * Math.exp(-t * 2.1) * Math.min(1, t / 0.015);
        }
      }
      rooms.set(ac, buffer);
    }
    return rooms.get(ac);
  }
  // Where to send what should be heard in that space, on its way to `out`.
  function space(ac, out) {
    if (!spaces.has(out)) {
      const send = ac.createGain(), echo = ac.createConvolver();
      echo.buffer = room(ac);
      send.connect(echo).connect(out);
      spaces.set(out, send);
    }
    return spaces.get(out);
  }
  // A recording, once it has been read and decoded: until then nothing, and false if it cannot be had.
  // ready() is the same as a promise, for whoever wants to wait.
  function ready(ac, file) {
    if (!loaded.has(file)) {
      const coming = fetch(chrome.runtime.getURL(`src/content/sounds/${file}`))
        .then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error(file))))
        .then((data) => ac.decodeAudioData(data))
        .then((buffer) => { loaded.set(file, { buffer }); return buffer; })
        // A context closed half way is no fault of the file: try again next time.
        .catch(() => { if (ac.state === 'closed') loaded.delete(file); else loaded.set(file, { buffer: false }); return false; });
      loaded.set(file, { coming });
    }
    const entry = loaded.get(file);
    return entry.coming || Promise.resolve(entry.buffer);
  }
  function recording(ac, file) {
    ready(ac, file);
    return loaded.get(file)?.buffer ?? null;
  }
  // Plays one take of a recorded one-off sound. Says whether the recording took care of it: true also while it is
  // still being read, when staying quiet once is better than a made-up sound followed by real ones.
  // ring: how long it is left to sound before it is damped, for a drum that is struck again.
  function shot(ac, out, name, t, where, level, rate = 1, ring = 0) {
    if (!FILES[name]) return false;
    const buffer = recording(ac, pick(FILES[name]));
    if (buffer === false) return false;
    if (buffer) {
      const source = ac.createBufferSource(), gain = ac.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.setValueAtTime(level, t);
      if (ring) gain.gain.setTargetAtTime(0, t + ring, 0.12);
      source.connect(gain).connect(placed(ac, out, where));
      source.start(t);
    }
    return true;
  }
  // A stretch of noise through a filter and a gain, both of which the caller shapes over time.
  function hiss(ac, out, type, t, length, kind = 'white') {
    const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
    source.buffer = noise(ac, kind);
    filter.type = type;
    gain.gain.setValueAtTime(0, t);
    source.connect(filter).connect(gain).connect(out);
    source.start(t, rand(0, 4), length);
    return { filter, gain };
  }
  // A tone that can glide from one pitch to another, comes in over `attack` and dies away over `decay`.
  function tone(ac, out, t, { from, to = from, glide = 0.1, level, attack = 0.005, decay }) {
    if (from > 16000) return;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + glide);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + attack + decay + 0.02);
  }
  // Somewhere between left and right, with `wet` of it sent into the space.
  function placed(ac, out, where, wet = 0) {
    const pan = ac.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, where));
    pan.connect(out);
    if (wet) {
      const send = ac.createGain();
      send.gain.value = wet;
      pan.connect(send).connect(space(ac, out));
    }
    return pan;
  }

  // What each bed is made of. The kit gives the parts: air (endless filtered noise), drift (a strength between 0
  // and 1 that wanders), wind, every (a sound that comes back after a pause of its own choosing), at (a place
  // between left and right), and the small instruments.
  const BEDS = {
    // Small waves on a shore: a soft wash every couple of seconds, and hardly any wind.
    lake: ({ ac, wind, every, at }) => {
      wind(700, 2, 0.1, 5);
      every(0.5, (t) => {
        const lap = hiss(ac, at(), 'bandpass', t, 1.3, 'pink');
        lap.filter.Q.value = 0.8;
        lap.filter.frequency.setValueAtTime(rand(500, 800), t);
        lap.filter.frequency.exponentialRampToValueAtTime(rand(1200, 1800), t + 0.5);
        lap.gain.gain.linearRampToValueAtTime(rand(0.15, 0.3), t + 0.35);
        lap.gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
        return rand(1.6, 2.8);
      });
    },
    // Cold wind: one that whistles, over a duller one.
    arctic: ({ wind }) => { wind(1000, 5, 0.5, 5); wind(500, 1, 0.3, 7); },
    chimes: ({ wind, chimes }) => { wind(850, 2, 0.2, 4); chimes([1046.5, 1174.7, 1318.5, 1568, 1760], 0.3, [3, 8], 2.6); },
    bells: ({ wind, chimes }) => { wind(550, 2, 0.07, 5); chimes([1318.5, 1568, 1760, 1975.5, 2349.3], 0.24, [1.5, 4.5], 2); },
    // No air, no sound: for the planets, slow notes that hang and fade.
    space: ({ ac, wind, every, at }) => {
      wind(650, 2, 0.12, 5);
      every(1, (t) => {
        const to = at(), pitch = pick([440, 523.25, 587.33, 659.25, 783.99]);
        // Two tones a hair apart beat slowly against each other.
        tone(ac, to, t, { from: pitch, level: 0.16, attack: 1.1, decay: 4.5 });
        tone(ac, to, t, { from: pitch * 1.004, level: 0.1, attack: 1.4, decay: 4 });
        return rand(2.5, 6);
      });
    },
    sea: ({ ac, air, drift, every, at }) => {
      const deep = air('pink', 1, ['highpass', 70, 0.5], ['lowpass', 450, 0.5]), swell = air('pink', 0.2, ['bandpass', 900, 0.6]);
      drift(5, (t, strength, ease) => {
        deep.gain.gain.setTargetAtTime(0.6 + 0.6 * strength, t, ease);
        swell.gain.gain.setTargetAtTime(0.05 + 0.3 * strength, t, ease);
        swell.filters[0].frequency.setTargetAtTime(500 + 900 * strength, t, ease);
      });
      // A bubble rings at a pitch set by its size, rising as it nears the surface. They come in strings.
      every(1, (t) => {
        const to = at();
        let when = t;
        for (let i = Math.round(rand(1, 7)); i > 0; i--) {
          const pitch = rand(280, 900);
          tone(ac, to, when, { from: pitch, to: pitch * rand(1.3, 1.9), glide: 0.12, level: rand(0.08, 0.26) * (400 / pitch) ** 0.5, attack: 0.004, decay: rand(0.05, 0.14) });
          when += rand(0.04, 0.2);
        }
        return rand(0.6, 3);
      });
    },
    desert: ({ air, drift, wind }) => {
      wind(750, 2, 0.6, 3);
      // The whistle of wind over an edge, and sand moving, both coming up with the gusts.
      const whistle = air('pink', 0.1, ['bandpass', 900, 9]), sand = air('white', 0.02, ['bandpass', 6500, 0.8]);
      drift(3, (t, strength, ease) => {
        whistle.filters[0].frequency.setTargetAtTime(650 + 700 * strength, t, ease);
        whistle.gain.gain.setTargetAtTime(0.5 * strength ** 2, t, ease);
        sand.gain.gain.setTargetAtTime(0.005 + 0.05 * strength ** 2, t, ease);
      });
    },
    leaves: ({ air, drift, flutter }) => {
      const blow = air('pink', 0.3, ['highpass', 140, 0.5], ['lowpass', 700, 2]), rustle = air('pink', 0.1, ['highpass', 2400, 0.5], ['lowpass', 9000, 0.5]);
      // Dry leaves do not hiss evenly: they chatter.
      flutter(rustle.gain.gain, 28, 0.5);
      drift(3.5, (t, strength, ease) => {
        blow.filters[1].frequency.setTargetAtTime(450 + 700 * strength, t, ease);
        blow.gain.gain.setTargetAtTime(0.12 + 0.5 * strength ** 1.4, t, ease);
        rustle.gain.gain.setTargetAtTime(0.02 + 0.3 * strength ** 1.6, t, ease * 0.7);
      });
    },
    // Fine rain: an even wash, and over it the drops that land near enough to be told apart.
    rain: ({ ac, air, drift, every, at }) => {
      const wash = air('pink', 0.3, ['highpass', 1100, 0.5], ['lowpass', 8000, 0.5]);
      air('pink', 0.12, ['bandpass', 420, 0.5]);
      drift(6, (t, strength, ease) => wash.gain.gain.setTargetAtTime(0.22 + 0.16 * strength, t, ease));
      every(0.1, (t) => {
        const drop = hiss(ac, at(rand(-0.9, 0.9)), 'bandpass', t, 0.04, 'white'), level = rand(0.03, 0.22) ** 1.2;
        drop.filter.frequency.value = rand(1800, 6500);
        drop.filter.Q.value = rand(1.5, 5);
        drop.gain.gain.setValueAtTime(level, t);
        drop.gain.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.008, 0.03));
        return rand(0.02, 0.14);
      });
      // Now and then one falls into standing water.
      every(1.5, (t) => {
        const pitch = rand(700, 1500);
        tone(ac, at(), t, { from: pitch, to: pitch * 1.5, glide: 0.06, level: rand(0.03, 0.08), attack: 0.003, decay: 0.07 });
        return rand(0.8, 3.5);
      });
    },
    birds: ({ wind, bird }) => { wind(850, 2, 0.08, 5); bird(0.26, -0.6); bird(0.2, 0.5); bird(0.13, 0.1); },
    cicadas: ({ wind, chorus }) => { wind(700, 2, 0.06, 5); chorus(5600, 0.12); chorus(6800, 0.08); chorus(4300, 0.05); },
    night: ({ wind, cricket, chorus, every, bell }) => {
      wind(550, 2, 0.12, 5);
      chorus(5100, 0.03);
      cricket(4600, 0.1, -0.5);
      cricket(5100, 0.07, 0.6);
      every(2, (t) => { bell(t, pick([2093, 2349.3, 2637, 3136]), 0.05, 1); return rand(3, 8); });
    },
    // A lion-dance drum a few streets away, on a quiet night.
    drums: ({ ac, bus, wind, cricket, chorus, every }) => {
      wind(550, 2, 0.1, 5);
      chorus(4900, 0.02);
      cricket(4500, 0.05, 0.5);
      const far = ac.createBiquadFilter();
      far.type = 'lowpass';
      far.frequency.value = 1800;
      far.connect(bus);
      const strike = (t, type, pitch, level, long) => {
        const snap = hiss(ac, far, type, t, long + 0.03);
        snap.filter.frequency.value = pitch;
        snap.filter.Q.value = type === 'bandpass' ? 3 : 0.7;
        snap.gain.gain.setValueAtTime(level, t);
        snap.gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
      };
      // A skin rings at several pitches that are not multiples of one another, the high ones gone first,
      // and drops a little in pitch after the stick lands.
      const drum = (t, level) => {
        const pitch = rand(118, 126);
        for (const [times, share, long] of [[1, 1, 0.55], [1.59, 0.5, 0.3], [2.14, 0.28, 0.2], [2.65, 0.16, 0.13]]) {
          tone(ac, far, t, { from: pitch * times * 1.14, to: pitch * times, glide: 0.07, level: level * share, attack: 0.003, decay: long });
        }
        strike(t, 'lowpass', 1500, level * 0.5, 0.05);
      };
      // The stick on the wooden side of the drum.
      const rim = (t, level) => {
        tone(ac, far, t, { from: 1150, level: level * 0.5, attack: 0.001, decay: 0.045 });
        tone(ac, far, t, { from: 1790, level: level * 0.3, attack: 0.001, decay: 0.03 });
        strike(t, 'bandpass', 2600, level, 0.025);
      };
      every(rand(2, 4), (t) => {
        const beat = rand(0.2, 0.26), pattern = pick(['D.D.DDD.', 'DDrDDrD.', 'rrD.rrD.D.D.', 'D.rrD.rrDDD.']);
        let when = t;
        for (let again = pick([1, 2]); again > 0; again--) {
          for (const hit of pattern) {
            // No two strokes land alike.
            if (hit === 'D') drum(when + rand(-0.008, 0.008), rand(0.42, 0.6)); else if (hit === 'r') rim(when + rand(-0.006, 0.006), rand(0.25, 0.4));
            when += beat;
          }
        }
        return when - t + rand(5, 11);
      });
    },
  };
  // How loud each bed is, set by measuring them so that they sit at about the same level.
  const LEVEL = { lake: 2.8, chimes: 0.8, sea: 0.7, desert: 1.6, arctic: 1.4, space: 1.9, night: 3.1, birds: 1.6, cicadas: 3, leaves: 1.5, rain: 2.4, drums: 0.9, bells: 0.9 };
  // The same for the beds played from recordings, which are all brought to one loudness when they are prepared.
  const HEARD = { lake: 1.4, chimes: 1, sea: 1.4, desert: 1.5, arctic: 1.2, birds: 1, cicadas: 0.6, leaves: 1.5, rain: 1.5, night: 0.4, drums: 0.3, bells: 1 };
  // How much of each made sound is heard through the echo of the place.
  const WET = { lake: 0.2, chimes: 0.3, bells: 0.35, space: 0.5, sea: 0.35, desert: 0.05, arctic: 0.05, leaves: 0.05, rain: 0.08, birds: 0.4, cicadas: 0.2, night: 0.25, drums: 0.45 };

  // What comes and goes over a bed of recordings. The kit: every (a sound that comes back after a pause of its own
  // choosing) and far (somewhere to play into that dulls what it is given and adds the echo of the place).
  const PASSING = {
    // A humpback whale, a phrase of its song now and then. Water carries it a long way and takes the edge off.
    sea({ ac, every, far }) {
      const deep = far(3200, 0.6);
      every(rand(4, 9), (t) => { shot(ac, deep, 'whale', t, rand(-0.6, 0.6), rand(0.35, 0.55), rand(0.9, 1.04)); return rand(22, 45); });
    },
    // The drum of a lion dance: real strokes, played in the rhythm of the dance, with the small cymbals on the beat.
    drums({ ac, every, far }) {
      const skin = far(2400, 0), brass = far(5200, 0);
      every(rand(2, 4), (t) => {
        // Most often the figure heard at a real dance, 'D.DDDD..' at about five and a half strokes a second;
        // sometimes another, slower.
        const real = Math.random() < 0.6, clash = Math.random() < 0.65;
        const beat = real ? rand(0.175, 0.19) : rand(0.2, 0.25), pattern = real ? 'D.DDDD..' : pick(['D.D.DDD.', 'DDrDDrD.', 'rrD.rrD.D.D.', 'D.rrD.rrDDD.', 'D.DDD.DDD.D.']);
        let when = t;
        for (let again = real ? pick([2, 3, 4]) : pick([1, 2, 2]); again > 0; again--) {
          [...pattern].forEach((hit, i) => {
            // No two strokes land alike.
            if (hit === 'D') shot(ac, skin, 'drum', when + rand(-0.008, 0.008), 0, rand(1.6, 2.6), rand(0.97, 1.03), 0.5);
            else if (hit === 'r') shot(ac, skin, 'rim', when + rand(-0.006, 0.006), 0, rand(0.8, 1.3), rand(0.96, 1.04));
            // The cymbals are clapped shut again at once.
            if (clash && i % 2 === 0) shot(ac, brass, 'cymbal', when + rand(-0.008, 0.008), rand(-0.2, 0.2), rand(0.5, 0.8), rand(0.97, 1.03), 0.22);
            when += beat;
          });
        }
        return when - t + rand(4, 9);
      });
    },
    // A church bell tolling across the snow, and now and then a sleigh going by from one side to the other.
    bells({ ac, every, far }) {
      const town = far(2600, 0.7), road = far(9000, 0.25);
      every(rand(3, 6), (t) => { shot(ac, town, 'church', t, rand(-0.5, 0.5), rand(0.45, 0.65), rand(0.95, 1.03)); return rand(45, 80); });
      every(rand(14, 22), (t) => {
        const buffer = recording(ac, FILES.sleigh);
        if (!buffer) return 1;
        const source = ac.createBufferSource(), gain = ac.createGain(), pan = ac.createStereoPanner();
        const long = rand(4.5, 7.5), from = rand(0.5, 0.9) * pick([-1, 1]);
        source.buffer = buffer;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(rand(0.4, 0.7), t + long * 0.45);
        gain.gain.linearRampToValueAtTime(0, t + long);
        pan.pan.setValueAtTime(from, t);
        pan.pan.linearRampToValueAtTime(-from, t + long);
        source.connect(gain).connect(pan).connect(road);
        source.start(t, rand(0, Math.max(0, buffer.duration - long - 0.1)), long + 0.05);
        return long + rand(25, 50);
      });
    },
  };

  return {
    has: (name) => name in BEDS,
    // Which recordings there are, and a promise that those of one name have been read (for tests and for a head start).
    files: FILES,
    ready: (ac, name) => Promise.all(filesOf(name).map((file) => ready(ac, file))),
    // The way out to the speakers. Returns the volume control to play into. After it comes a compressor, for when
    // several loud things land together, and a ceiling that bends the last of the peaks over instead of cutting them
    // off: whatever is played, the output stays under 0.9 of full scale.
    output(ac) {
      const master = ac.createGain(), limit = ac.createDynamicsCompressor(), ceiling = ac.createWaveShaper();
      limit.threshold.value = -16; limit.ratio.value = 8; limit.attack.value = 0.002; limit.release.value = 0.2;
      const curve = new Float32Array(1025);
      for (let i = 0; i < curve.length; i++) {
        const x = i / 512 - 1, size = Math.abs(x);
        curve[i] = Math.sign(x) * (size <= 0.6 ? size : 0.6 + 0.3 * Math.tanh((size - 0.6) / 0.3));
      }
      ceiling.curve = curve;
      master.connect(limit).connect(ceiling).connect(ac.destination);
      return master;
    },
    // The shell leaving the ground: the thud of the tube, then a rush of air that rises in pitch. Some whistle.
    launch(ac, out, t, where, length = 0.8) {
      // From where the crowd stands a launch is a small sound. One in five goes up whistling.
      if (shot(ac, out, 'launch', t, where, 0.14, rand(0.92, 1.08))) {
        if (Math.random() < 0.2) shot(ac, out, 'whistle', t + 0.05, where, 0.12, rand(0.9, 1.1));
        return;
      }
      const to = placed(ac, out, where, 0.3);
      tone(ac, to, t, { from: 95, to: 48, glide: 0.12, level: 0.16, attack: 0.004, decay: 0.2 });
      const rush = hiss(ac, to, 'bandpass', t, length + 0.05, 'pink');
      rush.filter.Q.value = 2;
      rush.filter.frequency.setValueAtTime(400, t);
      rush.filter.frequency.exponentialRampToValueAtTime(1900, t + length);
      rush.gain.gain.linearRampToValueAtTime(0.16, t + length * 0.4);
      rush.gain.gain.linearRampToValueAtTime(0, t + length);
      if (Math.random() < 0.2) tone(ac, to, t + 0.1, { from: rand(2300, 2900), to: rand(1300, 1600), glide: length, level: 0.025, attack: 0.15, decay: length - 0.15 });
    },
    // The burst, as heard from the ground some way off: a sharp crack, the bang that is bright for an instant and
    // then dull, a thump under it, the same again fainter off the buildings, and a rumble that rolls on.
    // crackle: true or false to choose the glitter after it, left out to leave it to chance.
    boom(ac, out, t, where, size = 1, crackle = Math.random() < 0.5) {
      // No two shells sound alike: a take at random, a little faster or slower.
      if (shot(ac, out, 'boom', t, where, 0.4 + 0.6 * size, rand(0.88, 1.1))) {
        if (crackle) shot(ac, out, 'crackle', t + 0.12, where, 0.7 * size, rand(0.94, 1.08));
        return;
      }
      const to = placed(ac, out, where, 0.55);
      const crack = hiss(ac, to, 'highpass', t, 0.1);
      crack.filter.frequency.value = 1200;
      crack.gain.gain.setValueAtTime(0.5 * size, t);
      crack.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      const bang = hiss(ac, to, 'lowpass', t, 1.5, 'pink');
      bang.filter.frequency.setValueAtTime(2600 * size, t);
      bang.filter.frequency.exponentialRampToValueAtTime(70, t + 0.7);
      bang.gain.gain.setValueAtTime(1.3 * size, t);
      bang.gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      tone(ac, to, t, { from: rand(80, 105), to: 34, glide: 0.35, level: 0.55 * size, attack: 0.006, decay: 0.6 });
      const back = rand(0.24, 0.4), wall = hiss(ac, placed(ac, out, -where * 0.6, 0.4), 'lowpass', t + back, 0.9, 'pink');
      wall.filter.frequency.setValueAtTime(700, t + back);
      wall.filter.frequency.exponentialRampToValueAtTime(90, t + back + 0.5);
      wall.gain.gain.setValueAtTime(0.4 * size, t + back);
      wall.gain.gain.exponentialRampToValueAtTime(0.0001, t + back + 0.8);
      const roll = hiss(ac, to, 'lowpass', t, 3, 'pink');
      roll.filter.frequency.value = 160;
      roll.gain.gain.linearRampToValueAtTime(0.5 * size, t + 0.15);
      roll.gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      if (crackle) {
        // Many tiny snaps, thinning out, on both sides: a curve of spikes on the level of some bright noise.
        for (const side of [-0.5, 0.5]) {
          const snaps = new Float32Array(520);
          for (let i = 1; i < snaps.length - 1; i++) if (Math.random() < 0.11) snaps[i] = rand(0.2, 1) * (1 - i / snaps.length) ** 1.4 * 0.3 * size;
          const sparks = hiss(ac, placed(ac, out, where + side, 0.3), 'bandpass', t + 0.16, 1.6);
          sparks.filter.frequency.value = rand(3800, 5200);
          sparks.filter.Q.value = 0.8;
          sparks.gain.gain.setValueCurveAtTime(snaps, t + 0.18, 1.4);
        }
      }
    },
    // A shooting star: a thin note sliding down with a breath of air.
    shoot(ac, out, t, where) {
      const to = placed(ac, out, where, 0.5);
      tone(ac, to, t, { from: 3200, to: 1100, glide: 0.7, level: 0.08, attack: 0.05, decay: 0.75 });
      const air = hiss(ac, to, 'bandpass', t, 0.85, 'pink');
      air.filter.frequency.setValueAtTime(5000, t);
      air.filter.frequency.exponentialRampToValueAtTime(1500, t + 0.7);
      air.gain.gain.linearRampToValueAtTime(0.12, t + 0.1);
      air.gain.gain.linearRampToValueAtTime(0, t + 0.8);
    },
    // Starts a bed and returns it. fill(until) lines up its passing sounds as far as that moment, and is to be
    // called again before the moment comes; stop() fades it out.
    bed(name, ac, out) {
      const bus = ac.createGain(), live = [], voices = [], tails = [], t0 = ac.currentTime;
      const scene = SCENES[name], files = filesOf(name);
      // Half a minute of decoded sound takes some 11 MB. Going from theme to theme, the long recordings of the
      // bed before are let go; the short one-off sounds are kept.
      for (const [file, entry] of loaded) if (entry.buffer && entry.buffer.duration > 12 && !files.includes(file)) loaded.delete(file);
      // Played from recordings unless one of them cannot be had. While they are still being read, it counts as can.
      const recorded = !!scene && files.every((file) => recording(ac, file) !== false);
      bus.gain.setValueAtTime(0, t0);
      bus.gain.linearRampToValueAtTime(recorded ? HEARD[name] : LEVEL[name], t0 + 1.5);
      bus.connect(out);
      const at = (where = rand(-0.7, 0.7)) => placed(ac, bus, where);
      const every = (first, play) => voices.push({ at: t0 + first, play });
      const made = {
        name,
        recorded,
        // A recording turned out to be missing after all: time to start this bed again, made.
        get lost() { return recorded && files.some((file) => recording(ac, file) === false); },
        fill(until) {
          for (const voice of voices) {
            // After a pause, pick up from now: what was missed is not played all at once.
            if (voice.at < ac.currentTime) voice.at = ac.currentTime + rand(0.05, 0.6);
            while (voice.at < until) voice.at += voice.play(voice.at);
          }
        },
        stop() {
          const t = ac.currentTime;
          bus.gain.cancelScheduledValues(t);
          bus.gain.setValueAtTime(bus.gain.value, t);
          bus.gain.linearRampToValueAtTime(0, t + 0.4);
          for (const node of live) node.stop(t + 0.5);
          for (const tail of tails) tail.gain.setTargetAtTime(0, t, 0.1);
          setTimeout(() => bus.disconnect(), 800);
        },
      };
      if (recorded) {
        // Each recording goes round. A pass comes in under the end of the one before, so there is no seam to
        // hear, whatever silence the file has at its edges.
        const into = new Float32Array(48), away = new Float32Array(48);
        for (let i = 0; i < 48; i++) { into[i] = Math.sin((i / 47) * Math.PI / 2); away[i] = Math.cos((i / 47) * Math.PI / 2); }
        for (const [part, share] of scene.loops) {
          const level = ac.createGain();
          level.gain.value = share;
          level.connect(bus);
          every(0, (t) => {
            const buffer = recording(ac, FILES[part]);
            if (!buffer) return 0.2;
            const source = ac.createBufferSource(), gain = ac.createGain(), long = buffer.duration, cross = Math.min(2.5, long / 4);
            source.buffer = buffer;
            gain.gain.setValueAtTime(0, t);
            gain.gain.setValueCurveAtTime(into, t, cross);
            gain.gain.setValueCurveAtTime(away, t + long - cross, cross);
            source.connect(gain).connect(level);
            source.start(t);
            return long - cross;
          });
        }
        // What comes and goes over it is heard from far off: dulled, and with the echo of the place. The echo
        // does not pass through the bed's own level, so it is shut off with the bed.
        const far = (pitch, wet) => {
          const dull = ac.createBiquadFilter();
          dull.type = 'lowpass';
          dull.frequency.value = pitch;
          dull.connect(bus);
          if (wet) {
            const send = ac.createGain();
            send.gain.value = wet * HEARD[name];
            dull.connect(send).connect(space(ac, out));
            tails.push(send);
          }
          return dull;
        };
        PASSING[name]?.({ ac, every, far });
        return made;
      }
      const wet = ac.createGain();
      wet.gain.value = WET[name];
      bus.connect(wet).connect(space(ac, out));
      // Endless noise through one filter after another, each given as [type, pitch, q].
      const air = (kind, level, ...shape) => {
        const source = ac.createBufferSource(), gain = ac.createGain();
        const filters = shape.map(([type, pitch, q]) => {
          const filter = ac.createBiquadFilter();
          filter.type = type;
          filter.frequency.value = pitch;
          filter.Q.value = q;
          return filter;
        });
        source.buffer = noise(ac, kind);
        source.loop = true;
        gain.gain.value = level;
        [source, ...filters, gain, bus].reduce((from, to) => (from.connect(to), to));
        source.start(t0, rand(0, 4));
        live.push(source);
        return { filters, gain };
      };
      // A strength between 0 and 1 that wanders: every few seconds it heads for somewhere new, taking its time.
      // Mostly it is low; the strong moments are the rarer ones.
      const drift = (pace, apply) => every(0, (t) => {
        apply(t, Math.random() ** 1.5, rand(pace * 0.25, pace * 0.5));
        return rand(pace * 0.5, pace * 1.5);
      });
      // Wind is noise with the top taken off, and the rumble under it too. A gust is louder and brighter at once.
      const wind = (pitch, q, level, pace) => {
        const blow = air('pink', level * 0.5, ['highpass', 140, 0.5], ['lowpass', pitch, q]);
        drift(pace, (t, strength, ease) => {
          blow.filters[1].frequency.setTargetAtTime(pitch * (0.55 + strength), t, ease);
          blow.gain.gain.setTargetAtTime(level * (0.2 + 0.8 * strength ** 1.4), t, ease);
        });
      };
      // Shakes a level quickly and unevenly, by as much as `depth` of what it is.
      const flutter = (setting, rate, depth) => {
        const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
        source.buffer = noise(ac, 'white');
        source.loop = true;
        filter.type = 'lowpass';
        filter.frequency.value = rate;
        gain.gain.value = depth;
        source.connect(filter).connect(gain).connect(setting);
        source.start(t0, rand(0, 4));
        live.push(source);
      };
      // A small bell: the note twice, a hair apart, so that it shimmers; partials above it that are not multiples
      // of it and die sooner, which is what makes metal sound like metal; and the tap of the striker.
      const bell = (t, pitch, level, long, to = at()) => {
        for (const [times, share, life] of [[1, 1, 1], [1.003, 0.5, 1], [2.76, 0.32, 0.5], [5.4, 0.15, 0.22], [8.93, 0.06, 0.1]]) {
          tone(ac, to, t, { from: pitch * times, level: level * share, attack: 0.002, decay: long * life });
        }
        const tap = hiss(ac, to, 'bandpass', t, 0.03);
        tap.filter.frequency.value = 3800;
        tap.gain.gain.setValueAtTime(level * 0.5, t);
        tap.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
      };
      // Wind chimes: a few notes close together, then quiet.
      const chimes = (notes, level, pause, long) => every(rand(1, 3), (t) => {
        const to = at();
        let when = t;
        for (let i = Math.round(rand(1, 4)); i > 0; i--) { bell(when, pick(notes), level * rand(0.4, 1), long * rand(0.8, 1.2), to); when += rand(0.09, 0.4); }
        return rand(pause[0], pause[1]);
      });
      // A cricket: a few quick pulses of one high note with an overtone, over and over, resting now and then.
      const cricket = (pitch, level, where) => {
        const to = at(where);
        every(rand(0, 2), (t) => {
          const osc = ac.createOscillator(), over = ac.createOscillator(), thin = ac.createGain(), gain = ac.createGain();
          const pulses = Math.round(rand(3, 5)), step = rand(0.019, 0.023), own = pitch * rand(0.985, 1.015);
          osc.frequency.value = own;
          over.frequency.value = own * 2;
          thin.gain.value = 0.12;
          gain.gain.setValueAtTime(0, t);
          for (let i = 0; i < pulses; i++) {
            gain.gain.setValueAtTime(0, t + i * step);
            gain.gain.linearRampToValueAtTime(level * rand(0.75, 1), t + i * step + 0.004);
            gain.gain.linearRampToValueAtTime(0, t + i * step + 0.015);
          }
          osc.connect(gain);
          over.connect(thin).connect(gain);
          gain.connect(to);
          for (const one of [osc, over]) { one.start(t); one.stop(t + pulses * step + 0.02); }
          return Math.random() < 0.1 ? rand(2, 6) : rand(0.45, 0.9);
        });
      };
      // All the other insects of the night, too far off to tell apart: a thin band of noise that trembles.
      const chorus = (pitch, level) => {
        const far = air('white', level, ['bandpass', pitch, 14]);
        const tremble = ac.createOscillator(), depth = ac.createGain();
        tremble.frequency.value = rand(19, 26);
        depth.gain.value = level * 0.7;
        tremble.connect(depth).connect(far.gain.gain);
        tremble.start(t0);
        live.push(tremble);
      };
      // A bird has a song of its own and sings it again and again, never quite the same way twice.
      const bird = (level, where) => {
        const to = at(where), base = rand(2300, 4400), kind = pick(['tweet', 'trill', 'whistle', 'warble']);
        const song = [];
        if (kind === 'tweet') for (let i = Math.round(rand(2, 4)); i > 0; i--) song.push({ from: 1, to: rand(1.2, 1.4), long: rand(0.06, 0.1), gap: rand(0.04, 0.08) });
        else if (kind === 'trill') for (let i = 0, n = Math.round(rand(7, 12)); i < n; i++) song.push({ from: 1.12 - i * 0.012, to: 0.95 - i * 0.012, long: 0.035, gap: 0.028 });
        else if (kind === 'whistle') song.push({ from: 1, to: 1.03, long: rand(0.2, 0.3), gap: 0.09 }, { from: 0.8, to: 0.77, long: rand(0.25, 0.35), gap: 0 });
        else for (let i = Math.round(rand(3, 6)); i > 0; i--) song.push({ from: rand(0.85, 1.2), to: rand(0.85, 1.2), long: rand(0.07, 0.16), gap: rand(0.03, 0.07), shake: rand(22, 38) });
        const note = (t, from, end, long, loud, shake) => {
          const osc = ac.createOscillator(), over = ac.createOscillator(), thin = ac.createGain(), gain = ac.createGain();
          osc.frequency.setValueAtTime(from, t);
          osc.frequency.exponentialRampToValueAtTime(end, t + long);
          over.frequency.setValueAtTime(from * 2, t);
          over.frequency.exponentialRampToValueAtTime(end * 2, t + long);
          thin.gain.value = 0.15;
          if (shake) {
            const wobble = ac.createOscillator(), depth = ac.createGain();
            wobble.frequency.value = shake;
            depth.gain.value = from * 0.05;
            wobble.connect(depth).connect(osc.frequency);
            wobble.start(t);
            wobble.stop(t + long + 0.02);
          }
          // It swells and falls away; nothing a bird sings starts or stops dead.
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(loud, t + long * 0.3);
          gain.gain.linearRampToValueAtTime(loud * 0.6, t + long * 0.75);
          gain.gain.linearRampToValueAtTime(0, t + long);
          osc.connect(gain);
          over.connect(thin).connect(gain);
          gain.connect(to);
          for (const one of [osc, over]) { one.start(t); one.stop(t + long + 0.02); }
        };
        every(rand(0.5, 3), (t) => {
          const shift = rand(0.97, 1.03);
          let when = t;
          for (const part of song) {
            note(when, base * part.from * shift, base * part.to * shift, part.long * rand(0.9, 1.1), level * rand(0.6, 1), part.shake);
            when += part.long + part.gap;
          }
          return when - t + (Math.random() < 0.25 ? rand(4, 9) : rand(1.2, 3.5));
        });
      };
      BEDS[name]({ ac, bus, at, every, air, drift, wind, flutter, bell, chimes, cricket, chorus, bird });
      return made;
    },
  };
})();
