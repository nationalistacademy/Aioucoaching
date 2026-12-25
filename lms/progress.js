(() => {
const $ = (selector) => document.querySelector(selector);
const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value === null ? fallback : value; } catch (_) { return fallback; } };
const parse = (key, fallback) => { try { return JSON.parse(read(key, JSON.stringify(fallback))); } catch (_) { return fallback; } };
const learning = parse("aio-coaching-learning-demo", {});
const completed = Array.isArray(learning.done) ? learning.done : [];
const completionDates = learning.completedAt && typeof learning.completedAt === "object" ? learning.completedAt : {};
const attempts = Array.isArray(learning.attempts) ? learning.attempts : [];
const focusSessions = Math.max(0, Number(read("aio-coaching-focus-sessions", "0")) || 0);
const lessons = ["Understanding Education", "Aims and Functions of Education", "Learning and the Learner"];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dateLabel = (value) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString(undefined, {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}); };
const validAttempts = attempts.filter(item => item && Number.isFinite(Number(item.score)) && Number.isFinite(Number(item.total)) && Number(item.total) > 0);
const percent = completed.length ? Math.round(clamp(completed.length / lessons.length, 0, 1) * 100) : 0;
$("#lessonTotal").textContent = completed.length;
$("#lessonMeta").textContent = completed.length ? "Of " + lessons.length + " sample lessons" : "No completed lessons yet";
$("#quizTotal").textContent = validAttempts.length;
$("#quizMeta").textContent = validAttempts.length ? "Submitted practice attempts" : "No attempts recorded yet";
$("#focusTotal").textContent = focusSessions;
$("#coursePercent").textContent = percent + "%";
$("#courseFraction").textContent = Math.min(completed.length, lessons.length) + " / " + lessons.length;
$("#courseBar").style.width = percent + "%";
$("#courseNote").textContent = completed.length ? "Progress reflects lessons marked complete in this browser." : "Start a lesson to begin recording your progress.";
$("#courseMeta").textContent = "Education Foundations · sample course";

const now = new Date();
const dayStart = new Date(now); dayStart.setHours(0,0,0,0);
const weekStart = new Date(dayStart); weekStart.setDate(dayStart.getDate()-6);
const activity = [];
completed.forEach(index => {
  const stamp = completionDates[index];
  if (stamp) activity.push({type:"lesson", title:"Completed: " + (lessons[index] || "Learning unit"), at:stamp});
});
validAttempts.forEach(item => activity.push({type:"quiz",title:"Practice quiz: " + item.score + " / " + item.total,at:item.at}));
const recent = activity.filter(item => item.at && !Number.isNaN(new Date(item.at).getTime())).sort((a,b)=>new Date(b.at)-new Date(a.at));
const recentRoot = $("#recentActivity");
if (recent.length) {
  recentRoot.innerHTML = recent.slice(0,6).map(item => '<li class="recent-item"><span class="recent-dot" aria-hidden="true"></span><span class="recent-copy"><strong>'+item.title+'</strong><small>'+dateLabel(item.at)+'</small></span></li>').join("");
}
const chartRoot = $("#weeklyChart");
const days = Array.from({length:7},(_,i)=>{const date=new Date(weekStart);date.setDate(weekStart.getDate()+i);return date;});
const counts = days.map(date => {
  const key=date.toDateString();
  return {label:date.toLocaleDateString(undefined,{weekday:"short"}),lessons:recent.filter(item=>item.type==="lesson"&&new Date(item.at).toDateString()===key).length,quizzes:recent.filter(item=>item.type==="quiz"&&new Date(item.at).toDateString()===key).length};
});
const max = Math.max(1,...counts.map(day=>day.lessons+day.quizzes));
if (recent.length) {
  chartRoot.setAttribute("aria-label","Weekly activity chart with "+recent.length+" recorded learning actions");
  chartRoot.innerHTML = counts.map(day => {
    const lessonHeight=day.lessons?Math.max(5,day.lessons/max*88):0;
    const quizHeight=day.quizzes?Math.max(5,day.quizzes/max*88):0;
    return '<div class="chart-day" aria-label="'+day.label+': '+day.lessons+' lessons, '+day.quizzes+' practice attempts"><div class="chart-bars"><span class="chart-bar" style="height:'+lessonHeight+'px" title="'+day.lessons+' lessons"></span><span class="chart-bar quiz" style="height:'+quizHeight+'px" title="'+day.quizzes+' practice attempts"></span></div><small>'+day.label+'</small></div>';
  }).join("");
}
const totalActions=recent.length;
$("#activityCount").textContent=totalActions+" learning action"+(totalActions===1?"":"s");

const topicRoot=$("#topicInsights");
if(validAttempts.length){
  const avg=validAttempts.reduce((sum,item)=>sum+(Number(item.score)/Number(item.total)),0)/validAttempts.length;
  const latest=validAttempts[validAttempts.length-1];
  const score=Math.round(avg*100);
  topicRoot.innerHTML='<div class="topic-row"><strong>Overall practice accuracy</strong><span class="topic-score">'+score+'%</span><small>'+validAttempts.length+' submitted attempt'+(validAttempts.length===1?"":"s")+'</small><div class="topic-meter"><span style="width:'+score+'%"></span></div></div><div class="topic-row"><strong>Latest attempt</strong><span class="topic-score">'+latest.score+' / '+latest.total+'</span><small>'+dateLabel(latest.at)+'</small></div>';
}
})();