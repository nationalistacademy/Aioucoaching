import {useMemo,useState} from "react";
import "./course-advisor.css";

const STORAGE_KEY="aiou-coaching-course-advisor-v1";
const initialProfile={qualification:"intermediate",field:"education",studyMode:"undecided",subjectNotes:"",marks:"",budget:""};
const stages=[
 {id:"programme",title:"Programme availability",detail:"Confirm that the exact programme is open for the admission session you are applying to."},
 {id:"eligibility",title:"Eligibility and minimum marks",detail:"Read the current official eligibility wording, including percentage, division or CGPA."},
 {id:"subjects",title:"Subject prerequisites",detail:"Check required previous subjects, relevant-degree rules and credit-hour conditions."},
 {id:"equivalence",title:"Equivalence documents",detail:"If applicable, confirm IBCC or other equivalence requirements for your qualification."},
 {id:"mode",title:"Study mode and study centre",detail:"Confirm ODL or face-to-face availability, study centre, attendance and assessment arrangements."},
 {id:"fee",title:"Current fee and payment",detail:"Verify the current first-semester fee, additional charges and official payment method."},
 {id:"dates",title:"Admission dates",detail:"Record the official opening date, closing date and any test or interview schedule."},
 {id:"documents",title:"Required documents",detail:"Check the current application checklist before submitting any personal documents."}
];
const qualifications=[["matric","Matric / SSC"],["intermediate","Intermediate / HSSC"],["associate","Associate Degree / 14 years"],["bachelor14","Bachelor (14 years)"],["bachelor16","Bachelor / BS (16 years)"],["masters18","MS / MPhil / 18 years"],["doctoral","PhD / Doctoral"]];
const fields=[["education","Education & Teaching"],["english","English & Languages"],["business","Business & Management"],["computing","Computer Science & IT"],["social","Social Sciences"],["science","Science & Mathematics"],["islamic","Islamic Studies"],["other","Other / Not decided"]];
const readSaved=()=>{try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");return value&&typeof value==="object"?value:null;}catch{return null;}};
export default function CourseAdvisor(){
 const saved=useMemo(()=>readSaved(),[]);
 const [profile,setProfile]=useState({...initialProfile,...(saved?.profile||{})});
 const [checks,setChecks]=useState(Array.isArray(saved?.checks)?saved.checks:[]);
 const [status,setStatus]=useState("");
 const done=checks.length;
 const progress=Math.round(done/stages.length*100);
 const selectedQualification=qualifications.find(([value])=>value===profile.qualification)?.[1]||"Not selected";
 const selectedField=fields.find(([value])=>value===profile.field)?.[1]||"Not selected";
 const update=(key,value)=>setProfile(old=>({...old,[key]:value}));
 const save=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify({profile,checks}));setStatus("Your planning notes are saved in this browser only.");}catch{setStatus("Could not save. Browser storage may be unavailable.");}};
 const toggle=id=>setChecks(old=>old.includes(id)?old.filter(item=>item!==id):[...old,id]);
 const reset=()=>{setProfile(initialProfile);setChecks([]);try{localStorage.removeItem(STORAGE_KEY);}catch{}setStatus("Local planning notes cleared.");};
 const summary=[ "AIOU Coaching — Admission planning checklist", "Highest qualification: "+selectedQualification, "Interest area: "+selectedField, "Preferred mode: "+profile.studyMode, "Previous subjects / notes: "+(profile.subjectNotes||"Not added"), "Marks / CGPA: "+(profile.marks||"Not added"), "Budget note: "+(profile.budget||"Not added"), "Checklist: "+done+"/"+stages.length+" completed", ...stages.map(item=>(checks.includes(item.id)?"[x] ":"[ ] ")+item.title) ].join("\n");
 const copy=async()=>{try{await navigator.clipboard.writeText(summary);setStatus("Planning summary copied.");}catch{setStatus("Copy is unavailable in this browser. Use Print to keep a copy.");}};
 return <div className="course-advisor">
  <header className="ca-hero"><span className="ca-kicker">AIOU COACHING · STUDY PLANNER</span><h1>Course & Admission Planner</h1><p>Apni qualification aur study interests note karein, phir official AIOU admission information verify karne ke liye checklist complete karein.</p><div className="ca-alert" role="note"><strong>Important:</strong> Yeh planner admission eligibility decide nahi karta, programme availability ya fee predict nahi karta. Current session ke liye sirf official AIOU prospectus aur admission notice final source hain. It does not determine eligibility or predict programme availability, fees, or admission outcomes.</div></header>
  <section className="ca-panel"><div className="ca-heading"><div><span className="ca-step">01 · YOUR PROFILE</span><h2>Study profile</h2></div><span className="ca-private">Saved locally only</span></div><div className="ca-fields">
   <label>Highest completed qualification<select value={profile.qualification} onChange={e=>update("qualification",e.target.value)}>{qualifications.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
   <label>Interest area<select value={profile.field} onChange={e=>update("field",e.target.value)}>{fields.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
   <label>Preferred study mode<select value={profile.studyMode} onChange={e=>update("studyMode",e.target.value)}><option value="undecided">Not decided yet</option><option value="ODL">Open Distance Learning (ODL)</option><option value="F2F">Face-to-Face</option><option value="either">Either, subject to availability</option></select></label>
   <label>Marks / division / CGPA (optional)<input value={profile.marks} onChange={e=>update("marks",e.target.value)} placeholder="Add your own note"/></label>
   <label>Previous subjects (optional)<input value={profile.subjectNotes} onChange={e=>update("subjectNotes",e.target.value)} placeholder="e.g. English, Mathematics"/></label>
   <label>Semester budget note (optional)<input value={profile.budget} onChange={e=>update("budget",e.target.value)} placeholder="Your planning estimate (Rs.)"/></label>
  </div><div className="ca-actions"><button type="button" className="ca-primary" onClick={save}>Save locally</button><button type="button" onClick={()=>document.getElementById("ca-checklist")?.scrollIntoView({behavior:"auto",block:"start"})}>Go to checklist</button><button type="button" onClick={reset}>Reset</button></div></section>
  <section className="ca-panel" id="ca-checklist"><div className="ca-heading"><div><span className="ca-step">02 · VERIFY OFFICIAL DETAILS</span><h2>Admission verification checklist</h2></div><strong className="ca-progress-label">{done}/{stages.length} done</strong></div><div className="ca-progress"><span style={{width:progress+"%"}}/></div><p className="ca-help">Complete each item after checking the current AIOU admission notice or prospectus. A checked item means you verified it yourself; it is not an eligibility approval.</p><div className="ca-checklist">{stages.map(item=><label className={checks.includes(item.id)?"ca-check ca-checked":"ca-check"} key={item.id}><input type="checkbox" checked={checks.includes(item.id)} onChange={()=>toggle(item.id)}/><span><b>{item.title}</b><small>{item.detail}</small></span></label>)}</div><div className="ca-actions"><button type="button" className="ca-primary" onClick={save}>Save checklist</button><button type="button" onClick={copy}>Copy summary</button><button type="button" onClick={()=>window.print()}>Print plan</button></div>{status&&<p className="ca-status" role="status">{status}</p>}</section>
  <section className="ca-panel ca-next"><span className="ca-step">03 · OFFICIAL SOURCE</span><h2>Verify before you apply</h2><p>Use AIOU’s official website to locate the current admission announcement, prospectus, programme details and fee schedule. Do not rely on old session fee lists or unofficial eligibility summaries.</p><a href="https://www.aiou.edu.pk/" target="_blank" rel="noreferrer">Open official AIOU website ↗</a><div className="ca-profile-summary"><b>Your planning profile</b><span>{selectedQualification} · {selectedField} · {profile.studyMode==="undecided"?"Mode undecided":profile.studyMode}</span></div></section>
  <footer className="ca-disclaimer">AIOU Coaching is an independent student-support project and is not affiliated with or endorsed by Allama Iqbal Open University. Avoid entering CNIC, passwords, application numbers or other sensitive personal information in this local planning tool.</footer>
 </div>;
}
