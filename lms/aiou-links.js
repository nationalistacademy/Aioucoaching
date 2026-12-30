/* AIOU Coaching — official AIOU resource links shown inside the LMS.
 *
 * Single source for every AIOU page the dashboard links to, so a changed URL is
 * fixed in one place. The pages are opened on aiou.edu.pk / amcr.aiou.edu.pk;
 * nothing here is mirrored, scraped into the page or framed. AIOU's site sends
 * no CORS headers and its framing policy blocks iframes, so "live" content
 * cannot be pulled into a static page from the browser — the availability
 * status instead comes from automation/scripts/check-aiou-links.js, which
 * fetches each page server-side and writes lms/aiou-links-status.json.
 *
 * Loaded as a classic script (window.AIOU_LINKS) and requireable from Node so
 * automation/scripts/check-aiou-links.js and validate-data.js use the same list.
 */
(function (root, factory) {
  'use strict';
  var data = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = data;
  if (root) root.AIOU_LINKS = data;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var meta = {
    schemaVersion: 1,
    lastUpdated: '2026-12-06',
    source: 'https://www.aiou.edu.pk/',
    statusFile: './aiou-links-status.json',
    notes: [
      'These are official AIOU pages. AIOU Coaching links to them and does not host, mirror or re-publish them.',
      'Assignment question papers are published in two groups: SSC/HSSC/Arabic/NFE/French, and Bachelor/ATTC/ADC/ADB/BS/BBA/B.Ed/Post Graduate.',
      'Pages are opened in a new tab, not embedded: aiou.edu.pk sends no CORS headers and its framing policy blocks iframes in other sites.',
      'Availability status is produced by automation/scripts/check-aiou-links.js, which fetches the pages server-side and writes aiou-links-status.json.',
      'No student data is ever sent to AIOU by these links; a student opens a public page in their own browser.',
      'The LMS never stores or asks for AIOU portal credentials: the admission and password-reset pages are opened by the student in their own session.'
    ]
  };

  var categories = [
    { id: 'assignments', label: 'Assignment question papers' },
    { id: 'covering-form', label: 'Assignment submission' },
    { id: 'workshop', label: 'Workshops' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'account', label: 'AIOU LMS account' }
  ];

  // `levels` are AIOU level ids from lms/education-data.js. An empty `levels`
  // means the link is not level-specific. `patternIds` limits a link to an
  // assessment pattern (BBA and above get the workshop/quiz pages highlighted).
  var links = [
    {
      id: 'assignment-papers',
      category: 'assignments',
      title: 'Assignment question papers (AIOU hub)',
      detail: 'Every programme\'s assignment papers, from one official index page.',
      url: 'https://www.aiou.edu.pk/assignments-qp',
      levels: []
    },
    {
      id: 'assignment-papers-group-1',
      category: 'assignments',
      title: 'Assignment papers: SSC, HSSC, Arabic, NFE, French',
      detail: 'Matric, FA/I.Com, Arabic, NFE & Literacy certificate and French online courses.',
      url: 'https://www.aiou.edu.pk/assignmentqponeautumn',
      levels: ['matric', 'intermediate'],
      group: 'one'
    },
    {
      id: 'assignment-papers-group-2',
      category: 'assignments',
      title: 'Assignment papers: Bachelor, BS, BBA, B.Ed, PG',
      detail: 'Bachelor, ATTC, ADC, ADB, BS, BBA, B.Ed and post-graduate programmes.',
      url: 'https://www.aiou.edu.pk/assignmentqptwoautumn',
      levels: [
        'associate-degree', 'bachelor-14', 'bachelor-16', 'bba', 'bed',
        'master', 'mba', 'ms-mphil', 'phd', 'diploma-certificate'
      ],
      group: 'two'
    },
    {
      id: 'assignment-covering-form',
      category: 'covering-form',
      title: 'Assignment covering form (PDF)',
      detail: 'AIOU\'s official covering form to attach with each assignment.',
      url: 'https://www.aiou.edu.pk/sites/default/files/Admission/Download%20Files/Assignment%20Covering%20Form.pdf',
      levels: [],
      fileType: 'PDF'
    },
    {
      id: 'workshop-information',
      category: 'workshop',
      title: 'Workshop information',
      detail: 'Workshop schedule and details. BBA and above require workshop attendance.',
      url: 'https://www.aiou.edu.pk/workshop-information',
      levels: [],
      patternIds: ['workshop-quiz-exam']
    },
    {
      id: 'workshop-info',
      category: 'workshop',
      title: 'Workshop info (short link)',
      detail: 'AIOU\'s second workshop page, used for regional workshop notices.',
      url: 'https://www.aiou.edu.pk/workshop-info',
      levels: [],
      patternIds: ['workshop-quiz-exam']
    },
    {
      id: 'quiz-info',
      category: 'quiz',
      title: 'Quiz information',
      detail: 'Workshop quiz details for BBA and above.',
      url: 'https://www.aiou.edu.pk/quiz-info',
      levels: [],
      patternIds: ['workshop-quiz-exam']
    },
    {
      id: 'admission-portal',
      category: 'account',
      title: 'AIOU admission / enrollment portal',
      detail: 'AIOU ka admission portal (enrollment.aiou.edu.pk): admission status, roll number aur student login.',
      url: 'https://enrollment.aiou.edu.pk/',
      levels: [],
      external: true
    },
    {
      id: 'lms-password-reset',
      category: 'account',
      title: 'AIOU LMS password reset',
      detail: 'AIOU\'s own LMS password reset page on amcr.aiou.edu.pk.',
      url: 'https://amcr.aiou.edu.pk/forgot_lms_password',
      levels: [],
      external: true
    }
  ];

  function categoryById(id) {
    return categories.find(function (category) { return category.id === id; }) || null;
  }

  function levelApplies(link, educationLevel) {
    if (!Array.isArray(link.levels) || !link.levels.length) return true;
    return Boolean(educationLevel) && link.levels.indexOf(educationLevel) !== -1;
  }

  function patternApplies(link, patternId) {
    if (!Array.isArray(link.patternIds) || !link.patternIds.length) return true;
    return Boolean(patternId) && link.patternIds.indexOf(patternId) !== -1;
  }

  // Why a link is (or is not) relevant for the confirmed profile. The UI uses
  // this to mark the matching pages instead of showing eight equal links.
  function relevance(link, profile) {
    var data = profile || {};
    var levelMatch = levelApplies(link, data.education_level);
    var patternMatch = patternApplies(link, data.assessment_pattern);
    var levelSpecific = Array.isArray(link.levels) && link.levels.length > 0;
    var patternSpecific = Array.isArray(link.patternIds) && link.patternIds.length > 0;
    var recommended = (levelSpecific || patternSpecific) && levelMatch && patternMatch;
    var reason = '';
    if (levelSpecific && !levelMatch) {
      reason = data.education_level
        ? 'Aap ke level ke liye nahi'
        : 'Level confirm karne par yeh page select hoga';
    }
    if (patternSpecific && !patternMatch) {
      reason = data.assessment_pattern
        ? 'Sirf workshop + quiz pattern ke liye'
        : 'Assessment pattern confirm karne par highlight hoga';
    }
    return { recommended: recommended, reason: reason };
  }

  // The assignment page the student actually needs, or the hub when the level
  // is not confirmed yet.
  function primaryAssignment(profile) {
    var data = profile || {};
    var match = links.find(function (link) {
      return link.category === 'assignments' && link.group && levelApplies(link, data.education_level);
    });
    return match || links.find(function (link) { return link.id === 'assignment-papers'; });
  }

  return {
    _meta: meta,
    categories: categories,
    links: links,
    categoryById: categoryById,
    relevance: relevance,
    primaryAssignment: primaryAssignment
  };
});
