import {useMemo,useState} from "react";

const courses=[
  {code:"8601",title:"Foundations of Education",track:"B.Ed",progress:68,next:"Unit 5 · Educational Psychology"},
  {code:"8602",title:"Educational Assessment",track:"B.Ed",progress:42,next:"Unit 3 · Assessment Methods"},
  {code:"ENG-301",title:"English Literature",track:"BS English",progress:24,next:"Week 4 · Reading & Criticism"}
];
const tasks=[
  {title:"Review Unit 5 notes",course:"8601 · Foundations of Education",due:"Study reminder",state:"In progress"},
  {title:"Practice assessment questions",course:"8602 · Educational Assessment",due:"Study reminder",state:"To do"},
  {title:"Read the next literature lesson",course:"ENG-301 · English Literature",due:"Study reminder",state:"To do"}
];
const nav=["Overview","My courses","Study planner","Announcements"];
export default function StudentWorkspace(){
 const [active,setActive]=useState("Overview");
 const [query,setQuery]=useState("");
 const filtered=useMemo(()=>courses.filter(c=>(c.title+" "+c.code+" "+c.track).toLowerCase().includes(query.toLowerCase())),[query]);
 return <div className="student-preview">
  <div className="student-head">
   <div><div className="eyebrow">STUDENT LEARNING SPACE</div><h1>Welcome to your study hub.</h1><p className="student-subtitle">Courses, learning progress and study planning — organised in one place.</p></div>
   <a className="student-live-link" href="https://aioucoaching-lms.vercel.app/dashboard.html" target="_blank" rel="noreferrer">Open current LMS ↗</a>
  </div>
  <div className="student-preview-notice"><span className="student-preview-dot"/> React migration preview <span>Sample content only · No account or database connected</span></div>
  <nav className="student-tabs" aria-label="Student workspace sections">{nav.map(item=><button key={item} type="button" className={active===item?"active":""} onClick={()=>setActive(item)}>{item}</button>)}</nav>
  {active==="Overview"&&<>
   <section className="student-metrics" aria-label="Sample student metrics">
    <article><span>Enrolled courses</span><strong>03</strong><small>Sample dashboard value</small></article>
    <article><span>Learning progress</span><strong>45%</strong><small>Illustrative only</small></article>
    <article><span>Study tasks</span><strong>03</strong><small>Sample planner items</small></article>
    <article><span>Announcements</span><strong>02</strong><small>Placeholder content</small></article>
   </section>
   <section className="student-section">
    <div className="student-section-heading"><div><div className="eyebrow">YOUR LEARNING</div><h2>Continue your courses</h2></div><button type="button" onClick={()=>setActive("My courses")}>View all courses →</button></div>
    <div className="student-course-grid">{courses.slice(0,2).map(course=><CourseCard key={course.code} course={course}/>)}</div>
   </section>
   <section className="student-lower-grid">
    <div className="student-panel"><div className="student-section-heading"><div><div className="eyebrow">STUDY PLANNER</div><h2>Next study tasks</h2></div><button type="button" onClick={()=>setActive("Study planner")}>Open planner →</button></div>{tasks.slice(0,2).map(task=><TaskRow key={task.title} task={task}/>)}</div>
    <div className="student-panel"><div className="eyebrow">CAMPUS UPDATES</div><h2>Latest announcements</h2><div className="student-announcement"><span>ACADEMIC NOTICE</span><b>Official AIOU updates</b><p>Check the university website for verified schedules, deadlines and notifications.</p><a href="https://www.aiou.edu.pk/" target="_blank" rel="noreferrer">Visit AIOU ↗</a></div><div className="student-announcement"><span>STUDY SUPPORT</span><b>Learning resources</b><p>Explore the AIOU Coaching study tools and academic library.</p><a href="/study">Explore study app →</a></div></div>
   </section>
  </>}
  {active==="My courses"&&<section className="student-section"><div className="student-section-heading"><div><div className="eyebrow">COURSE LIBRARY</div><h2>My courses</h2></div><span className="student-sample-tag">Sample data</span></div><label className="student-search"><span aria-hidden="true">⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by course title, code or programme" aria-label="Search courses"/></label><div className="student-course-grid">{filtered.map(course=><CourseCard key={course.code} course={course}/>)}</div>{filtered.length===0&&<p className="student-empty">No sample courses match that search.</p>}</section>}
  {active==="Study planner"&&<section className="student-section"><div className="eyebrow">YOUR WEEK</div><h2>Study planner</h2><p className="student-subtitle">These are illustrative tasks, not saved student assignments or real deadlines.</p><div className="student-panel">{tasks.map(task=><TaskRow key={task.title} task={task}/>)}</div></section>}
  {active==="Announcements"&&<section className="student-section"><div className="eyebrow">CAMPUS UPDATES</div><h2>Announcements</h2><div className="student-panel"><div className="student-announcement"><span>OFFICIAL SOURCE</span><b>Verify university dates and notices</b><p>For current admissions, examination schedules and official notifications, use AIOU's own website.</p><a href="https://www.aiou.edu.pk/" target="_blank" rel="noreferrer">Open official AIOU ↗</a></div><div className="student-announcement"><span>STUDY SUPPORT</span><b>AIOU Coaching resources</b><p>Study tools and academic navigation are available in the Study App.</p><a href="/study">Open Study App →</a></div></div></section>}
  <div className="student-footnote">This React workspace is a design and routing preview. Sign-in, enrolment, course records, quiz submissions and progress remain in the existing LMS until the correct backend project and security contract are verified.</div>
 </div>;
}
function CourseCard({course}){return <article className="student-course-card"><div className="student-course-meta"><span>{course.code}</span><span>{course.track}</span></div><h3>{course.title}</h3><p>Next: {course.next}</p><div className="student-progress-label"><span>Sample progress</span><b>{course.progress}%</b></div><div className="student-progress"><span style={{width:course.progress+"%"}}/></div><span className="student-course-placeholder">Course content connection pending</span></article>}
function TaskRow({task}){return <div className="student-task"><span className="student-task-mark" aria-hidden="true">•</span><div><b>{task.title}</b><small>{task.course}</small><small>{task.due}</small></div><span className="student-task-state">{task.state}</span></div>}
