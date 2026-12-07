// Tiny synthesized sound effects: no audio files, nothing plays until the user
// turns sound on (browsers also require a click before audio may start).
const STORE = 'agent-station-sound';

export function spaceAudio(button) {
  let ctx = null;
  let on = false;
  try { on = localStorage.getItem(STORE) === 'on'; } catch {}

  const label = () => {
    button.textContent = on ? '🔊 소리' : '🔇 소리';
    button.setAttribute('aria-pressed', String(on));
  };
  label();

  function audio() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, length, { type = 'sine', gain = 0.08, slide = 0 } = {}) {
    const a = audio();
    const t = a.currentTime + start;
    const osc = a.createOscillator();
    const amp = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(amp).connect(a.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  const effects = {
    call: () => { tone(880, 0, 0.12); tone(1320, 0.12, 0.18); },
    alarm: () => { for (let i = 0; i < 3; i++) tone(660, i * 0.22, 0.16, { type: 'square', gain: 0.04, slide: 1.5 }); },
    pod: () => tone(520, 0, 0.5, { slide: 0.5, gain: 0.06 }),
    wake: () => tone(300, 0, 0.4, { slide: 2.2, gain: 0.06 }),
    ok: () => { tone(660, 0, 0.1); tone(990, 0.08, 0.16); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22)),
    miss: () => tone(200, 0, 0.25, { type: 'sawtooth', gain: 0.035, slide: 0.6 }),
    boost: () => { tone(90, 0, 1.2, { type: 'sawtooth', gain: 0.05, slide: 3 }); tone(180, 0.1, 1.0, { slide: 2.5, gain: 0.03 }); },
    open: () => tone(740, 0, 0.12, { type: 'triangle', gain: 0.06, slide: 1.3 }),
    arrive: () => { tone(392, 0, 0.12, { type: 'triangle' }); tone(587, 0.1, 0.2, { type: 'triangle' }); },
  };

  button.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem(STORE, on ? 'on' : 'off'); } catch {}
    label();
    if (on) effects.ok();
  });

  return {
    effect(name) {
      if (!on || !effects[name]) return;
      try { effects[name](); } catch { /* Audio is a nicety; never break the page. */ }
    },
  };
}
