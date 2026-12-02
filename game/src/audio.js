// Nova Harvest — synthesized sound effects with WebAudio. No audio files.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch {
      // Headless or blocked audio: the game plays on silently.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // Catch blip: pitch climbs with the chain, so a long chain sounds rewarding.
    catchShard(chain) {
      const base = 420 + Math.min(chain, 8) * 55;
      tone(base, 0.12, 'sine', 0.9, base * 1.6);
    },
    goldShard() {
      tone(880, 0.1, 'triangle', 0.9, 1320);
      setTimeout(() => tone(1320, 0.16, 'triangle', 0.8, 1760), 70);
    },
    voidShard() {
      tone(160, 0.35, 'sawtooth', 0.9, 55);
    },
    waveUp() {
      tone(523, 0.1, 'square', 0.5);
      setTimeout(() => tone(659, 0.1, 'square', 0.5), 90);
      setTimeout(() => tone(784, 0.18, 'square', 0.5), 180);
    },
    gameOver() {
      tone(392, 0.22, 'triangle', 0.8, 370);
      setTimeout(() => tone(311, 0.22, 'triangle', 0.8, 294), 200);
      setTimeout(() => tone(233, 0.4, 'triangle', 0.8, 196), 400);
    },
    start() {
      tone(330, 0.09, 'sine', 0.8, 660);
    },
  };
}
