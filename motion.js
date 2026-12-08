// Motion v3: reading progress, hero ambience, scroll reveal with stagger, timeline progress,
// number count-up, header hide/show, and pointer-only polish (tilt, spotlight, magnetic buttons).
// Works the same on Chrome, Safari (macOS/iOS), Firefox and Edge. Uses only transform/opacity.
// Content stays fully visible if this file fails to load or the user prefers reduced motion.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  // ---------- Decorative elements (added by JS so the HTML stays clean) ----------
  var hero = document.querySelector('.hero');
  if (hero && !hero.querySelector('.hero-bg')) {
    var bg = document.createElement('div');
    bg.className = 'hero-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="orb o1"></div><div class="orb o2"></div><div class="dots"></div>';
    hero.insertBefore(bg, hero.firstChild);

    var cue = document.createElement('button');
    cue.className = 'scroll-cue';
    cue.setAttribute('aria-label', 'Scroll to About');
    cue.addEventListener('click', function () {
      var t = document.getElementById('about');
      if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    hero.appendChild(cue);

    // Keyword ticker: skill names already listed on the site, shown as a moving band
    var words = ['Inventory Planning', 'SAP MM', 'Demand Forecasting', 'Min-Max & ABC', 'Cycle Counting',
      'Warehouse Management', 'Strategic Sourcing', 'Tendering (RFQ / RFP)', 'Contract Management',
      'Letters of Credit', 'Master Data', 'Power BI', 'Python & SQL'];
    var ticker = document.createElement('div');
    ticker.className = 'ticker';
    ticker.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var k = 0; k < 2; k++) words.forEach(function (w) { html += '<span>' + w + '</span>'; });
    ticker.innerHTML = '<div class="track">' + html + '</div>';
    hero.parentNode.insertBefore(ticker, hero.nextSibling);
  }

  // ---------- Reading-progress bar ----------
  var bar = document.getElementById('progress');
  if (bar && reduce) bar.hidden = true;

  // ---------- Header hide on scroll down, show on scroll up ----------
  var header = document.getElementById('siteHeader');
  var lastY = window.scrollY || 0;

  // ---------- Timeline progress line ----------
  var timeline = document.querySelector('.timeline');
  var tlLine = null, tlItems = [];
  if (timeline && !reduce) {
    tlLine = document.createElement('div');
    tlLine.className = 'tl-progress';
    tlLine.setAttribute('aria-hidden', 'true');
    timeline.insertBefore(tlLine, timeline.firstChild);
    tlItems = Array.prototype.slice.call(timeline.querySelectorAll('.tl-item'));
  }

  var ticking = false;
  function onFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    var vh = window.innerHeight;

    if (bar && !reduce) {
      var max = root.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    }

    if (header && !reduce) {
      var menuOpen = document.body.classList.contains('menu-open');
      if (y > 140 && y > lastY + 4 && !menuOpen) header.classList.add('hide');
      else if (y < lastY - 4 || y <= 140 || menuOpen) header.classList.remove('hide');
      lastY = y;
    }

    if (tlLine) {
      var r = timeline.getBoundingClientRect();
      var p = (vh * 0.6 - r.top) / Math.max(r.height, 1);
      p = Math.max(0, Math.min(1, p));
      tlLine.style.setProperty('--p', p.toFixed(4));
      tlItems.forEach(function (it) {
        var d = it.querySelector('.tl-dot');
        if (!d) return;
        it.classList.toggle('lit', d.getBoundingClientRect().top < vh * 0.6);
      });
    }

    if (heroPar && y < vh) heroPar(y);
  }
  function requestFrame() { if (!ticking) { ticking = true; raf(onFrame); } }

  // Gentle scroll parallax on the hero photo and orbs
  var heroPar = null;
  if (hero && !reduce) {
    var photo = hero.querySelector('.hero-photo');
    var orbs = hero.querySelectorAll('.orb');
    var mx = 0, my = 0, sy = 0;
    var apply = function () {
      if (photo) photo.style.transform = 'translate3d(' + (mx * -10).toFixed(1) + 'px,' + (my * -10 + sy * -0.08).toFixed(1) + 'px,0)';
      if (orbs[0]) orbs[0].style.translate = (mx * 24).toFixed(1) + 'px ' + (my * 24 + sy * 0.15).toFixed(1) + 'px';
      if (orbs[1]) orbs[1].style.translate = (mx * -18).toFixed(1) + 'px ' + (my * -18 - sy * 0.1).toFixed(1) + 'px';
    };
    heroPar = function (y) { sy = y; apply(); };
    if (finePointer) {
      hero.addEventListener('mousemove', function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;
        my = (e.clientY / window.innerHeight - 0.5) * 2;
        raf(apply);
      });
      hero.addEventListener('mouseleave', function () { mx = 0; my = 0; raf(apply); });
    }
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);
  onFrame();

  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('js-motion');

  // ---------- Scroll reveal with stagger among siblings ----------
  var revealSel = [
    'section:not(.hero) .section-head', '.about-card', '.about-text', '.tl-item', '.cs-tabs',
    '.skill-card', '.proj-row', '.edu-card', '.spot', '.train-card',
    '.contact-grid', '.availability', '.contact-downloads',
    '.stats-row .stat', '.tl-stats .chip', '.tl-bullets li', '.contact-item'
  ].join(',');
  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealObs.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll(revealSel).forEach(function (el) {
    if (el.closest('.cs-panel')) return; // panels animate on tab switch
    var sibs = el.parentNode ? Array.prototype.filter.call(el.parentNode.children, function (c) { return c.tagName === el.tagName; }) : [el];
    var i = sibs.indexOf(el);
    el.style.setProperty('--d', Math.min(i * 0.07, 0.49).toFixed(2) + 's');
    el.classList.add('reveal');
    if (el.matches('.about-card, .stats-row .stat')) el.classList.add('reveal-zoom');
    revealObs.observe(el);
  });
  // Nested reveals (chips/bullets inside a timeline item) wait for their parent item
  document.querySelectorAll('.tl-item').forEach(function (item, n) {
    item.style.setProperty('--d', '0s');
  });

  // ---------- Count-up for numbers (final value is already in the HTML) ----------
  var countObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      var el = e.target;
      var final = el.textContent;
      var m = final.match(/^(\D*)([\d,]+)(\D*)$/);
      if (!m) { el.classList.add('done'); return; }
      var target = parseInt(m[2].replace(/,/g, ''), 10);
      var useComma = m[2].indexOf(',') > -1;
      var start = null;
      var fmt = function (n) { return useComma ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(n); };
      var step = function (t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / 1400, 1);
        var eased = 1 - Math.pow(1 - p, 4);
        el.textContent = m[1] + fmt(Math.round(target * eased)) + m[3];
        if (p < 1) raf(step);
        else { el.textContent = final; el.classList.add('done'); }
      };
      raf(step);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.stat .num, .tl-stats .chip b').forEach(function (el) { countObs.observe(el); });

  // ---------- Pointer-only polish ----------
  if (!finePointer) return;

  // 3D tilt + spotlight on cards
  var lightCards = '.edu-card, .cs-col.approach, .tl-stats .chip';
  document.querySelectorAll('.skill-card, .edu-card, .train-card, .spot, .cs-col, .proj-row, .tl-stats .chip').forEach(function (card) {
    card.classList.add('tilt');
    if (card.matches(lightCards)) card.classList.add('light-card');
    var strength = card.matches('.tl-stats .chip') ? 8 : 5;
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--sx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--sy', (py * 100).toFixed(1) + '%');
      card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * strength).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * strength).toFixed(2) + 'deg) translateY(-3px)';
      card.classList.add('hot');
    });
    card.addEventListener('mouseleave', function () {
      card.style.transform = '';
      card.classList.remove('hot');
    });
  });

  // Magnetic buttons
  document.querySelectorAll('.hero .btn, .contact-downloads .btn, .nav-download').forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r = btn.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.style.transform = 'translate3d(' + (dx * 8).toFixed(1) + 'px,' + (dy * 6 - 2).toFixed(1) + 'px,0)';
    });
    btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
  });
})();
