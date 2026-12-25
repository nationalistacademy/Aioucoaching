import {useMemo,useState} from "react";
import "./draft-clarity-checker.css";

const STOP=new Set("a an the and or but if then so because as of to in on at by for from with about into over after before is are was were be been being am do does did have has had it its this that these those i you we they he she them their our your my me us can could may might will would should not no yes very really just also more most some any each every than too".split(" "));
const WORD=/[A-Za-z]+(?:['’][A-Za-z]+)?|[\u0600-\u06ff]+/g;
function inspectDraft(text){
  const clean=text.trim(),words=clean.match(WORD)||[],sentences=clean.split(/[.!?؟۔]+/).map(x=>x.trim()).filter(Boolean),paragraphs=clean.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  const longSentences=sentences.map((sentence,index)=>({index:index+1,text:sentence,count:(sentence.match(WORD)||[]).length})).filter(item=>item.count>25);
  const frequencies=new Map();
  for(const word of words){const key=word.toLocaleLowerCase();if(key.length>3&&!STOP.has(key))frequencies.set(key,(frequencies.get(key)||0)+1)}
  const repeated=[...frequencies].filter(([,count])=>count>=4).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const average=sentences.length?Math.round(words.length/sentences.length*10)/10:0;
  const tips=[];
  if(!clean)tips.push("Paste your own draft to begin.");
  else{
    if(longSentences.length)tips.push(`${longSentences.length} sentence(s) are longer than 25 words. Consider splitting them where the idea changes.`);
    if(average>22)tips.push("Average sentence length is high. Mix shorter sentences with longer explanations.");
    if(average>0&&average<8)tips.push("Most sentences are very short. Check whether related ideas need a little more explanation.");
    if(paragraphs.length===1&&words.length>120)tips.push("Your draft is one large paragraph. Add paragraph breaks when the topic or point changes.");
    if(repeated.length)tips.push("Some content words appear often. Check whether the repetition is necessary or whether a more precise term would help.");
    if(!/[.!?؟۔][”’\"')\]]?\s*$/.test(clean))tips.push("Review the final sentence punctuation.");
    if(!tips.length)tips.push("No basic structure flags found. Review the argument, evidence, citations and assignment instructions manually.");
  }
  return {wordCount:words.length,sentenceCount:sentences.length,paragraphCount:paragraphs.length,average,longSentences,repeated,tips};
}
export default function DraftClarityChecker(){
  const [draft,setDraft]=useState(""),[checked,setChecked]=useState(false);
  const report=useMemo(()=>inspectDraft(draft),[draft]);
  const update=value=>{setDraft(value);setChecked(false)};
  return <div className="clarity-workspace">
    <header className="clarity-hero"><p className="clarity-kicker">PRIVATE · BROWSER-LOCAL REVIEW</p><h1>Draft Clarity Checker</h1><p>Apne likhe hue draft ka structure aur readability review karein. Suggestions aap ko khud revise karne mein madad deti hain.</p></header>
    <div className="clarity-grid">
      <section className="clarity-panel"><div className="clarity-panel-title"><div><span className="clarity-kicker">01 / YOUR WRITING</span><h2>Paste your own draft</h2></div><span className="clarity-live">Local analysis</span></div>
        <label className="clarity-label" htmlFor="clarity-draft">Draft text</label><textarea id="clarity-draft" value={draft} onChange={event=>update(event.target.value)} rows={16} placeholder="Yahan apna likha hua draft paste karein…"/>
        <div className="clarity-controls"><span>{report.wordCount.toLocaleString()} words</span><div><button type="button" className="clarity-clear" onClick={()=>update("")} disabled={!draft}>Clear</button><button type="button" className="clarity-run" onClick={()=>setChecked(true)} disabled={!draft.trim()}>Review draft</button></div></div>
        <p className="clarity-privacy"><strong>Privacy:</strong> Text is analysed in this browser tab only. It is not uploaded, stored in an account or sent to an AI service. Refreshing or closing this page clears it.</p>
      </section>
      <section className="clarity-panel clarity-results" aria-labelledby="clarity-results-title"><span className="clarity-kicker">02 / REVIEW NOTES</span><h2 id="clarity-results-title">Writing overview</h2>
        {checked?<><div className="clarity-stats"><div><strong>{report.wordCount}</strong><span>Words</span></div><div><strong>{report.sentenceCount}</strong><span>Sentences</span></div><div><strong>{report.paragraphCount}</strong><span>Paragraphs</span></div><div><strong>{report.average}</strong><span>Words / sentence</span></div></div>
          <h3>Revision suggestions</h3><ul className="clarity-tips">{report.tips.map((tip,index)=><li key={index}>{tip}</li>)}</ul>
          {report.longSentences.length>0&&<><h3>Long sentences to review</h3><ul className="clarity-items">{report.longSentences.map(item=><li key={item.index}><span>Sentence {item.index} · {item.count} words</span><p>{item.text}</p></li>)}</ul></>}
          {report.repeated.length>0&&<><h3>Frequently repeated words</h3><div className="clarity-tags">{report.repeated.map(([word,count])=><span key={word}>{word} <b>×{count}</b></span>)}</div></>}
        </>:<div className="clarity-empty"><span aria-hidden="true">✎</span><strong>Your review will appear here</strong><p>Paste your draft and select “Review draft”. This checker gives structural hints, not a grade or originality verdict.</p></div>}
      </section>
    </div>
    <aside className="clarity-boundary"><strong>Academic integrity and limitations</strong><p>This tool does not rewrite your work, bypass AI-detection or plagiarism checks, generate assignment answers, or determine whether text is original. Word counts and repeated-word checks are simple estimates; always review your work against the official assignment instructions and cite sources you used.</p></aside>
  </div>
}
