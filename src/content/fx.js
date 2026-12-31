// The moving part of a theme, one kind for each: fireworks, falling petals and leaves, snow, fine rain, fireflies,
// sky lanterns, bubbles, blowing sand, stars with the odd shooting star.
// One canvas over the page and its top bar that takes no clicks. It is never drawn over a video, stops in fullscreen
// and for people who ask their system for less motion, and runs at about 30 frames a second to stay light.
// Each effect can be heard as well as seen, when asked: fx-sound.js makes the sound.
// The sound keeps quiet while a video is playing.

RN.modules.push((() => {
  const root = document.documentElement;
  const KEYS = ['ytTheme', 'ytFx', 'ytFxAmount', 'ytFxSound', 'ytFxVolume', 'theme', 'customAccent', 'customBg', 'uiLang'];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // How many at full amount on a 1440x900 window. Fireworks make their own.
  const COUNT = { petals: 40, leaves: 32, snow: 120, rain: 130, fireflies: 36, lanterns: 14, bubbles: 36, dust: 95, stars: 110, fireworks: 0 };
  // Petals and leaves fall through a few drifting points of light.
  const MOTES = { petals: 0.3, leaves: 0.3 };
  const TAU = Math.PI * 2;
  let canvas = null, ctx = null, frame = 0, last = 0, clock = 0, kind = '', colors = [], amount = 1, w = 0, h = 0;
  let items = [], holes = [], holesAt = 0, nextShot = 0, blank = false, audio = null, bed = null, bedAt = 0, heard = false, heardAt = 0, knob = null, sfx = '', salvo = 0, nextSalvo = 0;
  const glows = new Map();

  // A button on YouTube's top bar that turns the sound of the effects off and on without opening the settings, and
  // under it, while the pointer is on it, a slider for how loud. It is there for as long as the theme shown has a
  // sound; YouTube builds its bar again now and then, so it is put back.
  function quick() {
    const end = canvas && sfx ? document.querySelector('ytd-masthead #end') : null;
    if (!end) { knob?.remove(); knob = null; return; }
    if (!knob) {
      const line = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }, range = RN.ITEMS.ytFxVolume;
      // Moving the slider is asking to hear it: the sound comes on if it was off.
      const set = (volume) => {
        volume = Math.max(range.min, Math.min(range.max, volume));
        if (volume !== RN.state.stored.ytFxVolume || !RN.state.stored.ytFxSound) RN.save({ ytFxVolume: volume, ytFxSound: true });
      };
      const slider = RN.h('input', { type: 'range', min: range.min, max: range.max, step: range.step, oninput: () => set(+slider.value) });
      knob = RN.h('div', { class: 'rn-top-fx' },
        RN.h('button', { class: 'rn-top-sound', type: 'button', onclick: () => RN.save({ ytFxSound: !RN.state.stored.ytFxSound }) },
          RN.svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
            RN.svg('path', { d: 'M3.5 9.5h3.6L12 5.6v12.8l-4.9-3.9H3.5z', fill: 'currentColor' }),
            RN.svg('path', { class: 'on', d: 'M15.2 9a4.3 4.3 0 0 1 0 6M17.8 6.4a8 8 0 0 1 0 11.2', ...line }),
            RN.svg('path', { class: 'off', d: 'M15.5 9.5l5 5M20.5 9.5l-5 5', ...line }))),
        RN.h('div', { class: 'rn-top-vol' }, RN.h('div', { class: 'rn-top-box' }, RN.h('label', {}, RN.h('span'), RN.h('output')), slider)));
      // The keys are for these two while they have the focus, not YouTube's shortcuts for the video.
      for (const type of ['keydown', 'keyup', 'keypress']) {
        knob.addEventListener(type, (event) => {
          if (event.altKey || event.key === 'Tab') return;
          event.stopPropagation();
          if (event.key === 'Escape') document.activeElement?.blur();
        });
      }
      // The slider stays while it is being dragged, wherever the pointer goes meanwhile.
      slider.addEventListener('pointerdown', () => {
        const held = knob;
        held.setAttribute('data-hold', '');
        const let_go = () => { held.removeAttribute('data-hold'); removeEventListener('pointerup', let_go, true); removeEventListener('pointercancel', let_go, true); };
        addEventListener('pointerup', let_go, true);
        addEventListener('pointercancel', let_go, true);
      });
      // The wheel over it turns the volume up and down.
      knob.addEventListener('wheel', (event) => {
        event.preventDefault();
        if (event.deltaY) set(RN.state.stored.ytFxVolume + (event.deltaY < 0 ? range.step : -range.step));
      }, { passive: false });
    }
    if (knob.parentNode !== end) end.prepend(knob);
    const s = RN.state.settings, button = knob.firstChild, slider = knob.querySelector('input');
    const label = RN.t(s.ytFxSound ? 'fxMute' : 'fxUnmute'), state = `${label}|${s.ytFxVolume}|${RN.t('ytFxVolume')}`;
    if (knob.dataset.state === state) return;
    knob.dataset.state = state;
    button.setAttribute('aria-label', label);
    knob.toggleAttribute('data-off', !s.ytFxSound);
    slider.value = s.ytFxVolume;
    slider.setAttribute('aria-label', RN.t('ytFxVolume'));
    slider.style.setProperty('--rn-fill', `${((s.ytFxVolume - slider.min) / (slider.max - slider.min)) * 100}%`);
    knob.querySelector('span').textContent = RN.t('ytFxVolume');
    knob.querySelector('output').textContent = `${s.ytFxVolume}%`;
  }
  // Whether a video is playing. The effects keep quiet for as long as one is: the video is what is being listened
  // to. The preview that plays without sound when the pointer rests on a thumbnail does not count.
  function video() {
    const now = performance.now();
    if (now - heardAt > 250) {
      heardAt = now;
      heard = [...document.querySelectorAll('video')].some((one) => !one.paused && !one.ended
        && !((one.muted || !one.volume) && one.closest('#inline-preview-player, ytd-video-preview')));
    }
    return heard;
  }
  // Where the sound goes, or nothing when it is off or has to keep quiet. Chrome keeps a page silent until it has
  // been clicked or typed in, so the sound starts a moment after that.
  function voice() {
    const s = RN.state.settings;
    if (!s.ytFxSound) return null;
    if (video()) { rest(); return null; }
    if (!audio) {
      if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return null;
      const ac = new AudioContext(), master = RN.fxSound.output(ac);
      audio = { ac, master };
      loud();
      // Have the recorded bangs read before the first shell goes off.
      if (sfx === 'fireworks') for (const name of ['boom', 'crackle', 'launch']) RN.fxSound.ready(ac, name);
    }
    if (audio.ac.state === 'suspended' && !audio.resting) {
      // It comes back in gently.
      const { ac, master } = audio;
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(0, ac.currentTime);
      master.gain.linearRampToValueAtTime(level(), ac.currentTime + 0.8);
      ac.resume().catch(() => {});
      return null;
    }
    return audio.ac.state === 'running' && !audio.resting ? audio : null;
  }
  // The slider is bent, since the ear does not hear in straight lines: half way is about a third of the loudness.
  function level() { return (RN.state.settings.ytFxVolume / 100) ** 1.5 * 0.8; }
  function loud() {
    if (!audio || audio.resting) return;
    audio.master.gain.cancelScheduledValues(audio.ac.currentTime);
    audio.master.gain.value = level();
  }
  function hush() { audio?.ac.close().catch(() => {}); audio = bed = null; }
  // The sound follows the picture: when nothing is drawn, nothing is heard. It is turned down quickly and then
  // stopped, not cut off; `now` stops it at once, for a tab that is no longer looked at.
  function rest(now) {
    if (audio?.ac.state !== 'running' || (audio.resting && !now)) return;
    const { ac, master } = audio;
    if (now) { audio.resting = false; ac.suspend().catch(() => {}); return; }
    audio.resting = true;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(0, ac.currentTime, 0.06);
    setTimeout(() => {
      if (audio?.ac !== ac) return;
      audio.resting = false;
      ac.suspend().catch(() => {});
    }, 300);
  }
  // The sound that lasts as long as the theme: rain, wind, crickets. It lines up what comes next a second ahead.
  function ambient() {
    const name = RN.fxSound.has(sfx) ? sfx : '';
    // Another theme's bed, or one whose recording turned out to be missing: start again.
    if (bed && (bed.name !== name || bed.lost)) { bed.stop(); bed = null; }
    // Asked for even when the theme has no bed, so that the sound is awake again before the next one-off sound.
    const to = sfx ? voice() : null;
    if (!to || !name) return;
    bed ||= RN.fxSound.bed(name, to.ac, to.master);
    bed.fill(to.ac.currentTime + 1.2);
  }
  function sound(what, x, size, crackle) {
    const to = voice();
    if (to) RN.fxSound[what](to.ac, to.master, to.ac.currentTime + 0.02, (x / w) * 1.6 - 0.8, size, crackle);
  }

  // fresh: anywhere on the screen, for the start. Otherwise it comes in from the edge it enters by.
  function spawn(p, fresh) {
    p.color = pick(colors);
    p.phase = rand(0, TAU);
    if (p.mote) {
      Object.assign(p, { x: rand(0, w), y: fresh ? rand(0, h) : -10, size: rand(1.2, 2.6), vy: rand(6, 20), vx: rand(-6, 10), sway: rand(8, 18), twinkle: rand(0.8, 2), alpha: 1 });
    } else if (kind === 'petals' || kind === 'leaves') {
      Object.assign(p, { x: rand(-20, w), y: fresh ? rand(0, h) : -20, size: kind === 'leaves' ? rand(7, 13) : rand(4.5, 9), vy: rand(26, 58), vx: rand(-6, 22),
        sway: rand(14, 30), rot: rand(0, TAU), spin: rand(-1.4, 1.4), flip: rand(1, 2.6), alpha: rand(0.75, 1) });
    } else if (kind === 'snow') {
      Object.assign(p, { x: rand(0, w), y: fresh ? rand(0, h) : -8, size: rand(1.2, 4.2), vy: rand(22, 60), vx: rand(-8, 8), sway: rand(6, 18), alpha: rand(0.55, 1) });
    } else if (kind === 'rain') {
      Object.assign(p, { x: rand(0, w + 80), y: fresh ? rand(0, h) : -30, size: rand(9, 18), vy: rand(420, 620), vx: -70, sway: 0, alpha: rand(0.14, 0.34) });
    } else if (kind === 'fireflies') {
      Object.assign(p, { x: rand(0, w), y: rand(0, h), size: rand(1.4, 2.8), dir: rand(0, TAU), speed: rand(8, 22), alpha: 1 });
    } else if (kind === 'lanterns') {
      Object.assign(p, { x: rand(0, w), y: fresh ? rand(0, h) : h + 30, size: rand(8, 18), vy: -rand(10, 24), vx: rand(-4, 6), sway: rand(4, 10), alpha: rand(0.75, 1) });
    } else if (kind === 'bubbles') {
      Object.assign(p, { x: rand(0, w), y: fresh ? rand(0, h) : h + 20, size: rand(3, 10), vy: -rand(18, 46), vx: rand(-3, 3), sway: rand(6, 14), alpha: rand(0.4, 0.8) });
    } else if (kind === 'dust') {
      Object.assign(p, { x: fresh ? rand(0, w) : -10, y: rand(0, h), size: rand(0.8, 2.2), vy: rand(-6, 10), vx: rand(60, 160), sway: rand(4, 12), alpha: rand(0.4, 0.85), glint: Math.random() < 0.18 });
    } else if (kind === 'stars') {
      Object.assign(p, { x: rand(0, w), y: rand(0, h), size: rand(0.6, 2.1), twinkle: rand(0.6, 2.2), alpha: 1 });
    }
    return p;
  }

  // One shell going off. Each kind is a few layers of sparks thrown out from the same point:
  // a full ball, a clean ring round a core, a gold willow that hangs and falls, a ball that glitters as it dies.
  function burst(p) {
    const ring = rand(240, 390) * (p.big ? 1.25 : 1);
    const other = pick(colors.filter((color) => color !== p.color)) || '#ffffff';
    const layer = (n, color, slow, fast) => ({ color, sparks: Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU + rand(-0.06, 0.06), speed = ring * rand(slow, fast);
      return { x: p.x, y: p.y, px: p.x, py: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
    }) });
    const style = pick(['ball', 'ball', 'ring', 'willow', 'glitter']);
    const made = { x: p.x, y: p.y, life: 0, ring, style, max: rand(1.3, 1.9), drag: 1.6, fall: 70 };
    if (style === 'ball') made.layers = [layer(Math.round(rand(70, 100)), p.color, 0.5, 1), layer(26, other, 0.22, 0.45)];
    else if (style === 'ring') made.layers = [layer(60, p.color, 0.96, 1), layer(34, other, 0.3, 0.58), layer(12, '#ffffff', 0.06, 0.2)];
    else if (style === 'willow') Object.assign(made, { layers: [layer(76, '#ffd98a', 0.45, 1)], max: rand(2.4, 3), drag: 1.15, fall: 130 });
    else Object.assign(made, { layers: [layer(84, p.color, 0.5, 1), layer(30, '#ffffff', 0.4, 0.9)], max: rand(1.7, 2.1) });
    sound('boom', p.x, Math.min(1, ring / 390), style === 'glitter' ? true : style === 'willow' ? false : undefined);
    return made;
  }

  function fireworks(dt) {
    const flying = items.filter((p) => p.rocket).length;
    if (clock >= nextShot && flying < (salvo ? 6 : 3) && items.length < 16) {
      // Burst where it can be seen: beside or below a video, not behind the hole cut for it.
      let x, top, tries = 0;
      do { x = rand(w * 0.06, w * 0.94); top = rand(h * 0.05, h * (holes.length ? 0.72 : 0.45)); }
      while (++tries < 14 && holes.some((r) => x > r.left - 60 && x < r.right + 60 && top > r.top - 60 && top < r.bottom + 60));
      const vy = -rand(520, 700);
      items.push({ rocket: true, x, y: h + 10, px: x, py: h + 10, vx: rand(-22, 22), vy, top, color: pick(colors), big: salvo > 0 && Math.random() < 0.4 });
      sound('launch', x, Math.min(1.4, (h - top) / -vy));
      // Mostly one at a time. Now and then a volley: several in quick succession.
      if (salvo > 0) nextShot = clock + (--salvo ? rand(0.12, 0.32) : rand(1.2, 2.4) / amount);
      else if (clock >= nextSalvo) { salvo = Math.round(rand(4, 6)); nextSalvo = clock + rand(14, 24) / amount; nextShot = clock + rand(0.12, 0.3); }
      else nextShot = clock + rand(0.7, 2.2) / amount;
    }
    const next = [];
    for (const p of items) {
      if (p.rocket) {
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 140 * dt;
        next.push(p.y > p.top && p.vy < -60 ? p : burst(p));
        continue;
      }
      const drag = 1 - p.drag * dt;
      for (const layer of p.layers) {
        for (const spark of layer.sparks) {
          spark.px = spark.x; spark.py = spark.y;
          spark.vx *= drag;
          spark.vy = spark.vy * drag + p.fall * dt;
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
        }
      }
      p.life += dt;
      if (p.life < p.max) next.push(p);
    }
    items = next;
  }

  // Stars stay where they are and twinkle; now and then one falls.
  function stars(dt) {
    if (clock >= nextShot) {
      const x = rand(w * 0.15, w * 0.95);
      sound('shoot', x);
      items.push({ shot: true, x, y: rand(0, h * 0.35), vx: -rand(380, 560), vy: rand(160, 260), life: 0, max: rand(0.8, 1.3), color: colors[0] });
      nextShot = clock + rand(2, 5) / amount;
    }
    items = items.filter((p) => {
      if (!p.shot) { p.alpha = 0.2 + 0.8 * Math.abs(Math.sin(clock * p.twinkle + p.phase)); return true; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt;
      return p.life < p.max;
    });
  }

  function step(dt) {
    if (kind === 'fireworks') return fireworks(dt);
    if (kind === 'stars') return stars(dt);
    for (const p of items) {
      if (kind === 'fireflies') {
        p.dir += rand(-1.6, 1.6) * dt;
        p.x = (p.x + Math.cos(p.dir) * p.speed * dt + w) % w;
        p.y = (p.y + Math.sin(p.dir) * p.speed * 0.6 * dt + h) % h;
        p.alpha = 0.3 + 0.7 * Math.max(0, Math.sin(clock * 1.3 + p.phase));
        continue;
      }
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(clock * 0.9 + p.phase) * p.sway) * dt;
      if (p.mote) p.alpha = 0.25 + 0.75 * Math.abs(Math.sin(clock * p.twinkle + p.phase));
      if (p.spin) p.rot += p.spin * dt;
      if (p.y > h + 30 || p.y < -50 || p.x < -50 || p.x > w + 90) spawn(p, false);
    }
  }

  // A soft light that fades to nothing at its edge, painted once for each colour and stamped from then on.
  // Colours are #rrggbb, so two more digits make them clear.
  function halo(x, y, r, color, alpha) {
    let stamp = glows.get(color);
    if (!stamp) {
      if (glows.size > 40) glows.clear();
      stamp = RN.h('canvas', { width: 64, height: 64 });
      const pen = stamp.getContext('2d'), light = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      light.addColorStop(0, color);
      light.addColorStop(0.3, `${color}80`);
      light.addColorStop(1, `${color}00`);
      pen.fillStyle = light;
      pen.fillRect(0, 0, 64, 64);
      glows.set(color, stamp);
    }
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(stamp, x - r, y - r, r * 2, r * 2);
  }

  // Fireworks are not wiped between frames but dimmed, so every spark draws a tail of light behind it.
  function drawFireworks(dt) {
    if (!items.length) ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1 - 0.0006 ** dt;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of items) {
      if (p.rocket) {
        halo(p.x, p.y, 9, p.color, 0.9);
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = ctx.fillStyle = '#fff1c9';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        // Embers shaken off on the way up.
        for (let i = 0; i < 2; i++) ctx.fillRect(p.x + rand(-3, 3), p.y + rand(6, 26), 1.4, 1.4);
        continue;
      }
      const left = 1 - p.life / p.max, dying = p.style === 'glitter' && left < 0.5;
      // The flash at the moment it opens.
      if (p.life < 0.12) halo(p.x, p.y, p.ring * 0.42, p.layers[0].color, (1 - p.life / 0.12) * 0.4);
      for (const layer of p.layers) {
        ctx.beginPath();
        for (const spark of layer.sparks) {
          if (dying && Math.random() < 0.5) continue;
          ctx.moveTo(spark.px, spark.py); ctx.lineTo(spark.x, spark.y);
        }
        // A wide faint stroke for the glow, a narrow bright one for the spark, and white heat while it is young.
        ctx.strokeStyle = layer.color;
        ctx.globalAlpha = Math.min(1, left * 1.6) * 0.22; ctx.lineWidth = 8; ctx.stroke();
        ctx.globalAlpha = Math.min(1, left * 2); ctx.lineWidth = 1.6 + 1.9 * left; ctx.stroke();
        if (p.life < 0.3) { ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = (1 - p.life / 0.3) * 0.6; ctx.lineWidth = 1; ctx.stroke(); }
        if (dying || (p.style === 'willow' && left < 0.6)) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = Math.min(1, left * 3);
          for (const spark of layer.sparks) if (Math.random() < 0.16) ctx.fillRect(spark.x - 1, spark.y - 1, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (const r of holes) ctx.clearRect(r.left, r.top, r.width, r.height);
  }

  function draw(dt) {
    if (kind === 'fireworks') return drawFireworks(dt);
    ctx.clearRect(0, 0, w, h);
    for (const p of items) {
      ctx.fillStyle = ctx.strokeStyle = p.color;
      if (p.mote) {
        halo(p.x, p.y, p.size * 6, p.color, p.alpha * 0.5);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, TAU); ctx.fill();
      } else if (kind === 'petals' || kind === 'leaves') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        // Turning over as it falls: the shape narrows to an edge and opens again.
        ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(clock * p.flip + p.phase)));
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        if (kind === 'petals') ctx.ellipse(0, 0, p.size, p.size * 0.62, 0, 0, TAU);
        else { ctx.moveTo(-p.size, 0); ctx.quadraticCurveTo(0, -p.size * 0.75, p.size, 0); ctx.quadraticCurveTo(0, p.size * 0.75, -p.size, 0); }
        ctx.fill();
        // Light catching it: a pale sheen on a petal, the midrib of a leaf.
        ctx.globalAlpha = p.alpha * 0.4;
        ctx.fillStyle = ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        if (kind === 'petals') { ctx.ellipse(-p.size * 0.25, -p.size * 0.12, p.size * 0.45, p.size * 0.2, 0, 0, TAU); ctx.fill(); }
        else { ctx.lineWidth = 0.8; ctx.moveTo(-p.size * 0.85, 0); ctx.lineTo(p.size * 0.85, 0); ctx.stroke(); }
        ctx.restore();
      } else if (kind === 'snow') {
        if (p.size > 2.8) halo(p.x, p.y, p.size * 3.4, p.color, p.alpha * 0.4);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (kind === 'rain') {
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.size * 0.14, p.y - p.size); ctx.stroke();
      } else if (kind === 'fireflies') {
        halo(p.x, p.y, p.size * 8, p.color, p.alpha * 0.7);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (kind === 'lanterns') {
        // A sky lantern: a paper dome, wider at the top, lit from the flame at its mouth.
        const s = p.size, flicker = 0.75 + 0.25 * Math.sin(clock * 5 + p.phase);
        halo(p.x, p.y + s * 0.2, s * 2.8, p.color, p.alpha * 0.6 * flicker);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(p.x - s * 0.32, p.y + s * 0.6);
        ctx.lineTo(p.x - s * 0.5, p.y - s * 0.15);
        ctx.quadraticCurveTo(p.x, p.y - s * 1.05, p.x + s * 0.5, p.y - s * 0.15);
        ctx.lineTo(p.x + s * 0.32, p.y + s * 0.6);
        ctx.closePath(); ctx.fill();
        halo(p.x, p.y + s * 0.42, s * 0.7, '#fff3c4', p.alpha * flicker);
      } else if (kind === 'bubbles') {
        halo(p.x, p.y, p.size * 1.7, p.color, p.alpha * 0.3);
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.18, 0, TAU); ctx.fill();
      } else if (kind === 'dust') {
        // Some grains catch the sun.
        if (p.glint) halo(p.x, p.y, p.size * 5, p.color, p.alpha * (0.3 + 0.5 * Math.abs(Math.sin(clock * 3 + p.phase))));
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.size * 3.5, p.y); ctx.stroke();
      } else if (kind === 'stars') {
        if (p.shot) {
          const left = 1 - p.life / p.max;
          halo(p.x, p.y, 10, p.color, left);
          ctx.globalAlpha = left * 0.35;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.2, p.y - p.vy * 0.2); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.globalAlpha = left;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.11, p.y - p.vy * 0.11); ctx.lineTo(p.x, p.y); ctx.stroke();
        } else {
          // The bigger stars have a glow and four points.
          if (p.size > 1.5) {
            const arm = p.size * 3.2 * p.alpha;
            halo(p.x, p.y, p.size * 4.5, p.color, p.alpha * 0.5);
            ctx.globalAlpha = p.alpha * 0.7;
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(p.x - arm, p.y); ctx.lineTo(p.x + arm, p.y); ctx.moveTo(p.x, p.y - arm); ctx.lineTo(p.x, p.y + arm); ctx.stroke();
          }
          ctx.globalAlpha = p.alpha;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    // Nothing may sit on a video: the player on the watch page, the mini player, a preview on the home page.
    for (const r of holes) ctx.clearRect(r.left, r.top, r.width, r.height);
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 30) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (document.fullscreenElement || root.hasAttribute('data-rn-fill')) {
      if (!blank) { ctx.clearRect(0, 0, w, h); blank = true; }
      rest();
      return;
    }
    blank = false;
    if (now - holesAt > 300) {
      holesAt = now;
      quick();
      // The same goes for the list of suggestions under the search box, which belongs to the top bar this is drawn over.
      // And for this module's own volume slider while it is shown.
      holes = [...document.querySelectorAll('.html5-video-player, ytd-masthead [role="listbox"]'), ...[knob?.querySelector('.rn-top-box')].filter((box) => box && getComputedStyle(box).visibility === 'visible')].map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < h);
    }
    if (now - bedAt > 250) { bedAt = now; ambient(); }
    step(dt);
    draw(dt);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    canvas?.remove();
    canvas = ctx = null;
    items = [];
    kind = '';
    hush();
    quick();
  }

  function apply() {
    const s = RN.state.settings, fx = RN.THEMES[s.theme]?.fx;
    if (!s.ytTheme || !s.ytFx || !fx || still.matches) return stop();
    if (!canvas) {
      canvas = RN.h('canvas', { class: 'rn-fx', 'aria-hidden': 'true' });
      root.append(canvas);
      ctx = canvas.getContext('2d');
    }
    resize();
    const changed = kind !== fx[0];
    kind = fx[0];
    // The custom theme has no colours of its own here: its motes take the accent the user picked.
    colors = fx.length > 1 ? fx.slice(1) : [RN.palette(s).accent, RN.palette(s).text];
    amount = s.ytFxAmount / 100;
    sfx = RN.THEMES[s.theme].sound || '';
    if (s.ytFxSound && sfx) loud(); else hush();
    quick();
    const want = Math.round(COUNT[kind] * amount * Math.min(2, Math.max(0.4, (w * h) / 1296000)));
    if (changed) { items = []; salvo = 0; nextShot = clock + (kind === 'stars' ? 1.5 : 0.3); nextSalvo = clock + rand(6, 10); ctx.clearRect(0, 0, w, h); }
    if (kind !== 'fireworks') {
      const motes = Math.round(want * (MOTES[kind] || 0));
      const keep = (list, n, mote) => { list = list.slice(0, n); while (list.length < n) list.push(spawn({ mote }, true)); return list; };
      items = [...keep(items.filter((p) => !p.shot && !p.mote), want, false), ...keep(items.filter((p) => p.mote), motes, true)];
      for (const p of items) p.color = pick(colors);
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  addEventListener('resize', () => { if (canvas) apply(); });
  still.addEventListener('change', apply);
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(true); });
  // A video starting or stopping is noticed at once, not at the next look.
  for (const type of ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied']) {
    document.addEventListener(type, (event) => {
      if (!(event.target instanceof HTMLVideoElement)) return;
      heardAt = 0;
      if (audio && video()) rest();
    }, true);
  }
  return {
    init: apply,
    change(keys) { if (keys.some((key) => KEYS.includes(key))) apply(); },
  };
})());
