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
    if(String(course.point).trim()===""||String(course.credit).trim()==="")return null;
    const point=Number(course.point),credit=Number(course.credit);
    if(!Number.isFinite(point)||!Number.isFinite(credit)||point<0||point>4||credit<=0)return null;
    weighted+=point*credit;hours+=credit;
  }
  return hours?weighted/hours:null;
}
export function buildStudyPlan(hoursValue,subjectsValue){
  const hours=Number(hoursValue);
  if(String(hoursValue).trim()===""||!Number.isInteger(hours)||hours<1||hours>16)return null;
  const subjects=String(subjectsValue||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!subjects.length)return null;
  return Array.from({length:hours},(_,i)=>({number:i+1,subject:subjects[i%subjects.length],minutes:60}));
}
export function buildAssignmentPlan(daysValue,targetValue){
  const days=Number(daysValue),target=Number(targetValue);
  if(String(daysValue).trim()===""||String(targetValue).trim()===""||!Number.isInteger(days)||days<1||days>90||!Number.isFinite(target)||target<=0)return null;
  const daily=Math.ceil(target/days);
  return {days,target,daily};
}
