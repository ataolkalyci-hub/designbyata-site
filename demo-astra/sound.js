// Synthesised surf, the low resonance of stone, and the sound of timber settling.
// There is no autoplaying audio or media request. Power and altitude follow the camera.
window.AstraAudio = (() => {
  let ctx,
    bus,
    swell,
    room,
    breeze,
    enabled = false,
    last = -1,
    noise;
  const audio = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);
    noise = ctx.createBuffer(2, ctx.sampleRate * 8, ctx.sampleRate);
    for (let j = 0; j < 2; j++) {
      const frames = noise.getChannelData(j);
      for (let i = 0; i < frames.length; i++) frames[i] = Math.random() * 2 - 1;
    }
    function wash(rate, hz, level) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        out = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = rate;
      filter.type = 'lowpass';
      filter.frequency.value = hz;
      out.gain.value = level;
      source.connect(filter).connect(out).connect(bus);
      source.start();
      return { filter, out };
    }
    room = wash(0.74, 160, 0.29);
    swell = wash(1.047, 740, 0.16);
    breeze = wash(0.58, 3200, 0.02);
  };
  function note(frequency, length, level, delay = 0) {
    const start = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = frequency;
    g.gain.value = 0;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(level, start + 0.017);
    g.gain.exponentialRampToValueAtTime(0.0001, start + length);
    o.connect(g).connect(bus);
    o.start(start);
    o.stop(start + length + 0.01);
  }
  function gate() {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend();
      return;
    }
    if (enabled) ctx.resume();
    bus.gain.setTargetAtTime(enabled ? 0.77 : 0, ctx.currentTime, 0.18);
  }
  document.addEventListener('visibilitychange', gate);
  return {
    get on() {
      return enabled;
    },
    toggle() {
      if (!ctx) audio();
      enabled = !enabled;
      gate();
      if (enabled) note(329.63, 1, 0.036);
    },
    tick(time, view, build, flight) {
      if (!enabled || document.hidden) return;
      const now = ctx.currentTime,
        w = (0.5 + 0.5 * Math.sin(0.98 * time + Math.sin(0.45 * time))) ** 2;
      const outside = [1, 0.53, 0.2, 0.62][view];
      swell.filter.frequency.setTargetAtTime(450 + w * 670 + flight * 950, now, 0.36);
      swell.out.gain.setTargetAtTime((0.064 + w * 0.15 + flight * 0.1) * outside, now, 0.32);
      room.out.gain.setTargetAtTime(0.16 + 0.2 * outside, now, 0.31);
      breeze.out.gain.setTargetAtTime((0.016 + w * 0.033) * outside, now, 0.21);
      if (build !== null && build > 1.2 && build < 16.4) {
        const beat = Math.floor(build * 3.8);
        if (beat !== last) {
          last = beat;
          note([110, 165, 220, 146.83, 246.94, 329.63][beat % 6], 0.39, 0.024);
          note(beat % 3 ? 74 : 55, 0.22, 0.05);
        }
      }
    },
    travel(i) {
      if (enabled) {
        const f = [110, 164.81, 146.83, 220][i];
        note(f, 2.4, 0.042);
        note(f * 1.5, 1.9, 0.032, 0.16);
      }
    },
  };
})();
