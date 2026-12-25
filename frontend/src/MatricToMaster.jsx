import {useMemo,useState} from "react";
import "./matric-to-master.css";

export function calculateMarks(totalValue,obtainedValue){
  const total=Number(totalValue),obtained=Number(obtainedValue);
  if(String(totalValue).trim()===""||String(obtainedValue).trim()===""||!Number.isFinite(total)||!Number.isFinite(obtained)||total<=0||obtained<0||obtained>total)return null;
  const percentage=(obtained/total)*100;
  const grade=percentage>=80?"A+":percentage>=70?"A":percentage>=60?"B":percentage>=50?"C":percentage>=40?"D":"F";
  return {percentage,grade};
}
export function calculateGpa(courses){
  if(!Array.isArray(courses)||!courses.length)return null;
  let weighted=0,hours=0;
  for(const course of courses){
    const point=Number(course.point),credit=Number(course.credit);
    if(!Number.isFinite(point)||!Number.isFinite(credit)||point<0||point>4||credit<=0)return null;
    weighted+=point*credit;hours+=credit;
  }
  return hours?weighted/hours:null;
}
export function buildStudyPlan(hoursValue,subjectsValue){
  const hours=Number(hoursValue);
  if(!Number.isInteger(hours)||hours<1||hours>16)return null;
  const subjects=String(subjectsValue||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!subjects.length)return null;
  return Array.from({length:hours},(_,i)=>({number:i+1,subject:subjects[i%subjects.length],minutes:60}));
}
export function buildAssignmentPlan(daysValue,targetValue){
  const days=Number(daysValue),target=Number(targetValue);
  if(!Number.isInteger(days)||days<1||days>90||!Number.isFinite(target)||target<=0)return null;
  const daily=Math.ceil(target/days);
  return {days,target,daily};
}
const roadmap={
  "Matric":["Choose an Intermediate pathway (FA, FSc, I.Com or equivalent) that matches your goals.","Strengthen core subject knowledge, English and digital study skills.","Check current admission requirements through the relevant institution."],
  "Intermediate / FA / FSc / I.Com":["Compare eligible Associate Degree and BS pathways.","Match your subjects and prior qualifications with current entry requirements.","Keep marksheets and academic documents organised."],
  "Associate / BA / B.Com":["Explore eligible BS completion or relevant professional pathways.","Build academic writing, research and digital-learning skills.","Verify programme-specific eligibility before applying."],
  "BS / B.Ed / equivalent":["Review postgraduate pathways related to your qualification and interests.","Develop research, communication and subject-specialist skills.","Check current official prospectus and programme requirements."],
  "MA / M.Ed / Master":["Explore relevant MS/MPhil, doctoral or professional-development pathways.","Develop a focused research interest and academic portfolio.","Verify current admission criteria with the institution."]
};
const levels=Object.keys(roadmap);
function Field({label,...props}){return <label className="mtm-field"><span>{label}</span><input {...props}/></label>}
function Result({children}){return <div className="mtm-result" role="status" aria-live="polite">{children}</div>}
export default function MatricToMaster(){
  const [total,setTotal]=useState("100"),[obtained,setObtained]=useState("75"),[marksReady,setMarksReady]=useState(false);
  const [courses,setCourses]=useState([{point:"3.5",credit:"3"},{point:"3",credit:"3"}]),[gpaReady,setGpaReady]=useState(false);
  const [hours,setHours]=useState("4"),[subjects,setSubjects]=useState("English, Urdu, Maths, Islamiat"),[planReady,setPlanReady]=useState(false);
  const [days,setDays]=useState("7"),[target,setTarget]=useState("1500"),[assignmentReady,setAssignmentReady]=useState(false);
  const [level,setLevel]=useState(levels[0]);
  const marks=useMemo(()=>calculateMarks(total,obtained),[total,obtained]);
  const gpa=useMemo(()=>calculateGpa(courses),[courses]);
  const plan=useMemo(()=>buildStudyPlan(hours,subjects),[hours,subjects]);
  const assignment=useMemo(()=>buildAssignmentPlan(days,target),[days,target]);
  const updateCourse=(index,key,value)=>setCourses(current=>current.map((row,i)=>i===index?{...row,[key]:value}:row));
  return <div className="mtm-workspace">
    <header className="mtm-hero"><p className="mtm-kicker">STUDENT TOOLKIT</p><h1>Matric to <span>Master</span></h1><p>Marks aur GPA estimates, daily study blocks, assignment planning aur level-wise study roadmap — simple browser-based helpers.</p></header>
    <div className="mtm-tabs" aria-label="Toolkit sections"><a href="#mtm-calculators">Calculators</a><a href="#mtm-planning">Planning</a><a href="#mtm-roadmap">Roadmap</a></div>
    <section id="mtm-calculators" className="mtm-grid">
      <article className="mtm-card"><h2>Marks & grade estimate</h2><p>Total aur obtained marks enter karein. Grade bands general estimate hain, official grading policy nahi.</p><div className="mtm-fields"><Field label="Total marks" type="number" min="1" value={total} onChange={e=>{setTotal(e.target.value);setMarksReady(false)}}/><Field label="Obtained marks" type="number" min="0" value={obtained} onChange={e=>{setObtained(e.target.value);setMarksReady(false)}}/></div><button className="mtm-action" type="button" onClick={()=>setMarksReady(true)}>Calculate</button>{marksReady&&<Result>{marks?<>Percentage: {marks.percentage.toFixed(1)}% · Estimated grade: {marks.grade}</>: "Valid marks enter karein; obtained marks total se zyada na hon."}</Result>}</article>
      <article className="mtm-card"><h2>Weighted GPA calculator</h2><p>Har course ke grade points (0–4) aur credit hours enter karein. Apne programme ka official scale verify karein.</p><div className="mtm-course-list">{courses.map((course,index)=><div className="mtm-course" key={index}><Field label={`Course ${index+1} grade point`} type="number" min="0" max="4" step="0.01" value={course.point} onChange={e=>{updateCourse(index,"point",e.target.value);setGpaReady(false)}}/><Field label="Credit hours" type="number" min="1" value={course.credit} onChange={e=>{updateCourse(index,"credit",e.target.value);setGpaReady(false)}}/>{courses.length>1&&<button className="mtm-remove" type="button" aria-label={`Remove course ${index+1}`} onClick={()=>{setCourses(current=>current.filter((_,i)=>i!==index));setGpaReady(false)}}>Remove</button>}</div>)}</div><div className="mtm-actions"><button className="mtm-secondary" type="button" onClick={()=>{setCourses(current=>current.length>=12?current:[...current,{point:"3",credit:"3"}]);setGpaReady(false)}} disabled={courses.length>=12}>+ Add course</button><button className="mtm-action" type="button" onClick={()=>setGpaReady(true)}>Calculate GPA</button></div>{gpaReady&&<Result>{gpa===null?"Valid grade points (0–4) and positive credit hours enter karein.":`Estimated GPA: ${gpa.toFixed(2)} / 4.00`}</Result>}</article>
    </section>
    <section id="mtm-planning" className="mtm-grid mtm-planning">
      <article className="mtm-card"><h2>Study timetable</h2><p>Available hours aur subjects se one-hour study blocks banayein.</p><div className="mtm-fields"><Field label="Study hours per day (1–16)" type="number" min="1" max="16" value={hours} onChange={e=>{setHours(e.target.value);setPlanReady(false)}}/><Field label="Subjects (comma separated)" value={subjects} onChange={e=>{setSubjects(e.target.value);setPlanReady(false)}}/></div><button className="mtm-action" type="button" onClick={()=>setPlanReady(true)}>Generate plan</button>{planReady&&<Result>{plan?<ol className="mtm-plan">{plan.map(item=><li key={item.number}>Block {item.number}: {item.subject} — {item.minutes} min</li>)}</ol>:"1–16 hours aur kam az kam ek subject enter karein."}</Result>}</article>
      <article className="mtm-card"><h2>Assignment planner</h2><p>Apna target words/pages/units mein specify karein; tool daily target estimate karega.</p><div className="mtm-fields"><Field label="Days remaining (1–90)" type="number" min="1" max="90" value={days} onChange={e=>{setDays(e.target.value);setAssignmentReady(false)}}/><Field label="Total target (words/pages/units)" type="number" min="1" value={target} onChange={e=>{setTarget(e.target.value);setAssignmentReady(false)}}/></div><button className="mtm-action" type="button" onClick={()=>setAssignmentReady(true)}>Build schedule</button>{assignmentReady&&<Result>{assignment?<><strong>Daily target: {assignment.daily}</strong><ol className="mtm-plan"><li>Early stage: understand task and make an outline.</li><li>Middle stage: complete the daily target and track progress.</li><li>Final stage: review instructions, references and formatting.</li></ol></>:"Valid days (1–90) aur positive target enter karein."}</Result>}</article>
    </section>
    <section id="mtm-roadmap" className="mtm-card mtm-roadmap"><div><p className="mtm-kicker">YOUR NEXT STEP</p><h2>Study pathway roadmap</h2><p>Apni current level choose karein. Yeh general guidance hai, admission eligibility confirmation nahi.</p></div><label className="mtm-field"><span>Current study level</span><select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(item=><option key={item}>{item}</option>)}</select></label><ol className="mtm-roadmap-list">{roadmap[level].map((step,index)=><li key={step}><b>0{index+1}</b><span>{step}</span></li>)}</ol><p className="mtm-note">AIOU ke current programme details, eligibility, dates aur grading rules ke liye official prospectus ko final source samjhein. AIOU Coaching is independent and not affiliated with AIOU.</p><a className="mtm-source" href="https://www.aiou.edu.pk/prospectus" target="_blank" rel="noreferrer">Check official AIOU prospectus ↗</a></section>
  </div>;
}
