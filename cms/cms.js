(function(){
 const $=id=>document.getElementById(id);
 const cfg={url:window.AIOU_CMS_SUPABASE_URL,key:window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY};
 if(!window.supabase||!cfg.url||!cfg.key){$('loginError').textContent='CMS configuration missing. Please contact the administrator.';$('loginError').classList.remove('hidden');return;}

 const client=window.supabase.createClient(cfg.url,cfg.key);
 // Keep authentication controls available even if a later dashboard module fails.
 $('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=$('loginBtn'),msg=$('loginError');btn.disabled=true;btn.textContent='Signing in…';msg.classList.add('hidden');
  try{
   const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
   if(error)throw error;if(!data?.session)throw new Error('Sign-in returned no active session.');
   await showApp(data.session);
  }catch(err){msg.textContent='Sign-in failed: '+(err?.message||'Please try again.');msg.classList.remove('hidden');}
  finally{btn.disabled=false;btn.textContent='Sign in securely';}
 });
 $('forgotPassword').addEventListener('click',async()=>{
  const email=$('email').value.trim(),msg=$('loginError'),btn=$('forgotPassword');
  msg.classList.add('hidden');
  if(!email){msg.textContent='Pehle registered email address enter karein.';msg.classList.remove('hidden');$('email').focus();return;}
  btn.disabled=true;btn.textContent='Sending reset link…';
  try{
   const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
   if(error)throw error;
   msg.textContent='Agar email registered hai to password reset link bhej diya gaya hai. Inbox aur spam folder check karein.';
  }catch(err){msg.textContent='Password reset request failed: '+(err?.message||'Please try again.');}
  msg.classList.remove('hidden');btn.disabled=false;btn.textContent='Forgot password?';
 });

 const tables=['people','classes','enrollments','attendance_daily','academic_sessions','sections','subjects','attendance_class_records','student_invoices','payments','expenses'];
 function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 let accessContext=null;

 let tutorAssignments=[];
 async function loadTimetableOptions(){const {data,error}=await client.from('class_subjects').select('id,session_id,section_id,subjects(code,name),academic_sessions(name),sections(name)').eq('is_active',true).order('created_at',{ascending:false}).limit(500);const sel=$('timetableCourse');if(error){sel.innerHTML='<option value="">Course list unavailable</option>';$('timetableStatus').textContent=error.message;return;}sel.innerHTML='<option value="">Select course offering</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.subjects?.code)+' · '+esc(x.subjects?.name)+' — '+esc(x.sections?.name)+' / '+esc(x.academic_sessions?.name)+'</option>').join('');}
 async function loadTimetableSlots(){const box=$('timetableList');const {data,error}=await client.from('timetable_slots').select('id,class_subject_id,day_of_week,period_no,starts_at,ends_at,room,is_active,class_subjects!inner(subjects(code,name),sections(name),academic_sessions(name))').order('day_of_week').order('period_no').limit(1000);if(error){box.textContent='Timetable unavailable: '+error.message;return;}const days=['','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];box.innerHTML=data?.length?'<table class="table table-sm"><thead><tr><th>Day</th><th>Period</th><th>Course</th><th>Section / session</th><th>Time</th><th>Room</th><th>Status</th><th></th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+days[x.day_of_week]+'</td><td>'+x.period_no+'</td><td>'+esc(x.class_subjects?.subjects?.code)+' · '+esc(x.class_subjects?.subjects?.name)+'</td><td>'+esc(x.class_subjects?.sections?.name)+' / '+esc(x.class_subjects?.academic_sessions?.name)+'</td><td>'+esc(String(x.starts_at).slice(0,5))+'–'+esc(String(x.ends_at).slice(0,5))+'</td><td>'+esc(x.room||'—')+'</td><td>'+esc(x.is_active?'Active':'Inactive')+'</td><td><button type="button" class="btn btn-sm btn-outline-secondary" data-timetable-toggle="'+x.id+'" data-active="'+x.is_active+'">'+(x.is_active?'Deactivate':'Activate')+'</button></td></tr>').join('')+'</tbody></table>':'No timetable slots created yet.';box.querySelectorAll('[data-timetable-toggle]').forEach(btn=>btn.addEventListener('click',async()=>{btn.disabled=true;const {error}=await client.from('timetable_slots').update({is_active:btn.dataset.active!=='true'}).eq('id',btn.dataset.timetableToggle);if(error){$('timetableStatus').textContent='Could not update slot: '+error.message;btn.disabled=false;return;}await loadTimetableSlots();}));}
 $('timetableForm').addEventListener('submit',async e=>{e.preventDefault();const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];if(accessContext?.is_super_admin!==true&&!roles.includes('principal')&&!roles.includes('admin')){$('timetableStatus').textContent='Admin or principal access required.';return;}const btn=e.currentTarget.querySelector('button[type="submit"]');btn.disabled=true;const start=$('timetableStart').value,end=$('timetableEnd').value;if(end<=start){$('timetableStatus').textContent='End time must be later than start time.';btn.disabled=false;return;}const {error}=await client.from('timetable_slots').insert({class_subject_id:$('timetableCourse').value,day_of_week:Number($('timetableDay').value),period_no:Number($('timetablePeriod').value),starts_at:start,ends_at:end,room:$('timetableRoom').value.trim()||null,is_active:true});btn.disabled=false;if(error){$('timetableStatus').textContent='Could not add timetable slot: '+error.message;return;}e.currentTarget.reset();$('timetablePeriod').value='1';$('timetableStatus').textContent='Timetable slot added.';await loadTimetableSlots();});
 $('refreshTimetable').addEventListener('click',async()=>{await loadTimetableOptions();await loadTimetableSlots();});
 const learningState={offerings:[],assignments:[],exams:[],students:[],grades:[],markIds:[]};
 async function loadLearningOptions(){const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];const isStudent=roles.includes('student');let data=null,error=null;if(isStudent){const r=await client.from('course_enrollments').select('class_subjects!inner(id,teacher_person_id,credit_hours,academic_sessions(name),sections(name),subjects(code,name)),enrollments!inner(student_person_id,status)').eq('status','active').eq('enrollments.student_person_id',accessContext?.person_id).eq('enrollments.status','active').limit(500);error=r.error;data=(r.data||[]).map(v=>v.class_subjects).filter(Boolean);}else{let q=client.from('class_subjects').select('id,teacher_person_id,credit_hours,academic_sessions(name),sections(name),subjects(code,name)').eq('is_active',true).order('created_at',{ascending:false}).limit(500);if(accessContext?.is_super_admin!==true&&!roles.some(r=>['admin','principal','coordinator'].includes(r)))q=q.eq('teacher_person_id',accessContext?.person_id);const r=await q;data=r.data;error=r.error;}const sel=$('learningCourse');if(error){sel.innerHTML='<option value="">Courses unavailable</option>';$('learningStatus').textContent=error.message;return;}learningState.offerings=data||[];const chosen=learningState.offerings.find(v=>v.id===sel.value);$('courseCreditHours').value=chosen?.credit_hours??'';sel.innerHTML='<option value="">Select course offering</option>'+learningState.offerings.map(x=>'<option value="'+x.id+'">'+esc(x.subjects?.code)+' · '+esc(x.subjects?.name)+' — '+esc(x.sections?.name)+' / '+esc(x.academic_sessions?.name)+'</option>').join('');const staffMode=accessContext?.is_super_admin===true||roles.some(r=>['admin','principal','coordinator','teacher'].includes(r));const adminMode=accessContext?.is_super_admin===true||roles.some(r=>['admin','principal'].includes(r));['syllabusForm','assignmentForm','examForm','saveMark','submitMarksForApproval'].forEach(id=>{const el=$(id);if(el)el.classList.toggle('hidden',!staffMode);});['gradingScaleForm','approveCourseMarks','lockCourseMarks','unlockCourseMarks','saveCourseCredits'].forEach(id=>{const el=$(id);if(el)el.classList.toggle('hidden',!adminMode);});$('studentSubmissionForm').classList.toggle('hidden',!isStudent);$('marksApprovalList').closest('.panel').classList.toggle('hidden',!staffMode);}
 async function loadLearningData(){const id=$('learningCourse').value;if(!id){['syllabusList','assignmentList','examList','resultCard'].forEach(k=>$(k).textContent='Select a course.');return;}const [s,a,x]=await Promise.all([client.from('course_syllabi').select('*').eq('class_subject_id',id).order('sequence_no'),client.from('course_assignments').select('*').eq('class_subject_id',id).order('created_at',{ascending:false}),client.from('course_exams').select('*').eq('class_subject_id',id).order('starts_at',{ascending:false})]);learningState.assignments=a.data||[];learningState.exams=x.data||[];$('syllabusList').innerHTML=s.error?'Could not load syllabus: '+esc(s.error.message):(s.data||[]).map(v=>'<div class="card mb-2"><strong>'+v.sequence_no+'. '+esc(v.title)+'</strong> · '+esc(v.status)+'<p>'+esc(v.description||'')+'</p><div>'+esc(v.content||'')+'</div></div>').join('')||'No syllabus units added.';$('assignmentList').innerHTML=a.error?'Could not load assignments: '+esc(a.error.message):(a.data||[]).map(v=>'<div class="card mb-2"><strong>'+esc(v.title)+'</strong> · '+esc(v.status)+' · '+v.max_points+' points<div>'+esc(v.instructions||'')+'</div><small>Due: '+esc(v.due_at||'Not set')+'</small></div>').join('')||'No assignments yet.';$('examList').innerHTML=x.error?'Could not load exams: '+esc(x.error.message):(x.data||[]).map(v=>'<div class="card mb-2"><strong>'+esc(v.title)+'</strong> · '+esc(v.exam_type)+' · '+esc(v.status)+' · '+v.max_marks+' marks</div>').join('')||'No exams scheduled.';$('markAssessment').innerHTML='<option value="">Select assessment</option>'+learningState.assignments.map(v=>'<option value="a:'+v.id+'">Assignment: '+esc(v.title)+' ('+v.max_points+')</option>').join('')+learningState.exams.map(v=>'<option value="e:'+v.id+'">Exam: '+esc(v.title)+' ('+v.max_marks+')</option>').join('');await loadLearningRoster();await loadGradingScales();await loadSubmissions();await loadMarksApproval();await loadConsolidatedResult();}
 async function loadLearningRoster(){const id=$('learningCourse').value;if(!id)return;const {data,error}=await client.from('course_enrollments').select('enrollment_id,enrollments!inner(roll_no,student_person_id,people!enrollments_student_person_id_fkey(full_name))').eq('class_subject_id',id).eq('status','active').limit(1000);if(error){$('markStudent').innerHTML='<option value="">Roster unavailable</option>';$('marksStatus').textContent=error.message;return;}learningState.students=data||[];$('markStudent').innerHTML='<option value="">Select student</option>'+learningState.students.map(v=>'<option value="'+v.enrollment_id+'">'+esc(v.enrollments?.people?.full_name)+' · '+esc(v.enrollments?.roll_no||'No roll no')+'</option>').join('');await loadResultCard();}
 async function loadResultCard(){const roster=learningState.students;if(!roster.length){$('resultCard').textContent='No enrolled students in this course.';return;}const id=$('learningCourse').value;const {data,error}=await client.from('student_course_results').select('enrollment_id,semester_name,marks_obtained,max_marks,percentage,grade_letter,grade_point,credit_hours,assessments_total,assessments_graded,result_status').eq('class_subject_id',id).limit(5000);if(error){$('resultCard').textContent='Result card unavailable: '+error.message;return;}const byId=new Map((data||[]).map(r=>[r.enrollment_id,r]));$('resultCard').innerHTML='<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Student</th><th>Semester</th><th>Marks</th><th>%</th><th>Final grade</th><th>GP</th><th>Credits</th><th>Result status</th></tr></thead><tbody>'+roster.map(st=>{const r=byId.get(st.enrollment_id);return '<tr><td>'+esc(st.enrollments?.people?.full_name||'Student')+'</td><td>'+esc(r?.semester_name||'—')+'</td><td>'+(r?Number(r.marks_obtained||0).toFixed(2)+' / '+Number(r.max_marks||0).toFixed(2):'—')+'</td><td>'+(r?.percentage==null?'—':Number(r.percentage).toFixed(2)+'%')+'</td><td>'+esc(r?.grade_letter||'—')+'</td><td>'+(r?.grade_point??'—')+'</td><td>'+(r?.credit_hours??'—')+'</td><td>'+esc(r?.result_status==='final'?'Final':r?.result_status==='provisional'?'Provisional':'Not started')+(r?' · '+r.assessments_graded+'/'+r.assessments_total+' assessments':'')+'</td></tr>';}).join('')+'</tbody></table></div><p class="muted small">Final grade is issued only after every published/closed assignment and scheduled/completed exam has an approved or locked mark. Provisional marks do not contribute to GPA/CGPA.</p>'+(data?.length?'':'No course results yet.');}

 async function saveLearningRecord(table,payload){const {error}=await client.from(table).insert(payload);$('learningStatus').textContent=error?'Save failed: '+error.message:'Saved successfully.';if(!error)await loadLearningData();}
 
 async function loadMarksAudit(){const ids=learningState.markIds||[];if(!ids.length){$('marksAuditLog').textContent='No mark audit history.';return;}const {data,error}=await client.from('course_marks_audit').select('action,old_marks,new_marks,old_status,new_status,reason,performed_at').in('mark_id',ids).order('performed_at',{ascending:false}).limit(100);$('marksAuditLog').innerHTML=error?'Audit history unavailable: '+esc(error.message):(data||[]).map(a=>'<div class="border-bottom py-2 small"><strong>'+esc(a.action)+'</strong> · '+new Date(a.performed_at).toLocaleString()+(a.reason?' · '+esc(a.reason):'')+'</div>').join('')||'No audit entries yet.';}
 $('unlockCourseMarks').addEventListener('click',async()=>{if(!learningState.markIds?.length)return;const reason=$('unlockReason').value.trim();if(reason.length<10){$('approvalStatus').textContent='Unlock reason must be at least 10 characters.';return;}const {data,error}=await client.rpc('unlock_course_marks',{p_mark_ids:learningState.markIds,p_reason:reason});$('approvalStatus').textContent=error?error.message:'Unlocked marks: '+data;$('unlockReason').value='';await loadMarksApproval();await loadConsolidatedResult();});
 async function loadGradingScales(){const {data,error}=await client.from('grading_scales').select('*').eq('is_active',true).order('min_percentage',{ascending:false});$('gradingScaleList').innerHTML=error?'Could not load grading scale: '+esc(error.message):(data||[]).map(g=>'<div class="d-flex justify-content-between border-bottom py-2"><span>'+esc(g.name)+' · '+esc(g.grade_letter)+'</span><strong>'+g.min_percentage+'–'+g.max_percentage+'% / '+g.grade_point+' GP</strong></div>').join('')||'No active grade bands configured.';learningState.grades=data||[];}
 async function loadSubmissions(){const roleList=Array.isArray(accessContext?.roles)?accessContext.roles:[];const isStudent=roleList.includes('student');const sel=$('submissionAssignment');sel.innerHTML='<option value="">Select published assignment</option>'+learningState.assignments.filter(a=>a.status==='published').map(a=>'<option value="'+a.id+'">'+esc(a.title)+'</option>').join('');if(isStudent){const {data,error}=await client.from('assignment_submissions').select('id,status,submitted_at,feedback,assignment_id,file_path').order('submitted_at',{ascending:false});$('submissionHistory').innerHTML=error?'Submission history unavailable: '+esc(error.message):(data||[]).map(v=>'<div class="border-bottom py-2">'+esc(learningState.assignments.find(a=>a.id===v.assignment_id)?.title||'Assignment')+' · '+esc(v.status)+' · '+new Date(v.submitted_at).toLocaleString()+'</div>').join('')||'No submissions yet.';}}
 async function loadMarksApproval(){const id=$('learningCourse').value;if(!id)return;const {data,error}=await client.from('course_assessment_marks').select('id,approval_status,marks_obtained,course_assignments(title,class_subject_id),course_exams(title,class_subject_id)').limit(2000);const rows=(data||[]).filter(m=>(m.course_assignments?.class_subject_id||m.course_exams?.class_subject_id)===id);$('marksApprovalList').innerHTML=error?'Marks status unavailable: '+esc(error.message):rows.map(m=>'<div class="d-flex justify-content-between border-bottom py-2"><span>'+esc(m.course_assignments?.title||m.course_exams?.title||'Assessment')+' · '+m.marks_obtained+'</span><strong>'+esc(m.approval_status)+'</strong></div>').join('')||'No marks to approve.';learningState.markIds=rows.map(m=>m.id);await loadMarksAudit();}
 async function loadConsolidatedResult(){const id=$('learningCourse').value;if(!id)return;const {data:roster,error}=await client.from('course_enrollments').select('enrollment_id,enrollments!inner(roll_no,student_person_id,people!enrollments_student_person_id_fkey(full_name))').eq('class_subject_id',id).eq('status','active').limit(1000);if(error){$('consolidatedResult').textContent=error.message;return;}const {data:results,error:re}=await client.from('student_course_results').select('enrollment_id,semester_name,marks_obtained,max_marks,percentage,grade_letter,grade_point,credit_hours,assessments_total,assessments_graded,result_status').eq('class_subject_id',id);if(re){$('consolidatedResult').textContent=re.message;return;}const byId=new Map((results||[]).map(r=>[r.enrollment_id,r]));const finalRows=(results||[]).filter(r=>r.result_status==='final'&&r.grade_point!==null&&Number(r.credit_hours)>0);const qualityPoints=finalRows.reduce((n,r)=>n+Number(r.grade_point)*Number(r.credit_hours),0);const credits=finalRows.reduce((n,r)=>n+Number(r.credit_hours),0);$('consolidatedResult').innerHTML='<div class="d-flex flex-wrap gap-3 small mb-2"><span><strong>Final course GPA:</strong> '+(credits?(qualityPoints/credits).toFixed(2):'—')+'</span><span><strong>Quality points:</strong> '+qualityPoints.toFixed(2)+'</span><span><strong>Completed credits:</strong> '+credits.toFixed(1)+'</span></div><h3 class="h6 mt-3">Consolidated course result</h3><div class="table-responsive"><table class="table table-sm"><thead><tr><th>Student</th><th>Semester</th><th>Marks</th><th>%</th><th>Final grade</th><th>GP</th><th>Credits</th><th>Status</th></tr></thead><tbody>'+(roster||[]).map(st=>{const r=byId.get(st.enrollment_id);return '<tr><td>'+esc(st.enrollments?.people?.full_name||'Student')+'</td><td>'+esc(r?.semester_name||'—')+'</td><td>'+(r?Number(r.marks_obtained||0).toFixed(2)+' / '+Number(r.max_marks||0).toFixed(2):'—')+'</td><td>'+(r?.percentage==null?'—':Number(r.percentage).toFixed(2)+'%')+'</td><td>'+esc(r?.grade_letter||'—')+'</td><td>'+(r?.grade_point??'—')+'</td><td>'+(r?.credit_hours??'—')+'</td><td>'+esc(r?.result_status==='final'?'Final':r?.result_status==='provisional'?'Provisional':'Not started')+(r?' · '+r.assessments_graded+'/'+r.assessments_total:'')+'</td></tr>';}).join('')+'</tbody></table></div><p class="muted small">Course GPA = sum(grade points × credit hours) ÷ completed credits. Only final results count; provisional results remain excluded until all assessments are approved/locked.</p>';}

  $('saveCourseCredits').addEventListener('click',async()=>{const id=$('learningCourse').value,v=Number($('courseCreditHours').value);if(!id||!Number.isFinite(v)||v<0.5||v>6){$('creditHoursStatus').textContent='Credit hours 0.5 se 6 ke darmiyan dein.';return;}const {error}=await client.from('class_subjects').update({credit_hours:v}).eq('id',id);$('creditHoursStatus').textContent=error?'Save failed: '+error.message:'Credit hours saved.';});
 $('gradingScaleForm').addEventListener('submit',async e=>{e.preventDefault();const p={name:$('gradeScaleName').value.trim(),min_percentage:Number($('gradeMin').value),max_percentage:Number($('gradeMax').value),grade_letter:$('gradeLetter').value.trim(),grade_point:Number($('gradePoint').value),created_by:accessContext.person_id};const {error}=await client.from('grading_scales').insert(p);$('learningStatus').textContent=error?'Grade band save failed: '+error.message:'Grade band saved.';if(!error){e.currentTarget.reset();await loadGradingScales();await loadConsolidatedResult();}});
 $('studentSubmissionForm').addEventListener('submit',async e=>{e.preventDefault();const assignmentId=$('submissionAssignment').value,file=$('submissionFile').files[0],textValue=$('submissionText').value.trim();if(!assignmentId||(!file&&!textValue)){$('submissionStatus').textContent='Assignment select karein aur file ya written response dein.';return;}if(file&&file.size>20*1024*1024){$('submissionStatus').textContent='File 20 MB se chhoti honi chahiye.';return;}const {data:mine,error:ce}=await client.from('course_enrollments').select('enrollment_id,enrollments!inner(student_person_id)').eq('class_subject_id',$('learningCourse').value).eq('status','active').eq('enrollments.student_person_id',accessContext.person_id).limit(1);if(ce||!mine?.length){$('submissionStatus').textContent='Active course enrollment nahi mila.';return;}const enrollmentId=mine[0].enrollment_id;let path=null;if(file){path=assignmentId+'/'+enrollmentId+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const {error:up}=await client.storage.from('assignment-submissions').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});if(up){$('submissionStatus').textContent='Private upload failed: '+up.message;return;}}const payload={assignment_id:assignmentId,enrollment_id:enrollmentId,submitted_by:accessContext.person_id,file_path:path,text_response:textValue||null};const {error}=await client.from('assignment_submissions').upsert(payload,{onConflict:'assignment_id,enrollment_id'});$('submissionStatus').textContent=error?'Submission save failed: '+error.message:'Assignment submitted securely.';if(!error){$('submissionFile').value='';$('submissionText').value='';await loadSubmissions();}});
 $('submitMarksForApproval').addEventListener('click',async()=>{if(!learningState.markIds?.length)return;$('approvalStatus').textContent='Submitting marks…';const {data,error}=await client.rpc('set_course_marks_state',{p_mark_ids:learningState.markIds,p_state:'submitted'});$('approvalStatus').textContent=error?error.message:'Submitted marks: '+data;await loadMarksApproval();});
 $('approveCourseMarks').addEventListener('click',async()=>{if(!learningState.markIds?.length)return;const {data,error}=await client.rpc('set_course_marks_state',{p_mark_ids:learningState.markIds,p_state:'approved'});$('approvalStatus').textContent=error?error.message:'Approved marks: '+data;await loadMarksApproval();await loadConsolidatedResult();});
 $('lockCourseMarks').addEventListener('click',async()=>{if(!learningState.markIds?.length)return;const {data,error}=await client.rpc('set_course_marks_state',{p_mark_ids:learningState.markIds,p_state:'locked'});$('approvalStatus').textContent=error?error.message:'Locked marks: '+data;await loadMarksApproval();await loadConsolidatedResult();});
 $('unlockCourseMarks').addEventListener('click',async()=>{if(!learningState.markIds?.length)return;const reason=$('unlockReason').value.trim();if(reason.length<10){$('approvalStatus').textContent='Unlock reason must be at least 10 characters.';return;}const {data,error}=await client.rpc('unlock_course_marks',{p_mark_ids:learningState.markIds,p_reason:reason});$('approvalStatus').textContent=error?error.message:'Unlocked marks: '+data;$('unlockReason').value='';await loadMarksApproval();await loadConsolidatedResult();});
 async function loadMarksAudit(){const ids=learningState.markIds||[];if(!ids.length){$('marksAuditLog').textContent='No mark audit history.';return;}const {data,error}=await client.from('course_marks_audit').select('action,old_marks,new_marks,old_status,new_status,reason,performed_at').in('mark_id',ids).order('performed_at',{ascending:false}).limit(100);$('marksAuditLog').innerHTML=error?'Audit history unavailable: '+esc(error.message):(data||[]).map(a=>'<div class="border-bottom py-2 small"><strong>'+esc(a.action)+'</strong> · '+new Date(a.performed_at).toLocaleString()+(a.reason?' · '+esc(a.reason):'')+'</div>').join('')||'No audit entries yet.';}

 $('learningCourse').addEventListener('change',async()=>{$('courseCreditHours').value=learningState.offerings.find(v=>v.id===$('learningCourse').value)?.credit_hours??'';await loadLearningData();});
 $('syllabusForm').addEventListener('submit',async e=>{e.preventDefault();if(!$('learningCourse').value)return;$('learningStatus').textContent='Saving syllabus…';await saveLearningRecord('course_syllabi',{class_subject_id:$('learningCourse').value,title:$('syllabusTitle').value.trim(),description:$('syllabusDescription').value.trim()||null,content:$('syllabusContent').value.trim()||null,sequence_no:Number($('syllabusSequence').value),status:$('syllabusStatus').value,created_by:accessContext.person_id});e.currentTarget.reset();});
 $('assignmentForm').addEventListener('submit',async e=>{e.preventDefault();if(!$('learningCourse').value)return;const due=$('assignmentDue').value;await saveLearningRecord('course_assignments',{class_subject_id:$('learningCourse').value,title:$('assignmentTitle').value.trim(),instructions:$('assignmentInstructions').value.trim()||null,due_at:due?new Date(due).toISOString():null,max_points:Number($('assignmentMax').value),status:$('assignmentStatus').value,created_by:accessContext.person_id});e.currentTarget.reset();});
 $('examForm').addEventListener('submit',async e=>{e.preventDefault();if(!$('learningCourse').value)return;const starts=$('examStart').value;await saveLearningRecord('course_exams',{class_subject_id:$('learningCourse').value,title:$('examTitle').value.trim(),exam_type:$('examType').value,instructions:$('examInstructions').value.trim()||null,starts_at:starts?new Date(starts).toISOString():null,duration_minutes:$('examDuration').value?Number($('examDuration').value):null,max_marks:Number($('examMax').value),status:$('examStatus').value,created_by:accessContext.person_id});e.currentTarget.reset();});
 $('saveMark').addEventListener('click',async()=>{const chosen=$('markAssessment').value,student=$('markStudent').value;if(!chosen||!student){$('marksStatus').textContent='Select assessment and student.';return;}const [kind,id]=chosen.split(':'),field=kind==='a'?'assignment_id':'exam_id',item=(kind==='a'?learningState.assignments:learningState.exams).find(v=>v.id===id),max=Number(kind==='a'?item?.max_points:item?.max_marks),value=Number($('markValue').value);if(!Number.isFinite(value)||value<0||value>max){$('marksStatus').textContent='Marks must be between 0 and '+max+'.';return;}const {data:existing,error:lookup}=await client.from('course_assessment_marks').select('id').eq('enrollment_id',student).eq(field,id).maybeSingle();if(lookup){$('marksStatus').textContent=lookup.message;return;}const payload={enrollment_id:student,[field]:id,marks_obtained:value,feedback:$('markFeedback').value.trim()||null,graded_by:accessContext.person_id};const result=existing?await client.from('course_assessment_marks').update(payload).eq('id',existing.id):await client.from('course_assessment_marks').insert(payload);$('marksStatus').textContent=result.error?'Could not save marks: '+result.error.message:'Marks saved.';if(!result.error){$('markValue').value='';$('markFeedback').value='';await loadResultCard();}});
 async function loadTutorDashboard(){
  const personId=accessContext?.person_id;if(!personId)return;
  const box=$('tutorCourses');box.textContent='Loading assigned courses…';
  const {data,error}=await client.from('class_subjects').select('id,session_id,section_id,weekly_periods,academic_sessions(name),classes(name),sections(name),subjects(code,name)').eq('teacher_person_id',personId).eq('is_active',true).order('created_at',{ascending:false});
  if(error){box.textContent='Assigned courses unavailable: '+error.message;return;}
  tutorAssignments=data||[];
  $('tutorCourseSelect').innerHTML='<option value="">Select your course</option>'+tutorAssignments.map(x=>'<option value="'+x.id+'">'+esc(x.subjects?.code)+' · '+esc(x.subjects?.name)+' — '+esc(x.sections?.name)+' / '+esc(x.academic_sessions?.name)+'</option>').join('');
  box.innerHTML=tutorAssignments.length?'<table class="table table-hover"><thead><tr><th>Course</th><th>Programme</th><th>Section</th><th>Session</th><th>Weekly periods</th></tr></thead><tbody>'+tutorAssignments.map(x=>'<tr><td>'+esc(x.subjects?.code)+' · '+esc(x.subjects?.name)+'</td><td>'+esc(x.classes?.name)+'</td><td>'+esc(x.sections?.name)+'</td><td>'+esc(x.academic_sessions?.name)+'</td><td>'+x.weekly_periods+'</td></tr>').join('')+'</tbody></table>':'No active course assignments yet.';
 }
 async function loadTutorRoster(){
  const id=$('tutorCourseSelect').value,course=tutorAssignments.find(x=>x.id===id);
  $('tutorRoster').textContent='Loading enrolled students…';$('saveTutorAttendance').disabled=true;
  if(!course){$('tutorRoster').textContent='Select an assigned course.';return;}
  const {data:courseRows,error}=await client.from('course_enrollments').select('enrollments!inner(student_person_id,roll_no,status,people!enrollments_student_person_id_fkey(full_name))').eq('class_subject_id',id).eq('status','active').eq('enrollments.status','active').order('created_at',{ascending:true});
  if(error){$('tutorRoster').textContent='Course roster unavailable: '+error.message;return;}const enrollments=(courseRows||[]).map(x=>x.enrollments);
  const {data:records,error:attendanceError}=await client.from('attendance_class_records').select('id,student_person_id,status,remarks').eq('class_subject_id',id).eq('session_date',$('tutorAttendanceDate').value);
  if(attendanceError){$('tutorRoster').textContent='Attendance unavailable: '+attendanceError.message;return;}
  const existing=new Map((records||[]).map(x=>[x.student_person_id,x]));
  $('tutorRoster').innerHTML=enrollments?.length?'<div class="table-responsive"><table class="table align-middle"><thead><tr><th>Roll no.</th><th>Student</th><th>Attendance</th><th>Remarks</th></tr></thead><tbody>'+enrollments.map(x=>{const a=existing.get(x.student_person_id);return '<tr data-student="'+x.student_person_id+'" data-record="'+(a?.id||'')+'"><td>'+esc(x.roll_no||'—')+'</td><td>'+esc(x.people?.full_name||'Student')+'</td><td><select class="form-select attendance-status"><option value="present" '+(a?.status==='present'?'selected':'')+'>Present</option><option value="absent" '+(a?.status==='absent'?'selected':'')+'>Absent</option><option value="late" '+(a?.status==='late'?'selected':'')+'>Late</option><option value="excused" '+(a?.status==='excused'?'selected':'')+'>Excused</option></select></td><td><input class="form-control attendance-remarks" value="'+esc(a?.remarks||'')+'" maxlength="300" placeholder="Optional"></td></tr>';}).join('')+'</tbody></table></div>':'No active students enrolled in this section yet.';
  $('saveTutorAttendance').disabled=!enrollments?.length;
 }
 $('tutorCourseSelect').addEventListener('change',loadTutorRoster);
 $('tutorAttendanceDate').addEventListener('change',loadTutorRoster);
 $('refreshTutorCourses').addEventListener('click',loadTutorDashboard);
 $('saveTutorAttendance').addEventListener('click',async()=>{
  const courseId=$('tutorCourseSelect').value,date=$('tutorAttendanceDate').value,rows=[...$('tutorRoster').querySelectorAll('tr[data-student]')];if(!courseId||!date||!rows.length)return;
  const b=$('saveTutorAttendance');b.disabled=true;$('tutorAttendanceStatus').textContent='Saving register…';
  if(date>new Date().toISOString().slice(0,10)||date<new Date(Date.now()-7*86400000).toISOString().slice(0,10)){$('tutorAttendanceStatus').textContent='Mark attendance for today or the previous 7 days.';b.disabled=false;return;}try{for(const row of rows){const payload={class_subject_id:courseId,session_date:date,student_person_id:row.dataset.student,status:row.querySelector('.attendance-status').value,remarks:row.querySelector('.attendance-remarks').value.trim()||null,marked_by:accessContext.person_id};const result=await client.from('attendance_class_records').upsert(payload,{onConflict:'class_subject_id,session_date,student_person_id'});if(result.error)throw result.error;}$('tutorAttendanceStatus').textContent='Attendance saved for '+rows.length+' enrolled students.';await loadTutorRoster();}catch(err){$('tutorAttendanceStatus').textContent='Save failed: '+err.message;}b.disabled=false;
 });


 function notificationEscape(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
 async function loadNotifications(personId){
  const list=$('notificationsList'),badge=$('notificationUnreadBadge');
  if(!personId){if(list)list.innerHTML='<div class="empty">Your account is not linked to a person record.</div>';return;}
  if(list)list.innerHTML='<div class="empty">Loading notifications…</div>';
  const {data,error}=await client.from('notifications').select('id,title,message,category,severity,action_page,read_at,created_at,expires_at').eq('recipient_person_id',personId).order('created_at',{ascending:false}).limit(50);
  if(error){if(list)list.innerHTML='<div class="empty">Notifications could not be loaded: '+notificationEscape(error.message)+'</div>';return;}
  const rows=(data||[]).filter(n=>!n.expires_at||new Date(n.expires_at)>new Date());
  const unread=rows.filter(n=>!n.read_at).length;
  if(badge){badge.textContent=String(unread);badge.classList.toggle('hidden',unread===0);}
  if(!list)return;
  if(!rows.length){list.innerHTML='<div class="empty">You are all caught up. No notifications yet.</div>';return;}
  list.innerHTML=rows.map(n=>'<article class="notification-item '+(n.read_at?'is-read':'is-unread')+'"><div class="notification-content"><div class="notification-meta"><span class="notification-category">'+notificationEscape(n.category)+'</span><span class="notification-priority priority-'+notificationEscape(n.severity)+'">'+notificationEscape(n.severity)+'</span><time>'+notificationEscape(dashboardDate(n.created_at))+'</time></div><h3>'+notificationEscape(n.title)+'</h3><p>'+notificationEscape(n.message)+'</p></div><div class="notification-actions">'+(!n.read_at?'<button class="btn btn-sm btn-outline-primary" data-notification-read="'+n.id+'" type="button">Mark read</button>':'<span class="muted">Read</span>')+(n.action_page?'<button class="btn btn-sm btn-primary" data-notification-open="'+notificationEscape(n.action_page)+'" type="button">Open</button>':'')+'</div></article>').join('');
  list.querySelectorAll('[data-notification-read]').forEach(btn=>btn.addEventListener('click',async()=>{btn.disabled=true;const {error:updateError}=await client.from('notifications').update({read_at:new Date().toISOString()}).eq('id',btn.dataset.notificationRead).eq('recipient_person_id',personId).is('read_at',null);if(updateError){btn.disabled=false;alert('Could not mark notification read: '+updateError.message);return;}await loadNotifications(personId);}));
  list.querySelectorAll('[data-notification-open]').forEach(btn=>btn.addEventListener('click',async()=>{const nav=document.querySelector('[data-page="'+btn.dataset.notificationOpen+'"]');if(nav&&!nav.classList.contains('hidden'))nav.click();}));
 }
 $('refreshNotifications')?.addEventListener('click',()=>loadNotifications(accessContext?.person_id));
 $('markAllNotificationsRead')?.addEventListener('click',async()=>{const personId=accessContext?.person_id;if(!personId)return;const {error}=await client.from('notifications').update({read_at:new Date().toISOString()}).eq('recipient_person_id',personId).is('read_at',null);if(error){$('notificationsList').innerHTML='<div class="empty">Could not update notifications: '+notificationEscape(error.message)+'</div>';return;}await loadNotifications(personId);});
 $('notificationSendForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!(accessContext?.is_super_admin===true||['admin','principal'].some(r=>(accessContext?.roles||[]).includes(r))))return;const btn=$('sendNotificationBtn'),status=$('notificationSendStatus');btn.disabled=true;status.textContent='Sending…';const {data,error}=await client.rpc('send_role_notification',{p_role:$('notificationTargetRole').value,p_title:$('notificationTitle').value.trim(),p_message:$('notificationMessage').value.trim(),p_category:$('notificationCategory').value,p_severity:$('notificationSeverity').value,p_action_page:$('notificationActionPage').value||null});btn.disabled=false;if(error){status.textContent='Could not send: '+error.message;return;}status.textContent='Sent to '+data+' active recipient(s).';$('notificationSendForm').reset();});

 
 let coachingBatchRows=[];
 let coachingBatchEditingId=null;
 let coachingBatchOptionsLoaded=false;
 const hasCoachingBatchWriteRole=()=>accessContext?.is_super_admin===true||['admin','principal','coordinator'].some(r=>(accessContext?.roles||[]).includes(r));
 const canManageCoachingBatches=()=>window.AIOU_CMS_BATCH_WRITES_ENABLED===true&&hasCoachingBatchWriteRole();
 async function loadBatchManagerSections(selectedId=''){
  const programmeId=$('batchManageProgramme').value;
  $('batchManageSection').innerHTML='<option value="">Loading study groups…</option>';
  if(!programmeId){$('batchManageSection').innerHTML='<option value="">Select programme first</option>';return;}
  const {data,error}=await client.from('sections').select('id,name').eq('class_id',programmeId).eq('is_active',true).order('name');
  if(error){$('batchManageSection').innerHTML='<option value="">Study groups unavailable</option>';$('batchManageMessage').textContent=error.message;return;}
  $('batchManageSection').innerHTML='<option value="">Select study group</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  if(selectedId)$('batchManageSection').value=selectedId;
 }
 async function loadCoachingBatchOptions(){
  if(coachingBatchOptionsLoaded)return true;
  const [sessions,programmes]=await Promise.all([
   client.from('academic_sessions').select('id,name').order('starts_on',{ascending:false}),
   client.from('classes').select('id,name').eq('is_active',true).order('sort_order')
  ]);
  if(sessions.error||programmes.error){$('batchManageMessage').textContent='Batch setup options unavailable: '+(sessions.error?.message||programmes.error?.message);return false;}
  $('batchManageSession').innerHTML='<option value="">Select session</option>'+(sessions.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  $('batchManageProgramme').innerHTML='<option value="">Select programme</option>'+(programmes.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  $('batchManageFilterSession').innerHTML='<option value="">All sessions</option>'+(sessions.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  $('batchManageProgramme').onchange=()=>loadBatchManagerSections();
  coachingBatchOptionsLoaded=true;
  return true;
 }
 async function loadCoachingBatches(){
  const list=$('batchManageList');
  list.innerHTML='<div class="empty">Loading coaching batches…</div>';
  const roleCanWrite=hasCoachingBatchWriteRole();
  const canWrite=canManageCoachingBatches();
  $('batchManageEditor').classList.toggle('hidden',!canWrite);
  $('batchManageSafetyNote').classList.toggle('hidden',!roleCanWrite||canWrite);
  const optionsOk=canWrite?await loadCoachingBatchOptions():true;
  const {data,error}=await client.from('academic_batches').select('id,name,session_id,class_id,section_id,starts_on,ends_on,status,capacity,sections(name),classes(name),academic_sessions(name)').order('starts_on',{ascending:false}).limit(500);
  if(error){list.innerHTML='<div class="empty">Batch directory unavailable: '+esc(error.message)+'</div>';return;}
  coachingBatchRows=data||[];
  if(canWrite&&!optionsOk)return;
  const sessionFilter=$('batchManageFilterSession').value,statusFilter=$('batchManageFilterStatus').value;
  const rows=coachingBatchRows.filter(x=>(!sessionFilter||x.session_id===sessionFilter)&&(!statusFilter||x.status===statusFilter));
  if(!rows.length){list.innerHTML='<div class="empty">'+(coachingBatchRows.length?'No batches match these filters.':'No coaching batches have been created yet.')+'</div>';return;}
  list.innerHTML='<table class="table table-sm align-middle"><thead><tr><th>Batch</th><th>Session</th><th>Programme / study group</th><th>Schedule</th><th>Capacity</th><th>Status</th>'+(canWrite?'<th>Action</th>':'')+'</tr></thead><tbody>'+rows.map(x=>'<tr><td><strong>'+esc(x.name)+'</strong></td><td>'+esc(x.academic_sessions?.name||'—')+'</td><td>'+esc(x.classes?.name||'—')+' / '+esc(x.sections?.name||'—')+'</td><td>'+esc(x.starts_on)+' – '+esc(x.ends_on)+'</td><td>'+esc(x.capacity??'—')+'</td><td><span class="batch-status '+esc(x.status)+'">'+esc(x.status)+'</span></td>'+(canWrite?'<td><button class="btn btn-sm btn-outline-success" type="button" data-batch-edit="'+x.id+'">Edit</button></td>':'')+'</tr>').join('')+'</tbody></table>';
  list.querySelectorAll('[data-batch-edit]').forEach(button=>button.addEventListener('click',()=>editCoachingBatch(button.dataset.batchEdit)));
 }
 async function editCoachingBatch(id){
  if(!canManageCoachingBatches())return;
  const row=coachingBatchRows.find(x=>x.id===id);if(!row)return;
  coachingBatchEditingId=id;
  $('batchManageHeading').textContent='Update coaching batch';
  $('batchManageSession').value=row.session_id;
  $('batchManageProgramme').value=row.class_id;
  await loadBatchManagerSections(row.section_id);
  $('batchManageName').value=row.name;
  $('batchManageStart').value=row.starts_on;
  $('batchManageEnd').value=row.ends_on;
  $('batchManageCapacity').value=row.capacity??'';
  $('batchManageStatus').value=row.status;
  $('batchManageSubmit').textContent='Save changes';
  $('batchManageCancel').classList.remove('hidden');
  $('batchManageMessage').textContent='Editing '+row.name+'. Existing enrolments are not changed by this update.';
  $('batchManageEditor').scrollIntoView({behavior:'smooth',block:'start'});
 }
 function resetCoachingBatchForm(){
  coachingBatchEditingId=null;
  $('batchManageForm').reset();
  $('batchManageHeading').textContent='Create a coaching batch';
  $('batchManageSubmit').textContent='Create batch';
  $('batchManageCancel').classList.add('hidden');
  $('batchManageMessage').textContent='';
  $('batchManageSection').innerHTML='<option value="">Select programme first</option>';
 }
 $('batchManageForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!canManageCoachingBatches()){$('batchManageMessage').textContent='Admin, principal or coordinator access required.';return;}
  const start=$('batchManageStart').value,end=$('batchManageEnd').value;
  if(start>end){$('batchManageMessage').textContent='End date start date se pehle nahi ho sakti.';return;}
  const submit=$('batchManageSubmit');
  const message=$('batchManageMessage');
  const sessionId=$('batchManageSession').value,programmeId=$('batchManageProgramme').value,sectionId=$('batchManageSection').value;
  const name=$('batchManageName').value.trim(),capacityRaw=$('batchManageCapacity').value;
  const capacity=capacityRaw===''?null:Number(capacityRaw);
  if(!sessionId||!programmeId||!sectionId||name.length<2){message.textContent='Session, programme, study group aur valid batch name required hain.';return;}
  if(capacity!==null&&(!Number.isSafeInteger(capacity)||capacity<1||capacity>999)){message.textContent='Capacity 1 se 999 ke darmiyan whole number honi chahiye.';$('batchManageCapacity').focus();return;}
  const payload={session_id:sessionId,class_id:programmeId,section_id:sectionId,name,starts_on:start,ends_on:end,capacity,status:$('batchManageStatus').value};
  submit.disabled=true;
  try{
   if(coachingBatchEditingId){
    const {error}=await client.from('academic_batches').update(payload).eq('id',coachingBatchEditingId);
    if(error)throw error;
   }else{
    if(!accessContext?.person_id)throw new Error('Staff identity verify nahi ho saki.');
    const {error}=await client.from('academic_batches').insert({...payload,created_by:accessContext.person_id});
    if(error)throw error;
   }
   message.textContent=coachingBatchEditingId?'Batch updated successfully.':'Coaching batch created successfully.';
   resetCoachingBatchForm();
   await loadCoachingBatches();
  }catch(error){
   message.textContent='Save failed: '+(error?.message||'Unknown error. Please retry.');
  }finally{
   submit.disabled=false;
  }
 });
 $('batchManageCancel').addEventListener('click',resetCoachingBatchForm);
 $('batchManageRefresh').addEventListener('click',loadCoachingBatches);
 $('batchManageFilterSession').addEventListener('change',()=>loadCoachingBatches());
 $('batchManageFilterStatus').addEventListener('change',()=>loadCoachingBatches());
 $('batchManageList').addEventListener('click',event=>{if(event.target.closest('[data-batch-edit]'))return;});
 $('batchManageEditor').classList.add('hidden');

 async function showApp(session){
  $('loginView').classList.add('hidden');$('appView').classList.remove('hidden');
  $('userEmail').firstChild.textContent=(session.user.email||'Authorized staff')+' ';
  $('adminNav').classList.add('hidden');
  $('userRole').textContent='VERIFYING ACCESS…';
  accessContext=null;
  let {data,error}=await client.rpc('get_my_access_context');
  if(Array.isArray(data))data=data[0]||null;
  if(typeof data==='string'){try{data=JSON.parse(data)}catch(_){data=null}}
  accessContext=data;
  const {data:studentPortalContext}=await client.rpc('get_my_student_portal_context');
  if(studentPortalContext?.person_id){
   $('userRole').textContent='STUDENT';
   document.querySelectorAll('[data-page]').forEach(btn=>{const selected=btn.dataset.page==='studentPortal';btn.classList.toggle('hidden',!selected&&btn.dataset.page!=='notifications');btn.classList.toggle('active',selected);if(selected)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
   $('studentPortalNav').classList.remove('hidden');
   ['overview','people','students','staff','academics','batches','attendance','tutor','finance','import','superAdmin'].forEach(p=>$(p+'Page').classList.add('hidden'));
   $('pageTitle').textContent='My Student Portal';await loadStudentPortal(studentPortalContext);await loadNotifications(studentPortalContext.person_id);return;
  }
  const isAdmin=data?.is_super_admin===true;
  if(error){
    $('userRole').textContent='ACCESS CHECK FAILED';
    showAccessNotice('Your login succeeded, but the secure role check failed: '+error.message+'. The Super Admin menu stays locked until the database confirms your role. Use Retry access check below.');
  }else if(!data||!data.user_id){
    $('userRole').textContent='ROLE NOT LINKED';
    showAccessNotice('Your authenticated account has no active profile/person link in the access response. Ask an existing Super Admin to verify profiles and people linkage.');
  }else{
    $('userRole').textContent=isAdmin?'SUPER ADMIN':(Array.isArray(data.roles)?data.roles:[]).join(' · ').toUpperCase()||'STAFF';
    hideAccessNotice();
  }
  $('studentPortalNav').classList.add('hidden');
  $('adminNav').classList.toggle('hidden',!isAdmin);
  $('staffNav').classList.toggle('hidden',!isAdmin);
  const roles=Array.isArray(data?.roles)?data.roles:[];
  const canManageStudents=isAdmin||roles.includes('receptionist');
  const canViewCoachingBatches=isAdmin||['admin','principal','coordinator','receptionist'].some(r=>roles.includes(r));
  $('batchesNav').classList.toggle('hidden',!canViewCoachingBatches);
  const canTutor=roles.includes('teacher')||roles.includes('coordinator')||roles.includes('principal')||isAdmin;
  $('tutorNav').classList.toggle('hidden',!canTutor);
  if(canTutor){$('tutorAttendanceDate').value=new Date().toISOString().slice(0,10);await loadTutorDashboard();}
  $('studentNav').classList.toggle('hidden',!canManageStudents);
  if(canManageStudents){await loadStudentOptions();await loadStudents();await loadCourseEnrollmentOptions();}
  if(isAdmin)await loadSuperAdmin();
  if(!isAdmin&&document.querySelector('[data-page="superAdmin"].active'))document.querySelector('[data-page="overview"]').click();
  const roleList=Array.isArray(data?.roles)?data.roles:[];
  const isAdminDashboard=isAdmin||roleList.includes('admin')||roleList.includes('principal');
  const isReceptionist=roleList.includes('receptionist');
  const isTeacher=roleList.includes('teacher')||roleList.includes('coordinator');
  $('notificationsNav').classList.remove('hidden');$('notificationComposer').classList.toggle('hidden',!isAdminDashboard);
  await loadNotifications(data?.person_id);
  if(isAdminDashboard||isReceptionist||isTeacher){
    $('overviewAdminMetrics').classList.toggle('hidden',!isAdminDashboard);
    $('recentPeoplePanel').classList.toggle('hidden',!isAdminDashboard);
    await loadRoleDashboard({isAdmin:isAdminDashboard,isReceptionist,isTeacher});
    if(isAdminDashboard)await loadOverview();
  }else{
    $('roleDashboard').classList.add('hidden');
    $('overviewAdminMetrics').classList.remove('hidden');
    $('recentPeoplePanel').classList.remove('hidden');
    await loadOverview();
  }
 }
 function dashboardDate(v){return v?new Date(v).toLocaleString():'—';}
 function dashboardSections(alerts,activity,actions){
  const alertHtml=alerts.length?alerts.map(a=>'<div class="d-flex justify-content-between align-items-start gap-3 py-2 border-bottom"><div><strong>'+esc(a.title)+'</strong><div class="muted small">'+esc(a.detail)+'</div></div>'+(a.page?'<button class="btn btn-sm btn-outline-primary flex-shrink-0" data-dashboard-page="'+a.page+'">'+esc(a.action||'Open')+'</button>':'')+'</div>').join(''):'<div class="empty">No pending alerts right now.</div>';
  const activityHtml=activity.length?activity.map(a=>'<div class="py-2 border-bottom"><strong>'+esc(a.title)+'</strong><div class="muted small">'+esc(a.detail)+' · '+esc(dashboardDate(a.date))+'</div></div>').join(''):'<div class="empty">No recent activity is available.</div>';
  const actionHtml=actions.map(a=>'<button class="btn btn-outline-primary btn-sm" data-dashboard-page="'+a.page+'">'+esc(a.label)+' →</button>').join('');
  return '<div class="row g-3 mt-1"><div class="col-lg-7"><div class="border rounded-3 p-3 h-100"><h3 class="h6 fw-bold">Pending tasks & alerts</h3>'+alertHtml+'</div></div><div class="col-lg-5"><div class="border rounded-3 p-3 h-100"><h3 class="h6 fw-bold">Recent activity</h3>'+activityHtml+'</div></div></div><div class="d-flex flex-wrap gap-2 mt-3">'+actionHtml+'</div>';
 }
 function wireDashboardActions(box){box.querySelectorAll('[data-dashboard-page]').forEach(btn=>btn.addEventListener('click',()=>{const nav=document.querySelector('[data-page="'+btn.dataset.dashboardPage+'"]');if(nav&&!nav.classList.contains('hidden'))nav.click();}));}
 async function loadRoleDashboard({isAdmin,isReceptionist,isTeacher}){
  const box=$('roleDashboard');box.classList.remove('hidden');
  const personId=accessContext?.person_id,today=new Date().toISOString().slice(0,10),now=new Date().toISOString();
  const roles=[];if(isAdmin)roles.push('Admin');if(isReceptionist)roles.push('Receptionist');if(isTeacher)roles.push('Teacher / Coordinator');
  const metricRows=[],alerts=[],activity=[],actions=[];
  const safeCount=async(q)=>{const r=await q;return r.error?null:r.count;};
  if(isAdmin){
   const [pendingMarks,ungraded,overdue,log]=await Promise.all([
    client.from('course_assessment_marks').select('id',{count:'exact',head:true}).eq('approval_status','submitted'),
    client.from('assignment_submissions').select('id',{count:'exact',head:true}).in('status',['submitted','late']),
    client.from('student_invoices').select('id',{count:'exact',head:true}).in('status',['issued','partially_paid']).lt('due_date',today),
    client.from('audit_log').select('action,entity_type,reason,created_at').order('created_at',{ascending:false}).limit(8)
   ]);
   metricRows.push(['Marks awaiting approval',pendingMarks.error?null:pendingMarks.count],['Submissions awaiting review',ungraded.error?null:ungraded.count],['Overdue invoices',overdue.error?null:overdue.count]);
   if(!pendingMarks.error&&pendingMarks.count)alerts.push({title:pendingMarks.count+' mark records awaiting approval',detail:'Review submitted assessment marks before publishing results.',page:'learning',action:'Review marks'});
   if(!ungraded.error&&ungraded.count)alerts.push({title:ungraded.count+' assignment submissions need review',detail:'Teachers have submissions awaiting grading or feedback.',page:'learning',action:'Open assessments'});
   if(!overdue.error&&overdue.count)alerts.push({title:overdue.count+' overdue invoices',detail:'Follow up on issued invoices past their due date.',page:'finance',action:'Open finance'});
   if(log.error)activity.push({title:'Audit activity unavailable',detail:log.error.message});
   else (log.data||[]).forEach(v=>activity.push({title:(v.action||'Record updated')+' · '+(v.entity_type||'record'),detail:v.reason||'Administrative activity',date:v.created_at}));
   actions.push({page:'superAdmin',label:'Admin console'},{page:'finance',label:'Finance & invoices'},{page:'learning',label:'Assessment approvals'});
  }
  if(isReceptionist){
   const [students,enrolments,sessions,overdue,latest]=await Promise.all([
    safeCount(client.from('student_profiles').select('*',{count:'exact',head:true})),
    safeCount(client.from('enrollments').select('*',{count:'exact',head:true}).eq('status','active')),
    safeCount(client.from('academic_sessions').select('*',{count:'exact',head:true}).eq('status','active')),
    client.from('student_invoices').select('id,invoice_no,due_date,total_amount,status').in('status',['issued','partially_paid']).lt('due_date',today).order('due_date').limit(5),
    client.from('student_profiles').select('admission_no,status,created_at,people!inner(full_name)').order('created_at',{ascending:false}).limit(6)
   ]);
   metricRows.push(['Student profiles',students],['Active enrolments',enrolments],['Active sessions',sessions]);
   if(!overdue.error&&overdue.data?.length)alerts.push({title:overdue.data.length+' overdue invoices in the latest list',detail:'Review outstanding student balances and contact guardians.',page:'finance',action:'Review invoices'});
   if(!sessions)alerts.push({title:'No active academic session found',detail:'Confirm the current session before processing admissions.',page:'academics',action:'Academic setup'});
   if(latest.error)activity.push({title:'Admission activity unavailable',detail:latest.error.message});
   else (latest.data||[]).forEach(v=>activity.push({title:'Student record: '+(v.people?.full_name||'Student'),detail:'Admission '+(v.admission_no||'—')+' · '+v.status,date:v.created_at}));
   actions.push({page:'students',label:'Manage admissions'},{page:'people',label:'People directory'},{page:'finance',label:'Invoices & payments'});
  }
  if(isTeacher){
   const assigned=await client.from('class_subjects').select('id,subjects(name,code)').eq('teacher_person_id',personId).eq('is_active',true).limit(200);
   const courseIds=(assigned.data||[]).map(v=>v.id);
   const [submissions,marks,exams,attendance]=await Promise.all([
    courseIds.length?client.from('assignment_submissions').select('id,status,submitted_at,course_assignments!inner(title,class_subject_id)').in('course_assignments.class_subject_id',courseIds).in('status',['submitted','late']).order('submitted_at',{ascending:false}).limit(8):Promise.resolve({data:[],error:null}),
    client.from('course_assessment_marks').select('id',{count:'exact',head:true}).eq('graded_by',personId).eq('approval_status','draft'),
    courseIds.length?client.from('course_exams').select('id,title,starts_at,class_subject_id').in('class_subject_id',courseIds).eq('status','scheduled').gte('starts_at',now).order('starts_at').limit(5):Promise.resolve({data:[],error:null}),
    courseIds.length?client.from('attendance_class_records').select('id',{count:'exact',head:true}).in('class_subject_id',courseIds).eq('session_date',today):Promise.resolve({count:0,error:null})
   ]);
   metricRows.push(['My active courses',assigned.error?null:courseIds.length],['Submissions to review',submissions.error?null:submissions.data?.length||0],['My draft marks',marks.error?null:marks.count]);
   if(submissions.data?.length)alerts.push({title:submissions.data.length+' recent submissions need grading',detail:'Review student work and return feedback.',page:'learning',action:'Grade submissions'});
   if(marks.count)alerts.push({title:marks.count+' draft mark records',detail:'Complete marks and submit them for approval.',page:'learning',action:'Complete marks'});
   if(!attendance.error&&!attendance.count)alerts.push({title:'No attendance entries recorded today',detail:'Check your course register and mark attendance if a class was held.',page:'tutor',action:'Take attendance'});
   (exams.data||[]).forEach(v=>alerts.push({title:'Upcoming exam: '+v.title,detail:'Scheduled '+dashboardDate(v.starts_at),page:'learning',action:'View exam'}));
   (submissions.data||[]).forEach(v=>activity.push({title:'Submission received: '+(v.course_assignments?.title||'Assignment'),detail:'Status: '+v.status,date:v.submitted_at}));
   actions.push({page:'tutor',label:'Teaching workspace'},{page:'learning',label:'Assignments & marks'},{page:'academics',label:'Course timetable'});
  }
  box.innerHTML='<div class="section-head"><div><span class="eyebrow">PERSONAL WORKSPACE</span><h2 style="margin:7px 0">'+esc(roles.join(' + '))+' Command Center</h2><p class="muted">Your tasks, activity and next actions based on your permissions.</p></div><span class="live-pill"><i></i> ROLE-BASED VIEW</span></div><div class="cards">'+metricRows.map(([label,value])=>metric(label,value)).join('')+'</div>'+dashboardSections(alerts,activity,actions);
  wireDashboardActions(box);
 }
 async function loadStudentCommandCenter(ctx){
  const box=$('portalCommandCenter'),personId=ctx?.person_id;
  if(!personId){box.innerHTML='<div class="empty">Student account context unavailable.</div>';return;}
  const now=new Date().toISOString();
  const {data:enrols,error:enrolError}=await client.from('enrollments').select('id').eq('student_person_id',personId).eq('status','active').limit(100);
  if(enrolError){box.innerHTML='<div class="empty">Your task list is unavailable: '+esc(enrolError.message)+'</div>';return;}
  const enrolIds=(enrols||[]).map(v=>v.id);
  const {data:courseRows,error:courseError}=enrolIds.length?await client.from('course_enrollments').select('class_subject_id').in('enrollment_id',enrolIds).eq('status','active'):({data:[],error:null});
  if(courseError){box.innerHTML='<div class="empty">Your course tasks are unavailable: '+esc(courseError.message)+'</div>';return;}
  const courseIds=[...new Set((courseRows||[]).map(v=>v.class_subject_id))];
  const [assignments,exams,submissions,marks]=await Promise.all([
   courseIds.length?client.from('course_assignments').select('id,title,due_at,status,class_subject_id').in('class_subject_id',courseIds).eq('status','published').order('due_at').limit(20):Promise.resolve({data:[],error:null}),
   courseIds.length?client.from('course_exams').select('id,title,starts_at,status,class_subject_id').in('class_subject_id',courseIds).eq('status','scheduled').gte('starts_at',now).order('starts_at').limit(10):Promise.resolve({data:[],error:null}),
   enrolIds.length?client.from('assignment_submissions').select('assignment_id,status,submitted_at,feedback').in('enrollment_id',enrolIds).order('submitted_at',{ascending:false}).limit(20):Promise.resolve({data:[],error:null}),
   client.from('student_course_results').select('class_subject_id,result_status').eq('student_person_id',personId)
  ]);
  const submitted=new Map((submissions.data||[]).map(v=>[v.assignment_id,v]));
  const pending=(assignments.data||[]).filter(a=>!submitted.has(a.id));
  const alerts=[];
  pending.forEach(a=>alerts.push({title:'Assignment pending: '+a.title,detail:(a.due_at?'Due '+dashboardDate(a.due_at):'No due date set')+(a.due_at&&new Date(a.due_at)<new Date()?' · Past due':''),page:'learning',action:'Open assignment'}));
  (exams.data||[]).forEach(e=>alerts.push({title:'Upcoming exam: '+e.title,detail:'Starts '+dashboardDate(e.starts_at),page:'learning',action:'View exam'}));
  const activity=(submissions.data||[]).slice(0,6).map(v=>({title:'Assignment '+v.status,detail:v.feedback?'Tutor feedback: '+v.feedback:'Submission recorded',date:v.submitted_at}));
  const resultPending=(marks.data||[]).filter(v=>v.result_status==='provisional').length;
  if(resultPending)alerts.push({title:resultPending+' course result(s) are provisional',detail:'Results will count toward GPA/CGPA after approval.',page:null});
  box.innerHTML='<div class="section-head"><div><span class="eyebrow">STUDENT ACTION CENTER</span><h2 class="h5 fw-bold">My pending work & alerts</h2><p class="muted">Assignments, exams, submissions and result updates for your enrolled courses.</p></div></div>'+dashboardSections(alerts,activity,[{page:'learning',label:'My learning & assignments'},{page:'studentPortal',label:'My academic results'}]);
  wireDashboardActions(box);
 }
 function showAccessNotice(message){
  let el=$('accessNotice');
  if(!el){el=document.createElement('div');el.id='accessNotice';el.className='note';el.style.borderColor='#f4c98a';el.style.background='#fff8eb';$('overviewPage').prepend(el);}
  el.innerHTML='<strong>Admin access verification</strong><p>'+esc(message)+'</p><button id="retryAccess" class="logout" type="button">Retry access check</button>';
  $('retryAccess').onclick=async()=>{const {data}=await client.auth.getSession();if(data.session)await showApp(data.session)};
 }
 function hideAccessNotice(){const el=$('accessNotice');if(el)el.remove()}
 async function loadSuperAdmin(){
  const metricTables=['people','classes','enrollments','attendance_daily'];
  const vals=await Promise.all(metricTables.map(count));
  $('adminStats').innerHTML=metricTables.map((n,i)=>metric(['People','Classes','Enrollments','Attendance events'][i],vals[i])).join('');
  const [roles,settings,audit]=await Promise.all([
   client.from('person_roles').select('person_id,role,scope_type,scope_id,granted_at,revoked_at').order('granted_at',{ascending:false}).limit(50),
   client.from('setting_values').select('*').order('effective_from',{ascending:false}).limit(30),
   client.from('audit_log').select('*').order('created_at',{ascending:false}).limit(20)
  ]);
  const roleBox=$('adminRoles'),settingsBox=$('adminSettings'),auditBox=$('adminAudit');
  if(roleBox)roleBox.innerHTML=roles.error?'<div class="empty">Role directory is protected for this session: '+esc(roles.error.message)+'</div>':renderAdminTable(roles.data||[],['person_id','role','scope_type','scope_id','granted_at','revoked_at']);
  if(settingsBox)settingsBox.innerHTML=settings.error?'<div class="empty">Settings are not readable for this session: '+esc(settings.error.message)+'</div>':renderAdminTable(settings.data||[],Object.keys(settings.data?.[0]||{}).slice(0,7));
  if(auditBox)auditBox.innerHTML=audit.error?'<div class="empty">Audit log is not readable for this session: '+esc(audit.error.message)+'</div>':renderAdminTable(audit.data||[],Object.keys(audit.data?.[0]||{}).slice(0,7));
 }
 function renderAdminTable(rows,cols){
  if(!rows.length)return '<div class="empty">No records available.</div>';
  return '<div class="table-wrap"><table><thead><tr>'+cols.map(k=>'<th>'+esc(k.replaceAll('_',' '))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cols.map(k=>'<td>'+esc(row[k]??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 async function loadStudentPortal(ctx){ $('portalPasswordForm').onsubmit=async ev=>{ev.preventDefault();const pass=$('portalNewPassword').value;if(pass.length<10){$('portalPasswordStatus').textContent='Use at least 10 characters.';return;}const btn=$('portalPasswordForm').querySelector('button');btn.disabled=true;$('portalPasswordStatus').textContent='Updating…';const {error}=await client.auth.updateUser({password:pass});btn.disabled=false;$('portalPasswordStatus').textContent=error?'Password update failed: '+error.message:'Password updated successfully.';if(!error)$('portalPasswordForm').reset();};

  if(!ctx){const {data,error}=await client.rpc('get_my_student_portal_context');if(error||!data?.person_id){$('portalAcademic').innerHTML='<div class="empty">Student profile is not linked to this login. Contact the academy administrator.</div>';return;}ctx=data;}
  $('portalName').textContent=ctx.full_name||'Student';
  await loadStudentCommandCenter(ctx);
  const [person,enrol,academic,timetable]=await Promise.all([
   client.from('people').select('full_name,father_name,email,phone,gender,date_of_birth,postal_address,status').eq('id',ctx.person_id).maybeSingle(),
   client.from('enrollments').select('roll_no,status,session_id,classes(name),sections(name)').eq('student_person_id',ctx.person_id).order('enrolled_on',{ascending:false}).limit(1),
   client.from('aiou_academic_records').select('semester,course_code,course_title,credit_hours,marks,grade,grade_points').eq('person_id',ctx.person_id).order('semester'),
   client.from('timetable_slots').select('day_of_week,period_no,starts_at,ends_at,room,class_subjects!inner(session_id,section_id,subjects(code,name),people!class_subjects_teacher_person_id_fkey(full_name))').eq('is_active',true).eq('class_subjects.session_id',ctx.session_id).eq('class_subjects.section_id',ctx.section_id).order('day_of_week').order('period_no')
  ]);
  const p=person.data||{},e=(enrol.data||[])[0]||{},rows=academic.data||[];
  const credits=rows.reduce((n,x)=>n+Number(x.credit_hours||0),0),valid=rows.filter(x=>x.grade_points!==null&&Number(x.credit_hours)>0),gpCredits=valid.reduce((n,x)=>n+Number(x.credit_hours),0),cgpa=gpCredits?valid.reduce((n,x)=>n+Number(x.grade_points)*Number(x.credit_hours),0)/gpCredits:null;
  $('portalStats').innerHTML='<div class="card"><span>Admission number</span><strong style="font-size:20px">'+esc(ctx.admission_no||'—')+'</strong></div>'+metric('Courses on record',rows.length)+metric('Credit hours',credits)+metric('Calculated CGPA',cgpa===null?'—':cgpa.toFixed(2));
  const profile=[['Full name',p.full_name],['Father / guardian',p.father_name],['Email',p.email],['Phone',p.phone],['Gender',p.gender],['Date of birth',p.date_of_birth],['Current class',e.classes?.name],['Roll number',e.roll_no],['Admission status',ctx.status]];
  $('portalProfile').innerHTML=profile.map(([k,v])=>'<div class="card"><span>'+esc(k)+'</span><strong style="font-size:15px">'+esc(v||'Not available')+'</strong></div>').join('');
  const days=['','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];if(timetable.error){$('portalTimetable').innerHTML='<div class="empty">Timetable unavailable: '+esc(timetable.error.message)+'</div>';}else{$('portalTimetable').innerHTML=timetable.data?.length?'<div class="table-wrap"><table><thead><tr><th>Day</th><th>Period</th><th>Time</th><th>Course</th><th>Tutor</th><th>Room</th></tr></thead><tbody>'+timetable.data.map(x=>'<tr><td>'+days[x.day_of_week]+'</td><td>'+x.period_no+'</td><td>'+esc(String(x.starts_at).slice(0,5))+'–'+esc(String(x.ends_at).slice(0,5))+'</td><td>'+esc(x.class_subjects?.subjects?.code)+' · '+esc(x.class_subjects?.subjects?.name)+'</td><td>'+esc(x.class_subjects?.people?.full_name||'—')+'</td><td>'+esc(x.room||'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No active timetable has been published for your section.</div>';}
  const [coachRows,coachTerms,coachTotal]=await Promise.all([
   client.from('student_course_results').select('class_subject_id,semester_id,semester_name,marks_obtained,max_marks,percentage,grade_letter,grade_point,credit_hours,assessments_total,assessments_graded,result_status,class_subjects!inner(subjects(code,name))').eq('student_person_id',ctx.person_id).order('semester_name'),
   client.from('student_gpa_summary').select('semester_id,semester_name,gpa,completed_courses,attempted_credit_hours').eq('student_person_id',ctx.person_id),
   client.from('student_cgpa_summary').select('cgpa,completed_courses,completed_credit_hours').eq('student_person_id',ctx.person_id).maybeSingle()
  ]);
  const coachingResultRows=coachRows.data||[],coachingCgpaValue=coachTotal.data?.cgpa;
  if(coachRows.error||coachTerms.error||coachTotal.error){
   $('portalCoachingResults').innerHTML='<div class="empty">Coaching result unavailable: '+esc(coachRows.error?.message||coachTerms.error?.message||coachTotal.error?.message)+'</div>';
  }else{
   const weighted=coachingResultRows.filter(r=>r.result_status==='final'&&r.grade_point!==null&&Number(r.credit_hours)>0);
   const weightedPoints=weighted.reduce((n,r)=>n+Number(r.grade_point)*Number(r.credit_hours),0);
   const weightedCredits=weighted.reduce((n,r)=>n+Number(r.credit_hours),0);
   $('portalCoachingResults').innerHTML=
    '<div class="cards"><div class="card"><span>Coaching CGPA</span><strong>'+(coachingCgpaValue==null?'—':Number(coachingCgpaValue).toFixed(2))+'</strong></div><div class="card"><span>Final courses</span><strong>'+weighted.length+'</strong></div><div class="card"><span>Completed credits</span><strong>'+weightedCredits.toFixed(1)+'</strong></div><div class="card"><span>Total quality points</span><strong>'+weightedPoints.toFixed(2)+'</strong></div></div>'+
    '<h3 class="h6 mt-3">Semester GPA breakdown</h3><div class="table-responsive"><table class="table table-sm"><thead><tr><th>Semester</th><th>GPA</th><th>Final courses</th><th>Credits</th><th>Quality points</th></tr></thead><tbody>'+
    (coachTerms.data||[]).map(t=>{const termRows=weighted.filter(r=>r.semester_id===t.semester_id);const qp=termRows.reduce((n,r)=>n+Number(r.grade_point)*Number(r.credit_hours),0);return '<tr><td>'+esc(t.semester_name||'Unassigned semester')+'</td><td><strong>'+Number(t.gpa).toFixed(2)+'</strong></td><td>'+t.completed_courses+'</td><td>'+Number(t.attempted_credit_hours||0).toFixed(1)+'</td><td>'+qp.toFixed(2)+'</td></tr>';}).join('')+
    '</tbody></table></div><h3 class="h6 mt-3">Coaching result card</h3><div class="table-responsive"><table class="table table-sm"><thead><tr><th>Semester</th><th>Course</th><th>Marks</th><th>%</th><th>Final grade</th><th>GP</th><th>Credits</th><th>Status</th></tr></thead><tbody>'+
    coachingResultRows.map(r=>'<tr><td>'+esc(r.semester_name||'—')+'</td><td>'+esc(r.class_subjects?.subjects?.code||'')+' · '+esc(r.class_subjects?.subjects?.name||'')+'</td><td>'+Number(r.marks_obtained||0).toFixed(2)+' / '+Number(r.max_marks||0).toFixed(2)+'</td><td>'+(r.percentage==null?'—':Number(r.percentage).toFixed(2)+'%')+'</td><td>'+esc(r.grade_letter||'—')+'</td><td>'+(r.grade_point??'—')+'</td><td>'+(r.credit_hours??'—')+'</td><td><span class="badge '+(r.result_status==='final'?'text-bg-success':'text-bg-warning')+'">'+esc(r.result_status==='final'?'Final':r.result_status==='provisional'?'Provisional':'Not started')+'</span><small class="d-block text-muted">'+r.assessments_graded+'/'+r.assessments_total+' assessments approved</small></td></tr>').join('')+
    '</tbody></table></div>'+(coachingResultRows.length?'':'<p class="muted">No coaching course enrolments or published assessments yet.</p>')+
    '<p class="muted small">GPA = sum(grade points × credit hours) ÷ completed credit hours. Only fully graded, approved/locked course results contribute to GPA/CGPA. Provisional marks are shown separately and do not affect the GPA.</p>';
  }
  if(academic.error){$('portalAcademic').innerHTML='<div class="empty">Academic records are not available: '+esc(academic.error.message)+'</div>';return;}
  $('portalAcademic').innerHTML=rows.length?'<div class="table-wrap"><table><thead><tr><th>Semester</th><th>Course code</th><th>Course title</th><th>Credits</th><th>Marks</th><th>Grade</th><th>Grade points</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.semester)+'</td><td>'+esc(x.course_code)+'</td><td>'+esc(x.course_title)+'</td><td>'+esc(x.credit_hours)+'</td><td>'+esc(x.marks??'—')+'</td><td>'+esc(x.grade||'—')+'</td><td>'+esc(x.grade_points??'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Your approved AIOU transcript records will appear here after administration links and approves your transcript.</div>';
 }
 async function loadStudentOptions(){
 const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];
 if(accessContext?.is_super_admin!==true&&!roles.includes('receptionist'))return;
 const [ss,cc,tt]=await Promise.all([client.from('academic_sessions').select('id,name,status').order('starts_on',{ascending:false}),client.from('classes').select('id,name,programme_code').eq('is_active',true).order('sort_order'),client.from('staff_profiles').select('person_id,designation,people!inner(full_name)').eq('status','active').order('created_at',{ascending:false})]);
 $('studentSession').innerHTML='<option value="">Select academic session</option>'+(ss.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+' ('+esc(x.status)+')</option>').join('');
 if(ss.error)$('studentSession').innerHTML='<option value="">Sessions unavailable — '+esc(ss.error.message)+'</option>';
 else if(!(ss.data||[]).length)$('studentSession').innerHTML='<option value="">No sessions yet — create one above</option>';
 $('studentClass').innerHTML='<option value="">Not assigned yet</option>'+(cc.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+(x.programme_code?' · '+esc(x.programme_code):'')+'</option>').join('');
 if(cc.error)$('studentClass').innerHTML='<option value="">Programmes unavailable — '+esc(cc.error.message)+'</option>';
 $('setupSectionClass').innerHTML='<option value="">Select programme</option>'+(cc.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
 if(!(cc.data||[]).length)$('setupSectionClass').innerHTML='<option value="">Create a programme first</option>';
  $('setupSectionTeacher').innerHTML='<option value="">Not assigned</option>'+(tt.data||[]).map(x=>'<option value="'+x.person_id+'">'+esc(x.people?.full_name)+(x.designation?' · '+esc(x.designation):'')+'</option>').join('');
  if(tt.error)$('setupSectionTeacher').innerHTML='<option value="">Staff list unavailable</option>';
 $('studentSection').innerHTML='<option value="">Select class first</option>';
 await loadStudentSections();
 await loadAdmissionBatches();
 }
 async function loadStudentSections(){
 const id=$('studentClass').value;$('studentSection').innerHTML='<option value="">Not assigned yet</option>';if(!id){await loadAdmissionBatches();return;}
 const {data,error}=await client.from('sections').select('id,name').eq('class_id',id).eq('is_active',true).order('name');
 if(error){$('studentSection').innerHTML='<option value="">Sections unavailable — '+esc(error.message)+'</option>';return;}
 $('studentSection').innerHTML='<option value="">Select section</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
 if(!(data||[]).length)$('studentSection').innerHTML='<option value="">No sections — add one in Academic setup</option>';
 await loadAdmissionBatches();
 }
 async function loadAdmissionBatches(){
  const session=$('studentSession').value,cls=$('studentClass').value,section=$('studentSection').value,select=$('studentBatch');
  select.innerHTML='<option value="">No batch assignment</option>';
  if(!session||!cls||!section)return;
  const {data,error}=await client.from('academic_batches').select('id,name,starts_on,ends_on,status').eq('session_id',session).eq('class_id',cls).eq('section_id',section).neq('status','closed').order('starts_on',{ascending:false});
  if(error){select.innerHTML='<option value="">Batch list unavailable</option>';return;}
  select.innerHTML='<option value="">No batch assignment</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+esc(x.status)+'</option>').join('');
 }
 async function loadStudents(){
 const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];
 if(accessContext?.is_super_admin!==true&&!roles.includes('receptionist'))return;
 const {data,error}=await client.from('student_profiles').select('person_id,admission_no,status,blood_group,emergency_contact,admitted_session_id,current_class_id,current_section_id,people!inner(full_name,father_name,email,phone,status,gender,date_of_birth,postal_address),academic_sessions!student_profiles_admitted_session_id_fkey(name),classes!student_profiles_current_class_id_fkey(name),sections!student_profiles_current_section_id_fkey(name),enrollments(id,roll_no,status,created_at,batch_id,session_id,class_id,section_id)').order('created_at',{ascending:false}).limit(500);
 if(error){$('studentTable').innerHTML='<div class="empty">Student records unavailable: '+esc(error.message)+'</div>';return;}
 const all=data||[],term=($('studentFilter').value||'').trim().toLowerCase();
 const rows=all.filter(x=>[x.people?.full_name,x.admission_no,x.people?.email,x.people?.phone].some(v=>(v||'').toLowerCase().includes(term)));
 $('studentStats').innerHTML=[metric('Registered students',all.length),metric('Active students',all.filter(x=>x.status==='active').length),metric('Suspended students',all.filter(x=>x.status==='suspended').length)].join('');
 if(!rows.length){$('studentTable').innerHTML='<div class="empty">'+(term?'No matching students found.':'No student admissions yet.')+'</div>';return;}
 $('studentTable').innerHTML='<table><thead><tr><th>Student</th><th>Admission no.</th><th>Session</th><th>Programme / class</th><th>Section</th><th>Contact</th><th>Status</th><th>Profile</th><th>Edit</th><th>Login access</th></tr></thead><tbody>'+rows.map(x=>'<tr><td><strong>'+esc(x.people?.full_name)+'</strong><br><small class="muted">'+esc(x.people?.father_name||'')+'</small></td><td>'+esc(x.admission_no)+'</td><td>'+esc(x.academic_sessions?.name||'—')+'</td><td>'+esc(x.classes?.name||'Not assigned')+'</td><td>'+esc(x.sections?.name||'—')+'</td><td>'+esc(x.people?.phone||x.people?.email||'—')+'</td><td>'+esc(x.status)+'</td><td><button class="logout" type="button" data-student="'+x.person_id+'">View record</button></td><td><button class="logout" type="button" data-edit-student="'+x.person_id+'">Edit</button></td><td><button class="logout" type="button" data-invite-student="'+x.person_id+'">Send login invite</button></td></tr>').join('')+'</tbody></table>';
 $('studentTable').querySelectorAll('[data-student]').forEach(btn=>btn.addEventListener('click',()=>loadStudentAcademic(btn.dataset.student,rows.find(x=>x.person_id===btn.dataset.student))));
 $('studentTable').querySelectorAll('[data-edit-student]').forEach(btn=>btn.addEventListener('click',()=>openStudentEditor(rows.find(x=>x.person_id===btn.dataset.editStudent))));
 $('studentTable').querySelectorAll('[data-invite-student]').forEach(btn=>btn.addEventListener('click',async()=>{
  if(!confirm('Send a secure student login invitation to the email on this student record?'))return;
  btn.disabled=true;btn.textContent='Sending…';
  const {data,error}=await client.functions.invoke('invite-student',{body:{person_id:btn.dataset.inviteStudent}});
  btn.disabled=false;btn.textContent='Send login invite';
  if(error||data?.error){alert('Invitation failed: '+(data?.error||error.message));return;}
  alert('Invitation sent to '+data.email+'. Student can set a password using the email link.');
 }));
 }

 async function openStudentEditor(row){
  if(!row)return;const p=row.people||{},active=(row.enrollments||[]).filter(e=>e.status==='active').sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0];
  $('studentEditPanel').classList.remove('hidden');$('editStudentPersonId').value=row.person_id;
  $('editStudentName').value=p.full_name||'';$('editStudentFather').value=p.father_name||'';$('editStudentAdmission').value=row.admission_no||'';
  $('editStudentGender').value=p.gender||'';$('editStudentDob').value=p.date_of_birth||'';$('editStudentPhone').value=p.phone||'';$('editStudentEmail').value=p.email||'';
  $('editStudentBlood').value=row.blood_group||'';$('editStudentEmergency').value=row.emergency_contact||'';$('editStudentStatus').value=row.status||'active';
  $('studentEditStatus').textContent='Loading academic options…';
  const [ss,cc]=await Promise.all([client.from('academic_sessions').select('id,name').order('starts_on',{ascending:false}),client.from('classes').select('id,name').eq('is_active',true).order('sort_order')]);
  if(ss.error||cc.error){$('studentEditStatus').textContent=ss.error?.message||cc.error?.message;return;}
  $('editStudentSession').innerHTML=(ss.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  $('editStudentClass').innerHTML='<option value="">Not assigned</option>'+(cc.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  $('editStudentSession').value=row.admitted_session_id||'';$('editStudentClass').value=row.current_class_id||'';
  await loadEditSections(row.current_section_id||'');await loadEditBatches(active?.batch_id||'');$('editStudentRoll').value=active?.roll_no||'';
  $('studentEditStatus').textContent=(ss.data||[]).length?'':'No sessions configured; create one in Academic Setup.';
  $('studentEditPanel').scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function loadEditBatches(selected=''){const session=$('editStudentSession').value,cls=$('editStudentClass').value,section=$('editStudentSection').value,select=$('editStudentBatch');select.innerHTML='<option value="">No batch assignment</option>';if(!session||!cls||!section)return;const {data,error}=await client.from('academic_batches').select('id,name,status').eq('session_id',session).eq('class_id',cls).eq('section_id',section).neq('status','closed').order('starts_on',{ascending:false});if(error){$('studentEditStatus').textContent='Batch options: '+error.message;return;}select.innerHTML='<option value="">No batch assignment</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+esc(x.status)+'</option>').join('');select.value=selected;}
 async function loadEditSections(selected=''){
  const id=$('editStudentClass').value;$('editStudentSection').innerHTML='<option value="">Not assigned</option>';if(!id)return;
  const {data,error}=await client.from('sections').select('id,name').eq('class_id',id).eq('is_active',true).order('name');
  if(error){$('studentEditStatus').textContent=error.message;return;}
  $('editStudentSection').innerHTML='<option value="">Not assigned</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');$('editStudentSection').value=selected;
 }
 $('editStudentClass').addEventListener('change',async()=>{await loadEditSections();await loadEditBatches();});$('editStudentSession').addEventListener('change',()=>loadEditBatches());$('editStudentSection').addEventListener('change',()=>loadEditBatches());
 $('cancelStudentEdit').addEventListener('click',()=>$('studentEditPanel').classList.add('hidden'));
 $('studentEditForm').addEventListener('submit',async e=>{
  e.preventDefault();const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];
  if(accessContext?.is_super_admin!==true&&!roles.includes('receptionist')){$('studentEditStatus').textContent='Admin/receptionist access required.';return;}
  const id=$('editStudentPersonId').value,btn=$('saveStudentEdit');btn.disabled=true;$('studentEditStatus').textContent='Saving…';
  const pp={full_name:$('editStudentName').value.trim(),father_name:$('editStudentFather').value.trim()||null,gender:$('editStudentGender').value||null,date_of_birth:$('editStudentDob').value||null,phone:$('editStudentPhone').value.trim()||null,email:$('editStudentEmail').value.trim()||null};
  const person=await client.from('people').update(pp).eq('id',id).select('id').maybeSingle();
  if(person.error||!person.data){btn.disabled=false;$('studentEditStatus').textContent='Personal details: '+(person.error?.message||'No row updated');return;}
  const patch={admission_no:$('editStudentAdmission').value.trim().toUpperCase(),admitted_session_id:$('editStudentSession').value,current_class_id:$('editStudentClass').value||null,current_section_id:$('editStudentSection').value||null,blood_group:$('editStudentBlood').value||null,emergency_contact:$('editStudentEmergency').value.trim()||null,status:$('editStudentStatus').value};
  const prof=await client.from('student_profiles').update(patch).eq('person_id',id).select('person_id').maybeSingle();
  if(prof.error||!prof.data){btn.disabled=false;$('studentEditStatus').textContent='Admission details: '+(prof.error?.message||'No row updated');return;}
  const {data:enrs,error:ee}=await client.from('enrollments').select('id').eq('student_person_id',id).eq('status','active').order('created_at',{ascending:false}).limit(1);
  if(ee){btn.disabled=false;$('studentEditStatus').textContent='Enrollment lookup: '+ee.message;return;}
  if(enrs?.length&&patch.current_class_id&&patch.current_section_id){
   const changes={session_id:patch.admitted_session_id,class_id:patch.current_class_id,section_id:patch.current_section_id,batch_id:$('editStudentBatch').value||null};
   if($('editStudentRoll').value.trim())changes.roll_no=$('editStudentRoll').value.trim();
   const upd=await client.from('enrollments').update(changes).eq('id',enrs[0].id);
   if(upd.error){btn.disabled=false;$('studentEditStatus').textContent='Enrollment update: '+upd.error.message;return;}
  }
  btn.disabled=false;$('studentEditStatus').textContent='Student updated successfully.';await loadStudents();await loadOverview();
 });
 async function loadStudentAcademic(personId,student){
 $('studentAcademic').innerHTML='<div class="empty">Loading academic history…</div>';
 const {data,error}=await client.from('aiou_academic_records').select('semester,course_code,course_title,credit_hours,marks,grade,grade_points').eq('person_id',personId).order('semester');
 if(error){$('studentAcademic').innerHTML='<div class="empty">Academic history unavailable: '+esc(error.message)+'</div>';return;}
 const rows=data||[],credits=rows.reduce((n,x)=>n+Number(x.credit_hours||0),0),valid=rows.filter(x=>x.grade_points!==null&&Number(x.credit_hours)>0),gpCredits=valid.reduce((n,x)=>n+Number(x.credit_hours),0),cgpa=gpCredits?valid.reduce((n,x)=>n+Number(x.grade_points)*Number(x.credit_hours),0)/gpCredits:null;
 $('studentAcademic').innerHTML='<div class="cards">'+metric('Student',student?.people?.full_name||'—')+metric('Courses',rows.length)+metric('Credit hours',credits)+metric('Calculated CGPA',cgpa===null?'—':cgpa.toFixed(2))+'</div>'+(rows.length?'<table><thead><tr><th>Semester</th><th>Course</th><th>Title</th><th>Credits</th><th>Marks</th><th>Grade</th><th>Grade points</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.semester)+'</td><td>'+esc(x.course_code)+'</td><td>'+esc(x.course_title)+'</td><td>'+esc(x.credit_hours)+'</td><td>'+esc(x.marks??'—')+'</td><td>'+esc(x.grade||'—')+'</td><td>'+esc(x.grade_points??'—')+'</td></tr>').join('')+'</tbody></table>':'<div class="empty">No approved AIOU academic records linked yet.</div>');
 }
 async function loadStaff(){
  if(accessContext?.is_super_admin!==true)return;
  const {data,error}=await client.from('staff_profiles').select('person_id,employee_no,designation,department,employment_type,joined_on,status,people!inner(full_name,email,phone,status),person_roles(id,role,scope_type,revoked_at)').order('joined_on',{ascending:false}).limit(200);
  if(error){$('staffTable').innerHTML='<div class="empty">Staff records unavailable: '+esc(error.message)+'</div>';return;}
  const rows=data||[];
  if(!rows.length){$('staffTable').innerHTML='<div class="empty">No staff members added yet. Use the form above to create the first staff record.</div>';return;}
  $('staffTable').innerHTML='<table><thead><tr><th>Employee</th><th>Contact</th><th>Designation</th><th>Department</th><th>Employment</th><th>Status</th><th>Roles</th><th>Actions</th></tr></thead><tbody>'+rows.map(r=>{
   const active=(r.person_roles||[]).filter(x=>!x.revoked_at);
   const roleText=active.map(x=>esc(x.role.replaceAll('_',' '))).join(', ')||'No role';
   const roleOptions=['teacher','coordinator','principal','vice_principal','accountant','receptionist','security'];
   const opts=roleOptions.map(x=>'<option value="'+x+'">'+x.replaceAll('_',' ')+'</option>').join('');
   return '<tr><td><strong>'+esc(r.people?.full_name)+'</strong><br><small class="muted">'+esc(r.employee_no)+'</small></td><td>'+esc(r.people?.email||'—')+'<br><small class="muted">'+esc(r.people?.phone||'')+'</small></td><td>'+esc(r.designation)+'</td><td>'+esc(r.department||'—')+'</td><td>'+esc(r.employment_type.replaceAll('_',' '))+'</td><td>'+esc(r.status)+'</td><td>'+roleText+'</td><td><div style="display:flex;gap:6px;align-items:center"><select aria-label="Role to assign" id="grant-'+r.person_id+'" style="max-width:135px;padding:7px;border:1px solid var(--line);border-radius:8px">'+opts+'</select><button class="logout" data-grant="'+r.person_id+'" type="button">Grant</button>'+(active.length?'<button class="logout" data-revoke="'+active[0].id+'" type="button">Revoke</button>':'')+'</div></td></tr>';
  }).join('')+'</tbody></table>';
  $('staffTable').querySelectorAll('[data-grant]').forEach(btn=>btn.addEventListener('click',async()=>{
   const personId=btn.dataset.grant,role=$('grant-'+personId).value;
   if(!confirm('Assign institution role "'+role+'" to this staff member?'))return;
   btn.disabled=true;const {error}=await client.rpc('grant_staff_role',{p_person_id:personId,p_role:role,p_scope_type:'institution',p_scope_id:null});
   if(error)alert('Role grant failed: '+error.message);else await loadStaff();
   btn.disabled=false;
  }));
  $('staffTable').querySelectorAll('[data-revoke]').forEach(btn=>btn.addEventListener('click',async()=>{
   const reason=prompt('Role revoke karne ki wajah likhein (minimum 3 characters):');
   if(reason===null)return;if(reason.trim().length<3){alert('Reason kam az kam 3 characters ka hona chahiye.');return;}
   if(!confirm('Is role ko revoke kar dein? Action audit log mein record hoga.'))return;
   btn.disabled=true;const {error}=await client.rpc('revoke_staff_role',{p_role_grant_id:btn.dataset.revoke,p_reason:reason.trim()});
   if(error)alert('Role revoke failed: '+error.message);else await loadStaff();
   btn.disabled=false;
  }));
 }
 function showLogin(){$('appView').classList.add('hidden');$('loginView').classList.remove('hidden');}
 async function count(table){const {count,error}=await client.from(table).select('*',{count:'exact',head:true});return error?null:count;}
 function metric(label,value){return '<div class="card"><span>'+esc(label)+'</span><strong>'+(value===null?'—':Number(value).toLocaleString())+'</strong></div>';}
 async function loadOverview(){
  const names=['people','classes','enrollments','attendance_daily'];
  const vals=await Promise.all(names.map(count));
  $('stats').innerHTML=names.map((n,i)=>metric(['People','Classes','Enrollments','Attendance records'][i],vals[i])).join('');
  const {data,error}=await client.from('people').select('id,full_name,email,status,created_at').order('created_at',{ascending:false}).limit(12);
  $('peopleTable').innerHTML=error?'<div class="empty">Records are not available for this account. Check staff role and RLS permissions.</div>':renderPeople(data||[]);
  $('peopleDirectory').innerHTML=error?'<div class="empty">Records are not available for this account.</div>':renderPeople(data||[]);
  const sets={academic:['academic_sessions','sections','subjects','class_subjects','enrollments'],attendance:['attendance_gate_events','attendance_daily','attendance_class_records'],finance:['fee_categories','fee_structures','student_invoices','payments','expenses']};
  for(const [id,list] of Object.entries(sets)){const counts=await Promise.all(list.map(count));$(id+'Stats').innerHTML=list.map((t,i)=>metric(t.replaceAll('_',' '),counts[i])).join('');}
 }
 function renderPeople(rows){if(!rows.length)return '<div class="empty">No records are visible yet.</div>';return '<table><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Created</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.full_name)+'</td><td>'+esc(r.email||'—')+'</td><td><span class="status">'+esc(r.status)+'</span></td><td>'+esc(r.created_at?new Date(r.created_at).toLocaleDateString():'—')+'</td></tr>').join('')+'</tbody></table>';}

 // AIOU transcript import: client-side PDF text extraction + OCR for photos/scanned PDFs.
 let extractedPdfData=null;
 if(window.pdfjsLib){pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';}
 let ocrWorkerPromise=null;
 async function getOcrWorker(){
  if(!window.Tesseract)throw new Error('OCR library load nahi hui. Internet connection check karein.');
  if(!ocrWorkerPromise)ocrWorkerPromise=Tesseract.createWorker('eng');
  return ocrWorkerPromise;
 }
 function cleanLines(text){return text.split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);}
 function findValue(text,regex){const m=text.match(regex);return m?m[1].replace(/\s+/g,' ').trim():'';}
 function parseTranscript(text,fileName,pageCount,method){
  const flat=text.replace(/\r/g,'\n');
  const fields=[
   ['Document type','Transcript'],
   ['DMC number',findValue(flat,/(?:DMC\s*(?:No\.?|Number)?)\s*[:：-]?\s*([A-Z0-9/-]{4,30})/i)],
   ['Registration number',findValue(flat,/(?:Registration\s*(?:No\.?|Number))\s*[:：-]?\s*([A-Z0-9/-]{4,30})/i)],
   ['Student name',findValue(flat,/(?:^|\n)\s*Name\s*[:：-]?\s*([A-Z][A-Z .'-]{3,80})/im)],
   ['Father name',findValue(flat,/(?:Father(?:'s)?\s*Name)\s*[:：-]?\s*([A-Z][A-Z .'-]{3,80})/i)],
   ['Programme',findValue(flat,/(?:Associate Degree in [A-Z ]+|Bachelor(?:'s)? Degree in [A-Z ]+|Master(?:'s)? Degree in [A-Z ]+)/i)],
   ['Enrollment semester',findValue(flat,/(?:Enrollment\s*Semester)\s*[:：-]?\s*([A-Z]{3}-\d{4})/i)],
   ['Final semester',findValue(flat,/(?:Final\s*Semester)\s*[:：-]?\s*([A-Z]{3}-\d{4})/i)],
   ['Total credits',findValue(flat,/(?:Total\s*Credits)\s*[:：-]?\s*(\d+(?:\.\d+)?)/i)],
   ['Obtained / total marks',findValue(flat,/(?:Obtained\s*Marks\s*\/?\s*Total\s*Marks)\s*[:：-]?\s*(\d+\s*\/\s*\d+)/i)],
   ['Percentage / grade',findValue(flat,/(?:Percentage\s*\/?\s*Grade)\s*[:：-]?\s*([0-9.]+\s*\/?\s*[A-F][+-]?)/i)],
   ['CGPA',findValue(flat,/(?:CGPA)\s*[:：-]?\s*([0-9.]+\s*\/\s*[0-9.]+)/i)],
   ['Result declared',findValue(flat,/(?:Result\s*Declared\s*on?)\s*[:：-]?\s*([A-Z]{3}\s+\d{1,2},?\s+\d{4}|[0-9/-]{6,12})/i)],
   ['Date of issue',findValue(flat,/(?:Date\s*of\s*issue)\s*[:：-]?\s*([A-Z]{3}\s+\d{1,2},?\s+\d{4}|[0-9/-]{6,12})/i)]
  ].map(([field,value])=>({field,value:value||'',matched:!!value}));
  const lines=cleanLines(flat),courses=[];
  for(const line of lines){
   const m=line.match(/\b(SPR|AUT|SUM|WIN)-20\d{2}\s+([A-Z0-9]{3,5})\s+(.+?)\s+(\d{1,2})\s+(\d{1,3})\s+([A-F][+-]?)\s+(\d{1,2}(?:\.\d{1,2})?)/i);
   if(m)courses.push({semester:m[1].toUpperCase()+'-'+line.match(/20\d{2}/)?.[0],code:m[2],title:m[3].trim(),creditHours:m[4],marks:m[5],grade:m[6],gradePoints:m[7]});
  }
  return {fileName,pageCount,method,fields,courses,text};
 }
 async function ocrImage(imageSource){
  const worker=await getOcrWorker();
  const result=await worker.recognize(imageSource);
  return result.data.text||'';
 }
 async function readPdf(file){
  if(!window.pdfjsLib)throw new Error('PDF reader library load nahi hui. Internet connection check karein.');
  const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  const textParts=[];
  for(let p=1;p<=doc.numPages;p++){
   const page=await doc.getPage(p),content=await page.getTextContent();
   const rows=new Map();
   for(const item of content.items){const y=Math.round(item.transform?.[5]||0);rows.set(y,[...(rows.get(y)||[]),item.str]);}
   textParts.push([...rows.entries()].sort((a,b)=>b[0]-a[0]).map(([,parts])=>parts.join(' ')).join('\n'));
  }
  let text=textParts.join('\n\n').trim(),method='PDF text extraction';
  if(text.length<80){
   method='OCR (scanned PDF)';
   const worker=await getOcrWorker(),ocrParts=[];
   for(let p=1;p<=doc.numPages;p++){
    $('pdfStatus').textContent='Scanned PDF OCR: page '+p+' / '+doc.numPages+'…';
    const page=await doc.getPage(p),viewport=page.getViewport({scale:2});
    const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    const result=await worker.recognize(canvas);ocrParts.push(result.data.text||'');
  }
   text=ocrParts.join('\n\n');
  }
  if(!text.trim())throw new Error('PDF se text read nahi ho saka. Clear scan/photo upload karein.');
  return parseTranscript(text,file.name,doc.numPages,method);
 }
 async function readImage(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('Image JPG, PNG ya WEBP honi chahiye.');
  const text=await ocrImage(file);
  if(!text.trim())throw new Error('Image se text read nahi ho saka. Clear, seedhi photo upload karein.');
  return parseTranscript(text,file.name,1,'OCR (image)');
 }
 function renderPdfPreview(data){
  $('pdfFields').innerHTML=data.fields.map(f=>'<div class="card"><span>'+esc(f.field)+'</span><strong style="font-size:16px;overflow-wrap:anywhere">'+esc(f.value||'Not detected')+'</strong><small class="muted">'+(f.matched?'Detected — verify':'Not detected — manual review')+'</small></div>').join('');
  $('courseRows').innerHTML=data.courses.length?'<table><thead><tr><th>Semester</th><th>Course code</th><th>Course title</th><th>Cr. hrs</th><th>Marks</th><th>Grade</th><th>GP</th></tr></thead><tbody>'+data.courses.map(c=>'<tr><td>'+esc(c.semester)+'</td><td>'+esc(c.code)+'</td><td>'+esc(c.title)+'</td><td>'+esc(c.creditHours)+'</td><td>'+esc(c.marks)+'</td><td>'+esc(c.grade)+'</td><td>'+esc(c.gradePoints)+'</td></tr>').join('')+'</tbody></table>':'<div class="empty">Course rows reliably detect nahi huay. OCR text ko neeche check karein; course table manual review ki zaroorat ho sakti hai.</div>';
  $('pdfText').value=data.text;$('pdfPreview').classList.remove('hidden');
 }
 function downloadFile(name,content,type){
  const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('pdfFile').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;
  $('pdfPreview').classList.add('hidden');$('pdfStatus').textContent='Document process ho raha hai…';
  try{
   if(file.size>20*1024*1024)throw new Error('File 20 MB se chhoti honi chahiye.');
   extractedPdfData=file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')?await readPdf(file):await readImage(file);
   renderPdfPreview(extractedPdfData);
   $('pdfStatus').textContent=extractedPdfData.method+' complete. '+extractedPdfData.fields.filter(x=>x.value).length+' profile fields aur '+extractedPdfData.courses.length+' course rows detect huay. Har value verify karein.';
  }catch(err){extractedPdfData=null;$('pdfStatus').textContent=err.message||'Import process fail ho gaya.';}
 });
 $('downloadJson').addEventListener('click',()=>{if(!extractedPdfData)return;downloadFile('aiou-transcript-import-preview.json',JSON.stringify(extractedPdfData,null,2),'application/json');});
 $('downloadText').addEventListener('click',()=>{if(!extractedPdfData)return;downloadFile('aiou-transcript-ocr-text.txt',extractedPdfData.text,'text/plain');});


 let selectedPerson=null,savedImportId=null;
 $('studentSearch').addEventListener('input',async e=>{
  const term=e.target.value.trim();selectedPerson=null;$('selectedStudent').textContent='No student selected.';$('approveImport').disabled=true;
  if(term.length<2){$('studentMatches').innerHTML='';return;}
  const {data,error}=await client.from('people').select('id,full_name,father_name,email').eq('person_type','student').ilike('full_name','%'+term+'%').limit(15);
  if(error){$('studentMatches').innerHTML='<div class="empty">Student search unavailable. Check staff role and RLS.</div>';return;}
  $('studentMatches').innerHTML=(data||[]).map(p=>'<button type="button" class="logout" data-person="'+esc(p.id)+'" style="text-align:left;white-space:normal"><strong>'+esc(p.full_name)+'</strong><br><small>'+esc(p.father_name||'Father name not recorded')+' · '+esc(p.email||'No email')+'</small></button>').join('')||'<div class="empty">No matching student found.</div>';
  $('studentMatches').querySelectorAll('[data-person]').forEach(btn=>btn.addEventListener('click',()=>{
   selectedPerson=(data||[]).find(x=>x.id===btn.dataset.person);savedImportId=null;
   $('selectedStudent').textContent='Selected: '+selectedPerson.full_name+' · '+(selectedPerson.father_name||'Father name not recorded');
   $('syncStatus').textContent='Student selected. Save transcript for review first.';
   $('approveImport').disabled=true;
  }));
 });
 $('saveImport').addEventListener('click',async()=>{
  if(!extractedPdfData){$('syncStatus').textContent='Pehle transcript upload aur extract karein.';return;}
  if(!selectedPerson){$('syncStatus').textContent='Pehle existing student select karein.';return;}
  if(!extractedPdfData.courses.length){$('syncStatus').textContent='Course rows detect nahi huay; reliable data ke baghair save/sync rok diya gaya.';return;}
  $('saveImport').disabled=true;$('syncStatus').textContent='Saving transcript for review…';
  try{
   const payload={source_filename:extractedPdfData.fileName,extraction_method:extractedPdfData.method,raw_text:extractedPdfData.text,extracted_fields:Object.fromEntries(extractedPdfData.fields.map(x=>[x.field,x.value])),matched_person_id:selectedPerson.id,status:'matched'};
   const {data:head,error:headErr}=await client.from('aiou_transcript_imports').insert(payload).select('id').single();
   if(headErr)throw headErr;
   const rows=extractedPdfData.courses.map(c=>({import_id:head.id,semester:c.semester,course_code:c.code,course_title:c.title,credit_hours:Number(c.creditHours),marks:c.marks===''?null:Number(c.marks),grade:c.grade||null,grade_points:c.gradePoints===''?null:Number(c.gradePoints)}));
   const {error:courseErr}=await client.from('aiou_transcript_courses').insert(rows);
   if(courseErr)throw courseErr;
   savedImportId=head.id;$('approveImport').disabled=false;
   $('syncStatus').textContent='Saved as MATCHED / pending approval. '+rows.length+' course rows ready. Academic history abhi update nahi hui.';
  }catch(err){$('syncStatus').textContent='Save failed: '+(err.message||'Check staff permissions and database policies.');}
  finally{$('saveImport').disabled=false;}
 });
 $('approveImport').addEventListener('click',async()=>{
  if(!savedImportId)return;
  if(!confirm('Confirm: selected student ke academic history mein transcript courses add karein? Existing records overwrite nahi honge.'))return;
  $('approveImport').disabled=true;$('syncStatus').textContent='Approving and syncing…';
  const {data,error}=await client.rpc('approve_aiou_transcript_import',{p_import_id:savedImportId});
  if(error){$('syncStatus').textContent='Approval failed: '+error.message;$('approveImport').disabled=false;return;}
  $('syncStatus').textContent='Approved. '+(data.inserted_courses||0)+' new course records academic history mein add huay. Duplicate rows skip ki gayi.';
 });

 // Authentication handlers are registered immediately after client initialization.
 $('logoutBtn').addEventListener('click',async()=>{await client.auth.signOut();showLogin();});
 document.querySelectorAll('[data-page]').forEach(btn=>btn.addEventListener('click',async()=>{document.querySelectorAll('[data-page]').forEach(b=>{const selected=b===btn;b.classList.toggle('active',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});['overview','notifications','people','students','staff','academics','batches','learning','attendance','finance','import','superAdmin','studentPortal','tutor'].forEach(p=>{const panel=$(p+'Page');if(panel)panel.classList.toggle('hidden',p!==btn.dataset.page);});$('pageTitle').textContent=btn.dataset.page==='overview'?'Command Center':btn.textContent.trim();if(btn.dataset.page==='studentPortal')await loadStudentPortal();if(btn.dataset.page==='notifications')await loadNotifications(accessContext?.person_id);if(btn.dataset.page==='superAdmin'&&accessContext?.is_super_admin===true){await loadSuperAdmin();}
  if(btn.dataset.page==='staff'&&accessContext?.is_super_admin===true){await loadStaff();}
  if(btn.dataset.page==='students'){await loadStudentOptions();await loadAcademicSetupOptions();await loadCourseAssignments();await loadCourseEnrollmentOptions();await loadStudents();}if(btn.dataset.page==='academics'){await loadTimetableOptions();await loadTimetableSlots();}if(btn.dataset.page==='batches'){await loadCoachingBatches();}if(btn.dataset.page==='learning'){await loadLearningOptions();}}));
 $('studentForm').addEventListener('submit',async e=>{
 e.preventDefault();const roles=Array.isArray(accessContext?.roles)?accessContext.roles:[];
 if(accessContext?.is_super_admin!==true&&!roles.includes('receptionist')){$('studentFormStatus').textContent='Admin or receptionist access required.';return;}
 const b=$('studentSave');b.disabled=true;b.textContent='Registering…';$('studentFormStatus').textContent='Saving admission and learner profile…';
 const args={p_full_name:$('studentName').value.trim(),p_father_name:$('studentFather').value.trim()||null,p_gender:$('studentGender').value||null,p_date_of_birth:$('studentDob').value||null,p_phone:$('studentPhone').value.trim()||null,p_email:$('studentEmail').value.trim()||null,p_postal_address:$('studentAddress').value.trim()||null,p_admission_no:$('studentAdmission').value.trim().toUpperCase(),p_admitted_session_id:$('studentSession').value,p_blood_group:$('studentBlood').value||null,p_emergency_contact:$('studentEmergency').value.trim()||null,p_class_id:$('studentClass').value||null,p_section_id:$('studentSection').value||null,p_roll_no:$('studentRoll').value.trim()||null};
 const selectedBatch=$('studentBatch').value;
 const {data,error}=await client.rpc('create_student_admission',args);b.disabled=false;b.textContent='Register student';
 if(error){$('studentFormStatus').textContent='Admission failed: '+error.message;return;}
 if(selectedBatch){
  const {data:updated,error:batchError}=await client.from('enrollments').update({batch_id:selectedBatch}).eq('student_person_id',data).eq('session_id',args.p_admitted_session_id).eq('status','active').select('id').maybeSingle();
  if(batchError||!updated){$('studentFormStatus').textContent='Admission created, lekin batch assign nahi hua: '+(batchError?.message||'Active enrollment not found. Student edit screen se batch assign karein.');await loadStudents();await loadOverview();return;}
 }
 $('studentForm').reset();$('studentFormStatus').textContent='Student registered successfully.'+(selectedBatch?' Batch bhi assign ho gaya.':'');
 await loadStudentOptions();await loadStudents();await loadCourseEnrollmentOptions();await loadOverview();
 });
 async function loadCourseEnrollmentOptions(){
  const student=$('courseEnrollStudent'),offering=$('courseEnrollOffering');
  const [er,or]=await Promise.all([client.from('enrollments').select('id,student_person_id,session_id,class_id,section_id,roll_no,people!enrollments_student_person_id_fkey(full_name)').eq('status','active').order('created_at',{ascending:false}).limit(1000),client.from('class_subjects').select('id,session_id,class_id,section_id,subjects(code,name),academic_sessions(name),sections(name),academic_semesters(name)').eq('is_active',true).order('created_at',{ascending:false}).limit(1000)]);
  if(er.error||or.error){$('courseEnrollmentStatus').textContent='Options unavailable: '+(er.error?.message||or.error?.message);return;}
  const rows=er.data||[],offers=or.data||[];
  student.innerHTML='<option value="">Select admitted student</option>'+rows.map(x=>'<option value="'+x.id+'" data-session="'+x.session_id+'" data-class="'+x.class_id+'" data-section="'+x.section_id+'">'+esc(x.people?.full_name)+' · '+esc(x.roll_no||'No roll number')+'</option>').join('');
  student.onchange=()=>{const d=student.selectedOptions[0]?.dataset;const matching=d?offers.filter(x=>x.session_id===d.session&&x.class_id===d.class&&x.section_id===d.section):[];offering.innerHTML='<option value="">Select matching course</option>'+matching.map(x=>'<option value="'+x.id+'">'+esc(x.subjects?.code)+' · '+esc(x.subjects?.name)+' — '+esc(x.academic_semesters?.name||'No semester')+'</option>').join('');if(d&&!matching.length)offering.innerHTML='<option value="">No active offering matches this section</option>';};
  student.onchange();await loadCourseEnrollmentList();
 }
 async function loadCourseEnrollmentList(){
  const box=$('courseEnrollmentList');const {data,error}=await client.from('course_enrollments').select('id,status,enrollments!inner(roll_no,people!enrollments_student_person_id_fkey(full_name)),class_subjects!inner(subjects(code,name),academic_semesters(name),academic_sessions(name),sections(name))').order('created_at',{ascending:false}).limit(300);
  if(error){box.textContent='Course enrollment list unavailable: '+error.message;return;}
  box.innerHTML=data?.length?'<table class="table table-sm"><thead><tr><th>Student</th><th>Course</th><th>Semester</th><th>Section / session</th><th>Status</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.enrollments?.people?.full_name)+' · '+esc(x.enrollments?.roll_no||'')+'</td><td>'+esc(x.class_subjects?.subjects?.code)+' · '+esc(x.class_subjects?.subjects?.name)+'</td><td>'+esc(x.class_subjects?.academic_semesters?.name||'—')+'</td><td>'+esc(x.class_subjects?.sections?.name)+' / '+esc(x.class_subjects?.academic_sessions?.name)+'</td><td>'+esc(x.status)+'</td></tr>').join('')+'</tbody></table>':'No course enrollments yet.';
 }
 $('courseEnrollmentForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type="submit"]');b.disabled=true;$('courseEnrollmentStatus').textContent='Validating course and student section…';const {data:ctx,error:ctxError}=await client.rpc('get_my_access_context');const ac=Array.isArray(ctx)?ctx[0]:ctx;if(ctxError||!ac?.person_id){b.disabled=false;$('courseEnrollmentStatus').textContent='Could not verify staff identity.';return;}const {error}=await client.from('course_enrollments').insert({enrollment_id:$('courseEnrollStudent').value,class_subject_id:$('courseEnrollOffering').value,created_by:ac.person_id});b.disabled=false;if(error){$('courseEnrollmentStatus').textContent='Enrollment failed: '+error.message;return;}$('courseEnrollmentStatus').textContent='Student enrolled in course and semester.';await loadCourseEnrollmentList();});
 $('studentClass').addEventListener('change',loadStudentSections);$('studentFilter').addEventListener('input',loadStudents);
 if(accessContext?.is_super_admin!==true)$('academicSetupPanel').classList.add('hidden');
 $('sessionSetupForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('sessionSetupStatus').textContent='Saving session…';const start=$('setupSessionStart').value,end=$('setupSessionEnd').value;if(end<start){$('sessionSetupStatus').textContent='End date must be after start date.';b.disabled=false;return;}const {error}=await client.from('academic_sessions').insert({name:$('setupSessionName').value.trim(),starts_on:start,ends_on:end,status:$('setupSessionStatus').value});b.disabled=false;if(error){$('sessionSetupStatus').textContent='Could not create session: '+error.message;return;}e.currentTarget.reset();$('sessionSetupStatus').textContent='Session created.';await loadStudentOptions();});
 $('classSetupForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('classSetupStatus').textContent='Saving programme…';const {error}=await client.from('classes').insert({name:$('setupClassName').value.trim(),level:$('setupClassLevel').value.trim(),programme_code:$('setupProgrammeCode').value.trim()||null,sort_order:100,is_active:true});b.disabled=false;if(error){$('classSetupStatus').textContent='Could not create programme: '+error.message;return;}e.currentTarget.reset();$('classSetupStatus').textContent='Programme created.';await loadStudentOptions();});
 $('sectionSetupForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('sectionSetupStatus').textContent='Saving section…';const capacity=$('setupSectionCapacity').value;const {error}=await client.from('sections').insert({class_id:$('setupSectionClass').value,name:$('setupSectionName').value.trim(),capacity:capacity?Number(capacity):null,class_teacher_person_id:$('setupSectionTeacher').value||null,is_active:true});b.disabled=false;if(error){$('sectionSetupStatus').textContent='Could not create section: '+error.message;return;}e.currentTarget.reset();$('sectionSetupStatus').textContent='Section created.';await loadStudentOptions();});

  $('semesterSetupForm').addEventListener('submit',async e=>{
   e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('semesterSetupStatus').textContent='Saving semester…';
   const start=$('setupSemesterStart').value,end=$('setupSemesterEnd').value;
   if(end<start){b.disabled=false;$('semesterSetupStatus').textContent='End date must be on or after start date.';return;}
   const {error}=await client.from('academic_semesters').insert({session_id:$('setupSemesterSession').value,name:$('setupSemesterName').value.trim(),starts_on:start,ends_on:end,status:$('setupSemesterStatus').value});
   b.disabled=false;if(error){$('semesterSetupStatus').textContent='Could not create semester: '+error.message;return;}
   e.currentTarget.reset();$('semesterSetupStatus').textContent='Semester created.';await loadAcademicSetupOptions();
  });
  async function loadBatchOptions(){
   const [ss,cc,bb]=await Promise.all([client.from('academic_sessions').select('id,name').order('starts_on',{ascending:false}),client.from('classes').select('id,name').eq('is_active',true).order('sort_order'),client.from('academic_batches').select('id,name,session_id,class_id,section_id,starts_on,ends_on,status,capacity,sections(name),classes(name),academic_sessions(name)').order('starts_on',{ascending:false})]);
   $('batchSession').innerHTML='<option value="">Select session</option>'+(ss.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
   $('batchClass').innerHTML='<option value="">Select programme</option>'+(cc.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
   $('batchClass').onchange=async()=>{const {data}=await client.from('sections').select('id,name').eq('class_id',$('batchClass').value).eq('is_active',true).order('name');$('batchSection').innerHTML='<option value="">Select section</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');};
   $('batchDirectory').innerHTML=bb.error?'Batch list unavailable: '+esc(bb.error.message):bb.data?.length?'<table class="table table-sm"><thead><tr><th>Batch</th><th>Session</th><th>Programme / section</th><th>Dates</th><th>Status</th></tr></thead><tbody>'+bb.data.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.academic_sessions?.name)+'</td><td>'+esc(x.classes?.name)+' / '+esc(x.sections?.name)+'</td><td>'+esc(x.starts_on)+' – '+esc(x.ends_on)+'</td><td>'+esc(x.status)+'</td></tr>').join('')+'</tbody></table>':'No batches created yet.';
  }
  $('batchSetupForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type="submit"]');b.disabled=true;const {data:ctx,error:ce}=await client.rpc('get_my_access_context');const ac=Array.isArray(ctx)?ctx[0]:ctx;if(ce||!ac?.person_id){b.disabled=false;$('batchSetupStatus').textContent='Could not verify staff identity.';return;}const payload={session_id:$('batchSession').value,class_id:$('batchClass').value,section_id:$('batchSection').value,name:$('batchName').value.trim(),starts_on:$('batchStart').value,ends_on:$('batchEnd').value,capacity:$('batchCapacity').value?Number($('batchCapacity').value):null,status:$('batchStatus').value,created_by:ac.person_id};const {error}=await client.from('academic_batches').insert(payload);b.disabled=false;if(error){$('batchSetupStatus').textContent='Batch creation failed: '+error.message;return;}e.currentTarget.reset();$('batchSetupStatus').textContent='Batch created.';await loadBatchOptions();});
  async function loadAcademicSetupOptions(){
   const [ss,cc,sub,staff,sem]=await Promise.all([
    client.from('academic_sessions').select('id,name,status').order('starts_on',{ascending:false}),
    client.from('classes').select('id,name').eq('is_active',true).order('sort_order'),
    client.from('subjects').select('id,code,name').eq('is_active',true).order('code'),
    client.from('staff_profiles').select('person_id,people!inner(full_name)').eq('status','active').order('created_at',{ascending:false}),
    client.from('academic_semesters').select('id,name,session_id').order('starts_on',{ascending:false})
   ]);
   const opts=(rows,fn,empty)=>rows?.length?rows.map(fn).join(''):'<option value="">'+empty+'</option>';
   $('offeringSession').innerHTML='<option value="">Select session</option>'+opts(ss.data,x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+esc(x.status)+'</option>','No sessions');
   $('setupSemesterSession').innerHTML='<option value="">Select session</option>'+opts(ss.data,x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>','No sessions');
   $('offeringSemester').innerHTML='<option value="">No semester selected</option>'+opts(sem.data,x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>','No semesters');
   $('offeringClass').innerHTML='<option value="">Select programme</option>'+opts(cc.data,x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>','No programmes');
   $('offeringSection').innerHTML='<option value="">Select programme first</option>';
   $('offeringSubject').innerHTML='<option value="">Select course</option>'+opts(sub.data,x=>'<option value="'+x.id+'">'+esc(x.code)+' · '+esc(x.name)+'</option>','No courses');
   $('offeringTeacher').innerHTML='<option value="">Not assigned</option>'+opts(staff.data,x=>'<option value="'+x.person_id+'">'+esc(x.people?.full_name||'Staff')+'</option>','No active tutors');
   const err=[ss,cc,sub,staff,sem].find(x=>x.error);if(err)$('offeringSetupStatus').textContent='Some setup lists could not load: '+err.error.message;await loadBatchOptions();
  }
  $('offeringClass').addEventListener('change',async()=>{
   const id=$('offeringClass').value;$('offeringSection').innerHTML='<option value="">Loading sections…</option>';
   if(!id){$('offeringSection').innerHTML='<option value="">Select programme first</option>';return;}
   const {data,error}=await client.from('sections').select('id,name').eq('class_id',id).eq('is_active',true).order('name');
   $('offeringSection').innerHTML=error?'<option value="">Could not load sections</option>':'<option value="">Select study group</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
  });
  $('subjectSetupForm').addEventListener('submit',async e=>{
   e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('subjectSetupStatus').textContent='Saving course…';
   const {error}=await client.from('subjects').insert({code:$('setupSubjectCode').value.trim().toUpperCase(),name:$('setupSubjectName').value.trim(),is_active:true});
   b.disabled=false;if(error){$('subjectSetupStatus').textContent='Could not create course: '+error.message;return;}
   e.currentTarget.reset();$('subjectSetupStatus').textContent='Course created successfully.';await loadAcademicSetupOptions();
  });
  $('offeringSetupForm').addEventListener('submit',async e=>{
   e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;$('offeringSetupStatus').textContent='Assigning course…';
   const payload={session_id:$('offeringSession').value,semester_id:$('offeringSemester').value||null,class_id:$('offeringClass').value,section_id:$('offeringSection').value,subject_id:$('offeringSubject').value,teacher_person_id:$('offeringTeacher').value||null,weekly_periods:Number($('offeringPeriods').value||0),is_active:true};
   const {error}=await client.from('class_subjects').insert(payload);
   b.disabled=false;if(error){$('offeringSetupStatus').textContent='Could not assign course: '+error.message;return;}
   $('offeringSetupStatus').textContent='Course assigned to programme, study group and session.';await loadAcademicSetupOptions();
  });

  async function loadCourseAssignments(){
   const body=$('courseAssignmentsBody');body.innerHTML='<tr><td colspan="7" class="text-muted">Loading…</td></tr>';
   const {data,error}=await client.from('class_subjects').select('id,session_id,semester_id,class_id,section_id,subject_id,teacher_person_id,weekly_periods,is_active,academic_sessions(name),classes(name),sections(name),subjects(code,name),people!class_subjects_teacher_person_id_fkey(full_name)').order('created_at',{ascending:false}).limit(500);
   if(error){body.innerHTML='<tr><td colspan="7" class="text-danger">Could not load: '+esc(error.message)+'</td></tr>';return;}
   if(!data?.length){body.innerHTML='<tr><td colspan="7" class="text-muted">No course assignments yet.</td></tr>';return;}
   body.innerHTML=data.map(x=>'<tr><td><strong>'+esc(x.subjects?.code||'')+'</strong><br>'+esc(x.subjects?.name||'')+'</td><td>'+esc(x.classes?.name||'')+' / '+esc(x.sections?.name||'')+'</td><td>'+esc(x.academic_sessions?.name||'')+'</td><td>'+esc(x.people?.full_name||'Not assigned')+'</td><td>'+x.weekly_periods+'</td><td><span class="badge '+(x.is_active?'text-bg-success':'text-bg-secondary')+'">'+(x.is_active?'Active':'Inactive')+'</span></td><td><button class="btn btn-sm btn-outline-primary" type="button" data-edit-offering="'+x.id+'">Edit</button></td></tr>').join('');
   body.querySelectorAll('[data-edit-offering]').forEach(b=>b.addEventListener('click',()=>openCourseAssignmentEditor(data.find(x=>x.id===b.dataset.editOffering))));
  }
  async function fillOfferingSelects(){
   const [ss,cc,se,sub,staff]=await Promise.all([
    client.from('academic_sessions').select('id,name').order('starts_on',{ascending:false}),
    client.from('classes').select('id,name').eq('is_active',true).order('sort_order'),
    client.from('sections').select('id,name,class_id').eq('is_active',true).order('name'),
    client.from('subjects').select('id,code,name').eq('is_active',true).order('code'),
    client.from('staff_profiles').select('person_id,people!inner(full_name)').eq('status','active').order('created_at',{ascending:false})
   ]);
   const set=(id,rows,label,fn)=>$(id).innerHTML='<option value="">'+label+'</option>'+(rows||[]).map(fn).join('');
   set('editOfferingSession',ss.data,'Select session',x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>');
   const sems=await client.from('academic_semesters').select('id,name,session_id').order('starts_on',{ascending:false});
   set('editOfferingSemester',sems.data,'No semester',x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>');
   set('editOfferingClass',cc.data,'Select programme',x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>');
   set('editOfferingSubject',sub.data,'Select course',x=>'<option value="'+x.id+'">'+esc(x.code)+' · '+esc(x.name)+'</option>');
   set('editOfferingTeacher',staff.data,'Not assigned',x=>'<option value="'+x.person_id+'">'+esc(x.people?.full_name||'Staff')+'</option>');
   $('editOfferingClass').dataset.sections=JSON.stringify(se.data||[]);
  }
  async function openCourseAssignmentEditor(row){
   if(!row)return;await fillOfferingSelects();
   $('editOfferingId').value=row.id;$('editOfferingSession').value=row.session_id;$('editOfferingSemester').value=row.semester_id||'';$('editOfferingClass').value=row.class_id;$('editOfferingSubject').value=row.subject_id;$('editOfferingTeacher').value=row.teacher_person_id||'';$('editOfferingPeriods').value=row.weekly_periods;$('editOfferingActive').value=String(row.is_active);
   const sections=JSON.parse($('editOfferingClass').dataset.sections||'[]').filter(x=>x.class_id===row.class_id);
   $('editOfferingSection').innerHTML='<option value="">Select section</option>'+sections.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');$('editOfferingSection').value=row.section_id;
   $('courseAssignmentEdit').classList.remove('hidden');$('editOfferingStatus').textContent='';$('courseAssignmentEdit').scrollIntoView({behavior:'smooth',block:'center'});
  }
  $('editOfferingClass').addEventListener('change',()=>{const rows=JSON.parse($('editOfferingClass').dataset.sections||'[]').filter(x=>x.class_id===$('editOfferingClass').value);$('editOfferingSection').innerHTML='<option value="">Select section</option>'+rows.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');});
  $('courseAssignmentEdit').addEventListener('submit',async e=>{
   e.preventDefault();const b=e.currentTarget.querySelector('button[type="submit"]');b.disabled=true;$('editOfferingStatus').textContent='Saving…';
   const payload={session_id:$('editOfferingSession').value,semester_id:$('editOfferingSemester').value||null,class_id:$('editOfferingClass').value,section_id:$('editOfferingSection').value,subject_id:$('editOfferingSubject').value,teacher_person_id:$('editOfferingTeacher').value||null,weekly_periods:Number($('editOfferingPeriods').value),is_active:$('editOfferingActive').value==='true'};
   const {error}=await client.from('class_subjects').update(payload).eq('id',$('editOfferingId').value);
   b.disabled=false;if(error){$('editOfferingStatus').textContent='Save failed: '+error.message;return;}
   $('editOfferingStatus').textContent='Assignment updated.';await loadCourseAssignments();await loadAcademicSetupOptions();
  });
  $('cancelOfferingEdit').addEventListener('click',()=>$('courseAssignmentEdit').classList.add('hidden'));
  $('refreshCourseAssignments').addEventListener('click',loadCourseAssignments);


 $('staffJoined').value=new Date().toISOString().slice(0,10);
 $('staffForm').addEventListener('submit',async e=>{
  e.preventDefault();if(accessContext?.is_super_admin!==true){$('staffFormStatus').textContent='Admin access required.';return;}
  const b=$('staffSave');b.disabled=true;b.textContent='Creating…';$('staffFormStatus').textContent='Validating and saving staff record…';
  const args={p_full_name:$('staffName').value.trim(),p_email:$('staffEmail').value.trim()||null,p_phone:$('staffPhone').value.trim()||null,p_employee_no:$('staffNo').value.trim().toUpperCase(),p_designation:$('staffDesignation').value.trim(),p_department:$('staffDepartment').value.trim()||null,p_employment_type:$('staffEmployment').value,p_joined_on:$('staffJoined').value,p_qualification:$('staffQualification').value.trim()||null};
  const {data,error}=await client.rpc('create_staff_record',args);
  b.disabled=false;b.textContent='Create staff record';
  if(error){$('staffFormStatus').textContent='Could not create: '+error.message;return;}
  $('staffForm').reset();$('staffJoined').value=new Date().toISOString().slice(0,10);$('staffFormStatus').textContent='Staff record created successfully. Person ID: '+data;
  await loadStaff();await loadOverview();
 });
 $('staffRefresh').addEventListener('click',loadStaff);
 client.auth.getSession().then(({data})=>data.session?showApp(data.session):showLogin());
 client.auth.onAuthStateChange((_event,session)=>session?showApp(session):showLogin());
})();
