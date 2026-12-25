import {useMemo,useState} from "react";
import "./quiz-builder.css";

const sampleQuestions=[
 {q:"Pakistan ka dar-ul-hukumat kya hai?",options:["Lahore","Karachi","Islamabad","Quetta"],answer:2},
 {q:"AIOU ka full form kya hai?",options:["Allama Iqbal Open University","Asian International Open University","All India Open University","None"],answer:0},
 {q:"2 + 2 kitna hota hai?",options:["3","4","5","6"],answer:1},
 {q:"Pakistan ki qaumi zaban kya hai?",options:["Punjabi","Sindhi","Urdu","Pashto"],answer:2},
 {q:"Water ka chemical formula kya hai?",options:["CO2","O2","H2O","NaCl"],answer:2}
];
const letters=["A","B","C","D"];
function parseQuestionLines(raw){
 return raw.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((line,index)=>{
  const cells=line.split("|").map(cell=>cell.trim());
  if(cells.length!==6) return {error:index+1,message:"6 fields required"};
  const answer=letters.indexOf(cells[5].toUpperCase());
  if(!cells[0]||cells.slice(1,5).some(x=>!x)||answer<0) return {error:index+1,message:"Question, four options and correct option A–D are required"};
  return {q:cells[0],options:cells.slice(1,5),answer};
 });
}
export default function QuizBuilder(){
 const [subject,setSubject]=useState("");
 const [raw,setRaw]=useState("");
 const [limit,setLimit]=useState("10");
 const [questions,setQuestions]=useState([]);
 const [answers,setAnswers]=useState({});
 const [submitted,setSubmitted]=useState(false);
 const parsed=useMemo(()=>parseQuestionLines(raw),[raw]);
 const invalid=parsed.filter(x=>x.error);
 const valid=parsed.filter(x=>!x.error);
 const score=questions.reduce((total,q,i)=>total+(answers[i]===q.answer?1:0),0);
 const start=()=>{if(!valid.length||invalid.length)return;setQuestions(valid.slice(0,Number(limit)));setAnswers({});setSubmitted(false)};
 const loadSample=()=>{setSubject("General Knowledge");setRaw(sampleQuestions.map(q=>[q.q,...q.options,letters[q.answer]].join(" | ")).join("\n"))};
 const reset=()=>{setQuestions([]);setAnswers({});setSubmitted(false)};
 return <div className="quiz-builder">
  <header className="qb-hero"><span className="qb-kicker">AIOU COACHING · STUDY TOOL</span><h1>Practice Quiz Builder</h1><p>Apne course notes se MCQs banayein, attempt karein aur foran apni practice score dekhein. Data isi browser session mein process hota hai.</p><div className="qb-hero-meta"><span>4-option MCQs</span><span>Instant score</span><span>No account required</span></div></header>
  {!questions.length?<section className="qb-panel">
   <div className="qb-panel-heading"><div><span className="qb-kicker">STEP 1 · PREPARE</span><h2>Apna quiz banayein</h2></div><span className="qb-count">{valid.length} valid</span></div>
   <label className="qb-label">Subject / Course <input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Pakistan Studies"/></label>
   <div className="qb-row"><label className="qb-label">Maximum questions<select value={limit} onChange={e=>setLimit(e.target.value)}>{[5,10,15,20,50].map(n=><option value={n} key={n}>{n}</option>)}</select></label><div className="qb-format"><b>Required format</b><code>Question | A | B | C | D | Correct (A–D)</code></div></div>
   <label className="qb-label">MCQ questions <textarea value={raw} onChange={e=>setRaw(e.target.value)} rows={9} placeholder={"Pakistan ka dar-ul-hukumat kya hai? | Lahore | Karachi | Islamabad | Quetta | C\n2 + 2 kitna hota hai? | 3 | 4 | 5 | 6 | B"}/></label>
   {raw.trim()&&<div className="qb-validation" aria-live="polite">{invalid.length===0?<span className="qb-valid">✓ All {valid.length} question lines are valid.</span>:<><b>{invalid.length} line(s) need correction</b><ul>{invalid.map(item=><li key={item.error}>Line {item.error}: {item.message}</li>)}</ul></>}</div>}
   <div className="qb-actions"><button type="button" className="qb-primary" onClick={start} disabled={!valid.length||invalid.length>0}>Start practice quiz</button><button type="button" className="qb-secondary" onClick={loadSample}>Load sample questions</button><button type="button" className="qb-text" onClick={()=>{setRaw("");setSubject("")}}>Clear</button></div>
   <p className="qb-note">Correct answers are used only for self-practice. Verify facts from your current course book and official AIOU material.</p>
  </section>:<section className="qb-panel">
   <div className="qb-panel-heading"><div><span className="qb-kicker">STEP 2 · PRACTISE</span><h2>{subject.trim()||"Practice Quiz"}</h2><p>{questions.length} multiple-choice questions</p></div><button className="qb-secondary" onClick={reset} type="button">Back to setup</button></div>
   {questions.map((q,i)=><fieldset className="qb-question" key={i} disabled={submitted}><legend><span>QUESTION {i+1} / {questions.length}</span>{q.q}</legend><div className="qb-options">{q.options.map((option,j)=><label className={submitted&&j===q.answer?"correct":submitted&&answers[i]===j?"incorrect":""} key={j}><input type="radio" name={"question-"+i} checked={answers[i]===j} onChange={()=>setAnswers(prev=>({...prev,[i]:j}))}/><span className="qb-letter">{letters[j]}</span><span>{option}</span>{submitted&&j===q.answer&&<b>Correct answer</b>}</label>)}</div></fieldset>)}
   {!submitted?<div className="qb-actions"><button type="button" className="qb-primary" onClick={()=>setSubmitted(true)}>Submit answers</button><span className="qb-note">{Object.keys(answers).length} of {questions.length} answered</span></div>:<div className="qb-result" role="status"><span className="qb-kicker">PRACTICE RESULT</span><strong>{score} / {questions.length}</strong><b>{Math.round(score/questions.length*100)}% correct</b><p>{score===questions.length?"Excellent practice — all answers correct.":score===0?"Review your notes and try again.":"Review the highlighted answers, then practise again."}</p><div className="qb-actions"><button className="qb-primary" type="button" onClick={()=>{setAnswers({});setSubmitted(false)}}>Try again</button><button className="qb-secondary" type="button" onClick={reset}>Create another quiz</button></div></div>}
  </section>}
  <aside className="qb-integrity"><b>Study responsibly</b><p>This tool is for revision and self-assessment. It does not provide official AIOU questions, predict examination papers or submit assessed work on your behalf.</p></aside>
 </div>;
}
