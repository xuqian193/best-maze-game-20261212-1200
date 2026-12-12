// WebAudio synth: soft marimba plucks, seed chimes, bee buzz, win arpeggio. No audio files.
export function createAudio(game) {
  let ctx = null, master = null, musicTimer = null, noteIndex = 0;
  const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null) {
    if (game.muted || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    seed() { tone(880, 0.16, 'sine', 0.2); setTimeout(() => tone(1318.5, 0.22, 'sine', 0.18), 70); },
    sting() { tone(220, 0.28, 'sawtooth', 0.12, 110); },
    locked() { tone(196, 0.18, 'square', 0.08); },
    gate() { tone(392, 0.14, 'triangle', 0.1, 330); },
    click() { tone(660, 0.07, 'triangle', 0.1); },
    win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'sine', 0.2), i * 110)); },
    startMusic() {
      if (musicTimer) return;
      musicTimer = setInterval(() => {
        if (game.muted || game.screen !== 'play') return;
        tone(scale[noteIndex++ % scale.length], 0.5, 'triangle', 0.045);
      }, 460);
    },
  };
}
