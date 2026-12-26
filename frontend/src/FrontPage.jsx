import {useMemo,useState} from "react";
import "./front-page.css";

const defaults={courseName:"",courseCode:"",assignmentNo:"1",studentName:"",rollNo:"",semester:""};
const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
function coverMarkup(data){
 const fields=[["Name",data.studentName||"Student Name"],["Roll No",data.rollNo||"Roll Number"],["Semester",data.semester||"Semester"]];
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Assignment Cover Page</title><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#171615}.paper{width:210mm;min-height:297mm;margin:0 auto;padding:24mm 18mm;display:flex;align-items:center;flex-direction:column;text-align:center}.brand{font-size:12px;letter-spacing:.18em;color:#b85b2a;font-weight:700;margin-bottom:24mm}.course{font-size:22px;font-weight:700;text-transform:uppercase;margin-bottom:8px}.code{font-size:16px;font-weight:700;margin-bottom:24mm}.assignment{font-size:19px;font-weight:700;margin-bottom:25mm}.details{width:100%;max-width:125mm;border-collapse:collapse;text-align:left;margin-bottom:auto}.details td{padding:10px 4px;border-bottom:1px solid #777}.details td:first-child{width:36%;font-weight:700}.details td:last-child{text-align:center;font-weight:600}.submitted{margin-top:28mm;font-size:13px;font-weight:700}@media print{body{background:white}}</style></head><body><main class="paper"><div class="brand">NATIONALIST ACADEMY · AIOU COACHING</div><div class="course">${esc(data.courseName||"Course Name")}</div><div class="code">Course Code: ${esc(data.courseCode||"Code")}</div><div class="assignment">ASSIGNMENT NO. ${esc(data.assignmentNo)}</div><table class="details"><tbody>${fields.map(([label,value])=>`<tr><td>${label}:</td><td>${esc(value)}</td></tr>`).join("")}</tbody></table><div class="submitted">SUBMITTED TO: ALLAMA IQBAL OPEN UNIVERSITY</div></main></body></html>`;
}
function downloadText(filename,content,type="text/html"){
 const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);
}
export default function FrontPageWorkspace(){
 const [data,setData]=useState(defaults);
 const [notice,setNotice]=useState("");
 const update=(key,value)=>setData(current=>({...current,[key]:value}));
 const markup=useMemo(()=>coverMarkup(data),[data]);
 const fields=[["courseName","Course name","e.g. Business Mathematics"],["courseCode","Course code","e.g. 1429"],["studentName","Student name","Your full name"],["rollNo","Roll number","Your roll / registration number"],["semester","Semester","e.g. Autumn 2026"]];
 return <section className="front-page-workspace">
  <div className="front-page-heading"><p className="study-kicker">A4 DOCUMENT DESIGNER</p><h1> AIOU Front Page Generator</h1><p>Create a clean assignment front page, check the live A4 preview, then download editable HTML or print/save it as PDF.</p></div>
  <div className="front-page-layout">
   <form className="front-page-controls" onSubmit={event=>event.preventDefault()}>
    <div className="front-panel-title"><span>01</span><div><h2>Assignment details</h2><p>Fill in the information for your cover.</p></div></div>
    {fields.map(([key,label,placeholder])=><label className="front-field" key={key}>{label}<input value={data[key]} onChange={event=>update(key,event.target.value)} placeholder={placeholder} maxLength={100}/></label>)}
    <label className="front-field">Assignment number<select value={data.assignmentNo} onChange={event=>update("assignmentNo",event.target.value)}>{[1,2,3,4].map(number=><option key={number} value={number}>Assignment No. {number}</option>)}</select></label>
    <div className="front-actions"><button type="button" className="front-primary" onClick={()=>{downloadText("aiou-front-page.html",markup);setNotice("Editable HTML download prepared.")}}>Download editable HTML</button><button type="button" className="front-secondary" onClick={()=>{setNotice("Print dialog opened. Choose Save as PDF to create your PDF.");window.print()}}>Print / Save PDF</button><button type="button" className="front-reset" onClick={()=>{setData(defaults);setNotice("Form reset.")}}>Reset details</button></div>
    <p className="front-notice" role="status" aria-live="polite">{notice}</p>
   </form>
   <section className="front-preview-area" aria-label="Live cover page preview"><div className="front-preview-head"><div><span>02 · LIVE PREVIEW</span><h2>Your assignment cover</h2></div><span className="front-a4-badge">A4 · Portrait</span></div>
    <article className="front-paper" id="front-page-paper"><div className="front-paper-brand">NATIONALIST ACADEMY · AIOU COACHING</div><h3>{data.courseName||"Course Name"}</h3><p className="front-paper-code">Course Code: {data.courseCode||"Code"}</p><h4>ASSIGNMENT NO. {data.assignmentNo}</h4><table><tbody>{[["Name",data.studentName||"Student Name"],["Roll No",data.rollNo||"Roll Number"],["Semester",data.semester||"Semester"]].map(([label,value])=><tr key={label}><th>{label}:</th><td>{value}</td></tr>)}</tbody></table><p className="front-paper-submit">SUBMITTED TO: ALLAMA IQBAL OPEN UNIVERSITY</p></article>
    <p className="front-preview-caption">Preview updates as you type. Print output uses an A4 page and hides the editor controls.</p>
   </section>
  </div>
  <p className="front-integrity-note">Independent study aid. This is an AIOU Coaching template, not an official AIOU-issued form. Confirm your tutor or course requirements before submission.</p>
 </section>;
}
