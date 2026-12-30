import {useMemo,useState} from "react";
import {Document,HeadingLevel,Packer,Paragraph,TextRun} from "docx";
import "./bulk-assignment-downloader.css";

const emptyRow=()=>({id:crypto.randomUUID(),name:"",roll:"",course:"",text:""});
const safePart=value=>String(value||"").trim().replace(/[^a-z0-9_-]+/gi,"_").replace(/^_+|_+$/g,"").slice(0,48)||"assignment";
const crcTable=(()=>{const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);table[n]=c>>>0}return table})();
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes)crc=crcTable[(crc^byte)&0xff]^(crc>>>8);return (crc^0xffffffff)>>>0}
function makeZip(entries){
  const encoder=new TextEncoder(),locals=[],centrals=[];let offset=0;
  for(const entry of entries){
    const name=encoder.encode(entry.name),data=entry.bytes,crc=crc32(data);
    const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);
    lv.setUint16(10,0,true);lv.setUint16(12,33,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);
    lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);local.set(name,30);
    const central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
    cv.setUint16(12,0,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);
    cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);
    cv.setUint32(38,0,true);cv.setUint32(42,offset,true);central.set(name,46);
    locals.push(local,data);centrals.push(central);offset+=local.length+data.length;
  }
  const centralSize=centrals.reduce((sum,item)=>sum+item.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);
  ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);ev.setUint16(20,0,true);
  return new Blob([...locals,...centrals,end],{type:"application/zip"});
}
function download(blob,filename){const url=URL.createObjectURL(blob),anchor=document.createElement("a");anchor.href=url;anchor.download=filename;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function makeDocx(row,index){
  const name=row.name.trim()||`Student_${index+1}`,roll=row.roll.trim()||"Not provided",course=row.course.trim()||"Course not provided";
  const paragraphs=row.text.replace(/\r\n?/g,"\n").split("\n").map(line=>new Paragraph({children:[new TextRun(line)],spacing:{after:120}}));
  const doc=new Document({sections:[{children:[
    new Paragraph({text:"ASSIGNMENT",heading:HeadingLevel.TITLE,alignment:"center"}),
    new Paragraph({children:[new TextRun({text:"Student: ",bold:true}),new TextRun(name)]}),
    new Paragraph({children:[new TextRun({text:"Roll / Registration: ",bold:true}),new TextRun(roll)]}),
    new Paragraph({children:[new TextRun({text:"Course: ",bold:true}),new TextRun(course)]}),
    new Paragraph({text:"",spacing:{after:240}}),...paragraphs,
    new Paragraph({text:"Prepared using AIOU Coaching browser-based formatting tools.",spacing:{before:360}})
  ]}]});
  return {blob:await Packer.toBlob(doc),name,roll};
}
export default function BulkAssignmentDownloader(){
  const [rows,setRows]=useState(()=>[emptyRow()]),[busy,setBusy]=useState(false),[status,setStatus]=useState(null);
  const ready=useMemo(()=>rows.filter(row=>row.text.trim()).length,[rows]);
  const update=(id,key,value)=>setRows(current=>current.map(row=>row.id===id?{...row,[key]:value}:row));
  const add=()=>{if(rows.length>=50){setStatus({kind:"error",message:"Aik ZIP mein maximum 50 assignments add ki ja sakti hain."});return}setRows(current=>[...current,emptyRow()]);setStatus(null)};
  const remove=id=>{setRows(current=>current.length===1?current:[...current.filter(row=>row.id!==id)]);setStatus(null)};
  async function generate(){
    if(!ready){setStatus({kind:"error",message:"Kam az kam ek assignment ka text enter karein."});return}
    setBusy(true);setStatus({kind:"working",message:`${ready} Word files tayyar ho rahi hain…`});
    try{
      const entries=[],used=new Set();
      for(let i=0;i<rows.length;i++){
        const row=rows[i];if(!row.text.trim())continue;
        const result=await makeDocx(row,i),base=`${safePart(result.name)}_${safePart(result.roll)}`;let filename=`${base}.docx`,n=2;
        while(used.has(filename.toLowerCase()))filename=`${base}_${n++}.docx`;
        used.add(filename.toLowerCase());entries.push({name:filename,bytes:new Uint8Array(await result.blob.arrayBuffer())});
      }
      download(makeZip(entries),"AIOU-Coaching-Assignments.zip");
      setStatus({kind:"success",message:`${entries.length} Word files ZIP mein download ke liye ready hain.`});
    }catch(error){setStatus({kind:"error",message:error?.message||"ZIP create nahi ho saki. Dobara try karein."})}
    finally{setBusy(false)}
  }
  return <div className="bulk-workspace">
    <header className="bulk-heading"><p className="bulk-kicker">BROWSER-LOCAL DOCUMENT TOOL</p><h1>Bulk Assignment Downloader</h1><p>Multiple assignment drafts ko individual Word files mein format karke aik ZIP mein download karein.</p></header>
    <div className="bulk-grid">
      <section className="bulk-panel" aria-labelledby="bulk-entries-title">
        <div className="bulk-panel-head"><div><span className="bulk-kicker">01 / DOCUMENTS</span><h2 id="bulk-entries-title">Assignment entries</h2></div><span className="bulk-count">{ready} ready</span></div>
        <div className="bulk-entry-list">{rows.map((row,index)=><fieldset className="bulk-entry" key={row.id}>
          <legend>Assignment {index+1}</legend>
          <button className="bulk-remove" type="button" onClick={()=>remove(row.id)} disabled={rows.length===1} aria-label={`Remove assignment ${index+1}`}>Remove</button>
          <div className="bulk-fields">
            <label>Student name<input value={row.name} onChange={event=>update(row.id,"name",event.target.value)} autoComplete="off" placeholder="Optional"/></label>
            <label>Roll / registration<input value={row.roll} onChange={event=>update(row.id,"roll",event.target.value)} autoComplete="off" placeholder="Optional"/></label>
            <label className="bulk-course">Course name or code<input value={row.course} onChange={event=>update(row.id,"course",event.target.value)} autoComplete="off" placeholder="e.g. Business Mathematics"/></label>
            <label className="bulk-content">Assignment text<textarea value={row.text} onChange={event=>update(row.id,"text",event.target.value)} rows={7} placeholder="Paste the draft text for this document…"/></label>
          </div>
        </fieldset>)}</div>
        <div className="bulk-actions"><button className="bulk-secondary" type="button" onClick={add} disabled={busy||rows.length>=50}>+ Add another assignment</button><button className="bulk-primary" type="button" onClick={generate} disabled={busy||!ready}>{busy?"Preparing files…":`Generate ZIP · ${ready}`}</button></div>
        {status&&<p className={`bulk-status ${status.kind}`} role="status" aria-live="polite">{status.message}</p>}
      </section>
      <aside className="bulk-panel bulk-guide"><span className="bulk-kicker">02 / HOW IT WORKS</span><h2>One ZIP. Separate Word files.</h2><ol><li>Add a separate entry for each assignment.</li><li>Enter the details you want printed in the document.</li><li>Paste the draft text. Empty entries are skipped.</li><li>Generate and download the ZIP archive.</li></ol><div className="bulk-privacy"><strong><span aria-hidden="true">🔒</span> Browser-only processing</strong><p>Entries are held in this page's memory only. They are not uploaded, saved to an account, or written to a database. Closing or refreshing the page clears them.</p><p>Only process records you are authorized to use. Avoid adding unnecessary personal or sensitive information.</p></div><p className="bulk-note">This tool formats text you provide. It does not create answers, verify academic work, or guarantee university acceptance.</p></aside>
    </div>
  </div>
}
