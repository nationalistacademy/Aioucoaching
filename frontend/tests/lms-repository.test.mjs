import test from "node:test";
import assert from "node:assert/strict";
import {createLmsRepository} from "../src/data/lmsRepository.js";

function fakeClient(){
  const calls=[];
  const rpcCalls=[];
  const authCalls=[];
  const response={data:[],error:null};
  function from(table){
    const call={table,operations:[]};
    calls.push(call);
    const builder={
      select(...args){call.operations.push(["select",...args]);return builder;},
      eq(...args){call.operations.push(["eq",...args]);return builder;},
      order(...args){call.operations.push(["order",...args]);return builder;},
      limit(...args){call.operations.push(["limit",...args]);return builder;},
      upsert(...args){call.operations.push(["upsert",...args]);return builder;},
      single(){return Promise.resolve({data:{id:"row-1"},error:null});},
      maybeSingle(){return Promise.resolve({data:null,error:null});},
      then(resolve,reject){return Promise.resolve(response).then(resolve,reject);}
    };
    return builder;
  }
  const auth={};
  for(const method of ["getUser","signInWithPassword","signUp","resetPasswordForEmail","updateUser","signOut"]){
    auth[method]=(...args)=>{authCalls.push([method,...args]);return Promise.resolve({data:{user:{id:"student-1"},session:null},error:null});};
  }
  const client={from,rpc:(...args)=>{rpcCalls.push(args);return Promise.resolve({data:{attempt_id:"attempt-1"},error:null});},auth};
  return {client,calls,rpcCalls,authCalls};
}

test("repository requires an injected configured client and contains no implicit project config",()=>{
  assert.throws(()=>createLmsRepository(null),/client must be injected/);
  const {client}=fakeClient();
  const repository=createLmsRepository(client);
  assert.deepEqual(Object.keys(repository),["auth","students"]);
});

test("dashboard reads student-owned records using the existing user scopes",async()=>{
  const fake=fakeClient();
  const repository=createLmsRepository(fake.client);
  const result=await repository.students.getDashboard("student-1");
  assert.deepEqual(Object.keys(result),["profile","semesters","academicRecords","studyPlans","publishedCourses","enrollments"]);
  const tables=fake.calls.map(call=>call.table);
  for(const table of ["profiles","semesters","academic_records","study_plans","courses","enrollments"])assert.ok(tables.includes(table));
  for(const table of ["semesters","academic_records","study_plans"]){
    assert.ok(fake.calls.find(call=>call.table===table).operations.some(op=>op[0]==="eq"&&op[1]==="user_id"&&op[2]==="student-1"));
  }
  assert.ok(fake.calls.find(call=>call.table==="enrollments").operations.some(op=>op[0]==="eq"&&op[1]==="student_id"&&op[2]==="student-1"));
  assert.ok(fake.calls.find(call=>call.table==="courses").operations.some(op=>op[0]==="eq"&&op[1]==="is_published"&&op[2]===true));
});

test("course view retains published-course and active-enrollment filters",async()=>{
  const fake=fakeClient();
  await createLmsRepository(fake.client).students.getCourse({courseId:"course-1",userId:"student-1"});
  const course=fake.calls.find(call=>call.table==="courses");
  const enrollment=fake.calls.find(call=>call.table==="enrollments");
  assert.ok(course.operations.some(op=>op[0]==="eq"&&op[1]==="published"&&op[2]===true));
  for(const [key,value] of [["course_id","course-1"],["student_id","student-1"],["status","active"]]){
    assert.ok(enrollment.operations.some(op=>op[0]==="eq"&&op[1]===key&&op[2]===value));
  }
});

test("lesson progress is scoped to the signed-in student and uses the existing upsert key",async()=>{
  const fake=fakeClient();
  const repository=createLmsRepository(fake.client);
  await repository.students.getLesson({lessonId:"lesson-1",userId:"student-1"});
  const read=fake.calls.find(call=>call.table==="lesson_progress");
  assert.ok(read.operations.some(op=>op[0]==="eq"&&op[1]==="student_id"&&op[2]==="student-1"));
  await repository.students.setLessonCompleted({lessonId:"lesson-1",userId:"student-1",completed:true});
  const write=fake.calls.find(call=>call.table==="lesson_progress"&&call.operations.some(op=>op[0]==="upsert"));
  assert.deepEqual(write.operations.find(op=>op[0]==="upsert")[2],{onConflict:"student_id,lesson_id"});
});

test("quiz submission uses the trusted grading RPC and results are student-scoped",async()=>{
  const fake=fakeClient();
  const repository=createLmsRepository(fake.client);
  await repository.students.getQuiz({quizId:"quiz-1",userId:"student-1"});
  const questions=fake.calls.find(call=>call.table==="quiz_questions");
  assert.ok(questions.operations.some(op=>op[0]==="select"&&op[1]==="id,question,options,sort_order,points"));
  await repository.students.submitQuizAttempt({quizId:"quiz-1",answers:[{question_id:"q1",answer:"A"}]});
  assert.deepEqual(fake.rpcCalls[0],["submit_quiz_attempt",{p_quiz_id:"quiz-1",p_answers:[{question_id:"q1",answer:"A"}]}]);
  await repository.students.getQuizResult({attemptId:"attempt-1",userId:"student-1"});
  const result=fake.calls.find(call=>call.table==="quiz_attempts");
  assert.ok(result.operations.some(op=>op[0]==="eq"&&op[1]==="student_id"&&op[2]==="student-1"));
});

test("auth adapter delegates to Supabase Auth without storing credentials",async()=>{
  const fake=fakeClient();
  const repository=createLmsRepository(fake.client);
  await repository.auth.signIn("student@example.test","example-password");
  await repository.auth.signUp({email:"student@example.test",password:"example-password",fullName:"Test Student",emailRedirectTo:"https://preview.example.test"});
  await repository.auth.requestPasswordReset("student@example.test","https://preview.example.test/reset");
  await repository.auth.updatePassword("new-example-password");
  await repository.auth.signOut();
  assert.deepEqual(fake.authCalls.map(call=>call[0]),["signInWithPassword","signUp","resetPasswordForEmail","updateUser","signOut"]);
  assert.equal(fake.authCalls[1][1].options.data.full_name,"Test Student");
});
