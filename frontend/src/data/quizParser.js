export const letters=["A","B","C","D"];

export function parseQuestionLines(raw){
 return raw.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((line,index)=>{
  const cells=line.split("|").map(cell=>cell.trim());
  if(cells.length!==6) return {error:index+1,message:"6 fields required"};
  const answer=letters.indexOf(cells[5].toUpperCase());
  if(!cells[0]||cells.slice(1,5).some(x=>!x)||answer<0) return {error:index+1,message:"Question, four options and correct option A–D are required"};
  return {q:cells[0],options:cells.slice(1,5),answer};
 });
}
