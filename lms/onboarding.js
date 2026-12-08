// LMS academic-profile wizard: confirms institution, board, level and the
// matching assessment pattern, then saves them on the student's profile.
//
// The page sets window.AIOU_PAGE_READY synchronously in its own inline script;
// this file only drives the form after the shared Supabase client is ready.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var EDU = window.AIOU_EDUCATION || null;
  var REGISTRY = window.AIOU_PROGRAMMES || null;
  var STORE = window.AIOU_EDUCATION_PROFILE || null;
  var form = $('profileForm');
  var statusBox = $('status');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.ob-step'));
  var progressItems = Array.prototype.slice.call(document.querySelectorAll('[data-progress]'));
  var backButton = $('backBtn');
  var nextButton = $('nextBtn');
  var saveButton = $('saveBtn');
  var stepIndex = 0;
  var client = null;
  var user = null;
  var redirecting = false;

  function setStatus(message, tone) {
    statusBox.textContent = message || '';
    statusBox.dataset.tone = tone || 'info';
    statusBox.hidden = !message;
  }

  function option(value, label) {
    var node = document.createElement('option');
    node.value = value;
    node.textContent = label;
    return node;
  }

  function fillSelect(select, items, placeholder) {
    select.textContent = '';
    if (placeholder) select.appendChild(option('', placeholder));
    items.forEach(function (item) { select.appendChild(option(item.value, item.label)); });
  }

  function fillDatalist(list, values) {
    if (!list) return;
    list.textContent = '';
    values.forEach(function (value) {
      var node = document.createElement('option');
      node.value = value;
      list.appendChild(node);
    });
  }

  function levelById(id) {
    return (EDU.aiouLevels || []).find(function (level) { return level.id === id; }) || null;
  }

  function findPattern(id) {
    return (EDU.assessmentPatterns || []).find(function (pattern) { return pattern.id === id; }) || null;
  }

  // AIOU: the level decides. Other institutions: their own semester system,
  // except BBA+ where a workshop/quiz component is expected.
  function currentPattern() {
    var level = levelById($('level').value);
    if (!level) return null;
    var type = $('institutionType').value;
    if (type === 'aiou') return findPattern(level.patternId);
    if (type === 'open-university') {
      return findPattern(level.patternId === 'workshop-quiz-exam' ? 'workshop-quiz-exam' : 'assignments-exams-open');
    }
    if (level.patternId === 'workshop-quiz-exam') return findPattern('workshop-quiz-exam');
    return findPattern('semester-exams');
  }

  function renderPattern() {
    var card = $('patternCard');
    var pattern = currentPattern();
    card.textContent = '';
    if (!pattern) { card.hidden = true; return; }
    card.hidden = false;
    var badge = document.createElement('span');
    badge.className = 'ob-badge';
    badge.textContent = pattern.badge;
    var title = document.createElement('b');
    title.textContent = pattern.label;
    var detail = document.createElement('p');
    detail.textContent = pattern.detail;
    var applies = document.createElement('small');
    applies.textContent = 'Lagta hai: ' + pattern.appliesTo;
    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(detail);
    card.appendChild(applies);
  }

  function refreshInstitutionSuggestions() {
    var type = $('institutionType').value;
    var names = [];
    if (type === 'aiou') {
      names = (EDU.universities || [])
        .filter(function (university) { return university.id === 'aiou'; })
        .map(function (university) { return university.name; });
    } else if (type === 'university' || type === 'open-university') {
      names = (EDU.universities || []).map(function (university) { return university.name; });
    }
    fillDatalist($('institutionOptions'), names);

    var boardNames = (EDU.boards || []).map(function (board) { return board.name; });
    var noBoard = type === 'university' || type === 'open-university';
    fillDatalist($('boardOptions'), noBoard ? [] : boardNames);
    $('boardField').hidden = noBoard;

    var hints = {
      aiou: 'AIOU distance learning: matric se PhD tak; books, assignments aur exams.',
      school: 'School ka poora naam likhein, phir board (BISE/FBISE) chunein.',
      college: 'College ka poora naam likhein, phir board (BISE/FBISE) chunein.',
      'open-university': 'Open/distance university ka naam likhein; assignments aur projects LMS par jama hote hain.',
      university: 'Apni university ka naam list se chunein ya khud likhein; board ki zaroorat nahi.'
    };
    $('institutionHint').textContent = hints[type] || hints.university;

    if (type === 'aiou' && !$('boardName').value.trim()) {
      var aiouBoard = (EDU.boards || []).find(function (board) { return board.id === 'aiou-board'; });
      if (aiouBoard) $('boardName').value = aiouBoard.name;
    }
  }

  function refreshLevels() {
    fillSelect($('level'), (EDU.aiouLevels || []).map(function (level) {
      return { value: level.id, label: level.name + ' · ' + level.yearsOfEducation + ' years' };
    }), 'Select level');
  }

  // Suggestions come from the single programme registry
  // (data/programmes.json -> lms/programmes-registry.js), filtered by the
  // registry level groups this wizard level maps to.
  function refreshProgrammeSuggestions() {
    var level = levelById($('level').value);
    var groups = level && Array.isArray(level.programmeLevels) ? level.programmeLevels : [];
    var entries = REGISTRY && Array.isArray(REGISTRY.programmes) ? REGISTRY.programmes : [];
    var names = entries
      .filter(function (entry) { return groups.indexOf(entry.level) !== -1; })
      .map(function (entry) { return entry.name; });
    fillDatalist($('programmeOptions'), names);
  }

  function showStep(index) {
    stepIndex = Math.max(0, Math.min(steps.length - 1, index));
    steps.forEach(function (step, position) { step.hidden = position !== stepIndex; });
    progressItems.forEach(function (item, position) {
      item.classList.toggle('is-active', position === stepIndex);
      item.classList.toggle('is-done', position < stepIndex);
      if (position === stepIndex) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    backButton.hidden = stepIndex === 0;
    nextButton.hidden = stepIndex === steps.length - 1;
    saveButton.hidden = stepIndex !== steps.length - 1;
    var heading = steps[stepIndex].querySelector('h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  function fail(field, message) {
    setStatus(message, 'error');
    if (field && typeof field.focus === 'function') field.focus();
    return false;
  }

  function validateStep(index) {
    if (index === 0) {
      if (!$('institutionType').value) return fail($('institutionType'), 'Institution type select karein.');
      if (!$('institutionName').value.trim()) return fail($('institutionName'), 'Institution ka naam likhein.');
    }
    if (index === 1) {
      if (!$('level').value) return fail($('level'), 'Apna education level select karein.');
    }
    return true;
  }

  function validateAll() {
    if (!validateStep(0)) { showStep(0); return false; }
    if (!validateStep(1)) { showStep(1); return false; }
    return true;
  }

  function buildPayload() {
    var level = levelById($('level').value);
    var pattern = currentPattern();
    var type = $('institutionType').value;
    return {
      institution_type: type || null,
      institution_name: $('institutionName').value.trim() || null,
      board_name: type === 'university' ? null : ($('boardName').value.trim() || null),
      city: $('city').value.trim() || null,
      education_level: $('level').value || null,
      assessment_pattern: pattern ? pattern.id : null,
      student_id: $('studentId').value.trim() || null,
      programme: $('programme').value.trim() || (level ? level.name : null),
      semester_label: $('semesterLabel').value.trim() || null,
      tutor_name: $('tutorName').value.trim() || null,
      aiou_portal_url: $('aiouPortalUrl').value.trim() || null,
      onboarding_completed_at: new Date().toISOString()
    };
  }

  function goToDashboard() {
    if (redirecting) return;
    redirecting = true;
    window.location.replace(new URL('./dashboard.html', window.location.href).href);
  }

  function prefill(merged) {
    var type = merged.institution_type || 'university';
    var knownType = Array.prototype.some.call($('institutionType').options, function (entry) {
      return entry.value === type;
    });
    if (!knownType) type = 'university';
    $('institutionType').value = type;
    refreshInstitutionSuggestions();

    var values = {
      institutionName: merged.institution_name,
      boardName: merged.board_name,
      city: merged.city,
      level: merged.education_level,
      programme: merged.programme,
      studentId: merged.student_id,
      semesterLabel: merged.semester_label,
      tutorName: merged.tutor_name,
      aiouPortalUrl: merged.aiou_portal_url
    };

    if (values.level && levelById(values.level)) $('level').value = values.level;
    refreshProgrammeSuggestions();

    Object.keys(values).forEach(function (id) {
      var value = values[id];
      if (value !== null && value !== undefined && String(value).trim() !== '') $(id).value = value;
    });

    if (type === 'aiou' && !$('boardName').value.trim()) refreshInstitutionSuggestions();
    renderPattern();
  }

  async function boot() {
    if (!EDU || !STORE) {
      setStatus('Education directory load nahi hui. Page refresh karein.', 'error');
      return;
    }
    if (!form) return;

    fillSelect($('institutionType'), EDU.institutionTypes.map(function (type) {
      return { value: type.id, label: type.label };
    }), 'Select institution type');
    refreshLevels();
    fillDatalist($('cityOptions'), EDU.cities || []);
    refreshInstitutionSuggestions();

    $('institutionType').addEventListener('change', function () {
      refreshInstitutionSuggestions();
      renderPattern();
    });
    $('level').addEventListener('change', function () {
      refreshProgrammeSuggestions();
      renderPattern();
    });
    $('institutionName').addEventListener('change', function () {
      if ($('institutionType').value !== 'university') return;
      var match = (EDU.universities || []).find(function (university) {
        return university.name === $('institutionName').value.trim();
      });
      if (match && !$('city').value.trim()) $('city').value = match.city;
    });

    nextButton.addEventListener('click', function () {
      setStatus('');
      if (!validateStep(stepIndex)) return;
      showStep(stepIndex + 1);
      renderPattern();
    });
    backButton.addEventListener('click', function () {
      setStatus('');
      showStep(stepIndex - 1);
    });

    if (!window.AIOU_SUPABASE_READY) {
      setStatus('Login service load nahi hui. Page refresh karein.', 'error');
      return;
    }
    try { client = await window.AIOU_SUPABASE_READY; } catch (error) { client = null; }
    if (!client) {
      setStatus('Login service load nahi hui. Internet connection check karke page refresh karein.', 'error');
      return;
    }

    var authResult = null;
    try { authResult = await client.auth.getUser(); } catch (error) { authResult = { data: {}, error: error }; }
    if (!authResult || authResult.error || !authResult.data || !authResult.data.user) {
      window.location.replace(new URL('./signin-signup.html', window.location.href).href);
      return;
    }
    user = authResult.data.user;

    var profile = null;
    try {
      var result = await client.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (!result.error) profile = result.data;
    } catch (error) {
      profile = null;
    }

    prefill(STORE.merge(profile, user.id));
    showStep(0);
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!user || !client) {
      setStatus('Account load nahi hua. Page refresh karein.', 'error');
      return;
    }
    if (!validateAll()) return;

    var payload = buildPayload();
    var base = { student_id: payload.student_id, programme: payload.programme };
    saveButton.disabled = true;
    saveButton.textContent = 'Saving…';
    setStatus('');

    try {
      var result = await client.from('profiles').update(payload).eq('id', user.id);
      if (result.error && STORE.isMissingColumnError(result.error)) {
        var fallback = await client.from('profiles').update(base).eq('id', user.id);
        if (fallback.error) throw fallback.error;
        STORE.write(user.id, payload);
        setStatus('Student ID aur programme server par save ho gaye. Institution, board aur level is device par mehfooz hain — poora save karne ke liye database migration apply karna hoga.', 'warn');
      } else if (result.error) {
        throw result.error;
      } else {
        STORE.clear(user.id);
        setStatus('Academic profile save ho gaya. Dashboard khul raha hai…', 'success');
      }
      window.setTimeout(goToDashboard, 1200);
    } catch (error) {
      setStatus('Save nahi ho saka: ' + (error && error.message ? error.message : 'unknown error') + ' — dobara koshish karein.', 'error');
      saveButton.disabled = false;
      saveButton.textContent = 'Save profile';
    }
  });

  boot();
})();
