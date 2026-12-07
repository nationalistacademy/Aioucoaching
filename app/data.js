/* AIOU Coaching — Study App registry.
   One source of truth for every link the app shows. Paths are relative to /app/. */
window.AIOU_APP = {
  tools: [
    { id: 'solved-builder', group: 'write', icon: '📝', name: 'Solved Assignment Builder', desc: 'Guided assignment draft with sections, references and Word export.', href: '../tools/Aiou-solved-assignment-builder.html', tags: ['Assignment', 'Word'] },
    { id: 'writer', group: 'write', icon: '✍️', name: 'Assignment Writer', desc: 'APA-style assignment drafting with a clean print layout.', href: '../tools/assignment-writer.html', tags: ['APA', 'Draft'] },
    { id: 'humanizer', group: 'write', icon: '🪄', name: 'Text Humanizer', desc: 'Rewrite your own draft in clearer, more natural English.', href: '../tools/humanizer.html', tags: ['Rewrite', 'Clarity'] },
    { id: 'studio', group: 'write', icon: '🤖', name: 'Multi-ID AI Studio', desc: 'Send one prompt to several worker IDs and compare the answers.', href: '../tools/studio.html', tags: ['AI', 'Compare'] },
    { id: 'diagram', group: 'write', icon: '🎨', name: 'Diagram Generator', desc: 'Turn a topic into a flowchart or Mermaid diagram.', href: '../tools/diagram-generator.html', tags: ['Mermaid', 'PNG'] },

    { id: 'report-engine', group: 'reports', icon: '🏛️', name: 'Policy-Aware Report Engine', desc: 'Programme, report type and topic to a complete capstone/thesis document.', href: '../tools/aiou-report-engine.html', tags: ['Capstone', 'Thesis'] },
    { id: 'academic-report', group: 'reports', icon: '🎓', name: 'Academic Report Generator', desc: 'Full workspace for chapters, AI assistance and final export.', href: '../tools/academic-report-generator.html', tags: ['Internship', 'Word'] },
    { id: 'report-builder', group: 'reports', icon: '📚', name: 'Capstone / Thesis Builder', desc: 'Section-by-section report builder for final-year projects.', href: '../tools/report-builder.html', tags: ['Report', 'PDF'] },
    { id: 'generator', group: 'reports', icon: '🧠', name: 'AI SEO Post Studio', desc: 'Draft and structure study posts with review-first AI help.', href: '../tools/generator.html', tags: ['Content', 'Blog'] },

    { id: 'guess-paper', group: 'papers', icon: '📄', name: 'Guess Paper Generator', desc: 'Build a revision paper with your logo, watermark and PDF export.', href: '../tools/guess-paper.html', tags: ['PDF', 'Revision'] },
    { id: 'bs-bba', group: 'papers', icon: '✅', name: 'BS & BBA Guess Paper', desc: 'MCQs plus short and long questions in one paper.', href: '../tools/bs-bba-guess-paper.html', tags: ['MCQ', 'Paper'] },
    { id: 'quiz-generator', group: 'papers', icon: '🧪', name: 'Quiz Generator', desc: 'Make a practice quiz from your own questions and score it instantly.', href: '../tools/quiz-generator.html', tags: ['Practice', 'Score'] },
    { id: 'course-advisor', group: 'papers', icon: '🧭', name: 'Course Advisor (Spring 2027)', desc: 'Plan a semester by programme and course load.', href: '../tools/aiou-course-advisor-spring-2027.html', tags: ['Planning', 'Courses'] },

    { id: 'cover-page', group: 'covers', icon: '📕', name: 'Assignment Cover Page', desc: 'Professional cover designs with student and course details.', href: '../tools/assignment-cover-page.html', tags: ['Templates', 'PDF'] },
    { id: 'cover-sheet', group: 'covers', icon: '📋', name: 'Assignment Cover Sheet', desc: 'Simple printable cover sheet for any assignment.', href: '../tools/assignment-cover-sheet.html', tags: ['Print', 'A4'] },
    { id: 'front-page', group: 'covers', icon: '🖼️', name: 'AIOU Front Page', desc: 'A4 front page ready for PDF or print.', href: '../tools/front-page.html', tags: ['A4', 'PDF'] },

    { id: 'image-tools', group: 'files', icon: '🖼️', name: 'Image Tools', desc: 'Convert, resize and compress images in the browser.', href: '../tools/image-tools.html', tags: ['JPG', 'WebP'] },
    { id: 'pdf-tools', group: 'files', icon: '📑', name: 'PDF Tools', desc: 'Images to PDF and selectable PDF text to Word.', href: '../tools/pdf-tools.html', tags: ['PDF', 'Word'] },
    { id: 'bulk', group: 'files', icon: '📦', name: 'Bulk Downloader', desc: 'Download several generated documents at once.', href: '../tools/bulk-downloader.html', tags: ['Word', 'ZIP'] },
    { id: 'matric-master', group: 'files', icon: '🗂️', name: 'Matric to Master', desc: 'Study resources arranged from Matric through Master level.', href: '../tools/matric-to-master.html', tags: ['Levels', 'Guide'] }
  ],

  groups: [
    { id: 'all', label: 'All' },
    { id: 'write', label: 'Write' },
    { id: 'reports', label: 'Reports' },
    { id: 'papers', label: 'Papers' },
    { id: 'covers', label: 'Covers' },
    { id: 'files', label: 'Files' }
  ],

  library: [
    { id: 'lib-home', icon: '📚', name: 'Library home', desc: 'Matric to PhD study guidance and official book links.', href: '../academic-library/index.html', tag: 'Start here' },
    { id: 'programme-directory', icon: '🗂️', name: 'Programme directory', desc: 'AIOU programme codes from Matric to MPhil/PhD with entry routes.', href: '../academic-library/programmes/index.html', tag: 'Codes' },
    { id: 'matric', icon: '🎒', name: 'Matric', desc: 'General and Science study path, books and exam prep.', href: '../academic-library/programmes/matric/overview.html', tag: 'SSC' },
    { id: 'matric-codes', icon: '🔢', name: 'Matric course codes & books', desc: 'Match course codes with the current official books.', href: '../academic-library/programmes/matric/course-codes-books.html', tag: 'Codes' },
    { id: 'matric-guide', icon: '🗒️', name: 'Matric study guide', desc: 'Unit-by-unit reading and revision routine.', href: '../academic-library/programmes/matric/study-guide.html', tag: 'Guide' },
    { id: 'intermediate', icon: '🧪', name: 'FA / FSc / I.Com', desc: 'Higher secondary subject combinations and study plans.', href: '../academic-library/programmes/intermediate/overview.html', tag: 'HSSC' },
    { id: 'associate', icon: '🎓', name: 'Associate Degree', desc: 'AD Arts, Science and Commerce credit planning.', href: '../academic-library/programmes/associate-degree/overview.html', tag: 'AD' },
    { id: 'bs', icon: '🏫', name: 'BS programmes', desc: 'Semester planning, outcomes and research skills.', href: '../academic-library/programmes/bs-bachelors/overview.html', tag: 'BS' },
    { id: 'bed', icon: '🧑‍🏫', name: 'B.Ed', desc: 'Pedagogy, assessment and reflective practice.', href: '../academic-library/programmes/bed/overview.html', tag: 'B.Ed' },
    { id: 'masters', icon: '📈', name: "Master's / MBA", desc: 'Advanced reading, case studies and application.', href: '../academic-library/programmes/masters/overview.html', tag: 'Masters' },
    { id: 'research', icon: '🔬', name: 'MS / MPhil / PhD', desc: 'Research questions, methodology and thesis ethics.', href: '../academic-library/programmes/ms-mphil-phd/overview.html', tag: 'Research' },
    { id: 'diplomas', icon: '📜', name: 'Diplomas & certificates', desc: 'Short courses, PGD and skill-based programmes.', href: '../academic-library/programmes/diplomas-certificates/overview.html', tag: 'Short' },
    { id: 'book-finding', icon: '🔎', name: 'Find a book', desc: 'Use the official AIOU Soft Books portal correctly.', href: '../academic-library/books/book-finding-guide.html', tag: 'Official' }
  ],

  portals: [
    { id: 'student-login', icon: '🔐', name: 'Student login', desc: 'Blogger student portal for dashboard and student card.', href: 'https://aioucoaching.blogspot.com/p/student-login.html', external: true },
    { id: 'lms-signin', icon: '🎓', name: 'LMS sign in', desc: 'Supabase-backed lessons, quizzes and progress.', href: '../lms/signin-signup.html' },
    { id: 'lms-dashboard', icon: '📊', name: 'LMS dashboard', desc: 'Your enrolled courses and next lesson.', href: '../lms/dashboard.html' },
    { id: 'tools-page', icon: '🧰', name: 'Blogger tools page', desc: 'Public tools page on the live site.', href: 'https://aioucoaching.blogspot.com/p/tools.html', external: true },
    { id: 'programmes', icon: '🗂️', name: 'Programmes', desc: 'Matric to MPhil programme list.', href: 'https://aioucoaching.blogspot.com/p/programmes.html', external: true },
    { id: 'calendar', icon: '📅', name: 'Academic calendar', desc: 'Important dates and semester schedules.', href: 'https://aioucoaching.blogspot.com/p/academic-calander.html', external: true },
    { id: 'whatsapp', icon: '💬', name: 'WhatsApp channel', desc: 'Updates and study reminders on WhatsApp.', href: 'https://whatsapp.com/channel/0029Va8EGw3InlqLVo7aak3a', external: true },
    { id: 'all-pages', icon: '🧭', name: 'All pages', desc: 'Complete site directory: tools, library, app and portals.', href: '../site-directory.html' }
  ],

  quick: [
    { id: 'solved-builder', icon: '📝', label: 'Assignment', href: '../tools/Aiou-solved-assignment-builder.html' },
    { id: 'guess-paper', icon: '📄', label: 'Guess paper', href: '../tools/guess-paper.html' },
    { id: 'report-engine', icon: '🏛️', label: 'Report', href: '../tools/aiou-report-engine.html' },
    { id: 'cover-page', icon: '📕', label: 'Cover page', href: '../tools/assignment-cover-page.html' }
  ]
};
