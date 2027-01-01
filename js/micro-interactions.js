/* AIOU Coaching — shared micro-interactions.
   Works on plain HTML pages and inside the Blogger theme.
   Everything is progressive: no JS or reduced motion keeps the page as it is. */
(function () {
  'use strict';
  if (window.__aiouMicro) { return; }
  window.__aiouMicro = true;

  var d = document;
  var body = d.body;
  if (!body) { return; }
  body.classList.add('mi');

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* 1. Reveal on scroll for cards and panels. Skip the home page (#hm) because
        it runs its own .rv reveal, and skip anything already animated. */
  if (!reduce && 'IntersectionObserver' in window && !d.getElementById('hm')) {
    var cards = [];
    each(d.querySelectorAll('.tcard,.card,.panel,.tp-card,.tool-card,.area,.boundary,.pg-card,.bg-archive,.result-card'), function (el) {
      if (cards.length >= 80) { return; }
      if (el.closest('.rv,.mi-reveal,#hm')) { return; }
      cards.push(el);
    });
    each(cards, function (el, i) {
      el.classList.add('mi-reveal');
      el.style.setProperty('--mi-d', (Math.min(i % 6, 6) * 0.06).toFixed(2) + 's');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('mi-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });
    each(cards, function (el) { io.observe(el); });
    /* Safety net: never leave content hidden if the observer stalls. */
    window.setTimeout(function () {
      each(cards, function (el) { el.classList.add('mi-in'); });
    }, 2500);
  }

  /* 2. Smooth open/close for <details> accordions (home page handles its own). */
  if (!reduce && Element.prototype.animate) {
    each(d.querySelectorAll('details'), function (dt) {
      if (dt.closest('#hm')) { return; }
      var sm = dt.querySelector('summary');
      if (!sm || dt.hasAttribute('data-mi-details')) { return; }
      dt.setAttribute('data-mi-details', '1');
      var anim = null;
      sm.addEventListener('click', function (e) {
        if (anim) { return; }
        e.preventDefault();
        var opening = !dt.open;
        var from = dt.offsetHeight;
        var to;
        dt.style.overflow = 'hidden';
        if (opening) {
          dt.open = true;
          to = dt.offsetHeight;
        } else {
          dt.open = false;
          to = dt.offsetHeight;
          dt.open = true;
        }
        try {
          anim = dt.animate({ height: [from + 'px', to + 'px'] }, { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' });
        } catch (err) {
          dt.open = opening;
          dt.style.overflow = '';
          return;
        }
        anim.onfinish = function () {
          dt.open = opening;
          dt.style.overflow = '';
          anim = null;
        };
      });
    });
  }

  /* 3. Reading progress bar, only when the page has no bar of its own. */
  if (!d.getElementById('hm') && !d.querySelector('.aio-progress') && d.querySelector('main')) {
    var bar = d.createElement('div');
    bar.id = 'mi-bar';
    bar.setAttribute('aria-hidden', 'true');
    body.appendChild(bar);
    var busy = false;
    var upd = function () {
      var h = d.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var y = h.scrollTop || body.scrollTop;
      bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
      busy = false;
    };
    window.addEventListener('scroll', function () {
      if (!busy) { busy = true; window.requestAnimationFrame(upd); }
    }, { passive: true });
    upd();
  }

  /* 4. Soft shadow on the sticky header after scroll. */
  var head = d.querySelector('header.site,.site-header,.topbar,#header');
  if (head) {
    var headBusy = false;
    var onScroll = function () {
      if (headBusy) { return; }
      headBusy = true;
      window.requestAnimationFrame(function () {
        body.classList.toggle('mi-scrolled', (window.pageYOffset || d.documentElement.scrollTop || 0) > 8);
        headBusy = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 5. Small status message for copy, download, validation and network events. */
  var toast = d.createElement('div');
  toast.className = 'mi-toast';
  toast.setAttribute('role', 'status');
  body.appendChild(toast);
  var toastTimer;
  var say = function (text) {
    toast.textContent = text;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 2600);
  };
  window.aiouToast = say;

  /* Report a copy only when it really happened. */
  d.addEventListener('copy', function () { say('Copy ho gaya'); });
  var clip = navigator.clipboard;
  if (clip && clip.writeText) {
    var write = clip.writeText.bind(clip);
    clip.writeText = function (text) {
      return write(text).then(function () { say('Copy ho gaya'); });
    };
  }

  /* Download links give a short confirmation on click. */
  d.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a[download]')) {
      say('Download shuru ho raha hai');
    }
  });

  /* Native validation: mark the field and name the problem in the toast. */
  d.addEventListener('invalid', function (e) {
    var el = e.target;
    if (!el || !el.classList) { return; }
    el.classList.add('mi-invalid');
    el.setAttribute('aria-invalid', 'true');
    say('Field check karein');
  }, true);
  d.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.classList && el.classList.contains('mi-invalid') && el.validity && el.validity.valid) {
      el.classList.remove('mi-invalid');
      el.removeAttribute('aria-invalid');
    }
  });

  /* Network state changes get one short message. */
  window.addEventListener('offline', function () { say('Internet band hai'); });
  window.addEventListener('online', function () { say('Internet wapas aa gaya'); });
})();
