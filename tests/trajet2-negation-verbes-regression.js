const assert = require("node:assert/strict");
const fs = require("node:fs");
const engine = require("../exercise-variants.js");
const policy = require("../exercise-policy.js");

const app = fs.readFileSync("app.js","utf8");
const bank = JSON.parse(fs.readFileSync("data/exercise-variants.json","utf8"));
const course = JSON.parse(fs.readFileSync("data/course.json","utf8"));
const home = fs.readFileSync("index.html","utf8");
const teacherHtml = fs.readFileSync("teacher.html","utf8");
const teacher = fs.readFileSync("teacher.js","utf8");
const unit = course.trajectories[1];
const goals = unit.items.filter(item=>item.lesson==="La négation");
const variants = bank.variants.filter(item=>item.trajectory==="Trajet 2" && item.kind==="grammar");
const id = n => "uf1-item-"+String(n).padStart(6,"0");

assert.equal(unit.items.length,148,"Do not change Trajet 2 course goals");
assert.equal(goals.length,5,"Five stable negation goals");
assert.deepEqual(goals.map(row=>row.id),[276,277,278,279,280].map(id));
assert.deepEqual(engine.validateBank(bank,course),{variants:1797,permanentItems:1036});
assert.equal(variants.length,60);

for (const variant of variants) {
  const question = engine.compileVariant(variant,course);
  const accepted = variant.scoring === "multi_gap"
    ? variant.gaps.map(gap=>gap.accepted_answers[0])
    : variant.accepted_answers[0];
  assert.equal(engine.grade(question,accepted).correct,true,variant.id+" must grade its model answer");
}
for (const [category,count] of [
  ["ne ... pas",14],["ne ... plus",9],["ne ... jamais",9],
  ["article après négation",14],["négation avec être",4]
]) {
  const goal = goals.find(row=>row.category===category);
  const list=engine.eligibleVariants(bank,course,{
    trajectory:"Trajet 2",top_category:"Atelier Grammaire",lesson:"La négation",
    block:"À retenir",subsection:goal.subsection,category
  },[goal.id]);
  assert.equal(list.length,count,category+" exercise coverage");
}
for (const name of ["T2-GRAM-JAM-002","T2-GRAM-JAM-004","T2-GRAM-JAM-005"]) {
  const variant=variants.find(v=>v.id===name);
  assert.ok(variant.gaps.every(g=>g.targets[0]===id(278)),name+" must credit jamais, not pas");
}
for (const [name,target] of [
  ["T2-GRAM-MIX-007",id(277)],["T2-GRAM-MIX-008",id(278)]
]) {
  const variant=variants.find(v=>v.id===name);
  assert.ok(variant.gaps.every(g=>g.targets[0]===target),name+" must credit the actual rule");
}
for (const suffix of ["009","010","011","012"]) {
  const variant=variants.find(v=>v.id==="T2-GRAM-ART-"+suffix);
  assert.equal(engine.compileVariant(variant,course).stableItemId,id(279),
    "A Trajet 2 task must use its own primary goal");
  assert.equal(variant.gaps[1].targets[0],id(279));
  assert.match(variant.gaps[0].targets[0],/^uf1-item-0001(26|28|32)$/);
}
for (const variant of variants.filter(v=>/^T2-GRAM-MIX-00[1-6]$/.test(v.id))) {
  assert.doesNotMatch(variant.prompt,/\(ne\s*\.{3}/i,
    variant.id+" must not give away the negation form");
  assert.match(variant.prompt,/Nee,/,
    variant.id+" must clarify pas/plus/jamais through its meaning");
}
assert.match(variants.find(v=>v.id==="T2-GRAM-JAM-008").prompt,/Vous deux/,
  "Vous must be identified as plural");
assert.doesNotMatch(variants.find(v=>v.id==="T2-GRAM-PLUS-005").prompt,/cohabitons/,
  "Avoid non-textbook verb cohabiter");
assert.doesNotMatch(variants.find(v=>v.id==="T2-GRAM-MIX-009").prompt,/aucune/,
  "Do not require an unknown negation");
for (const suffix of ["013","014"]) {
  const variant=variants.find(v=>v.id==="T2-GRAM-ART-"+suffix);
  assert.match(variant.accepted_answers[0],/d[’'](ami|amis)/);
  const q=engine.compileVariant(variant,course);
  assert.equal(engine.grade(q,variant.accepted_answers[0].replace(/d[’'](ami)/,"de $1")).correct,false);
}
const formOptions=policy.options(goals,bank,course,{
  trajectory:"Trajet 2",top_category:"Atelier Grammaire",lesson:"La négation"
});
assert.ok(formOptions.some(x=>x.key==="grammar_context"));
assert.ok(formOptions.some(x=>x.key==="grammar_mixed"));
assert.ok(policy.candidates(goals,bank,course).some(v=>v.id==="T2-GRAM-ART-009"),
  "Task selection should offer a contrast with a prerequired article target");

function body(start,end) {
  const from=app.indexOf(start),until=app.indexOf(end,from+start.length);
  assert.ok(from>=0 && until>from,"Missing app helper "+start);
  return app.slice(from,until);
}
const makeQuestion=(base,prompt,answers,instruction,context)=>({
  ...base,prompt,answers:[...new Set(answers)],instruction,context:context||""
});
const source=body("function buildQuestions(items, exerciseKey) {","\nfunction grammarRuleQuestion(");
const build=new Function("window","state","makeQuestion","mergeEquivalentQuestions",
  "answerList","dutchAnswers","unique","trajet2FamilyQuestions",
  "isDynamicNumberItem","buildDynamicNumberQuestions","allCourseItems",
  source+"\nreturn { buildQuestions, trajet2DutchConjugationPrompt };")(
  {},{data:course,variantBank:bank},makeQuestion,values=>values,
  answer=>[answer],answer=>[answer],values=>values,()=>[],()=>false,()=>[],()=>[]
);
const verbItems=unit.items.filter(item=>item.type==="verb").map(item=>({...item,_trajectoryIndex:1,_id:item.id}));
assert.equal(verbItems.length,15,"All 15 Trajet 2 verbs must stay in scope");
const dutch=build.buildQuestions(verbItems,"verb-nl-conj");
assert.equal(dutch.length,135,"All 15 verbs x 9 concrete subject forms must be available");
for (const question of dutch) {
  assert.match(question.instruction,/Vertaal en vervoeg/);
  assert.ok(!question.prompt.includes(question.item.infinitive),
    "Dutch question must not give away French infinitive: "+question.prompt);
  assert.match(question.answers[0],/^(je|tu|il|elle|on|nous|vous|ils|elles) /);
}
const lookup=(infinitive,person)=>dutch.find(q=>q.item.infinitive===infinitive && q.itemVariant===person);
assert.deepEqual([lookup("partir","je").prompt,lookup("partir","je").answers[0]],["ik vertrek","je pars"]);
assert.deepEqual([lookup("choisir","nous").prompt,lookup("choisir","nous").answers[0]],["wij kiezen","nous choisissons"]);
assert.deepEqual([lookup("finir","elles").prompt,lookup("finir","elles").answers[0]],
  ["zij eindigen (alleen meisjes)","elles finissent"]);
assert.deepEqual([lookup("réfléchir","tu").prompt,lookup("réfléchir","tu").answers[0]],
  ["jij denkt na","tu réfléchis"]);
assert.deepEqual([lookup("sortir","on").prompt,lookup("sortir","on").answers[0]],
  ["men gaat uit","on sort"]);
// The teacher's Dutch-only task choice uses the same 135 Dutch prompts.
const verbScope={trajectory:"Trajet 2",top_category:"Atelier Verbes"};
const verbOption=policy.options(verbItems,bank,course,verbScope).find(row=>row.key==="verb_conjugation");
assert.equal(verbOption.courseCount,135);
const taskMetadata=policy.read(policy.write("",["verb_conjugation"],{size:20,scope:verbScope}));
const taskEntries=policy.pool(verbItems,bank,course,taskMetadata.forms,taskMetadata.poolSettings.scope);
assert.equal(taskEntries.length,15);
assert.ok(taskEntries.every(entry=>entry.direct==="verb_conjugation" && !entry.variant));
assert.equal(taskEntries.flatMap(entry=>build.buildQuestions([entry.item],"verb-nl-conj")).length,135);
assert.match(teacher,/Werkwoorden: Nederlands → Frans \(vertalen en vervoegen\)/);
assert.match(app,/verb_conjugation:'verb-nl-conj'/);
assert.match(teacherHtml,/teacher\.js\?v=20261127-negation-verbes-1-task-nl-1/);

const earlier = course.trajectories[0].items.find(item=>item.type==="verb");
const earlierQuestions=build.buildQuestions([{...earlier,_id:earlier.id,_trajectoryIndex:0}],"verb-nl-conj");
assert.ok(earlierQuestions.length>0);
assert.match(earlierQuestions[0].prompt,/ — /,
  "Older Trajets keep their existing prompts");

const hint=new Function(body("function trajet2NegationHint(","\nfunction nearCorrectHint(")+
  "\nreturn trajet2NegationHint;")();
// All model answers and intentional alternatives must grade correctly.
for (const variant of variants.filter(v=>v.scoring==="single")) {
  const q=engine.compileVariant(variant,course);
  for (const answer of variant.accepted_answers) assert.equal(engine.grade(q,answer).correct,true,variant.id+" "+answer);
}
const brussels=engine.compileVariant(variants.find(v=>v.id==="T2-GRAM-MIX-001"),course);
for (const answer of ["n’habite plus à Bruxelles","Non, je n’habite plus à Bruxelles.","Non, je n'habite plus Bruxelles.","je n’habite plus Bruxelles"]) {
  assert.equal(engine.grade(brussels,answer).correct,true,answer);
}
for (const answer of ["je n’habite pas à Bruxelles","je habite plus à Bruxelles","je n’habites plus à Bruxelles","je n’habite plus en Bruxelles"]) {
  assert.equal(engine.grade(brussels,answer).correct,false,answer);
}
const prepWrong="Non, je n’habite plus en Bruxelles.";
assert.match(hint(brussels,prepWrong,engine.grade(brussels,prepWrong)).nl,/ontkenning is juist opgebouwd/);
const verbWrong="Non, je n’habites plus à Bruxelles.";
assert.match(hint(brussels,verbWrong,engine.grade(brussels,verbWrong)).nl,/vervoeging/);
const senseWrong="Non, je n’habite jamais à Bruxelles.";
assert.match(hint(brussels,senseWrong,engine.grade(brussels,senseWrong)).nl,/betekenis/);
assert.match(home,/app\.js\?v=20261127-negation-verbes-1-error-answers-1-review-2-reports-3/);
assert.match(teacher,/exercise-variants\.json\?v=20261127-negation-verbes-1-review-2-reports-3/);

for (const [suffix,answer,correct] of [
  ["MIX-003","Non, je n'aime pas de coca",false],
  ["MIX-003","Non, je n'aime pas du coca.",false],
  ["MIX-003","Non, je n'aime pas le cola.",true],
  ["ART-001","Il n'a pas de soeur.",true],
  ["ART-001","Il n'a pas une soeur",false],
  ["ETRE-001","Non ce n'est pas de prof sympa.",false],
  ["ETRE-001","Non ce n'est pas un prof sympa",true],
  ["ETRE-001","Non, ce n'est pas un professeur sympa.",true]
]) {
  const q=engine.compileVariant(variants.find(v=>v.id==="T2-GRAM-"+suffix),course);
  assert.equal(engine.grade(q,answer).correct,correct,answer);
}
const cola=engine.compileVariant(variants.find(v=>v.id==="T2-GRAM-MIX-003"),course);
assert.match(hint(cola,"Non, je n'aime pas de coca",engine.grade(cola,"Non, je n'aime pas de coca")).nl,/Na aimer/);
assert.ok(app.includes('placeholder="Bijvoorbeeld: in mijn boek staat…"></textarea>'));

// An old local task session can still contain the original spelling-only answer.
const sisterVariant=variants.find(v=>v.id==="T2-GRAM-ART-001");
const sister=engine.compileVariant(sisterVariant,course);
const staleSister={...sister,answers:["Il n’a pas de sœur."],taskPoolKey:sisterVariant.id,taskPoolQuestion:true};
const resumed={index:0,questions:[staleSister],attempt_count:3,task_pool_completed:[]};
assert.equal(engine.grade(staleSister,"Il n'a pas de soeur.").correct,true);
const refreshSaved=new Function("window","state","saved",app.slice(app.indexOf("function refreshSavedNegationQuestions("),app.indexOf("function restoreActiveSession("))+"\nrefreshSavedNegationQuestions(saved);");
refreshSaved({MonParcoursExerciseVariants:engine},{variantBank:bank,data:course},resumed);
assert.deepEqual(resumed.questions[0].answers,sister.answers);
assert.equal(resumed.attempt_count,3);
assert.equal(resumed.questions[0].taskPoolKey,sisterVariant.id);
assert.equal(engine.grade(resumed.questions[0],"Il n'a pas de soeur.").correct,true);
assert.equal(engine.grade(resumed.questions[0],"Il n'a pas une soeur.").correct,false);
assert.match(home,/exercise-variants\.js\?v=20261127-negation-verbes-1-resume-4/);
assert.match(home,/app\.js\?v=20261127-negation-verbes-1-error-answers-1-review-2-reports-3-resume-4/);

// Check elision for all two-gap negation exercises (not article contrasts).
for (const v of variants.filter(v=>v.scoring==="multi_gap"&&!v.id.includes("-ART-"))) {
  const match=v.prompt.match(/___\s+([\p{L}]+)\s+___/u);
  assert.ok(match,v.id);
  const elision=/^[aeiouyàâéèêëîïôùûüœh]/i.test(match[1]);
  assert.equal(v.gaps[0].accepted_answers[0],elision?"n’":"ne",v.id);
}
const habitons=engine.compileVariant(variants.find(v=>v.id==="T2-GRAM-PLUS-005"),course);
assert.equal(engine.grade(habitons,["n'","plus"]).correct,true);
assert.equal(engine.grade(habitons,["ne","plus"]).correct,false);
assert.ok(app.includes('!currentRoundItemState(session, question)'));
assert.ok(app.includes('if (!question || !submit || submit.hidden || submit.disabled) return;'));
assert.ok(app.includes('console.error("Answer check failed", error)'));

const article=variants.find(v=>v.id==="T2-GRAM-ART-009");
const articleQ=engine.compileVariant(article,course);
const articleWrong=engine.grade(articleQ,["des","des"]);
assert.match(hint(articleQ,["des","des"],articleWrong).nl,/un\/une\/des/);
const plus=variants.find(v=>v.id==="T2-GRAM-PLUS-002");
const plusQ=engine.compileVariant(plus,course);
assert.match(hint(plusQ,["n'","pas"],engine.grade(plusQ,["n'","pas"])).nl,/klinker/);

const mixed=new Function("currentTrajectory","currentUnit","state","curatedVariantsForUnit","window",
  body("function curatedVariantsForScope(","\nfunction curatedKeysForScope(")+
  "\nreturn curatedVariantsForScope;")(
  ()=>unit,()=>unit.units.find(row=>row.title==="La négation"),
  {selectedScope:{category:"Mélange"},variantBank:bank,data:course},
  ()=>variants,{MonParcoursExerciseVariants:engine}
);
assert.equal(mixed("curated-grammar",{category:"Mélange"}).length,14,
  "Mixed practice must be offered as its own scope");
assert.match(app,/scopeChoiceCard\(unit, "", "", "Mélange"/);
assert.match(app,/const defaultExercise = !assignment && unit.top_category === "Atelier Verbes"/);
assert.match(app,/question.variantKind === "grammar"/,
  "Grammar feedback should be next to the input");
assert.match(app,/if \(!round.items\[result.item_id\]\) return;/,
  "Other trajectory prerequisites cannot become new assigned round goals");
assert.match(home,/app\.js\?v=20261127-negation-verbes-1/);
assert.match(home,/exercise-variants\.js\?v=20261127-negation-verbes-1/);
assert.match(home,/exercise-policy\.js\?v=20261127-negation-verbes-1/);
assert.match(teacherHtml,/teacher\.js\?v=20261127-negation-verbes-1/);
assert.match(teacher,/exercise-variants\.json\?v=20261127-negation-verbes-1/);

console.log("NEGATION + NL VERBS OK: 60 negation variants, 135 Dutch conjugation prompts, stable goals and tasks.");
