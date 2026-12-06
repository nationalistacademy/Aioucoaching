// Renders the official AIOU resource links on the student dashboard.
//
// Everything here is progressive: the links work with no JavaScript state and
// no network call, and the "last checked" availability badges appear only when
// lms/aiou-links-status.json can be fetched. Nothing is framed or scraped —
// each link opens on AIOU's own domain in a new tab.
(function () {
  'use strict';

  var LINKS = window.AIOU_LINKS || null;
  var EDU = window.AIOU_EDUCATION || null;
  var STORE = window.AIOU_EDUCATION_PROFILE || null;
  var statusPromise = null;

  // The weekly workflow only checks the pages; it does not rewrite the status
  // file. So the badges can quietly age, and an old "reachable" badge would
  // claim more than it knows. Past this age the panel says so explicitly.
  var STALE_DAYS = 21;
  var DAY_MS = 24 * 60 * 60 * 1000;

  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  // The status file is a plain JSON produced by
  // automation/scripts/check-aiou-links.js. A missing or unreadable file is a
  // normal state (fresh clone, Pages deploy without the refresh yet), so it
  // never blocks the links themselves.
  function loadStatus() {
    if (statusPromise) return statusPromise;
    statusPromise = fetch(new URL(LINKS._meta.statusFile, window.location.href).href, { cache: 'no-store' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .catch(function () { return null; });
    return statusPromise;
  }

  function mergedProfile(profile, userId) {
    var data = {};
    var local = STORE && userId ? STORE.read(userId) : null;
    Object.keys(local || {}).forEach(function (key) {
      if (local[key] !== null && local[key] !== undefined && local[key] !== '') data[key] = local[key];
    });
    Object.keys(profile || {}).forEach(function (key) {
      var value = profile[key];
      if (value !== null && value !== undefined && value !== '') data[key] = value;
    });
    return data;
  }

  function levelName(levelId) {
    var level = (EDU && EDU.aiouLevels ? EDU.aiouLevels : []).find(function (item) {
      return item.id === levelId;
    });
    return level ? level.name : '';
  }

  function patternName(patternId) {
    var pattern = (EDU && EDU.assessmentPatterns ? EDU.assessmentPatterns : []).find(function (item) {
      return item.id === patternId;
    });
    return pattern ? pattern.label : '';
  }

  function formatDate(iso) {
    var date = iso ? new Date(iso) : null;
    if (!date || Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Whole days since the status file was produced, or null when it has no
  // usable date.
  function ageInDays(iso) {
    var time = iso ? Date.parse(iso) : NaN;
    if (Number.isNaN(time)) return null;
    return Math.max(0, Math.floor((Date.now() - time) / DAY_MS));
  }

  function statusChip(entry) {
    if (!entry) return '<span class="rsrc-status">Status check nahi hua</span>';
    var checked = formatDate(entry.checkedAt);
    var when = checked ? ' · ' + checked : '';
    if (entry.state === 'ok') return '<span class="rsrc-status is-ok">AIOU page reachable' + when + '</span>';
    if (entry.state === 'warn') return '<span class="rsrc-status is-warn">Certificate warning' + when + '</span>';
    return '<span class="rsrc-status is-bad">Page reachable nahi' + when + '</span>';
  }

  function card(link, data) {
    var relevance = LINKS.relevance(link, data);
    var classes = 'rsrc-card' + (relevance.recommended ? ' is-recommended' : '');
    var meta = [];
    if (link.fileType) meta.push(link.fileType);
    if (link.external) meta.push(new URL(link.url).hostname);
    var parts = [
      '<article class="' + classes + '" data-link-id="' + esc(link.id) + '"' +
        (relevance.recommended ? ' data-recommended="true"' : '') + '>',
      '<h3><a href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(link.title) + ' ↗</a></h3>',
      '<p>' + esc(link.detail) + '</p>'
    ];
    if (relevance.recommended) parts.push('<span class="rsrc-badge">Aap ke liye</span>');
    else if (relevance.reason) parts.push('<span class="rsrc-note">' + esc(relevance.reason) + '</span>');
    if (meta.length) parts.push('<small>' + esc(meta.join(' · ')) + '</small>');
    parts.push('</article>');
    return parts.join('');
  }

  function render(profile, options) {
    var box = document.getElementById((options && options.target) || 'aiouResourcesBox');
    if (!box || !LINKS) return;
    var foot = document.getElementById((options && options.footTarget) || 'aiouResourcesFoot');
    var userId = window.AIOU_CURRENT_USER ? window.AIOU_CURRENT_USER.id : null;
    var data = mergedProfile(profile, userId);
    var primary = LINKS.primaryAssignment(data);
    var intro = [];

    if (!data.education_level) {
      intro.push('<p class="rsrc-intro">Apna level confirm karein to LMS khud aap ke assignment-paper group ka page highlight kar dega. ' +
        '<a href="./onboarding.html">Academic profile complete karein</a>.</p>');
    } else {
      intro.push('<p class="rsrc-intro">Aap ka level: <b>' + esc(levelName(data.education_level)) + '</b>' +
        (data.assessment_pattern ? ' · ' + esc(patternName(data.assessment_pattern)) : '') +
        '. Aap ke liye assignment papers: <a href="' + esc(primary.url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(primary.title) + ' ↗</a></p>');
    }

    var byCategory = LINKS.categories.map(function (category) {
      var items = LINKS.links.filter(function (link) { return link.category === category.id; });
      if (!items.length) return '';
      return '<h3 class="rsrc-group">' + esc(category.label) + '</h3>' +
        items.map(function (link) { return card(link, data); }).join('');
    }).join('');

    box.innerHTML = intro.join('') + '<div class="rsrc-grid">' + byCategory + '</div>';

    loadStatus().then(function (status) {
      if (!status || !status.links) {
        if (foot) {
          foot.textContent = 'Links ka availability status available nahi (status file nahi mili) — har link khud AIOU par khulta hai.';
          foot.classList.add('is-stale');
        }
        return;
      }
      var cards = box.querySelectorAll('.rsrc-card');
      LINKS.links.forEach(function (link, index) {
        var article = cards[index];
        if (!article) return;
        var holder = document.createElement('div');
        holder.innerHTML = statusChip(status.links[link.id]);
        var chip = holder.firstChild;
        if (chip) article.appendChild(chip);
      });

      var checked = formatDate(status.checkedAt);
      var age = ageInDays(status.checkedAt);
      var stale = age === null || age > STALE_DAYS;
      if (stale) {
        var warning = document.createElement('p');
        warning.className = 'rsrc-stale';
        warning.setAttribute('role', 'status');
        warning.textContent = 'Yeh availability status purana hai' +
          (checked ? ' (aakhri check ' + checked + (age === null ? '' : ', ' + age + ' din pehle') + ')' : '') +
          ' — is liye "reachable" badge ko current hone ka yaqeen na samjhein; link khud AIOU par kholein.';
        box.insertBefore(warning, box.firstChild);
      }
      if (foot) {
        foot.classList.toggle('is-stale', stale);
        foot.textContent = stale
          ? 'Link status outdated hai. Refresh karne ke liye `node automation/scripts/check-aiou-links.js --write` chalayein (weekly workflow sirf check karta hai, likhta nahi).'
          : 'Link status AIOU pages se server-side check hua: ' + checked + ' (weekly automation).';
      }
    });
  }

  window.AIOU_RESOURCES = { render: render, mergedProfile: mergedProfile, formatDate: formatDate, ageInDays: ageInDays, staleDays: STALE_DAYS };
})();
