/* AIOU Coaching — Pakistan education directory + AIOU level structure.
 *
 * Shared by the LMS onboarding wizard and the dashboard. This is a curated
 * starter directory, not an official register: institution and board names are
 * suggestions, and a student can always type their own. No fees, dates,
 * eligibility or affiliation is asserted here.
 *
 * The assessment rule below (matric to 14 years of education = assignments +
 * exams; BBA and above = workshop + quiz + exam) is the owner-stated rule and
 * still needs verification against the current AIOU prospectus.
 *
 * Loaded as a classic script (window.AIOU_EDUCATION) and requireable from Node
 * so automation/scripts/validate-data.js can check it.
 */
(function (root, factory) {
  'use strict';
  var data = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = data;
  if (root) root.AIOU_EDUCATION = data;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var meta = {
    schemaVersion: 1,
    lastUpdated: '2026-12-06',
    scope: 'Multi-university education directory (Pakistan + distance/online) + assessment structure',
    status: 'curated-starter',
    officialLinks: {
      aiou: 'https://www.aiou.edu.pk/',
      hec: 'https://www.hec.gov.pk/'
    },
    notes: [
      'Institution and board names are a curated starter list, not an exhaustive or officially verified register; students can type their own institution.',
      'The AIOU assessment rule (matric to 14 years = assignments + exams; BBA and above = workshop + quiz + exam) is the owner-stated rule and still needs verification against the current AIOU prospectus.',
      'Board and university entries list a home institution only; they do not imply any partnership with AIOU Coaching.',
      'Default institution type is a generic university; AIOU is one selectable option, not the assumed default.',
      'No third-party student portal is scraped, embedded or auto-filled: AIOU portal details are confirmed by the student.',
      'Programme suggestions come from the existing registry in data/programmes.json, generated into lms/programmes-registry.js; this file only maps each wizard level to registry level groups.'
    ]
  };

  // AIOU's two distance-learning assessment shapes, plus the generic semester
  // system used by schools, colleges and universities outside AIOU.
  var assessmentPatterns = [
    {
      id: 'assignments-exams',
      label: 'Assignments + exams',
      badge: 'AIOU',
      detail: 'Set books, tutor-marked assignments (TMA) aur final exams. Workshop/quiz lazmi nahi.',
      appliesTo: 'Matric se 14 years of education tak (Matric, FA/I.Com, Associate Degree, BA/BSc, BS, B.Ed, MA/MSc, diplomas)'
    },
    {
      id: 'workshop-quiz-exam',
      label: 'Workshop + quiz + exam',
      badge: 'BBA+',
      detail: 'Workshop attendance, workshop quiz aur final exam — assignments ke sath.',
      appliesTo: 'BBA aur us se aage (MBA, MS/MPhil, PhD)'
    },
    {
      id: 'assignments-exams-open',
      label: 'Assignments (TMA/LMS) + exams',
      badge: 'Open',
      detail: 'LMS/TMA assignments aur final exams; workshop ya quiz ho to institution khud declare karti hai.',
      appliesTo: 'Open / distance universities (LMS-based coursework)'
    },
    {
      id: 'semester-exams',
      label: 'Semester system (institution ka apna)',
      badge: 'Other',
      detail: 'Institution apne semester, mid-term/final exams aur internal assessment khud declare karti hai.',
      appliesTo: 'AIOU ke ilawa school, college aur university'
    }
  ];

  // Complete AIOU ladder from Matric to PhD, with the assessment shape that the
  // owner described for each step.
  var aiouLevels = [
    {
      id: 'matric',
      name: 'Matric (SSC)',
      yearsOfEducation: 10,
      patternId: 'assignments-exams',
      programmeLevels: ['Matric'],
      note: 'AIOU distance Matric; books + assignments + final exams.'
    },
    {
      id: 'intermediate',
      name: 'Intermediate (HSSC)',
      yearsOfEducation: 12,
      patternId: 'assignments-exams',
      programmeLevels: ['Intermediate'],
      note: 'FA / I.Com; books + assignments + final exams.'
    },
    {
      id: 'associate-degree',
      name: 'Associate Degree (2 years)',
      yearsOfEducation: 14,
      patternId: 'assignments-exams',
      programmeLevels: ['Associate Degree'],
      note: '14 years of education tak assignments + exams ka same pattern.'
    },
    {
      id: 'bachelor-14',
      name: 'Bachelor / BA-BSc (14 years)',
      yearsOfEducation: 14,
      patternId: 'assignments-exams',
      programmeLevels: ['Bachelor'],
      note: '2-year bachelor after Intermediate; assignments + final exams.'
    },
    {
      id: 'bachelor-16',
      name: 'BS / 4-year Bachelor (16 years)',
      yearsOfEducation: 16,
      patternId: 'assignments-exams',
      programmeLevels: ['Bachelor'],
      note: 'AIOU BS programmes bhi assignments + final exams par chalte hain.'
    },
    {
      id: 'bed',
      name: 'B.Ed (Teacher Education)',
      yearsOfEducation: 16,
      patternId: 'assignments-exams',
      programmeLevels: ['B.Ed'],
      note: 'Teacher-education ladder; assignments + final exams.'
    },
    {
      id: 'master',
      name: 'Master (MA / MSc / M.Com)',
      yearsOfEducation: 16,
      patternId: 'assignments-exams',
      programmeLevels: ['Master'],
      note: 'MBA is different: workshop + quiz + exam.'
    },
    {
      id: 'bba',
      name: 'BBA (4 years)',
      yearsOfEducation: 16,
      patternId: 'workshop-quiz-exam',
      programmeLevels: ['Bachelor'],
      note: 'BBA se workshop, quiz aur exam wala pattern shuru hota hai.'
    },
    {
      id: 'mba',
      name: 'MBA',
      yearsOfEducation: 18,
      patternId: 'workshop-quiz-exam',
      programmeLevels: ['Master'],
      note: 'Workshop + workshop quiz + final exam.'
    },
    {
      id: 'ms-mphil',
      name: 'MS / MPhil',
      yearsOfEducation: 18,
      patternId: 'workshop-quiz-exam',
      programmeLevels: ['MPhil'],
      note: 'Course work ke sath workshop, quiz aur exam; research thesis alag.'
    },
    {
      id: 'phd',
      name: 'PhD',
      yearsOfEducation: 20,
      patternId: 'workshop-quiz-exam',
      programmeLevels: ['PhD'],
      note: 'Course work, workshop/quiz aur comprehensive exam; thesis alag.'
    },
    {
      id: 'diploma-certificate',
      name: 'Diploma / PGD / Certificate',
      yearsOfEducation: 14,
      patternId: 'assignments-exams',
      programmeLevels: ['Certificate / Diploma', 'Short Course'],
      note: 'Programme ke hisaab se workshop ho sakta hai; department se confirm karein.'
    }
  ];

  // Default is a generic university: AIOU is one option, not the assumed one.
  var institutionTypes = [
    { id: 'university', label: 'University / degree-awarding institute' },
    { id: 'open-university', label: 'Open / distance university (LMS assignments)' },
    { id: 'college', label: 'College (Intermediate / FA / I.Com / A-Level)' },
    { id: 'school', label: 'School (Matric / O-Level)' },
    { id: 'aiou', label: 'AIOU (Allama Iqbal Open University)' }
  ];

  // Provincial and federal examination boards. kind: school | intermediate |
  // technical | distance.
  var boards = [
    { id: 'fbise', name: 'Federal Board of Intermediate and Secondary Education (FBISE), Islamabad', kind: 'intermediate', province: 'Federal', city: 'Islamabad' },
    { id: 'aiou-board', name: 'Allama Iqbal Open University (AIOU) Matric/FA, Islamabad', kind: 'distance', province: 'Federal', city: 'Islamabad' },
    { id: 'bise-lahore', name: 'BISE Lahore', kind: 'intermediate', province: 'Punjab', city: 'Lahore' },
    { id: 'bise-gujranwala', name: 'BISE Gujranwala', kind: 'intermediate', province: 'Punjab', city: 'Gujranwala' },
    { id: 'bise-rawalpindi', name: 'BISE Rawalpindi', kind: 'intermediate', province: 'Punjab', city: 'Rawalpindi' },
    { id: 'bise-faisalabad', name: 'BISE Faisalabad', kind: 'intermediate', province: 'Punjab', city: 'Faisalabad' },
    { id: 'bise-sargodha', name: 'BISE Sargodha', kind: 'intermediate', province: 'Punjab', city: 'Sargodha' },
    { id: 'bise-multan', name: 'BISE Multan', kind: 'intermediate', province: 'Punjab', city: 'Multan' },
    { id: 'bise-bahawalpur', name: 'BISE Bahawalpur', kind: 'intermediate', province: 'Punjab', city: 'Bahawalpur' },
    { id: 'bise-dg-khan', name: 'BISE Dera Ghazi Khan', kind: 'intermediate', province: 'Punjab', city: 'Dera Ghazi Khan' },
    { id: 'bise-sahiwal', name: 'BISE Sahiwal', kind: 'intermediate', province: 'Punjab', city: 'Sahiwal' },
    { id: 'bsek-karachi', name: 'Board of Secondary Education Karachi (BSEK)', kind: 'school', province: 'Sindh', city: 'Karachi' },
    { id: 'bise-hyderabad', name: 'BISE Hyderabad', kind: 'intermediate', province: 'Sindh', city: 'Hyderabad' },
    { id: 'bise-sukkur', name: 'BISE Sukkur', kind: 'intermediate', province: 'Sindh', city: 'Sukkur' },
    { id: 'bise-larkana', name: 'BISE Larkana', kind: 'intermediate', province: 'Sindh', city: 'Larkana' },
    { id: 'bise-mirpur-khas', name: 'BISE Mirpur Khas', kind: 'intermediate', province: 'Sindh', city: 'Mirpur Khas' },
    { id: 'bise-shaheed-benazirabad', name: 'BISE Shaheed Benazirabad', kind: 'intermediate', province: 'Sindh', city: 'Shaheed Benazirabad' },
    { id: 'bise-peshawar', name: 'BISE Peshawar', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Peshawar' },
    { id: 'bise-abbottabad', name: 'BISE Abbottabad', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Abbottabad' },
    { id: 'bise-malakand', name: 'BISE Malakand', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Chakdara' },
    { id: 'bise-swat', name: 'BISE Swat', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Mingora (Swat)' },
    { id: 'bise-mardan', name: 'BISE Mardan', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Mardan' },
    { id: 'bise-kohat', name: 'BISE Kohat', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Kohat' },
    { id: 'bise-bannu', name: 'BISE Bannu', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Bannu' },
    { id: 'bise-dikhan', name: 'BISE Dera Ismail Khan', kind: 'intermediate', province: 'Khyber Pakhtunkhwa', city: 'Dera Ismail Khan' },
    { id: 'bise-quetta', name: 'BISE Quetta', kind: 'intermediate', province: 'Balochistan', city: 'Quetta' },
    { id: 'bise-turbat', name: 'BISE Turbat', kind: 'intermediate', province: 'Balochistan', city: 'Turbat' },
    { id: 'bise-khuzdar', name: 'BISE Khuzdar', kind: 'intermediate', province: 'Balochistan', city: 'Khuzdar' },
    { id: 'bise-mirpur', name: 'BISE Mirpur (AJK)', kind: 'intermediate', province: 'Azad Jammu and Kashmir', city: 'Mirpur' },
    { id: 'bise-muzaffarabad', name: 'BISE Muzaffarabad (AJK)', kind: 'intermediate', province: 'Azad Jammu and Kashmir', city: 'Muzaffarabad' },
    { id: 'bise-gilgit', name: 'BISE Gilgit-Baltistan', kind: 'intermediate', province: 'Gilgit-Baltistan', city: 'Gilgit' },
    { id: 'pbte-lahore', name: 'Punjab Board of Technical Education (PBTE), Lahore', kind: 'technical', province: 'Punjab', city: 'Lahore' },
    { id: 'sbte-karachi', name: 'Sindh Board of Technical Education (SBTE), Karachi', kind: 'technical', province: 'Sindh', city: 'Karachi' },
    { id: 'kpbte-peshawar', name: 'Khyber Pakhtunkhwa Board of Technical Education (KPBTE), Peshawar', kind: 'technical', province: 'Khyber Pakhtunkhwa', city: 'Peshawar' }
  ];

  // Major HEC-recognised universities. sector: public | private.
  var universities = [
    { id: 'awkum', name: 'Abdul Wali Khan University Mardan', shortName: 'AWKUM', city: 'Mardan', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'aku', name: 'Aga Khan University', shortName: 'AKU', city: 'Karachi', province: 'Sindh', sector: 'private' },
    { id: 'air-university', name: 'Air University', shortName: 'Air University', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'aiou', name: 'Allama Iqbal Open University (AIOU)', shortName: 'AIOU', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'bacha-khan', name: 'Bacha Khan University', shortName: 'BKUC', city: 'Charsadda', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'bzu', name: 'Bahauddin Zakariya University', shortName: 'BZU', city: 'Multan', province: 'Punjab', sector: 'public' },
    { id: 'bahria', name: 'Bahria University', shortName: 'Bahria', city: 'Islamabad', province: 'Federal', sector: 'private' },
    { id: 'buet-khuzdar', name: 'Balochistan University of Engineering and Technology', shortName: 'BUET Khuzdar', city: 'Khuzdar', province: 'Balochistan', sector: 'public' },
    { id: 'buitems', name: 'Balochistan University of Information Technology, Engineering and Management Sciences (BUITEMS)', shortName: 'BUITEMS', city: 'Quetta', province: 'Balochistan', sector: 'public' },
    { id: 'cust', name: 'Capital University of Science and Technology', shortName: 'CUST', city: 'Islamabad', province: 'Federal', sector: 'private' },
    { id: 'comsats', name: 'COMSATS University Islamabad', shortName: 'COMSATS', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'duhs', name: 'Dow University of Health Sciences', shortName: 'DUHS', city: 'Karachi', province: 'Sindh', sector: 'public' },
    { id: 'fjmc', name: 'Fatima Jinnah Medical University', shortName: 'FJMU', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'fuuast', name: 'Federal Urdu University of Arts, Science and Technology', shortName: 'FUUAST', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'gomal', name: 'Gomal University', shortName: 'Gomal', city: 'Dera Ismail Khan', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'gcuf', name: 'Government College University Faisalabad', shortName: 'GCUF', city: 'Faisalabad', province: 'Punjab', sector: 'public' },
    { id: 'gcu-lahore', name: 'Government College University Lahore', shortName: 'GCU Lahore', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'habib', name: 'Habib University', shortName: 'Habib', city: 'Karachi', province: 'Sindh', sector: 'private' },
    { id: 'hazara', name: 'Hazara University', shortName: 'HU', city: 'Mansehra', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'iba', name: 'Institute of Business Administration (IBA)', shortName: 'IBA', city: 'Karachi', province: 'Sindh', sector: 'public' },
    { id: 'ist', name: 'Institute of Space Technology', shortName: 'IST', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'iiui', name: 'International Islamic University Islamabad', shortName: 'IIUI', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'icp', name: 'Islamia College Peshawar', shortName: 'ICP', city: 'Peshawar', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'kiet', name: 'Karachi Institute of Economics and Technology (KIET)', shortName: 'KIET', city: 'Karachi', province: 'Sindh', sector: 'private' },
    { id: 'kiu', name: 'Karakoram International University', shortName: 'KIU', city: 'Gilgit', province: 'Gilgit-Baltistan', sector: 'public' },
    { id: 'kfueit', name: 'Khawaja Fareed University of Engineering and Information Technology', shortName: 'KFUEIT', city: 'Rahim Yar Khan', province: 'Punjab', sector: 'public' },
    { id: 'kmu', name: 'Khyber Medical University', shortName: 'KMU', city: 'Peshawar', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'kemu', name: 'King Edward Medical University', shortName: 'KEMU', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'kust', name: 'Kohat University of Science and Technology', shortName: 'KUST', city: 'Kohat', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'lums', name: 'Lahore University of Management Sciences (LUMS)', shortName: 'LUMS', city: 'Lahore', province: 'Punjab', sector: 'private' },
    { id: 'lumhs', name: 'Liaquat University of Medical and Health Sciences', shortName: 'LUMHS', city: 'Jamshoro', province: 'Sindh', sector: 'public' },
    { id: 'muet', name: 'Mehran University of Engineering and Technology', shortName: 'MUET', city: 'Jamshoro', province: 'Sindh', sector: 'public' },
    { id: 'must', name: 'Mirpur University of Science and Technology', shortName: 'MUST', city: 'Mirpur', province: 'Azad Jammu and Kashmir', sector: 'public' },
    { id: 'mns-uet', name: 'Muhammad Nawaz Sharif University of Engineering and Technology', shortName: 'MNS-UET', city: 'Multan', province: 'Punjab', sector: 'public' },
    { id: 'numl', name: 'National University of Modern Languages (NUML)', shortName: 'NUML', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'nust', name: 'National University of Sciences and Technology (NUST)', shortName: 'NUST', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'ned', name: 'NED University of Engineering and Technology', shortName: 'NEDUET', city: 'Karachi', province: 'Sindh', sector: 'public' },
    { id: 'pieas', name: 'Pakistan Institute of Engineering and Applied Sciences (PIEAS)', shortName: 'PIEAS', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'quest', name: 'Quaid-e-Awam University of Engineering, Science and Technology', shortName: 'QUEST', city: 'Nawabshah', province: 'Sindh', sector: 'public' },
    { id: 'qau', name: 'Quaid-i-Azam University', shortName: 'QAU', city: 'Islamabad', province: 'Federal', sector: 'public' },
    { id: 'riphah', name: 'Riphah International University', shortName: 'Riphah', city: 'Islamabad', province: 'Federal', sector: 'private' },
    { id: 'sbkwu', name: "Sardar Bahadur Khan Women's University", shortName: 'SBKWU', city: 'Quetta', province: 'Balochistan', sector: 'public' },
    { id: 'sal-u', name: 'Shah Abdul Latif University', shortName: 'SALU', city: 'Khairpur', province: 'Sindh', sector: 'public' },
    { id: 'shifa', name: 'Shifa Tameer-e-Millat University', shortName: 'STMU', city: 'Islamabad', province: 'Federal', sector: 'private' },
    { id: 'sau', name: 'Sindh Agriculture University', shortName: 'SAU', city: 'Tandojam', province: 'Sindh', sector: 'public' },
    { id: 'sukkur-iba', name: 'Sukkur IBA University', shortName: 'SIBAU', city: 'Sukkur', province: 'Sindh', sector: 'public' },
    { id: 'iub', name: 'The Islamia University of Bahawalpur', shortName: 'IUB', city: 'Bahawalpur', province: 'Punjab', sector: 'public' },
    { id: 'uol', name: 'The University of Lahore', shortName: 'UOL', city: 'Lahore', province: 'Punjab', sector: 'private' },
    { id: 'uaf', name: 'University of Agriculture Faisalabad', shortName: 'UAF', city: 'Faisalabad', province: 'Punjab', sector: 'public' },
    { id: 'aup', name: 'University of Agriculture Peshawar', shortName: 'AUP', city: 'Peshawar', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'uajk', name: 'University of Azad Jammu and Kashmir', shortName: 'UAJK', city: 'Muzaffarabad', province: 'Azad Jammu and Kashmir', sector: 'public' },
    { id: 'balochistan', name: 'University of Balochistan', shortName: 'UoB', city: 'Quetta', province: 'Balochistan', sector: 'public' },
    { id: 'uob-altistan', name: 'University of Baltistan', shortName: 'UoB Skardu', city: 'Skardu', province: 'Gilgit-Baltistan', sector: 'public' },
    { id: 'ucp', name: 'University of Central Punjab', shortName: 'UCP', city: 'Lahore', province: 'Punjab', sector: 'private' },
    { id: 'ue-lahore', name: 'University of Education Lahore', shortName: 'UE', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'uet-lahore', name: 'University of Engineering and Technology Lahore', shortName: 'UET Lahore', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'uet-peshawar', name: 'University of Engineering and Technology Peshawar', shortName: 'UET Peshawar', city: 'Peshawar', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'uog', name: 'University of Gujrat', shortName: 'UOG', city: 'Gujrat', province: 'Punjab', sector: 'public' },
    { id: 'uhs', name: 'University of Health Sciences Lahore', shortName: 'UHS', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'karachi', name: 'University of Karachi', shortName: 'UoK', city: 'Karachi', province: 'Sindh', sector: 'public' },
    { id: 'malakand', name: 'University of Malakand', shortName: 'UoM', city: 'Chakdara', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'peshawar', name: 'University of Peshawar', shortName: 'UoP', city: 'Peshawar', province: 'Khyber Pakhtunkhwa', sector: 'public' },
    { id: 'uos', name: 'University of Sargodha', shortName: 'UOS', city: 'Sargodha', province: 'Punjab', sector: 'public' },
    { id: 'sindh-university', name: 'University of Sindh', shortName: 'UoS', city: 'Jamshoro', province: 'Sindh', sector: 'public' },
    { id: 'punjab', name: 'University of the Punjab', shortName: 'PU', city: 'Lahore', province: 'Punjab', sector: 'public' },
    { id: 'uvas', name: 'University of Veterinary and Animal Sciences', shortName: 'UVAS', city: 'Lahore', province: 'Punjab', sector: 'public' }
  ];

  var cities = [
    'Islamabad', 'Rawalpindi', 'Lahore', 'Faisalabad', 'Multan', 'Gujranwala', 'Sialkot',
    'Sargodha', 'Bahawalpur', 'Rahim Yar Khan', 'Dera Ghazi Khan', 'Sahiwal', 'Gujrat',
    'Jhelum', 'Karachi', 'Hyderabad', 'Sukkur', 'Larkana', 'Jamshoro', 'Shaheed Benazirabad',
    'Mirpur Khas', 'Peshawar', 'Mardan', 'Abbottabad', 'Mingora (Swat)', 'Kohat', 'Bannu',
    'Dera Ismail Khan', 'Charsadda', 'Mansehra', 'Chakdara', 'Quetta', 'Turbat', 'Khuzdar',
    'Gilgit', 'Skardu', 'Muzaffarabad', 'Mirpur'
  ];

  var schoolSystems = [
    'Government school',
    'Private school',
    'Federal government school (FBISE)',
    'Cadet college',
    'Trust / NGO school',
    'AIOU (distance learning)'
  ];

  return {
    _meta: meta,
    assessmentPatterns: assessmentPatterns,
    aiouLevels: aiouLevels,
    institutionTypes: institutionTypes,
    boards: boards,
    universities: universities,
    cities: cities,
    schoolSystems: schoolSystems
  };
});
