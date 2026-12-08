(function () {
  'use strict';

  var CFG = window.QUIZ_CONFIG;
  var M = window.QuizMatch;

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function h(tag, props) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      kids.forEach(function (c) { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    }
    return e;
  }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('ccq:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ccq:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error('no clipboard'));
  }

  /* ---------- data ---------- */
  var singers = (window.QUIZ_SINGERS || []).map(function (s) { return Object.assign({}, s, { _aliases: M.singerAliases(s) }); });
  var singerById = {};
  singers.forEach(function (s) { singerById[s.id] = s; });
  var songs = [], badSongs = [];
  (window.QUIZ_SONGS || []).forEach(function (s) {
    if (!s || !s.id || !s.title || (!singerById[s.singer] && !s.artist)) { badSongs.push(s); return; }
    songs.push(Object.assign({}, s, { _cands: M.songCandidates(s) }));
  });
  var branches = [];
  singers.forEach(function (s) { if (s.branch && branches.indexOf(s.branch) < 0) branches.push(s.branch); });
  badSongs.forEach(function (s) { console.warn('Song skipped (needs id, title and a known singer):', s); });

  /* ---------- views ---------- */
  var currentView = 'home';
  function show(name) {
    currentView = name;
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + name; });
    $$('[data-nav]').forEach(function (b) {
      var on = b.dataset.nav === name || (name !== 'library' && b.dataset.nav === 'home');
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  /* ---------- volume ---------- */
  var Vol = {
    v: clamp(store.get('vol', CFG.audio.volume), 0, 1),
    muted: store.get('muted', false),
    eff: function () { return this.muted ? 0 : this.v; }
  };
  var ctx = null, master = null, liveClip = null;
  function ensureCtx() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyVol();
    }
    return ctx;
  }
  function applyVol() {
    if (master) master.gain.value = Vol.eff() * 0.6;
    if (liveClip && liveClip.el) liveClip.el.volume = Vol.eff();
  }
  function speakerSvg(level) {
    var waves = level === 0 ? '<path d="M16 9l5 6M21 9l-5 6"/>' :
      level < 0.4 ? '<path d="M15.5 9.5a4 4 0 0 1 0 5"/>' :
      '<path d="M15.5 9.5a4 4 0 0 1 0 5"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fill-opacity=".15"/>' + waves + '</svg>';
  }
  function renderVol() {
    var lvl = Vol.eff();
    var pct = Math.round(Vol.v * 100);
    $('#volBtn').innerHTML = speakerSvg(lvl);
    $('#muteBtn').innerHTML = speakerSvg(lvl);
    $('#muteBtn').setAttribute('aria-pressed', String(Vol.muted));
    $('#muteBtn').setAttribute('aria-label', Vol.muted ? 'Unmute' : 'Mute');
    $('#volRange').value = pct;
    $('#volRange').style.setProperty('--fill', (Vol.muted ? 0 : pct) + '%');
    $('#volOut').textContent = Vol.muted ? 'off' : String(pct);
    applyVol();
  }
  function setPop(open) {
    $('#volPop').hidden = !open;
    $('#volBtn').setAttribute('aria-expanded', String(open));
  }
  $('#volBtn').addEventListener('click', function (e) { e.stopPropagation(); setPop($('#volPop').hidden); });
  $('#volPop').addEventListener('click', function (e) { e.stopPropagation(); });
  document.addEventListener('click', function () { setPop(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#volPop').hidden) { setPop(false); $('#volBtn').focus(); } });
  $('#volRange').addEventListener('input', function (e) {
    Vol.v = clamp(Number(e.target.value) / 100, 0, 1);
    if (Vol.v > 0) Vol.muted = false;
    store.set('vol', Vol.v); store.set('muted', Vol.muted);
    renderVol();
  });
  $('#volRange').addEventListener('change', function () { sfx('tick'); });
  $('#muteBtn').addEventListener('click', function () {
    Vol.muted = !Vol.muted;
    if (!Vol.muted && Vol.v === 0) Vol.v = 0.5;
    store.set('vol', Vol.v); store.set('muted', Vol.muted);
    renderVol();
  });

  /* ---------- theme ---------- */
  (function () {
    var saved = store.get('theme', null);
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    $('#themeBtn').addEventListener('click', function () {
      var attr = document.documentElement.getAttribute('data-theme');
      var dark = attr ? attr === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = dark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('theme', next);
    });
  })();

  /* ---------- sound effects ---------- */
  function sfx(kind) {
    if (!CFG.sfx || Vol.eff() === 0) return;
    var c = ensureCtx(); if (!c) return;
    if (c.resume) c.resume();
    var seq = kind === 'ok' ? [[660, 0], [880, 0.09]] :
      kind === 'bonus' ? [[660, 0], [880, 0.08], [1320, 0.16]] :
      kind === 'bad' ? [[180, 0]] :
      kind === 'tick' ? [[880, 0]] : [[520, 0]];
    var now = c.currentTime;
    seq.forEach(function (n) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'sine';
      o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, now + n[1]);
      g.gain.exponentialRampToValueAtTime(0.22, now + n[1] + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + 0.18);
      o.connect(g); g.connect(master);
      o.start(now + n[1]); o.stop(now + n[1] + 0.2);
    });
  }

  /* ---------- clip playback ---------- */
  function hashStr(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeMelody(song) {
    if (song._mel) return song._mel;
    var r = rng(hashStr(song.id));
    var root = 174.61 * Math.pow(2, Math.floor(r() * 8) / 12);
    var scale = [0, 2, 4, 7, 9, 12, 14, 16];
    var beat = 0.2 + r() * 0.16;
    var notes = [], t = 0, deg = 3, count = 0;
    while (t < 70) {
      deg = clamp(deg + Math.floor(r() * 5) - 2, 0, scale.length - 1);
      var long = r() < 0.3;
      var d = beat * (long ? 2 : 1);
      notes.push({ t: t, d: d * 0.92, f: root * Math.pow(2, scale[deg] / 12) });
      if (count % 4 === 0) notes.push({ t: t, d: beat * 3.6, f: root / 2, bass: true });
      t += d; count++;
    }
    song._mel = { notes: notes, type: r() < 0.5 ? 'triangle' : 'sine' };
    return song._mel;
  }
  function synthSchedule(mel, from, sec, nodes) {
    var c = ctx, t0 = c.currentTime + 0.03;
    mel.notes.forEach(function (n) {
      var end = n.t + n.d;
      if (end <= from || n.t >= from + sec) return;
      var st = t0 + Math.max(0, n.t - from);
      var en = t0 + Math.min(sec, end - from);
      if (en - st < 0.06) return;
      var o = c.createOscillator(), g = c.createGain();
      o.type = mel.type; o.frequency.value = n.f;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(n.bass ? 0.2 : 0.15, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, en);
      o.connect(g); g.connect(master);
      o.start(st); o.stop(en + 0.02);
      nodes.push(o);
    });
  }

  var eqEl = $('#eq');
  for (var q = 0; q < 28; q++) { var b = document.createElement('span'); b.style.animationDelay = (-(q * 137 % 900)) + 'ms'; b.style.animationDuration = (650 + (q * 53 % 500)) + 'ms'; eqEl.appendChild(b); }
  function eqState(on) { eqEl.classList.toggle('on', !!on); }

  function Clip(song) {
    this.song = song; this.synth = !song.file; this.el = null;
    this.offset = 0; this.pos = 0; this.playing = false; this.nodes = []; this.stopT = 0;
  }
  Clip.prototype.load = function () {
    var self = this, song = this.song;
    if (this.synth) {
      this.offset = typeof song.start === 'number' ? song.start : Math.floor(Math.random() * 14);
      this.pos = this.offset; makeMelody(song);
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var el = new Audio();
      el.preload = 'auto';
      var timer = setTimeout(function () { reject(new Error('Timed out loading ' + song.file)); }, 10000);
      el.addEventListener('loadedmetadata', function () { clearTimeout(timer); resolve(); }, { once: true });
      el.addEventListener('error', function () { clearTimeout(timer); reject(new Error('Could not load ' + song.file)); }, { once: true });
      el.src = song.file;
      self.el = el;
    }).then(function () {
      var d = self.el.duration || 0;
      var off;
      if (typeof song.start === 'number') off = song.start;
      else {
        var lo = d * CFG.audio.startRange[0];
        if (typeof song.startMin === 'number') lo = Math.max(lo, song.startMin);
        var hi = Math.max(lo, Math.min(d * CFG.audio.startRange[1], d - CFG.audio.safeSpan));
        off = lo + Math.random() * (hi - lo);
      }
      self.offset = clamp(off, 0, Math.max(0, d - 1));
      self.pos = self.offset;
    });
  };
  Clip.prototype.play = function (sec, opts) {
    var self = this;
    this.stop();
    var from = opts && opts.resume ? this.pos : this.offset;
    this._from = from;
    this._playDur = sec * 1000;
    this._onEnd = opts && opts.onEnd ? opts.onEnd : null;
    var go;
    if (this.synth) {
      var c = ensureCtx();
      if (!c) return Promise.reject(new Error('Web Audio is not available'));
      go = Promise.resolve(c.resume ? c.resume() : null).then(function () {
        self.nodes = [];
        synthSchedule(makeMelody(self.song), from, sec, self.nodes);
        self._t0 = performance.now();
      });
    } else {
      this.el.volume = Vol.eff();
      this.el.currentTime = from;
      go = this.el.play();
    }
    return go.then(function () {
      self._startedAt = performance.now();
      self.playing = true; eqState(true);
      clearTimeout(self.stopT);
      self.stopT = setTimeout(function () {
        var cb = self._onEnd;
        self.stop();
        if (cb) cb();
      }, sec * 1000);
    });
  };
  Clip.prototype.stop = function () {
    clearTimeout(this.stopT);
    this._onEnd = null;
    if (this.playing) {
      if (this.synth) {
        this.pos = this._from + (performance.now() - this._t0) / 1000;
        this.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      } else {
        this.pos = this.el.currentTime; this.el.pause();
      }
    } else if (this.synth) {
      this.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
    }
    this.nodes = [];
    this.playing = false; eqState(false);
    if (typeof onClipStop === 'function') onClipStop();
  };
  Clip.prototype.release = function () {
    this.stop();
    if (this.el) {
      try {
        this.el.removeAttribute('src');
        this.el.load();
      } catch (e) {}
      this.el = null;
    }
  };
  var onClipStop = null;

  /* ---------- timer ring ---------- */
  var RING = 2 * Math.PI * 54;
  var Timer = {
    raf: 0, end: 0, dur: 1000, running: false, done: null,
    paint: function (leftMs) {
      var frac = clamp(leftMs / this.dur, 0, 1);
      $('#arc').style.strokeDashoffset = String(RING * (1 - frac));
      var s = leftMs / 1000;
      var shown = Math.ceil(s - 0.001);
      $('#timeNum').textContent = String(Math.max(0, shown));
      var ring = $('#ring');
      ring.classList.toggle('low', s <= 3 && s > 1.5);
      ring.classList.toggle('crit', s <= 1.5);
    },
    idle: function (sec) { this.stop(); this.dur = sec * 1000; this.paint(this.dur); },
    start: function (sec, done) {
      var self = this;
      this.stop();
      this.dur = sec * 1000; this.end = performance.now() + this.dur; this.running = true; this.done = done;
      (function tick() {
        if (!self.running) return;
        var left = Math.max(0, self.end - performance.now());
        self.paint(left);
        if (left <= 0) { self.running = false; if (self.done) self.done(); return; }
        self.raf = requestAnimationFrame(tick);
      })();
    },
    stop: function () { this.running = false; cancelAnimationFrame(this.raf); },
    left: function () { return this.running ? Math.max(0, this.end - performance.now()) / 1000 : 0; }
  };

  /* ---------- home ---------- */
  var opts = Object.assign({ mode: CFG.modes[0].id, rounds: CFG.defaultRounds, branches: branches.slice(), suggest: false }, store.get('opts', {}));
  if (!CFG.modes.some(function (m) { return m.id === opts.mode; })) opts.mode = CFG.modes[0].id;
  opts.branches = opts.branches.filter(function (b) { return branches.indexOf(b) >= 0; });
  if (!opts.branches.length) opts.branches = branches.slice();
  function saveOpts() { store.set('opts', opts); }
  function modeById(id) { return CFG.modes.filter(function (m) { return m.id === id; })[0] || CFG.modes[0]; }
  function isProg(m) { return m && m.type === 'progressive'; }
  function displayTitle(song) { return song.title.en || song.title.jp; }
  function poolFor(mode) {
    var prog = isProg(mode || modeById(opts.mode));
    return songs.filter(function (s) {
      if (s.progressiveOnly && !prog) return false;
      var sg = singerById[s.singer];
      var b = s.branch || (sg && sg.branch);
      return !b || opts.branches.indexOf(b) >= 0;
    });
  }

  function renderHome() {
    var best = store.get('best', {});
    var grid = $('#modeGrid'); grid.textContent = '';
    CFG.modes.forEach(function (m) {
      var chips = isProg(m)
        ? m.stages.map(function (s) { return h('i', { text: s + 's' }); }).concat([h('i', { text: 'No timer' })])
        : [h('i', { text: (m.stages[0] || 10) + 's clip' }),
           m.graceTimer ? h('i', { text: '+' + m.graceTimer + 's final' }) : null,
           h('i', { text: (m.timer || 10) + 's timer' })];
      var btn = h('button', { type: 'button', class: 'mode', role: 'radio', 'aria-checked': String(m.id === opts.mode), onclick: function () { opts.mode = m.id; saveOpts(); renderHome(); } },
        h('h3', { text: m.name }),
        h('p', { text: m.tagline }),
        h('div', { class: 'stagechips' }, chips),
        h('div', { class: 'best', text: best[m.id] ? 'Best ' + best[m.id] : 'No score yet' }));
      grid.appendChild(btn);
    });
    var mode = modeById(opts.mode);
    $('#optRounds').hidden = !!mode.endless;
    var seg = $('#roundSeg'); seg.textContent = '';
    CFG.roundOptions.forEach(function (n) {
      seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(n === opts.rounds), text: String(n), onclick: function () { opts.rounds = n; saveOpts(); renderHome(); } }));
    });
    var chips = $('#branchChips'); chips.textContent = '';
    branches.forEach(function (b) {
      var on = opts.branches.indexOf(b) >= 0;
      chips.appendChild(h('li', null, h('button', { type: 'button', 'aria-pressed': String(on), text: b, onclick: function () {
        var i = opts.branches.indexOf(b);
        if (i >= 0) { if (opts.branches.length > 1) opts.branches.splice(i, 1); } else opts.branches.push(b);
        saveOpts(); renderHome();
      } })));
    });
    $('#suggestChk').checked = !!opts.suggest;
    var n = poolFor().length;
    $('#poolInfo').textContent = n + (n === 1 ? ' song' : ' songs') + ' in the pool' + (!mode.endless && n < opts.rounds && n > 0 ? ', so the game will be ' + n + ' rounds' : '');
    $('#startBtn').disabled = n === 0;
    $('#homeMsg').textContent = n === 0 ? 'No songs for the selected branches. Pick another branch or add songs in songs.js.' : '';
  }
  $('#suggestChk').addEventListener('change', function (e) { opts.suggest = e.target.checked; saveOpts(); });
  $('#startBtn').addEventListener('click', startGame);

  /* ---------- game ---------- */
  var G = null, R = null;
  var els = {
    input: $('#ans'), form: $('#ansForm'), label: $('#ansLabel'), feedback: $('#feedback'), status: $('#status'),
    reveal: $('#reveal'), toast: $('#toast'), replay: $('#replayBtn'), skip: $('#skipBtn'),
    guess: $('#guessBtn'), sugg: $('#sugg'), ring: $('#ring'), ringSub: $('#ringSub'),
    stage: $('#gameStage'), controls: $('#gameControls'),
    rvYtWrap: $('#rvYtWrap'), rvYtBox: $('#rvYtBox'), rvYtLink: $('#rvYtLink'), rvStatus: $('#rvStatus'),
    progPlayer: $('#progPlayer'), progUnlock: $('#progUnlock'), progFill: $('#progFill'), progTicks: $('#progTicks'),
    guessRows: $('#guessRows')
  };
  function songSingers(song) {
    var list = [];
    if (singerById[song.singer]) list.push(singerById[song.singer]);
    (song.extraSingers || []).forEach(function (id) {
      if (singerById[id] && list.indexOf(singerById[id]) < 0) list.push(singerById[id]);
    });
    return list;
  }
  function makeGroupAvatar(song) {
    var av = h('div', { class: 'avatar' });
    av.style.background = '#ffffff';
    var img = h('img', { src: 'avatars/hololive.png', alt: song.artist || 'Hololive', loading: 'lazy' });
    img.addEventListener('error', function () {
      var label = (song.artist || 'H').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'H';
      av.style.background = song.artistColor || '#27c6f6';
      av.textContent = label;
    });
    av.appendChild(img);
    return av;
  }
  function makeAvatar(sg) {
    var av = h('div', { class: 'avatar' });
    av.style.background = sg.color || 'var(--sky)';
    var img = h('img', { src: 'avatars/' + sg.id + '.png', alt: sg.en, loading: 'lazy' });
    img.addEventListener('error', function () { av.textContent = sg.en.charAt(0); });
    av.appendChild(img);
    return av;
  }
  function clearRevealVideo() {
    els.rvYtBox.textContent = '';
    els.rvYtWrap.hidden = true;
    els.rvStatus.hidden = true;
    els.reveal.classList.remove('clean');
  }
  var composing = false;
  els.input.addEventListener('compositionstart', function () { composing = true; });
  els.input.addEventListener('compositionend', function () { composing = false; });

  var ProgBar = {
    raf: 0,
    render: function (stages, idx) {
      var max = stages[stages.length - 1] || 1;
      var cur = stages[Math.min(idx, stages.length - 1)] || 0;
      els.progUnlock.style.width = ((cur / max) * 100).toFixed(2) + '%';
      els.progTicks.textContent = '';
      stages.forEach(function (sec, i) {
        var cls = i === idx ? 'now' : (i < idx ? 'unlocked' : '');
        els.progTicks.appendChild(h('span', { class: cls, text: sec + 's' }));
      });
    },
    start: function (clip, stages, idx) {
      var self = this;
      cancelAnimationFrame(this.raf);
      var max = stages[stages.length - 1] || 1;
      var cur = stages[Math.min(idx, stages.length - 1)] || 0;
      var targetPct = (cur / max) * 100;
      (function tick() {
        if (!clip.playing) { els.progFill.style.width = '0%'; return; }
        var elapsed = performance.now() - (clip._startedAt || performance.now());
        var frac = clamp(elapsed / (cur * 1000), 0, 1);
        els.progFill.style.width = (targetPct * frac).toFixed(2) + '%';
        self.raf = requestAnimationFrame(tick);
      })();
    },
    stop: function () {
      cancelAnimationFrame(this.raf);
      els.progFill.style.width = '0%';
    }
  };
  onClipStop = function () {
    ProgBar.stop();
    if (R && isProg(G.mode) && R.phase === 'prog') setControls();
  };

  function startGame() {
    var mode = modeById(opts.mode);
    var pool = poolFor();
    if (!pool.length) return;
    G = {
      mode: mode, pool: pool, queue: shuffle(pool),
      total: mode.endless ? Infinity : Math.min(opts.rounds, pool.length),
      n: 0, score: 0, streak: 0, bestStreak: 0,
      lives: mode.lives || 0, maxLives: mode.lives || 0,
      log: [], errors: 0, singerHits: 0, songHits: 0
    };
    var c = ensureCtx(); if (c && c.resume) c.resume();
    show('game');
    startRound();
  }

  function hud() {
    $('#hudRound').textContent = G.total === Infinity ? String(G.n) : G.n + ' / ' + G.total;
    $('#hudScore').textContent = String(G.score);
    var k3 = $('#hudK3'), v3 = $('#hudStreak');
    k3.textContent = 'Streak';
    v3.className = ''; v3.removeAttribute('aria-label');
    v3.textContent = String(G.streak);
  }

  var toastT = 0;
  function toast(msg) {
    els.toast.textContent = msg; els.toast.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { els.toast.hidden = true; }, 2200);
  }
  function setFeedback(msg, kind) { els.feedback.textContent = msg || ''; els.feedback.className = 'feedback' + (kind ? ' ' + kind : ''); }
  function setStatus(msg) { els.status.textContent = msg; }

  function setReplayLabel(text) {
    var svg = els.replay.querySelector('svg');
    els.replay.textContent = '';
    if (svg) els.replay.appendChild(svg);
    els.replay.appendChild(document.createTextNode(text));
  }

  function renderGuessRows() {
    els.guessRows.textContent = '';
    if (!isProg(G.mode) || !R || R.phase === 'reveal') { els.guessRows.hidden = true; return; }
    els.guessRows.hidden = false;
    var n = G.mode.stages.length;
    for (var i = 0; i < n; i++) {
      var g = R.guesses[i];
      var cls = g ? (g.kind === 'hit' ? 'hit' : g.kind === 'skip' ? 'skip' : 'miss') : (i === R.stage && R.phase === 'prog' ? 'now' : '');
      var idxTxt = g ? (g.kind === 'hit' ? '✓' : g.kind === 'skip' ? '–' : '✕') : String(i + 1);
      var txt = g ? g.text : (i === R.stage ? 'Guess ' + (i + 1) + ' of ' + n + ' (' + G.mode.stages[i] + 's)' : G.mode.stages[i] + 's');
      els.guessRows.appendChild(h('li', { class: cls },
        h('span', { class: 'idx', text: idxTxt }),
        h('span', { class: 'gtxt', text: txt }),
        g && g.clue ? h('span', { class: 'clue', text: g.clue }) : null));
    }
  }

  function setControls() {
    var p = R.phase;
    var prog = isProg(G.mode);
    els.ring.hidden = prog;
    els.progPlayer.hidden = !prog;
    els.replay.disabled = p === 'loading' || p === 'grace';
    if (prog && p === 'prog') {
      var sec = G.mode.stages[R.stage];
      setReplayLabel(R.clip.playing ? 'Stop' : 'Play ' + sec + 's');
      var last = R.stage >= G.mode.stages.length - 1;
      els.skip.textContent = last ? 'Give up' : 'Skip → ' + G.mode.stages[R.stage + 1] + 's';
    } else {
      setReplayLabel('Replay');
      els.skip.textContent = p === 'song' ? 'Skip bonus' : 'Skip';
    }
    var canAnswer = p === 'singer' || p === 'grace' || p === 'song' || p === 'prog';
    els.skip.disabled = !canAnswer;
    els.guess.disabled = !canAnswer;
    els.input.disabled = !canAnswer;
    if (prog) {
      els.label.textContent = 'Search song title or singer';
      els.input.placeholder = 'Type song title, singer, or original artist...';
    } else if (p === 'song') {
      els.label.textContent = 'Bonus: what is the song called?';
      els.input.placeholder = 'Song title in English, romaji, or 日本語';
    } else {
      els.label.textContent = 'Who is singing?';
      els.input.placeholder = 'Singer name in English, romaji, or 日本語';
    }
  }

  async function startRound() {
    if (G.queue.length === 0) G.queue = shuffle(G.pool);
    var song = G.queue.pop();
    G.n++;
    var r = R = {
      song: song, singer: singerById[song.singer], clip: new Clip(song), stage: 0, phase: 'loading', tok: 0,
      pts: { singer: 0, time: 0, streak: 0, song: 0, prog: 0 }, wrong: [],
      guesses: [], guessedIds: {}, singerOK: false, songOK: false, stageHit: null, waitingPlay: false
    };
    liveClip = r.clip;
    hud();
    els.ring.classList.remove('grace', 'low', 'crit');
    els.ringSub.hidden = true;
    clearRevealVideo();
    els.stage.hidden = false; els.controls.hidden = false;
    els.reveal.hidden = true; els.form.hidden = false;
    els.input.value = ''; setFeedback(''); hideSugg(); ProgBar.stop();
    if (isProg(G.mode)) ProgBar.render(G.mode.stages, 0);
    else Timer.idle(G.mode.timer);
    renderGuessRows(); setControls(); setStatus('Loading clip…'); eqState(false);
    try { await r.clip.load(); }
    catch (err) {
      console.error(err);
      if (R !== r) return;
      toast('Could not load audio for "' + displayTitle(song) + '". Skipping.');
      G.n--; G.errors++;
      if (G.errors > 5) { endGame('Too many audio files failed to load. Check the file paths in songs.js.'); return; }
      startRound(); return;
    }
    if (R !== r) return;
    G.errors = 0;
    if (isProg(G.mode)) playProgStage(0);
    else playBlitz(r);
  }

  async function playBlitz(r) {
    r.stage = 0; r.phase = 'singer'; r.waitingPlay = false;
    var tok = ++r.tok, sec = G.mode.stages[0] || 10;
    setControls();
    setFeedback(r.wrong.length ? 'Tried: ' + r.wrong.join(', ') : '');
    setStatus(sec + ' second clip — who is singing?');
    Timer.idle(G.mode.timer);
    try { await r.clip.play(sec); }
    catch (err) {
      console.warn(err);
      if (R !== r || r.tok !== tok) return;
      r.waitingPlay = true;
      setStatus('Your browser blocked audio. Press Replay to start the clip.');
      return;
    }
    if (R !== r || r.tok !== tok || r.phase !== 'singer') return;
    Timer.start(G.mode.timer, function () { enterGrace(r); });
    els.input.focus({ preventScroll: true });
  }

  function enterGrace(r) {
    if (R !== r || r.phase !== 'singer') return;
    r.phase = 'grace'; r.tok++;
    r.clip.stop();
    var grace = G.mode.graceTimer || 3;
    sfx('tick');
    els.ring.classList.add('grace');
    els.ringSub.textContent = 'FINAL';
    els.ringSub.hidden = false;
    setControls();
    setStatus('Clip ended — ' + grace + ' seconds left to guess!');
    Timer.start(grace, function () { finishRound(r, 'timeout'); });
    els.input.focus({ preventScroll: true });
  }

  async function playProgStage(i) {
    var r = R; r.stage = i; r.phase = 'prog';
    var tok = ++r.tok, sec = G.mode.stages[i];
    ProgBar.render(G.mode.stages, i);
    renderGuessRows();
    setControls();
    setStatus('Try ' + (i + 1) + ' of ' + G.mode.stages.length + ' · ' + sec + 's snippet unlocked');
    try {
      await r.clip.play(sec);
      if (R !== r || r.tok !== tok || r.phase !== 'prog') return;
      ProgBar.start(r.clip, G.mode.stages, i);
      setControls();
    } catch (err) {
      console.warn(err);
      if (R === r) setStatus('Press Play ' + sec + 's to hear the snippet.');
    }
    els.input.focus({ preventScroll: true });
  }

  els.replay.addEventListener('click', function () {
    if (!R) return;
    if (isProg(G.mode) && R.phase === 'prog') {
      if (R.clip.playing) { R.clip.stop(); setControls(); return; }
      var sec = G.mode.stages[R.stage];
      R.clip.play(sec).then(function () {
        if (R && R.phase === 'prog') { ProgBar.start(R.clip, G.mode.stages, R.stage); setControls(); }
      }).catch(function (e) { console.warn(e); });
      els.input.focus({ preventScroll: true });
      return;
    }
    if (R.phase === 'singer' && R.waitingPlay) {
      playBlitz(R);
      return;
    }
    var playSec = R.phase === 'reveal' ? CFG.audio.revealPlaySeconds :
      R.phase === 'song' ? CFG.audio.bonusPlaySeconds : (G.mode.stages[R.stage] || 10);
    R.clip.play(playSec).catch(function (e) { console.warn(e); });
    els.input.focus({ preventScroll: true });
  });
  els.skip.addEventListener('click', function () {
    if (!R) return;
    if (R.phase === 'prog') skipProg();
    else if (R.phase === 'singer' || R.phase === 'grace') finishRound(R, 'skip');
    else if (R.phase === 'song') finishRound(R, 'done');
  });
  $('#quitBtn').addEventListener('click', function () {
    Timer.stop(); ProgBar.stop(); clearRevealVideo(); if (R) R.clip.stop(); R = null; G = null; liveClip = null; show('home'); renderHome();
  });

  function award(key, n) { R.pts[key] += n; G.score += n; hud(); }

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!R || composing) return;
    if (R.phase === 'prog') {
      if (suggIdx >= 0 && suggItems[suggIdx]) { guessProg(suggItems[suggIdx]); return; }
      if (suggItems.length === 1) { guessProg(suggItems[0]); return; }
      if (!els.input.value.trim()) return;
      setFeedback(suggItems.length > 1 ? 'Pick the matching cover from the list.' : 'No matching song in the pool.', 'bad');
      return;
    }
    var v = els.input.value.trim();
    if (!v) return;
    if (R.phase === 'singer' || R.phase === 'grace') guessSinger(v);
    else if (R.phase === 'song') guessSong(v);
  });

  function wrongFx() {
    sfx('bad');
    els.input.classList.remove('shake'); void els.input.offsetWidth; els.input.classList.add('shake');
    els.input.select();
  }

  function guessSinger(v) {
    var r = R;
    var ok = songSingers(r.song).some(function (sg) {
      return M.matches(v, sg._aliases, { typo: CFG.typoTolerance });
    });
    if (ok) {
      var st = r.stage;
      r.singerOK = true; r.stageHit = st;
      var timeLeft = r.phase === 'singer' ? Timer.left() : 0;
      Timer.stop();
      els.ring.classList.remove('grace'); els.ringSub.hidden = true;
      G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak); G.singerHits++;
      award('singer', (G.mode.singerPoints || [])[st] || 0);
      var tb = Math.round(timeLeft * (G.mode.timeBonusPerSecond || 0));
      if (tb) award('time', tb);
      var sb = (CFG.scoring.streakBonus || 0) * Math.min(G.streak - 1, CFG.scoring.streakCap || 0);
      if (sb) award('streak', sb);
      sfx('ok'); hideSugg();
      if (G.mode.bonus === false) finishRound(r, 'done'); else enterBonus();
    } else {
      r.wrong.push(v);
      setFeedback('Not quite. Tried: ' + r.wrong.join(', '), 'bad');
      wrongFx();
    }
  }

  function enterBonus() {
    var r = R; r.phase = 'song'; r.tok++;
    els.input.value = '';
    setControls();
    setFeedback('Right singer! The clock is back to ' + CFG.bonusTimer + ' seconds.', 'good');
    setStatus('Bonus round: name the song');
    Timer.start(CFG.bonusTimer, function () { if (R === r && r.phase === 'song') finishRound(r, 'done'); });
    r.clip.play(CFG.audio.bonusPlaySeconds, { resume: true }).catch(function (e) { console.warn(e); });
    els.input.focus({ preventScroll: true });
  }

  function guessSong(v) {
    var r = R;
    if (r.song.ambiguous && !M.matches(v, r.song._cands, { typo: false }) && M.matches(v, r.song.ambiguous.map(M.norm), { typo: false })) {
      els.input.value = '';
      els.input.placeholder = 'Which one...?';
      setFeedback('Which one...?', 'bad');
      wrongFx();
      return;
    }
    if (M.matches(v, r.song._cands, { typo: CFG.typoTolerance, partial: true })) {
      r.songOK = true; G.songHits++;
      award('song', CFG.scoring.songBonus || 0);
      sfx('bonus');
      finishRound(r, 'done');
    } else {
      setFeedback('Not the song title. Try again or skip the bonus.', 'bad');
      wrongFx();
    }
  }

  function guessProg(picked) {
    var r = R;
    if (!r || r.phase !== 'prog') return;
    r.guessedIds[picked.id] = true;
    hideSugg(); els.input.value = ''; setFeedback('');
    var label = displayTitle(picked) + ' — ' + songSingersLabel(picked, true);
    if (picked.id === r.song.id) {
      r.guesses[r.stage] = { kind: 'hit', text: label };
      r.singerOK = true; r.songOK = true; r.stageHit = r.stage;
      G.singerHits++; G.songHits++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
      var pts = (G.mode.stagePoints || [])[r.stage] || 0;
      award('prog', pts);
      sfx('bonus');
      renderGuessRows();
      finishRound(r, 'done');
      return;
    }
    var sameSong = M.norm(displayTitle(picked)) === M.norm(displayTitle(r.song));
    var rSingers = songSingers(r.song);
    var pSingers = songSingers(picked);
    var sameSinger = rSingers.length && pSingers.length
      ? pSingers.some(function (ps) { return rSingers.indexOf(ps) >= 0; })
      : (!!r.song.artist && r.song.artist === picked.artist);
    var clue = sameSong ? 'Same song, wrong singer' : (sameSinger ? 'Right singer, wrong song' : '');
    r.guesses[r.stage] = { kind: 'wrong', text: label, clue: clue };
    sfx('bad');
    if (r.stage < G.mode.stages.length - 1) {
      playProgStage(r.stage + 1);
    } else {
      renderGuessRows();
      finishRound(r, 'missed');
    }
  }

  function skipProg() {
    var r = R;
    if (!r || r.phase !== 'prog') return;
    r.guesses[r.stage] = { kind: 'skip', text: 'Skipped' };
    hideSugg(); els.input.value = ''; setFeedback('');
    if (r.stage < G.mode.stages.length - 1) {
      sfx('tick');
      playProgStage(r.stage + 1);
    } else {
      renderGuessRows();
      finishRound(r, 'skip');
    }
  }

  function finishRound(r, kind) {
    if (R !== r || r.phase === 'reveal') return;
    Timer.stop(); ProgBar.stop(); r.tok++; r.phase = 'reveal';
    els.ring.classList.remove('grace', 'low', 'crit');
    els.ringSub.hidden = true;
    if (!r.singerOK) G.streak = 0;
    var total = r.pts.singer + r.pts.time + r.pts.streak + r.pts.song + r.pts.prog;
    G.log.push({ song: r.song, singer: r.singer, singerOK: r.singerOK, songOK: r.songOK, stage: r.stageHit, pts: total });
    hud(); renderGuessRows(); setControls();
    els.form.hidden = true; hideSugg();
    var statusText = kind === 'timeout' ? 'Time is up' : kind === 'skip' ? 'Skipped' : kind === 'missed' ? 'Out of tries' : 'Round complete';
    setStatus(statusText);
    setFeedback('');
    renderReveal(kind, statusText);
    if (r.song.youtube) {
      r.clip.release();
      els.stage.hidden = true;
      els.controls.hidden = true;
    } else {
      els.stage.hidden = false;
      els.controls.hidden = false;
      r.clip.play(CFG.audio.revealPlaySeconds, { resume: true }).catch(function (e) { console.warn(e); });
      els.replay.disabled = false;
    }
  }

  function songSingersLabel(song, shortMode) {
    if (song.artist) return song.artist + (song.feat ? ' ' + song.feat : '');
    var list = songSingers(song);
    var txt;
    if (shortMode && list.length > 2) txt = list[0].en + ' & ' + (list.length - 1) + ' others';
    else txt = list.length > 3 ? list.map(function (x) { return x.en; }).join(', ') : list.map(function (x) { return x.en; }).join(' & ');
    return txt + (song.feat ? ' ' + song.feat : '');
  }
  function renderReveal(kind, statusText) {
    var r = R, song = r.song;
    var sList = songSingers(song);
    var many = sList.length > 3;
    var who = $('#rvAvatars').parentElement;
    who.classList.toggle('many', many);
    var avs = $('#rvAvatars'); avs.textContent = '';
    avs.classList.toggle('many', many);
    if (sList.length) sList.forEach(function (sg) { avs.appendChild(makeAvatar(sg)); });
    else avs.appendChild(makeGroupAvatar(song));
    var rvCount = $('#rvCount');
    rvCount.textContent = many ? sList.length + ' singers' : '';
    rvCount.hidden = !many;
    var rvEn = $('#rvEn');
    rvEn.classList.toggle('many', many);
    rvEn.textContent = song.artist ? song.artist
      : (many ? sList.map(function (sg) { return sg.en; }).join(', ') : sList.map(function (sg) { return sg.en; }).join(' & '));
    if (song.feat) rvEn.appendChild(h('span', { class: 'feat', text: song.feat }));
    var jpList = sList.map(function (sg) { return Array.isArray(sg.jp) ? sg.jp.join('') : (sg.jp || ''); }).filter(Boolean);
    var rvJp = $('#rvJp');
    rvJp.classList.toggle('many', many);
    rvJp.textContent = song.artist ? (song.artistJp || '') : jpList.join(many ? ', ' : ' & ');
    $('#rvSong').textContent = song.title.en || song.title.jp;
    $('#rvSongJp').textContent = song.title.en && song.title.jp ? song.title.jp : '';
    $('#rvOrig').textContent = song.original ? 'Original: ' + song.original : (song.demo ? 'Demo tone, add your own audio in songs.js' : '');

    clearRevealVideo();
    els.reveal.hidden = false;
    if (song.youtube) {
      els.reveal.classList.add('clean');
      els.rvStatus.textContent = statusText || 'Round complete';
      els.rvStatus.hidden = false;
      els.rvYtLink.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(song.youtube);
      els.rvYtWrap.hidden = false;
      els.rvYtBox.appendChild(h('iframe', {
        referrerpolicy: 'strict-origin-when-cross-origin',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
        allowfullscreen: true,
        title: (song.title.en || song.title.jp) + ' — YouTube',
        src: 'https://www.youtube.com/embed/' + encodeURIComponent(song.youtube) + '?autoplay=1&playsinline=1&iv_load_policy=3&rel=0'
      }));
    }

    var chips = $('#rvChips'); chips.textContent = '';
    function chip(text, cls) { chips.appendChild(h('li', { class: cls || '', text: text })); }
    if (isProg(G.mode)) {
      if (r.singerOK) chip('+' + r.pts.prog + ' (' + G.mode.stages[r.stageHit] + 's · try ' + (r.stageHit + 1) + '/' + G.mode.stages.length + ')', 'gain');
      else chip(kind === 'skip' ? 'Gave up' : 'Missed', 'loss');
    } else {
      if (r.singerOK) chip('+' + r.pts.singer + ' singer', 'gain');
      else chip(kind === 'skip' ? 'Skipped' : 'Missed', 'loss');
      if (r.pts.time) chip('+' + r.pts.time + ' speed', 'gain');
      if (r.pts.streak) chip('+' + r.pts.streak + ' streak x' + G.streak, 'gain');
      if (r.songOK) chip('+' + r.pts.song + ' song', 'gain');
      else if (r.singerOK && G.mode.bonus !== false) chip('Song not named');
    }
    var last = G.total !== Infinity && G.n >= G.total;
    $('#nextBtn').textContent = last ? 'See results' : 'Next round';
    els.reveal.hidden = false;
    $('#nextBtn').focus({ preventScroll: false });
  }

  $('#nextBtn').addEventListener('click', function () {
    if (!R || R.phase !== 'reveal') return;
    clearRevealVideo();
    R.clip.stop();
    var last = G.total !== Infinity && G.n >= G.total;
    if (last) endGame(); else startRound();
  });

  /* ---------- suggestions ---------- */
  var suggItems = [], suggIdx = -1;
  function hideSugg() { els.sugg.hidden = true; els.sugg.textContent = ''; suggItems = []; suggIdx = -1; els.input.removeAttribute('aria-activedescendant'); }
  function showSugg() {
    if (!R) { hideSugg(); return; }
    if (R.phase === 'prog') {
      var q = els.input.value.trim();
      if (!q) { hideSugg(); return; }
      var avail = G.pool.filter(function (s) { return !R.guessedIds[s.id]; });
      suggItems = M.searchSongs(q, avail, singerById, 12);
      els.sugg.textContent = '';
      if (!suggItems.length) { hideSugg(); return; }
      suggItems.forEach(function (song, i) {
        var singerNames = songSingersLabel(song, true);
        els.sugg.appendChild(h('li', { role: 'option', id: 'sg' + i, 'aria-selected': 'false',
          onmousedown: function (e) { e.preventDefault(); pickSugg(i); } },
          h('span', { class: 'sl' },
            h('b', { text: displayTitle(song) }),
            song.title.en && song.title.jp ? h('small', { text: song.title.jp }) : null),
          h('span', { class: 'sr' },
            h('span', { text: singerNames }),
            song.original ? h('small', { text: song.original }) : null)));
      });
      suggIdx = -1; els.sugg.hidden = false;
      return;
    }
    if (!opts.suggest || (R.phase !== 'singer' && R.phase !== 'grace')) { hideSugg(); return; }
    var g = M.norm(els.input.value);
    if (!g) { hideSugg(); return; }
    var inPool = {};
    G.pool.forEach(function (s) {
      inPool[s.singer] = true;
      (s.extraSingers || []).forEach(function (eid) { inPool[eid] = true; });
    });
    suggItems = singers.filter(function (s) { return inPool[s.id] && s._aliases.some(function (a) { return a.indexOf(g) === 0 || (g.length > 2 && a.indexOf(g) >= 0); }); }).slice(0, 6);
    els.sugg.textContent = '';
    if (!suggItems.length) { hideSugg(); return; }
    suggItems.forEach(function (s, i) {
      els.sugg.appendChild(h('li', { role: 'option', id: 'sg' + i, 'aria-selected': 'false',
        onmousedown: function (e) { e.preventDefault(); pickSugg(i); } },
        h('span', { text: s.en }), h('small', { text: Array.isArray(s.jp) ? s.jp.join('') : s.jp })));
    });
    suggIdx = -1; els.sugg.hidden = false;
  }
  function moveSugg(d) {
    if (els.sugg.hidden) return;
    suggIdx = (suggIdx + d + suggItems.length) % suggItems.length;
    $$('li', els.sugg).forEach(function (li, i) { li.setAttribute('aria-selected', String(i === suggIdx)); });
    els.input.setAttribute('aria-activedescendant', 'sg' + suggIdx);
  }
  function pickSugg(i) {
    if (R && R.phase === 'prog') { guessProg(suggItems[i]); return; }
    els.input.value = suggItems[i].en; hideSugg(); els.form.requestSubmit ? els.form.requestSubmit() : els.guess.click();
  }
  els.input.addEventListener('input', showSugg);
  els.input.addEventListener('blur', function () { setTimeout(hideSugg, 120); });
  els.input.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSugg(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSugg(-1); }
    else if (e.key === 'Enter' && suggIdx >= 0) { e.preventDefault(); pickSugg(suggIdx); }
    else if (e.key === 'Escape') hideSugg();
  });

  /* ---------- results ---------- */
  function endGame(note) {
    Timer.stop(); ProgBar.stop(); clearRevealVideo(); if (R) R.clip.stop(); liveClip = null;
    var g = G, mode = g.mode;
    var rounds = g.log.length;
    var best = store.get('best', {});
    var isBest = g.score > (best[mode.id] || 0) && g.score > 0;
    if (isBest) { best[mode.id] = g.score; store.set('best', best); }
    $('#resMode').textContent = mode.name + ' · ' + rounds + ' rounds';
    $('#resTitle').textContent = note ? 'Game stopped' : 'Finished';
    $('#resScore').textContent = String(g.score);
    $('#resBest').textContent = note || (isBest ? 'New best score for this mode.' : (best[mode.id] ? 'Best for this mode: ' + best[mode.id] : ''));
    var stats = $('#resStats'); stats.textContent = '';
    var statRows;
    if (isProg(mode)) {
      var hits = g.log.filter(function (it) { return it.singerOK; });
      var avgTry = hits.length ? (hits.reduce(function (a, b) { return a + b.stage + 1; }, 0) / hits.length).toFixed(1) : '–';
      statRows = [['Solved', hits.length + ' / ' + rounds], ['Avg try', String(avgTry)], ['Best streak', String(g.bestStreak)]];
    } else {
      statRows = [['Singers', g.singerHits + ' / ' + rounds], ['Songs', g.songHits + ' / ' + rounds], ['Best streak', String(g.bestStreak)]];
    }
    statRows.forEach(function (p) {
      stats.appendChild(h('div', null, h('span', { class: 'k', text: p[0] }), h('b', { text: p[1] })));
    });
    var logItems = [];
    var log = $('#resLog'); log.textContent = '';
    g.log.forEach(function (it) {
      var titleMain = displayTitle(it.song);
      var titleSub = it.song.title.en && it.song.title.jp ? ' (' + it.song.title.jp + ')' : '';
      var whoShort = songSingersLabel(it.song, true);
      var songCheck = (!isProg(mode) && it.songOK) ? ' ✓' : '';
      logItems.push({ ok: !!it.singerOK, text: titleMain + titleSub + ' · ' + whoShort + songCheck, pts: '+' + it.pts });
      log.appendChild(h('li', null,
        h('span', { class: 'mark' + (it.singerOK ? ' ok' : ''), 'aria-label': it.singerOK ? 'Correct' : 'Missed', text: it.singerOK ? '✓' : '×' }),
        h('span', { class: 't' }, h('b', { text: titleMain }), titleSub, ' · ', whoShort, songCheck),
        h('span', { class: 'p', text: '+' + it.pts })));
    });
    $('#shareMsg').textContent = '';
    var brand = CFG.title || 'HoloCheck';
    lastResult = {
      brand: brand,
      modeLine: mode.name + ' · ' + rounds + ' rounds',
      title: note ? 'Game stopped' : 'Finished',
      score: String(g.score),
      best: note || (isBest ? 'New best score for this mode.' : (best[mode.id] ? 'Best for this mode: ' + best[mode.id] : '')),
      stats: statRows,
      log: logItems
    };
    lastSummary = isProg(mode)
      ? brand + ', ' + mode.name + ': ' + g.score + ' pts. Solved ' + g.singerHits + '/' + rounds + ', best streak ' + g.bestStreak + '.'
      : brand + ', ' + mode.name + ': ' + g.score + ' pts. Singers ' + g.singerHits + '/' + rounds + ', songs ' + g.songHits + '/' + rounds + ', best streak ' + g.bestStreak + '.';
    show('results');
  }
  var lastSummary = '';
  var lastResult = null;
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    var out = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var next = line + ch;
      if (line && ctx.measureText(next).width > maxW) {
        var sp = line.lastIndexOf(' ');
        if (sp > Math.floor(line.length * 0.45)) {
          out.push(line.slice(0, sp));
          line = line.slice(sp + 1) + ch;
        } else {
          out.push(line);
          line = ch === ' ' ? '' : ch;
        }
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
    return out.length ? out : [''];
  }
  function buildResultBlob(res) {
    return new Promise(function (resolve, reject) {
      if (!res) return reject(new Error('No results yet'));
      var cs = getComputedStyle(document.documentElement);
      var col = function (n, d) { return cs.getPropertyValue(n).trim() || d; };
      var C = {
        bg: col('--bg', '#0C1220'), surface: col('--surface', '#151D31'), surface2: col('--surface-2', '#1E2943'),
        ink: col('--ink', '#EAF0FB'), muted: col('--muted', '#9BAAC6'), line: col('--line', '#27324D'),
        accent: col('--accent', '#27C7FF'), good: col('--good', '#3DD598'), bad: col('--bad', '#FF7070')
      };
      var fDisp = '"Zen Maru Gothic", "Noto Sans JP", system-ui, sans-serif';
      var fBody = '"Noto Sans JP", system-ui, -apple-system, "Segoe UI", sans-serif';
      var fMono = '"DM Mono", ui-monospace, Menlo, monospace';
      var W = 680, pad = 22, cPad = 24, cw = W - pad * 2 - cPad * 2;
      var scale = 2;
      var mCanvas = document.createElement('canvas');
      var mCtx = mCanvas.getContext('2d');
      mCtx.font = '500 14px ' + fBody;
      var textW = cw - 24 - 28 - 12 - 58 - 12;
      var logLayouts = res.log.map(function (it) {
        var lines = wrapLines(mCtx, it.text, textW);
        var rh = Math.max(48, lines.length * 20 + 20);
        return { it: it, lines: lines, h: rh };
      });
      var headerH = 26 + 8 + 40 + 6 + 68 + (res.best ? 26 : 6) + 16 + 68 + 18;
      var logsH = logLayouts.reduce(function (a, b) { return a + b.h + 8; }, 0);
      var cardH = cPad + headerH + logsH + (res.log.length ? 10 : cPad);
      var H = pad * 2 + cardH;

      var cv = document.createElement('canvas');
      cv.width = W * scale;
      cv.height = H * scale;
      var ctx = cv.getContext('2d');
      ctx.scale(scale, scale);

      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      rrect(ctx, pad, pad, W - pad * 2, cardH, 16);
      ctx.fillStyle = C.surface;
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.stroke();

      var x = pad + cPad, y = pad + cPad;
      ctx.textBaseline = 'top';
      ctx.fillStyle = C.accent;
      ctx.font = '700 13px ' + fMono;
      ctx.fillText(res.brand.toUpperCase(), x, y);
      var bw = ctx.measureText(res.brand.toUpperCase()).width;
      ctx.fillStyle = C.muted;
      ctx.font = '500 12px ' + fMono;
      var mTxt = res.modeLine.toUpperCase();
      var mw = ctx.measureText(mTxt).width;
      ctx.fillText(mTxt, Math.max(x + bw + 12, x + cw - mw), y + 1);
      y += 26;

      ctx.fillStyle = C.ink;
      ctx.font = '700 32px ' + fDisp;
      ctx.fillText(res.title, x, y);
      y += 44;

      ctx.font = '500 64px ' + fMono;
      ctx.fillText(res.score, x, y);
      y += 70;

      if (res.best) {
        ctx.fillStyle = C.muted;
        ctx.font = '400 14px ' + fBody;
        ctx.fillText(res.best, x, y);
        y += 28;
      } else {
        y += 8;
      }

      var gap = 12, stW = (cw - gap * (res.stats.length - 1)) / Math.max(1, res.stats.length);
      res.stats.forEach(function (st, idx) {
        var sx = x + idx * (stW + gap);
        rrect(ctx, sx, y, stW, 64, 12);
        ctx.fillStyle = C.surface2;
        ctx.fill();
        ctx.fillStyle = C.muted;
        ctx.font = '700 11px ' + fMono;
        ctx.fillText(st[0].toUpperCase(), sx + 14, y + 12);
        ctx.fillStyle = C.ink;
        ctx.font = '700 21px ' + fDisp;
        ctx.fillText(st[1], sx + 14, y + 31);
      });
      y += 82;

      logLayouts.forEach(function (row) {
        rrect(ctx, x, y, cw, row.h, 12);
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x + 12 + 14, y + row.h / 2, 14, 0, Math.PI * 2);
        ctx.fillStyle = row.it.ok ? C.good : C.bad;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 15px ' + fBody;
        var mk = row.it.ok ? '✓' : '×';
        var mkw = ctx.measureText(mk).width;
        ctx.fillText(mk, x + 26 - mkw / 2, y + row.h / 2 - 9);

        ctx.fillStyle = C.ink;
        ctx.font = '500 14px ' + fBody;
        var ty = y + (row.h - row.lines.length * 20) / 2 + 2;
        row.lines.forEach(function (ln, li) { ctx.fillText(ln, x + 52, ty + li * 20); });

        ctx.font = '500 14px ' + fMono;
        var pw = ctx.measureText(row.it.pts).width;
        ctx.fillText(row.it.pts, x + cw - 12 - pw, y + row.h / 2 - 8);
        y += row.h + 8;
      });

      cv.toBlob(function (blob) {
        if (blob) resolve(blob); else reject(new Error('PNG export failed'));
      }, 'image/png');
    });
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = h('a', { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  $('#againBtn').addEventListener('click', startGame);
  $('#homeBtn').addEventListener('click', function () { show('home'); renderHome(); });
  $('#shareBtn').addEventListener('click', function () {
    if (!lastResult) return;
    var btn = $('#shareBtn');
    btn.disabled = true;
    $('#shareMsg').textContent = 'Generating image…';
    function fallbackDownload() {
      return buildResultBlob(lastResult).then(function (blob) {
        downloadBlob(blob, 'holocheck-result.png');
        $('#shareMsg').textContent = 'Downloaded result image.';
      }).catch(function () {
        return copyText(lastSummary).then(function () { $('#shareMsg').textContent = 'Copied text summary.'; }, function () { $('#shareMsg').textContent = lastSummary; });
      });
    }
    var writeOp;
    try {
      if (navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined') {
        writeOp = navigator.clipboard.write([new ClipboardItem({ 'image/png': buildResultBlob(lastResult) })])
          .then(function () { $('#shareMsg').textContent = 'Copied result image to clipboard.'; })
          .catch(fallbackDownload);
      } else {
        writeOp = fallbackDownload();
      }
    } catch (e) {
      writeOp = fallbackDownload();
    }
    Promise.resolve(writeOp).finally(function () { btn.disabled = false; });
  });

  /* ---------- library ---------- */
  function renderLibrary(status) {
    var list = $('#libList'); list.textContent = '';
    var withFile = songs.filter(function (s) { return s.file; }).length;
    var activeSingers = {};
    songs.forEach(function (s) {
      songSingers(s).forEach(function (sg) { activeSingers[sg.id] = true; });
    });
    var activeCount = Object.keys(activeSingers).length;
    $('#libCount').textContent = songs.length + ' songs by ' + activeCount + ' singers (' + singers.length + ' talents in roster)' + (badSongs.length ? ', ' + badSongs.length + ' entries skipped (see browser console)' : '') + (songs.length - withFile ? ', ' + (songs.length - withFile) + ' using demo tones' : '');
    songs.slice().sort(function (a, b) { return songSingersLabel(a).localeCompare(songSingersLabel(b)); }).forEach(function (s) {
      var sg = singerById[s.singer];
      var sNames = songSingersLabel(s, false);
      var st = !s.file ? ['demo tone', ''] : (status && status[s.id]) || ['not checked', ''];
      var av = sg ? makeAvatar(sg) : makeGroupAvatar(s);
      var badges = (s.tags || []).slice();
      if (s.progressiveOnly) badges.push('Progressive only');
      list.appendChild(h('li', null, av,
        h('div', { class: 't' },
          h('b', { text: displayTitle(s) }),
          s.title.en && s.title.jp ? h('div', { class: 'jp', text: s.title.jp }) : null,
          h('div', { class: 'muted', text: sNames + (s.original ? ' · Original: ' + s.original : '') + (s.file ? ' · ' + s.file : '') }),
          badges.length ? h('div', { class: 'libtags' }, badges.map(function (tg) { return h('span', { class: 'tag acc', text: tg }); })) : null),
        h('span', { class: 'tag ' + st[1], text: st[0] })));
    });
  }
  function probe(song) {
    return new Promise(function (resolve) {
      var el = new Audio(); el.preload = 'metadata';
      var t = setTimeout(function () { resolve(['timed out', 'bad']); }, 6000);
      el.addEventListener('loadedmetadata', function () {
        clearTimeout(t);
        var d = el.duration || 0;
        var warn = typeof song.start === 'number' && song.start > d - 1;
        resolve([warn ? 'start is past the end' : 'ok ' + Math.round(d) + 's', warn ? 'bad' : 'ok']);
      }, { once: true });
      el.addEventListener('error', function () { clearTimeout(t); resolve(['file not found', 'bad']); }, { once: true });
      el.src = song.file;
    });
  }
  $('#checkBtn').addEventListener('click', function () {
    var btn = $('#checkBtn'); btn.disabled = true; btn.textContent = 'Checking…';
    var status = {};
    Promise.all(songs.filter(function (s) { return s.file; }).map(function (s) { return probe(s).then(function (r) { status[s.id] = r; }); }))
      .then(function () { renderLibrary(status); btn.disabled = false; btn.textContent = 'Check audio files'; });
  });
  $('#copyHowto').addEventListener('click', function () {
    var b = $('#copyHowto');
    copyText($('#howtoCode').textContent).then(function () { b.textContent = 'Copied'; }, function () {
      var r = document.createRange(); r.selectNodeContents($('#howtoCode')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected';
    });
    setTimeout(function () { b.textContent = 'Copy example'; }, 1600);
  });

  /* ---------- nav and keys ---------- */
  function goHome() {
    if (currentView === 'game' && G) { Timer.stop(); ProgBar.stop(); clearRevealVideo(); if (R) R.clip.stop(); R = null; G = null; liveClip = null; }
    renderHome(); show('home');
  }
  $('#brandBtn').addEventListener('click', goHome);
  $$('[data-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.nav === 'library') {
        if (currentView === 'game' && G) { Timer.stop(); ProgBar.stop(); clearRevealVideo(); if (R) R.clip.stop(); R = null; G = null; liveClip = null; }
        renderLibrary(); show('library');
      } else {
        goHome();
      }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && currentView === 'game' && R && R.phase === 'reveal' && document.activeElement && document.activeElement.id !== 'nextBtn' && !e.isComposing) {
      $('#nextBtn').click();
    }
  });

  /* ---------- boot ---------- */
  $('#brandTitle').textContent = CFG.title || 'HoloCheck';
  renderVol();
  renderHome();
})();
