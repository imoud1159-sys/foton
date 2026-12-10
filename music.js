/* Mouad Vision — calm generative piano background music (Web Audio, no audio files).
   Browsers only allow sound after the visitor touches the page, so it starts on the
   first tap / click / key press. Choice is remembered in localStorage ('mv_music'). */
(function () {
  var KEY = 'mv_music', on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  var ctx = null, master = null, wet = null, dry = null, timer = null, playing = false;
  var bpm = 64, beat = 60 / bpm, eighth = beat / 2, nextTime = 0, step = 0, bar = 0;
  // Fmaj7 – Em7 – Dm7 – Cmaj7, then Am7 – Fmaj7 – Gsus – Cmaj7 (soft, cinematic)
  var CH = [
    [41, [53, 57, 60, 64]], [40, [52, 55, 59, 62]], [38, [50, 53, 57, 60]], [36, [48, 52, 55, 59]],
    [45, [52, 57, 60, 64]], [41, [53, 57, 60, 64]], [43, [50, 55, 60, 62]], [36, [48, 52, 55, 59]]
  ];
  var PAT = [0, 1, 2, 3, 2, 1, 2, 3];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function build() {
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    try { ctx = new C(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0.0001;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.3;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    dry = ctx.createGain(); dry.gain.value = 0.75; wet = ctx.createGain(); wet.gain.value = 0.55;
    var rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir;
    lp.connect(dry); lp.connect(rev); rev.connect(wet); dry.connect(master); wet.connect(master); master.connect(comp); comp.connect(ctx.destination);
    build.input = lp; return true;
  }
  // a soft piano-like note: a few sine partials, quick attack, long decay
  function note(m, t, vel, len) {
    var f = hz(m), parts = [[1, 1], [2, 0.42], [3, 0.16], [4, 0.07]];
    var g = ctx.createGain(); g.connect(build.input);
    var dec = (len || 3.6) * (m < 48 ? 1.3 : 1);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    parts.forEach(function (p, i) {
      var o = ctx.createOscillator(), pg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * p[0] * (1 + (i ? (Math.random() - 0.5) * 0.0016 : 0));
      pg.gain.setValueAtTime(p[1], t); pg.gain.exponentialRampToValueAtTime(p[1] * 0.02, t + dec / (1 + i * 1.6));
      o.connect(pg); pg.connect(g); o.start(t); o.stop(t + dec + 0.05);
    });
  }
  function schedule() {
    while (nextTime < ctx.currentTime + 0.6) {
      var ch = CH[bar % CH.length], s = step % 8, h = (Math.random() - 0.5) * 0.02;
      if (s === 0) { note(ch[0], nextTime, 0.16, 5); note(ch[0] + 12, nextTime + 0.01, 0.06, 4.5); }
      if (Math.random() > 0.15) note(ch[1][PAT[s]], nextTime + h, 0.05 + Math.random() * 0.035, 3.2);
      if (s === 4 && Math.random() > 0.45) note(ch[1][1 + Math.floor(Math.random() * 3)] + 12, nextTime + 0.03, 0.045, 4);
      nextTime += eighth * (s % 2 ? 0.96 : 1.04); step++; if (step % 8 === 0) bar++;
    }
  }
  function start() {
    if (playing) return;
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    playing = true; nextTime = ctx.currentTime + 0.15;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 4);
    schedule(); timer = setInterval(schedule, 200); paint();
  }
  function stop() {
    if (!playing) return; playing = false; clearInterval(timer);
    var t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t);
    master.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); paint();
  }
  function setOn(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {} if (v) start(); else stop(); paint(); }

  var btns = [];
  var NOTE = '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>';
  function paint() {
    btns.forEach(function (b) {
      var cls = b.getAttribute('data-svg-class') || '';
      b.innerHTML = '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + NOTE + (on ? '' : '<path d="M3 3l18 18"/>') + '</svg>';
      var l = on ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى'; b.title = l; b.setAttribute('aria-label', l); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function mount() {
    btns = [].slice.call(document.querySelectorAll('[data-music]'));
    btns.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); setOn(!on); }); });
    paint();
  }
  function firstGesture(e) {
    if (e.target && e.target.closest && e.target.closest('[data-music]')) return; // the button handles itself
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (k) { document.removeEventListener(k, firstGesture, true); });
    if (on) start();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (k) { document.addEventListener(k, firstGesture, true); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (playing) { ctx.resume(); nextTime = Math.max(nextTime, ctx.currentTime + 0.1); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.MVMusic = { start: start, stop: stop, toggle: function () { setOn(!on); }, get on() { return on; } };
})();
