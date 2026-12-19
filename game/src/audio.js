// Lantern Coast Courier — synthesised WebAudio: engine, wind, chimes.
// No audio files; everything is oscillators and filtered noise.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};
  var ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;

  LC.audioStart = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(ctx.destination);
      engineOsc.start();
      var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      src.connect(bp); bp.connect(windGain); windGain.connect(ctx.destination);
      src.start();
    } catch (e) { ctx = null; }
  };

  LC.audioUpdate = function (p) {
    if (!ctx || muted) return;
    var t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(46 + p.throttle * 74 + p.speed * 0.25, t, 0.08);
    engineGain.gain.setTargetAtTime(0.015 + p.throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(Math.min(0.09, p.speed * 0.0016), t, 0.15);
  };

  function tone(freq, at, dur, type, vol) {
    if (!ctx || muted) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    var t0 = ctx.currentTime + at;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  LC.audioEvent = function (name) {
    if (!ctx) return;
    if (name === 'ring') { tone(880, 0, 0.35); tone(1318, 0.09, 0.45); }
    else if (name === 'drop') { tone(520, 0, 0.3, 'triangle'); tone(340, 0.14, 0.4, 'triangle'); }
    else if (name === 'thump') { tone(72, 0, 0.28, 'sine', 0.3); }
    else if (name === 'stall') { tone(1180, 0, 0.16, 'square', 0.05); }
    else if (name === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i * 0.14, 0.6); }); }
    else if (name === 'lose') { [392, 330, 262].forEach(function (f, i) { tone(f, i * 0.2, 0.7, 'triangle'); }); }
    else if (name === 'click') { tone(660, 0, 0.12, 'triangle', 0.08); }
  };

  LC.audioToggleMute = function () {
    muted = !muted;
    if (ctx && muted) { engineGain.gain.value = 0; windGain.gain.value = 0; }
    return muted;
  };
})();
