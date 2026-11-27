// All sound is synthesised with WebAudio — no audio files, no network.
// Short blips for pickups, a two-note alarm, a gobble, and win/lose jingles.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (AudioContext === undefined) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, seconds, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function unlock() {
    ensure();
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    pickup() {
      tone(740, 0.09, 'sine', 0.12);
      tone(1108, 0.12, 'sine', 0.1, 0.07);
    },
    kernel() {
      tone(523, 0.1, 'triangle', 0.14);
      tone(659, 0.1, 'triangle', 0.14, 0.09);
      tone(784, 0.18, 'triangle', 0.14, 0.18);
    },
    alarm() {
      tone(392, 0.16, 'square', 0.07);
      tone(311, 0.2, 'square', 0.07, 0.16);
    },
    gobble() {
      tone(220, 0.08, 'sawtooth', 0.08, 0, 160);
      tone(220, 0.08, 'sawtooth', 0.08, 0.1, 160);
      tone(262, 0.12, 'sawtooth', 0.08, 0.2, 180);
    },
    caught() {
      tone(180, 0.35, 'sawtooth', 0.12, 0, 70);
    },
    win() {
      tone(523, 0.14, 'triangle', 0.14);
      tone(659, 0.14, 'triangle', 0.14, 0.13);
      tone(784, 0.14, 'triangle', 0.14, 0.26);
      tone(1047, 0.3, 'triangle', 0.14, 0.39);
    },
    lose() {
      tone(330, 0.2, 'triangle', 0.12);
      tone(262, 0.2, 'triangle', 0.12, 0.18);
      tone(196, 0.45, 'triangle', 0.12, 0.36);
    },
  };
}
