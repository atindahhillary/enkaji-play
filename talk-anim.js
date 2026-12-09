/* Talking characters: while a voice plays (enkaji:voice events from sound.js / app.js), the speaker's avatar bobs
   to the real loudness of the clip and shows little sound arcs. Phone text-to-speech gets a gentle CSS chatter. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var ctx = null, an = null, buf = null, srcs = new WeakMap();
  var lastTap = null, img = null, mark = null, who = 'sanau', audio = null, live = false, endT = 0, raf = 0, amp = 0;
  // Read by 3d/labs3d.js so 3D characters can talk too: { on, who, amp }.
  var talk = window.enkajiTalk = { on: false, who: 'sanau', amp: 0 };

  // The AudioContext must be born (or resumed) inside a user gesture or Android keeps it asleep.
  function wake() {
    try {
      if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); }
      if (ctx.state !== 'running') ctx.resume();
    } catch (e) { ctx = null; }
  }
  addEventListener('pointerdown', function (e) { lastTap = e.target; wake(); }, true);
  addEventListener('keydown', function (e) { lastTap = e.target; wake(); }, true);

  // Route the clip through one shared analyser. Only when the context is running: a sleeping
  // context would silence the clip, and an element can be connected only once (hence the WeakMap).
  function tap(a) {
    if (!a || !ctx || ctx.state !== 'running') return false;
    try {
      if (!an) { an = ctx.createAnalyser(); an.fftSize = 256; buf = new Uint8Array(an.fftSize); an.connect(ctx.destination); }
      if (!srcs.has(a)) { var s = ctx.createMediaElementSource(a); s.connect(an); srcs.set(a, s); }
      return true;
    } catch (e) { return false; }
  }

  // Who is speaking on screen: the game host first, else the character nearest the last tap.
  function find() {
    var h = document.querySelector('.host-av .avatar');
    if (h) return h;
    var n = lastTap && lastTap.isConnected ? lastTap : null;
    if (n && n.nodeType !== 1) n = n.parentElement;
    for (var i = 0; n && n !== document.body && i < 6; i++, n = n.parentElement) {
      if (n.matches && n.matches('img.avatar, svg.avatar')) return n;
      var a = n.querySelector && n.querySelector('img.avatar, svg.avatar');
      if (a) return a;
      if (n.matches && n.matches('main, .view, #app')) break;
    }
    return null;
  }

  function attach(el) {
    if (el === img) return;
    detach();
    if (!el || !el.parentElement) return;
    img = el;
    var box = el.parentElement;
    if (getComputedStyle(box).position === 'static') box.classList.add('talk-box');
    mark = document.createElement('span');
    mark.className = 'talk-mark'; mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<i></i><i></i><i></i>';
    // Beside the mouth: right edge of the face, a little below the middle.
    mark.style.left = (el.offsetLeft + el.offsetWidth * .96) + 'px';
    mark.style.top = (el.offsetTop + el.offsetHeight * .42) + 'px';
    mark.style.setProperty('--s', Math.max(.6, Math.min(1.3, el.offsetWidth / 80)).toFixed(2));
    box.appendChild(mark);
    style();
  }
  function style() {
    if (!img) return;
    img.classList.add('talking');
    img.classList.toggle('talk-child', who === 'child');
    img.classList.toggle('talk-chatter', !audio);
  }
  function detach() {
    if (img) { img.classList.remove('talking', 'talk-child', 'talk-chatter'); img.style.removeProperty('--amp'); img.style.removeProperty('--tilt'); }
    if (mark) { if (mark.parentElement) mark.parentElement.classList.remove('talk-box'); mark.remove(); }
    img = mark = null;
  }

  function frame(t) {
    raf = 0;
    if (!live) return;
    if (img && !img.isConnected) { img = null; mark = null; attach(find()); } // the page re-rendered under us
    var target;
    if (audio && an) {
      an.getByteTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
      target = Math.min(1, Math.sqrt(sum / buf.length) * 5);
    } else {
      // Made-up syllables for 3D when there is no signal to read.
      target = .5 + .5 * Math.sin(t / 95) * Math.sin(t / 370);
    }
    amp += (target - amp) * (target > amp ? .55 : .2); // open fast, close soft
    talk.amp = amp;
    if (img && audio && an) {
      img.style.setProperty('--amp', amp.toFixed(3));
      img.style.setProperty('--tilt', (Math.sin(t / 420) * amp).toFixed(3));
    }
    raf = requestAnimationFrame(frame);
  }

  function start(d) {
    clearTimeout(endT);
    who = d.who === 'child' ? 'child' : 'sanau';
    if (ctx && ctx.state === 'suspended') try { ctx.resume(); } catch (e) {} // e.g. back from the background
    audio = d.audio instanceof HTMLMediaElement ? d.audio : null;
    if (audio && !tap(audio)) audio = null;
    live = talk.on = true; talk.who = who;
    var el = find();
    if (el) { if (el === img) style(); else attach(el); } else detach();
    if (!raf && !still.matches) raf = requestAnimationFrame(frame);
  }
  function stop() {
    live = talk.on = false; talk.amp = amp = 0;
    if (raf) cancelAnimationFrame(raf); raf = 0;
    detach();
  }

  addEventListener('enkaji:voice', function (e) {
    var d = e.detail || {};
    try {
      if (d.state === 'start') start(d);
      // A late 'end' from a clip that was already replaced must not silence the new one.
      else if (d.state === 'end' && !(d.audio && audio && d.audio !== audio)) { clearTimeout(endT); endT = setTimeout(stop, 250); } // clips in a row: no flicker between them
    } catch (err) { stop(); }
  });
  // A page that goes to the background stops talking; the next clip starts it again.
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
})();
