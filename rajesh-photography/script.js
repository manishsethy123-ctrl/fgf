(function () {
  var body = document.body, loader = document.getElementById('loader'),
      flash = document.getElementById('flash'), ttl = document.getElementById('ttl'),
      cnt = document.getElementById('cnt'), tc = document.getElementById('tc'),
      iris = document.querySelector('.iris'), ticks = document.querySelector('.ticks');

  // lens tick marks
  var NS = 'http://www.w3.org/2000/svg';
  for (var i = 0; i < 60; i++) {
    var l = document.createElementNS(NS, 'line'), long = i % 5 === 0;
    l.setAttribute('x1', 150); l.setAttribute('x2', 150);
    l.setAttribute('y1', 14); l.setAttribute('y2', long ? 30 : 22);
    l.setAttribute('transform', 'rotate(' + i * 6 + ' 150 150)');
    ticks.appendChild(l);
  }

  var DURATION = 4800, start = performance.now();
  function pad(n, w) { return String(n).padStart(w, '0'); }
  function tick(now) {
    var p = Math.min((now - start) / DURATION, 1), e = 1 - Math.pow(1 - p, 3);
    cnt.textContent = pad(Math.round(p * 100), 3);
    var f = Math.round(p * DURATION / 1000 * 24);
    tc.textContent = '00:00:' + pad(Math.floor(f / 24), 2) + ':' + pad(f % 24, 2);
    ttl.style.setProperty('--b', (14 * (1 - e)).toFixed(1) + 'px'); // rack focus
    ttl.style.setProperty('--o', (0.2 + 0.8 * e).toFixed(2));
    iris.style.setProperty('--s', (1.15 - 0.85 * Math.sin(p * Math.PI)).toFixed(2)); // aperture breathes
    if (p < 1) requestAnimationFrame(tick); else shutter();
  }
  function shutter() {
    flash.classList.add('go');
    setTimeout(function () {
      loader.classList.add('open');
      body.classList.remove('locked');
      setTimeout(function () { loader.remove(); flash.remove(); }, 1900);
    }, 120);
  }
  requestAnimationFrame(tick);

  // gallery filter (by category, or by photo/video)
  var tabs = document.querySelectorAll('.tabs button'), figs = document.querySelectorAll('.film figure');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      var f = b.dataset.f;
      figs.forEach(function (g) {
        var show = f === 'all' || g.dataset.c === f || g.dataset.t === f;
        g.classList.toggle('hide', !show);
      });
    });
  });

  // viewer: photos open as images, videos open in a player
  var lb = document.getElementById('lb'), stage = document.getElementById('lbs'),
      cap = document.getElementById('lbc'), list = [], cur = 0, lastFocus = null;
  function embed(u) {
    var m = u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
    if (m) return 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1&rel=0';
    m = u.match(/vimeo\.com\/(\d+)/);
    return m ? 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' : null;
  }
  function bgUrl(el) {
    var m = (el.getAttribute('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/);
    return m ? m[1] : '';
  }
  function show(i) {
    cur = (i + list.length) % list.length;
    var f = list[cur], t = f.dataset.t, src = f.dataset.src, node;
    stage.innerHTML = '';
    if (t === 'video' && src) {
      var e = embed(src);
      if (e) { node = document.createElement('iframe'); node.src = e; node.allow = 'autoplay; fullscreen; picture-in-picture'; node.allowFullscreen = true; }
      else { node = document.createElement('video'); node.src = src; node.controls = true; node.autoplay = true; node.playsInline = true; var p = bgUrl(f); if (p) node.poster = p; }
    } else if (t === 'photo' && (src || bgUrl(f))) {
      node = document.createElement('img'); node.src = src || bgUrl(f); node.alt = f.getAttribute('aria-label');
    } else {
      node = document.createElement('div'); node.className = 'ph ' + f.className.replace('hide', '');
      node.innerHTML = '<span>' + (t === 'video' ? '▶' : '') + '</span><small>' + (t === 'video' ? 'Rajesh\'s video will play here' : 'Rajesh\'s photo will show here') + '</small>';
    }
    stage.appendChild(node);
    cap.textContent = f.querySelector('figcaption').textContent + '  ·  ' + (cur + 1) + ' / ' + list.length;
  }
  function open(f) {
    list = Array.prototype.filter.call(figs, function (g) { return !g.classList.contains('hide'); });
    lastFocus = f; lb.hidden = false; document.body.classList.add('locked');
    show(list.indexOf(f)); document.getElementById('lbx').focus();
  }
  function close() { stage.innerHTML = ''; lb.hidden = true; document.body.classList.remove('locked'); if (lastFocus) lastFocus.focus(); }
  figs.forEach(function (f) {
    f.addEventListener('click', function () { open(f); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(f); } });
  });
  document.getElementById('lbx').addEventListener('click', close);
  document.getElementById('lbp').addEventListener('click', function () { show(cur - 1); });
  document.getElementById('lbn').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === stage) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
  });
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (sx === null) return; var d = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(d) > 60) show(cur + (d < 0 ? 1 : -1));
  });

  // mobile menu
  var menu = document.getElementById('menu'), nav = document.getElementById('nav');
  function toggle(open) { document.body.classList.toggle('menu-open', open); menu.setAttribute('aria-expanded', open); }
  menu.addEventListener('click', function () { toggle(!document.body.classList.contains('menu-open')); });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { toggle(false); }); });
  document.getElementById('yr').textContent = new Date().getFullYear();
})();
