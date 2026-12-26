import {useState} from "react";
import "./tutor-workspace.css";

const sections=["Overview","Course authoring","Quiz setup","Permission checks"];
const capabilities=[
  {title:"Create a learning course",detail:"The legacy LMS admin page exposes title, slug and description fields and creates a course record.",source:"lms/admin.html",status:"Observed"},
  {title:"Create a practice quiz",detail:"The legacy page creates a quiz against a selected course, with draft/published state.",source:"lms/admin.html",status:"Observed"},
  {title:"Add quiz questions",detail:"Question options are stored separately from the correct-answer key; the key is sent through the protected set_quiz_question_key RPC.",source:"lms/admin.html",status:"Observed"}
];
const pending=["Assigned learner roster and student-level scope","Tutor-to-course or tutor-to-batch assignment rules","Assessment review, grading and feedback workflow","Attendance, messaging and tutor announcements"];

export default function TutorWorkspace(){
 const [active,setActive]=useState("Overview");
 return <div className="tutor-preview">
  <header className="tutor-head">
   <div><div className="eyebrow">STAFF LEARNING SPACE</div><h1>Tutor workspace</h1><p>Teaching tools ka React migration preview — existing permissions ko change kiye baghair.</p></div>
   <a className="tutor-legacy-link" href="/lms/admin.html">Open existing LMS staff page ↗</a>
  </header>
  <div className="tutor-preview-banner"><span className="tutor-preview-dot"/> Discovery preview <span>Sample interface · No staff account or database connected</span></div>
  <nav className="tutor-tabs" aria-label="Tutor workspace sections">{sections.map(item=><button type="button" key={item} className={active===item?"active":""} aria-current={active===item?"page":undefined} onClick={()=>setActive(item)}>{item}</button>)}</nav>
  {active==="Overview"&&<>
   <section className="tutor-metrics" aria-label="Migration evidence summary">
    <article><span>Observed authoring workflows</span><strong>03</strong><small>Verified in legacy LMS source</small></article>
    <article><span>Role labels in current LMS</span><strong>02</strong><small>Admin / Teacher — source label only</small></article>
    <article><span>Assignment scope</span><strong>Pending</strong><small>Must be verified before roster access</small></article>
   </section>
   <section className="tutor-section"><div className="tutor-section-title"><div><div className="eyebrow">EXISTING CAPABILITIES</div><h2>What the current LMS supports</h2></div><span className="tutor-evidence-tag">Source reviewed</span></div>
    <div className="tutor-capability-grid">{capabilities.map(item=><article className="tutor-capability" key={item.title}><span className="tutor-check">✓</span><div><h3>{item.title}</h3><p>{item.detail}</p><small>Evidence: <code>{item.source}</code></small></div><span className="tutor-status">{item.status}</span></article>)}</div>
   </section>
  </>}
  {active==="Course authoring"&&<section className="tutor-section"><div className="eyebrow">LEGACY WORKFLOW MAPPING</div><h2>Course authoring</h2><p className="tutor-intro">Current LMS source exposes a course-creation form. The React preview intentionally does not submit or save anything.</p><div className="tutor-workflow"><span>01</span><div><b>Course details</b><p>Title, slug and description are the fields observed in the existing page.</p></div><span className="tutor-status">Source confirmed</span></div><div className="tutor-workflow"><span>02</span><div><b>Publication policy</b><p>The legacy page inserts courses as published. Whether tutors may publish directly must be confirmed against trusted role policies.</p></div><span className="tutor-status pending">Policy review</span></div></section>}
  {active==="Quiz setup"&&<section className="tutor-section"><div className="eyebrow">ASSESSMENT AUTHORING</div><h2>Quiz and question setup</h2><p className="tutor-intro">Existing source separates student-visible question options from the private correct-answer key. The React workspace will preserve that boundary.</p><div className="tutor-security-note"><b>Security boundary</b><p>Correct answers must never be sent to student-facing queries or graded in the browser. Existing protected RPCs and database policies remain authoritative.</p></div><div className="tutor-workflow"><span>01</span><div><b>Create quiz</b><p>Course, title, description and draft/published state.</p></div><span className="tutor-status">Observed</span></div><div className="tutor-workflow"><span>02</span><div><b>Add question and options</b><p>Question text, option list and points.</p></div><span className="tutor-status">Observed</span></div><div className="tutor-workflow"><span>03</span><div><b>Store answer key securely</b><p>Existing source calls the protected set_quiz_question_key RPC.</p></div><span className="tutor-status">Observed</span></div></section>}
  {active==="Permission checks"&&<section className="tutor-section"><div className="eyebrow">NOT YET VERIFIED</div><h2>Permission and scope checklist</h2><p className="tutor-intro">These workflows must not appear as active tutor features until their ownership rules and RLS behaviour are verified.</p><ul className="tutor-pending-list">{pending.map(item=><li key={item}><span aria-hidden="true">○</span>{item}</li>)}</ul><div className="tutor-security-note"><b>Role boundary</b><p>The legacy page displays “Authorized Admin / Teacher”. The LMS README says trusted app_metadata.role values are used for staff roles. The React preview does not infer permissions from the label, user-editable metadata or hidden navigation.</p></div></section>}
  <footer className="tutor-footnote">No authentication, Supabase client, student records, staff mutations, role grants or database writes are connected. This is an evidence and UX preview, not a working tutor portal.</footer>
 </div>;
}
