(()=>{'use strict';
const ASSISTANT_VERSION='0.3.0-preview';
const root=document.getElementById('as-work');
document.querySelector('#fpp-assistant .as-version').textContent='v'+ASSISTANT_VERSION;
let destination=root;
const el=(tag,txt,parent=destination)=>{const n=document.createElement(tag);n.textContent=txt;parent.appendChild(n);return n;};
const button=(txt,fn,parent=destination)=>{const n=el('button',txt,parent);n.type='button';n.className='btn btn-outline-primary me-2 mb-2';n.onclick=fn;return n;};
const questions=[
 ['What should this FPP device do?',['Main show player','Main show player coordinating FPP Remotes','Remote playing local sequences','Receive live lighting data','Not sure'],'Choose what this device is supposed to do, not the mode currently selected in FPP.'],
 ['How should this device deliver lighting output?',['Home network','Separate show network','Direct pixel outputs only','Both direct pixel ports and network controllers','No lighting outputs on this device','Not sure'],'Choose the intended lighting-output path. FPP will report its current network interfaces and saved outputs automatically.'],
 ['Where should music be played?',['On this device','On another player','No music','Not sure'],'Choose the planned audio responsibility. The Assistant cannot hear the show.']
];
const knowledge=window.AssistantKnowledge;
const expectedSymptoms=["My lights do not work","Some controllers do not respond","My remotes do not play","Music is missing","Show stops or freezes","Cannot upload from xLights","Only part of a prop lights"];
const validKnowledge=AssistantDiscovery.validWorkflowKnowledge(knowledge,expectedSymptoms)&&AssistantDiscovery.validDiagnosticKnowledge(knowledge,expectedSymptoms)&&AssistantDiscovery.validTriageKnowledge(knowledge,expectedSymptoms);
const guidanceFor=(symptom,option)=>validKnowledge?AssistantDiscovery.resolveWorkflow(knowledge,symptom,option):[];

function knowledgeUnavailable(){el('p','Troubleshooting knowledge is missing or invalid. Contact the plugin maintainer or restore an approved plugin release. No settings have been changed.');}
let generation=0, controller;
const home=document.getElementById('as-home');
function view(id){home.hidden=id!=='as-overview';root.hidden=id==='as-overview';for(const key of ['as-overview','as-setup','as-trouble','as-helper'])document.getElementById(key).setAttribute('aria-pressed',String(key===id));}
function nextRun(){destination=root;controller?.abort();controller=new AbortController();return ++generation;}
// Native FPP read contracts: keep the allowlist in one place.
const {FPP_READS,allowedRead,normalizeResponse}=AssistantDiscovery;
async function request(path){if(!allowedRead(path))return {error:'Unsupported read endpoint'};const parent=controller.signal;const local=new AbortController();const abort=()=>local.abort();parent.addEventListener('abort',abort,{once:true});if(parent.aborted)abort();const timer=setTimeout(abort,5000);try{const r=await fetch(path,{method:'GET',credentials:'same-origin',cache:'no-store',signal:local.signal,redirect:'error'});if(!r.ok)return {error:'HTTP '+r.status};return {data:await r.json()};}catch{return {error:parent.aborted?'Cancelled':'Timeout, network or JSON error'};}finally{clearTimeout(timer);parent.removeEventListener('abort',abort);}}
// Explicit read-only pilot: no arbitrary server URLs or commands, no cookies,
 // redirects, edit-session requests, remote computer probing or background polling.
async function readXlightsControllers(port,parent){
 if(!['49913','49914'].includes(port)||parent.aborted)return null;
 const local=new AbortController(),abort=()=>local.abort();
 parent.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,5000);
 try{
  const response=await fetch('http://127.0.0.1:'+port+'/xlDoAutomation',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cmd:'getControllers'}),
   credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:local.signal
  });
  if(!response.ok||!response.body)return null;
  const reader=response.body.getReader(),decoder=new TextDecoder();let text='',size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>2*1024*1024){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();
  return AssistantDiscovery.xlightsInventory(JSON.parse(text));
 }catch{return null;}finally{clearTimeout(timer);parent.removeEventListener('abort',abort);}
}
function setup(){
 view('as-setup');nextRun();let i=0,answers=[];
 function draw(){
  root.replaceChildren();
  if(i===questions.length){
   el('h3','Review your intended setup');
   questions.forEach((q,j)=>el('p',q[0]+' '+answers[j]));
   el('p',['Main show player','Main show player coordinating FPP Remotes'].includes(answers[0])?'Use Player mode for local sequence playback.':answers[0]==='Remote playing local sequences'?'Use Remote mode and upload matching sequences.':'Verify the appropriate operating mode for the intended input or playback role.');
   el('p','Next, the Assistant will read the available FPP settings, compare them with your intent, and explain discrepancies or unknowns. No settings will be changed.');
   button('Compare with current FPP',()=>diagnose('Setup review',[...answers]));
   button('Back',()=>{i--;draw();});button('Start over',setup);return;
  }
  const step=el('div','');step.className='as-step';el('p','Guided setup • '+Math.round(i/questions.length*100)+'% complete',step);
  const meter=el('progress','',step);meter.max=questions.length;meter.value=i;meter.setAttribute('aria-label','Setup progress');
  el('h3',`Step ${i+1} of ${questions.length}: ${questions[i][0]}`);
  el('p',questions[i][2]);
  const choices=el('div','');choices.className='as-choices';
  questions[i][1].forEach(v=>button(v,()=>{answers[i++]=v;draw();},choices));if(i)button('Back',()=>{i--;draw();});
 }
 draw();
}
function choiceSelect(parent,label,values,initial,onChange){
 const wrapper=el('label',label+': ',parent);const select=el('select','',wrapper);select.setAttribute('aria-label',label);
 values.forEach((v,i)=>{const option=el('option',v,select);option.value=String(i);});
 select.value=String(Math.max(0,values.indexOf(initial)));
 select.onchange=()=>onChange(values[Number(select.value)]);
 return select;
}
function patternControl(parent,initial,onChange){
 const patterns=knowledge.triage.patterns;
 const section=el('section','',parent);section.className='as-panel';
 const guidance=el('p','',section);
 function set(label){const pattern=patterns.find(p=>p.label===label)||patterns[0];guidance.textContent=pattern.guidance;onChange(pattern);}
 const select=choiceSelect(section,'When does the problem occur?',patterns.map(p=>p.label),initial?.label||patterns[0].label,set);
 section.insertBefore(select.parentNode,guidance);
 set(patterns[Number(select.value)].label);
}
function stageFor(id){return knowledge.triage.stages.find(s=>s.id===id);}
function scopeReport(scope){return scope?{observedStage:scope.stageLabel,failurePattern:scope.pattern?.label||'Not recorded'}:{};}
function showTriage(verbal=false){
 nextRun();root.replaceChildren();el('h3','Where are you seeing the problem?');
 if(!validKnowledge){knowledgeUnavailable();return;}
 el('p',verbal?'Ask the caller where the problem is observed. This is not a diagnosis. No local FPP checks will run.':'Select where the problem is observed, not where you assume the fault is. No FPP reads will run until you select a supported symptom and its intended context.');
 const choices=el('div','');choices.className='as-choices';choices.id='as-triage';
 for(const stage of knowledge.triage.stages){
  const b=button(stage.label,()=>showStage(stage.id,verbal),choices);
  b.className+=' as-stage-choice';
  b.setAttribute('aria-label',stage.label);el('small',stage.description,b);
 }
 if(verbal)button('Return to Helper',helper);
}
function showStage(stageId,verbal){
 nextRun();root.replaceChildren();
 if(!validKnowledge){knowledgeUnavailable();return;}
 const stage=stageFor(stageId);if(!stage){showTriage(verbal);return;}
 if(stage.symptoms.length===0&&stage.manual.length===1){manualTriage(stageId,stage.manual[0],verbal);return;}
 el('h3','What problem are you experiencing?');el('p','Observed stage: '+stage.label);el('p',stage.description);
 const choices=el('div','');choices.className='as-choices';
 stage.symptoms.forEach(symptom=>button(symptom,()=>selectSymptomContext(symptom,verbal,stageId),choices));
 stage.manual.forEach(id=>button(knowledge.triage.manual[id].label,()=>manualTriage(stageId,id,verbal),choices));
 button('Change observed stage',()=>showTriage(verbal));
}
function selectSymptomContext(symptom,verbal=false,stageId,previousPattern=null){
 nextRun();root.replaceChildren();el('h3',symptom);
 if(!validKnowledge){knowledgeUnavailable();return;}
 const stage=stageFor(stageId);if(!stage||!stage.symptoms.includes(symptom)){showTriage(verbal);return;}
 const profile=knowledge.diagnostics[symptom];
 el('p','Observed stage: '+stage.label);
 el('h4',profile.question);
 el('p',verbal?'Ask the caller about intended behavior. No local FPP checks will run.':'Choose the intended behavior or affected device, not a guessed cause. Only continue if this page belongs to the intended FPP; your selection starts read-only checks here.');
 let pattern=null;
 if(['Music is missing','Show stops or freezes'].includes(symptom))patternControl(root,previousPattern,value=>{pattern=value;});
 const choices=el('div','');choices.className='as-choices';
 profile.options.forEach(option=>button(option.label,()=>{
  const scope={stageId,stageLabel:stage.label,pattern};verbal?verbalSteps(symptom,option,scope):diagnose(symptom,[],option,scope);
 },choices));
 if(!verbal)button('Guide without local FPP reads',()=>{view('as-helper');selectSymptomContext(symptom,true,stageId,pattern);});
 button('Choose another problem',()=>showStage(stageId,verbal));
 button('Change observed stage',()=>showTriage(verbal));
}
function trouble(){view('as-trouble');showTriage(false);}
function manualTriage(stageId,id,verbal){
 nextRun();root.replaceChildren();
 if(!validKnowledge){knowledgeUnavailable();return;}
 const stage=stageFor(stageId),manual=knowledge.triage.manual[id];
 if(!stage||!stage.manual.includes(id)||!manual){showTriage(verbal);return;}
 el('h3',manual.label);el('p','Observed stage: '+stage.label);el('p',manual.description);
 el('p','Manual guidance only — no FPP API reads will run. No root cause is established.');
 const list=el('ol','');manual.steps.forEach(step=>el('li',step,list));
 let pattern=null,outcome=outcomeChoices[0],handoff=AssistantDiscovery.handoffRecord(),resetOutcome=()=>{},resetManualHandoff=()=>{};
 if(id==='timing'||id==='mixed')patternControl(root,null,value=>{pattern=value;resetOutcome();resetManualHandoff();});
 const actionArea=el('section','');actionArea.className='as-panel';resetManualHandoff=handoffControl(actionArea,value=>{handoff=value;resetOutcome();});
 resetOutcome=verificationControl(root,manual.verify,value=>{outcome=value;});
 button('Download manual guidance report',()=>downloadJson({symptom:manual.label,observedStage:stage.label,failurePattern:pattern?.label||'Not recorded',source:verbal?'Caller-reported manual guidance; no FPP API reads':'User-reported manual guidance; no FPP API reads',checks:manual.steps,reportedHandoff:handoff,userReportedVerification:outcome,limitations:'Guidance only; no automated diagnosis, root cause confirmation or actual device test.'},'fpp-assistant-manual-guidance.json'));
 el('h4','If you identify a more specific stage');
 const choices=el('div','');choices.className='as-choices';
 manual.handoffs.forEach(next=>button(stageFor(next).label,()=>showStage(next,verbal),choices));
 button('Change observed stage',()=>showTriage(verbal));if(verbal)button('Return to Helper',helper);
}
const outcomeChoices=['Not tested / unsafe to test','Original symptom still occurs','Original symptom no longer occurs in a controlled test'];
function verificationControl(parent,verify,onChange,{quick=false,addNavigation=null}={}){
 const section=el('section','',parent);section.className=quick?'as-quick-verification':'as-panel';el('h4',quick?'Did that solve the problem?':'Verify the original symptom',section);
 el('p',verify,section);el('p','Only choose a tested result after an actual safe test. This records your observation, not a confirmed root cause or full show readiness.',section);
 const choices=el('div','',section);const buttons=[];
 const optional=quick?el('details','',section):choices;if(quick)el('summary','Record other test result (optional)',optional);
 const result=el('p','Recorded observation: '+outcomeChoices[0],section);
 result.setAttribute('aria-live','polite');
 const notice=el('p','',section);notice.className='as-reset-notice';notice.setAttribute('role','status');notice.hidden=true;
 let selected=outcomeChoices[0];
 function set(value){selected=value;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.outcome===value)));result.textContent='Recorded observation: '+value+(quick&&value===outcomeChoices[2]?' — No more checks required for this symptom. Other findings may still need attention.':'');notice.hidden=true;onChange(value);}
 const values=quick?[outcomeChoices[2],outcomeChoices[1],outcomeChoices[0]]:outcomeChoices;
 for(const value of values){
  const b=button(quick&&value===outcomeChoices[2]?'Problem solved — verified':value,()=>set(value),quick&&value!==outcomeChoices[2]?optional:choices);
  b.dataset.outcome=value;buttons.push(b);
 }
 if(addNavigation)addNavigation(choices);
 set(outcomeChoices[0]);
 return (reason='Case details changed')=>{
  const didReset=selected!==outcomeChoices[0],priorNotice=notice.hidden?'':notice.textContent;
  set(outcomeChoices[0]);
  if(didReset||priorNotice){notice.textContent=didReset?reason+'. Previous verification cleared; record a new result only after a safe retest.':priorNotice;notice.hidden=false;}
 };
}
function handoffControl(parent,onChange,{expanded=false,showDefaultStatus=true}={}){
 const options=AssistantDiscovery.handoffOptions;
 const details=el('details','',parent);details.open=expanded;details.className='as-case-details';el('summary','Record cause, action and reason (optional)',details);
 el('p','Record only what the user or caller reports. A cleared symptom does not itself confirm a cause. These structured selections are limited to categories, do not include names or raw settings, and are not saved automatically.',details);
 const labels={causeStatus:'Reported cause status',cause:'Reported cause category',basis:'Evidence supporting the cause',action:'Corrective action actually taken',reason:'Reason for the action'};
 const raw={},selects={};
 function publish(){
  const unknown=raw.causeStatus===options.causeStatus[0],noChange=raw.action===options.action[0];
  if(unknown){raw.cause=options.cause[0];raw.basis=options.basis[0];selects.cause.value='0';selects.basis.value='0';}
  if(noChange){raw.reason=options.reason[0];selects.reason.value='0';}
  selects.cause.disabled=unknown;selects.basis.disabled=unknown;selects.reason.disabled=noChange;
  const record=AssistantDiscovery.handoffRecord(raw);
  message.textContent=record.causeStatus==='Confirmation details not established'?'Recorded cause status: Confirmation details not established. Cause not recorded as confirmed: choose a reported cause category and evidence basis.':'Recorded cause status: '+record.causeStatus;
  message.dataset.state=record.causeStatus==='Confirmation details not established'?'Review':'Observed';
  message.hidden=!showDefaultStatus&&record.causeStatus==='Not established'&&record.action==='No change reported';
  if(record.action!==options.action[0]&&record.reason===options.reason[0])message.textContent+='; reason for the reported action not established.';
  onChange(record);
 }
 for(const k of Object.keys(labels)){raw[k]=options[k][0];selects[k]=choiceSelect(details,labels[k],options[k],raw[k],v=>{raw[k]=v;publish();});}
 const message=el('p','',parent);message.className='as-case-status';message.setAttribute('role','status');publish();
 return ()=>{for(const k of Object.keys(labels)){raw[k]=options[k][0];selects[k].value='0';}publish();};
}
// One suggested check at a time. Navigation never establishes an observation or
// requires case documentation; only explicit safe retests establish a reported outcome.
function guidedChecks(parent,steps,option,{id,observe=null,onOutcome=()=>{},onRevise=()=>{},onNavigate=()=>{}}={}){
 const panel=el('section','',parent);panel.className='as-panel';panel.id=id;
 const heading=el('h4','Start here',panel);
 let i=0;
 const counter=el('p','',panel);counter.className='as-step';counter.setAttribute('aria-live','polite');
 const check=el('div','',panel);check.className='as-current-check';
 el('h5','What to check',check);const what=el('p','',check);
 el('h5','Where to check',check);const where=el('p','',check);where.className='as-check-location';
 el('h5','Why it matters',check);const why=el('p','',check);
 let previous,next;
 const reset=verificationControl(panel,option.verify,onOutcome,{quick:true,addNavigation:actions=>{
  next=button('Still having problems — next check',()=>move(1),actions);next.classList.add('as-primary');
  previous=button('Previous',()=>move(-1),actions);
 }});
 const end=el('p','',panel);end.className='as-muted';
 const scopeDetails=el('details','',panel);el('summary','Guidance for your selected situation (optional)',scopeDetails);
 el('p',option.next,scopeDetails);
 el('small','FPP menu names are verified against version 10.6; menu availability and tab names can vary by hardware and version. If a page is absent, do not create or change settings just to find it.',scopeDetails);
 const optional=observe?el('details','',panel):null;
 let observationButtons=[];
 if(optional){
  el('summary','Record check observation (optional)',optional);
  el('p','Record only what the caller actually observed. You can skip this.',optional);
  for(const value of ['No discrepancy reported','Possible discrepancy reported','Not checked or not established']){
   const b=button(value,()=>{if(observe[i]===value)return;observe.length=Math.min(observe.length,i);observe[i]=value;onRevise();draw();},optional);
   b.dataset.observation=value;observationButtons.push(b);
  }
 }
 function draw(){
  heading.textContent=i===0?'Start here':'Next suggested check';
  counter.textContent='Suggested check '+(i+1)+' of '+steps.length;
  what.textContent=steps[i].what;where.textContent=steps[i].where;why.textContent=steps[i].why;
  previous.hidden=i===0;next.hidden=i===steps.length-1;
  end.textContent=i===steps.length-1?
   (observe?'No further suggested checks. If the problem remains, review the evidence with the caller and escalate if needed. Do not make unrelated changes.':'No further suggested checks. If the problem remains, review the evidence with a helper. Do not make unrelated changes.'):
   'If the problem is fixed after a safe retest, stop here. Otherwise, move to the next check.';
  observationButtons.forEach(b=>b.setAttribute('aria-pressed',String(observe[i]===b.dataset.observation)));
 }
 function move(delta){if(i+delta<0||i+delta>=steps.length)return;i+=delta;onNavigate();if(optional)optional.open=false;scopeDetails.open=false;draw();counter.focus();}
 draw();counter.tabIndex=-1;
 return reset;
}
function downloadJson(data,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify({version:ASSISTANT_VERSION,...data},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderComparison(section,rows){
 const cards=el('div','',section);cards.className='as-comparison-grid';
 const order={Review:0,Unknown:1,Consistent:2,Observed:3};
 for(const row of [...rows].sort((a,b)=>order[a.state]-order[b.state])){
  const card=el('article','',cards);card.className='as-comparison-card';card.dataset.state=row.state;card.setAttribute('aria-label',row.label);
  const state=el('strong',row.state,card);state.className='as-comparison-state';
  el('h5',row.label,card);el('p','Intended: '+row.intended,card);el('p','Reported: '+row.observed,card);
  el('p',row.reason,card);
  const details=el('details','',card);el('summary','Next check and verification',details);
  el('p','Next step: '+row.next,details);el('p','Verify: '+row.verify,details);el('small','Source: '+row.source,details);
  if(row.state==='Review'||row.label==='Symptom verification')details.open=true;
 }
}
function renderAffectedPort(parent,snapshot,onChange){
 const area=el('section','',parent);area.className='as-panel';el('h4','Compare affected physical port',area);
 el('p','Use the total physical data pixels for the entire affected port, including preceding props. Exclude null pixels. Confirm the physical port and its saved mapping before comparing; do not use only the unlit prop count.',area);
 const selected=AssistantDiscovery.selectPixels(snapshot.hardware,snapshot.bbbPixels,snapshot.piPixels);
 const ports=AssistantDiscovery.portDetails(selected.file).filter(row=>row.complete&&row.pixels>0);
 if(!ports.length){el('p','No complete supported port counts available; inspect the affected port on its actual controller. Unknown is not zero.',area);return;}
 const label=el('label','Affected saved port: ',area);const select=el('select','',label);select.setAttribute('aria-label','Affected saved port');
 const placeholder=el('option','Choose port',select);placeholder.value='';
 ports.forEach((p,i)=>{const o=el('option','Port '+p.port+' — '+p.pixels+' configured data pixels',select);o.value=String(i);});
 const countLabel=el('label',' Independent physical pixel count: ',area);const count=el('input','',countLabel);count.type='number';count.min='0';count.step='1';count.setAttribute('aria-label','Physical pixels on affected port');
 const confirmLabel=el('label','',area);const confirm=el('input','',confirmLabel);confirm.type='checkbox';confirmLabel.append(' I confirmed this is the actual affected port and counted all its physical data pixels.');confirm.setAttribute('aria-label','Confirm actual affected port and count');
 const result=el('p','Select the actual port and supply a confirmed physical count.',area);result.setAttribute('aria-live','polite');
 function compare(){
  const row=select.value===''?null:ports[Number(select.value)];const expected=count.value===''?NaN:Number(count.value);
  const evidence=AssistantDiscovery.affectedPortComparison(row,expected,confirm.checked);
  result.textContent=!evidence?'Unknown — select the actual port and confirm a valid whole-number physical count.':evidence.difference===0?'Consistent — physical and configured data pixel counts match; model order and wiring remain unverified.':'Review — '+Math.abs(evidence.difference)+' pixel discrepancy: physical count is '+(evidence.difference>0?'higher':'lower')+' than configured. Compare model placement and xLights mapping before changing the port or replacing pixels.';
  onChange(evidence);
 }
 select.onchange=()=>{count.value='';confirm.checked=false;compare();};
 count.oninput=()=>{confirm.checked=false;compare();};confirm.onchange=compare;
}
async function diagnose(symptom,answers=[],diagnosticOption=null,scope=null){const dashboard=symptom==='Configuration review';if(dashboard)view('as-trouble');const run=nextRun();root.replaceChildren();el('h3',symptom);const steps=diagnosticOption?guidanceFor(symptom,diagnosticOption):[];const recommendations=steps.map(AssistantDiscovery.workflowText);const list=el('ul','');(recommendations.length?recommendations:['Review the recommended setup against the existing configuration.']).forEach(s=>el('li',s,list));const progress=el('p','Checking this device in small batches. No settings will be changed.');
const technical=el('details','');el('summary','Show technical details',technical);destination=technical;
el('h4','Read-only API availability checks');const started=performance.now();const endpoints=FPP_READS;const rows=endpoints.map(([name])=>el('p',name+': checking…'));const results=new Array(endpoints.length);
async function check(i){const began=performance.now();const [name,path]=endpoints[i];const {result,data}=normalizeResponse(await request(path),path);if(run===generation)rows[i].textContent=name+': '+result;results[i]={name,result,data,elapsedMs:Math.round(performance.now()-began)};}
// Limit concurrent dispatch on resource-constrained FPP devices. Each request's
// existing timeout starts when dispatched, not while waiting in the queue.
const queue=[11,0,1,2,3,4,5,6,7,8];
async function collect(){
 while(run===generation&&queue.length){
  const i=queue.shift();
  await check(i);
  if(run!==generation)return;
  if(i===11){
   const platform=AssistantDiscovery.selectPixels(results[11].data,null,null).source;
   for(const index of [9,10]){const name=endpoints[index][0];results[index]={name,result:'Not checked: '+(platform?'other hardware platform':'hardware platform not established'),data:null};rows[index].textContent=name+': '+results[index].result;}
   if(platform){const selected=platform==='BeagleBone'?9:10;rows[selected].textContent=endpoints[selected][0]+': waiting to check…';queue.unshift(selected);}
  }
 }
}
await Promise.all(Array.from({length:3},collect));
if(run!==generation)return;const elapsedMs=Math.round(performance.now()-started);
const setupIntent=symptom==='Setup review'?{role:answers[0],topology:answers[1],audio:answers[2]}:null;
const expected=['Main show player','Main show player coordinating FPP Remotes'].includes(answers[0])?'player':answers[0]==='Remote playing local sequences'?'remote':null;
const snapshot={status:results[0].data,network:results[1].data,remotes:results[2].data,sequences:results[3].data,gateway:results[4].data,dns:results[5].data,outputs:results[6].data,targets:results[7].data,syncEnabled:results[8].data,bbbPixels:results[9].data,piPixels:results[10].data,hardware:results[11].data};
const diagnosticExpected=diagnosticOption?.role==='remote'?'remote':['player','coordinator'].includes(diagnosticOption?.role)?'player':null;
const diagnosticRole=dashboard?'Not sure':diagnosticOption?(diagnosticOption.role==='stream'?'Receive live lighting data':diagnosticOption.role==='unknown'?'Not sure':undefined):answers[0];
const findings=AssistantDiscovery.diagnose(snapshot,expected||diagnosticExpected,undefined,diagnosticRole);
const intentComparison=setupIntent?AssistantDiscovery.setupComparison(snapshot,setupIntent):null;
const symptomEvidence=diagnosticOption?AssistantDiscovery.symptomComparison(snapshot,diagnosticOption):null;
let symptomOutcome=outcomeChoices[0],portEvidence=null,resetVerification=()=>{},resetHandoff=()=>{},reportedHandoff=AssistantDiscovery.handoffRecord(),reportArea=null;

if(dashboard){
 const put=(id,value)=>document.getElementById(id).textContent=value;
 const status=results[0].data;
 put('as-status-player',status?(status.fppd==='running'?'Running':'Not running / unknown'):'Unavailable');
 put('as-status-network',results[1].data?AssistantDiscovery.analyze(results[1].data).interfaces.length+' interfaces':'Unavailable');
 const devices=AssistantDiscovery.devices(results[2].data);
 put('as-status-devices',devices===null?'Unavailable':String(devices.length));
 const review=findings.filter(f=>f.level==='Review'),unknown=findings.filter(f=>f.level==='Unknown');
 put('as-status-config',review.length+' to review');
 const summary=document.getElementById('as-summary');summary.replaceChildren();
 el('p',review.length+' review findings; '+unknown.length+' could not be verified. Last checked '+new Date().toLocaleTimeString()+'. Not a full health verdict.',summary);
 for(const f of [...review,...unknown]){const p=el('p',f.level+': '+f.message,summary);p.className='as-finding';}
}
const unavailable=results.filter(r=>r.data===null&&!r.result.startsWith('Not checked:'));
progress.textContent='Checks complete. These results are from this device only; they do not establish a root cause.';
const overview=el('div','',root);overview.className='as-results';root.insertBefore(overview,technical);
if(intentComparison){
 const section=el('section','',overview);section.id='as-setup-comparison';
 el('h4','Your intent vs. FPP reported configuration',section);
 el('p','Consistent means only that the supported field agrees with your answer. Observed means the setting or record was reported, not that it is correct. Review needs investigation; Unknown needs more evidence.',section);
 renderComparison(section,intentComparison);
 button('Revise intended setup',setup,section);
}
if(symptomEvidence){
 const section=el('section','',overview);section.id='as-symptom-evidence';
 el('p','Observed stage: '+(scope?.stageLabel||'Not recorded'),section);el('p','Selected context: '+diagnosticOption.label,section);
 if(scope?.pattern){el('p','Reported occurrence: '+scope.pattern.label,section);el('p',scope.pattern.guidance,section);}
 resetVerification=guidedChecks(section,steps,diagnosticOption,{id:'as-native-step',onOutcome:value=>{symptomOutcome=value;},onNavigate:()=>{resetVerification('Troubleshooting continued');}});
 reportArea=el('div','',section);reportArea.className='as-report-ready';
 el('p','Optional: download a redacted report at any point, even if the problem is unresolved. No additional entries are required.',reportArea);
 resetHandoff=handoffControl(section,value=>{reportedHandoff=value;resetVerification('Cause or action details changed');},{showDefaultStatus:false});
 el('h4','Compare intended behavior with FPP evidence',section);
 el('p','Review findings are discrepancies to investigate. Observed means reported, not verified. Unknown requires more evidence. Consistent means only that the supported comparison agrees.',section);
 renderComparison(section,symptomEvidence);
 if(symptom==='Only part of a prop lights'&&diagnosticOption.path==='pixel')renderAffectedPort(section,snapshot,value=>{portEvidence=value;resetVerification();resetHandoff();});
 button('Revise symptom context',()=>selectSymptomContext(symptom,false,scope?.stageId,scope?.pattern),section);
 button('Change observed stage',()=>showTriage(false),section);
 const reference=el('details','',section);el('summary','All troubleshooting checks (optional reference)',reference);reference.appendChild(list);
}
// Only native diagnostics for the device the user selected; never verbal Helper.
const xlPanel=el('section','',overview);xlPanel.className='as-panel';
el('h4','Compare with xLights (preview)',xlPanel);
el('p','If xLights is running on this same computer with the intended show open, read its controller list and compare it with this FPP device. Nothing is changed.',xlPanel);
const xlLabel=el('label','xLights API port: ',xlPanel),xlPort=el('select','',xlLabel);
xlPort.setAttribute('aria-label','xLights API port');
for(const [value,label] of [['49913','Port A (usual)'],['49914','Port B']]){const option=el('option',label,xlPort);option.value=value;}
const xlResult=el('div','',xlPanel);xlResult.setAttribute('aria-live','polite');
const xlConnect=button('Read xLights configuration',async()=>{
 xlConnect.disabled=true;xlPort.disabled=true;xlResult.replaceChildren();
 let p=el('p','Reading controller inventory from xLights…',xlResult);
 const rows=await readXlightsControllers(xlPort.value,controller.signal);
 if(run!==generation)return;
 xlConnect.disabled=false;xlPort.disabled=false;xlResult.replaceChildren();
 if(!rows){el('p','Could not read xLights. Check that xLights is open on this computer and the selected API port is enabled. Your browser may block the connection. Do not change security settings; use the xLights network XML comparison in technical details instead.',xlResult);return;}
 el('p','xLights reported '+rows.length+' controller records. Confirm this is the intended show.',xlResult);
 const ips=rows.map(r=>r.address).filter(Boolean);
 const matches=ips.length?AssistantDiscovery.compareControllerAddresses(ips,snapshot.outputs):null;
 if(matches){
  el('p','Matching controller addresses: '+matches.matched.length+' (xLights and saved FPP unicast destinations).',xlResult);
  el('p','xLights addresses not present in this FPP unicast output list: '+matches.xlightsOnly.length+'; FPP destinations not present in the xLights inventory: '+matches.fppOnly.length+'. Review only if this device should own those outputs.',xlResult);
 }else{el('p','Address comparison unavailable: supported xLights IPv4 addresses or saved FPP network output evidence are missing.',xlResult);}
 const detail=el('details','',xlResult);el('summary','Controller inventory (local only)',detail);
 for(const row of rows)el('p',[row.name,row.vendor,row.model,row.protocol,row.address,row.channels===null?'':row.channels+' channels'].filter(Boolean).join(' — '),detail);
 el('p','This is address presence only. Remotes, xLights Only controllers, proxies and other Players may legitimately differ. No channel mapping, connection, physical output or root cause has been verified. Inventory is not included in support reports.',xlResult);
},xlPanel);
xlPanel.insertBefore(xlConnect,xlResult);
xlPort.onchange=()=>xlResult.replaceChildren();
if(unavailable.length){
 el('h4','Some information could not be read',overview);
 el('p',unavailable.length+' requested checks did not return supported data. Available findings are still shown below. An unavailable check does not prove a configuration fault.',overview);
 const guidance=[
  [/^Unavailable: HTTP (401|403)$/,'Access was denied. Confirm you can open the corresponding native FPP page with your existing authorized login. Do not disable security settings.'],
  [/^Unavailable: HTTP 404$/,'A requested resource was not found. Some output configurations may not exist on this device; check whether the output type is actually needed before creating anything.'],
  [/^Unavailable: HTTP 429$/,'FPP reported too many requests. Allow it to recover before retrying; do not repeatedly press Retry.'],
  [/^Unavailable: HTTP 5[0-9]{2}$/,'FPP returned a server error. Check whether the native FPP page responds and review status or logs when safe. This does not establish that the playback daemon has stopped.'],
  [/^Unavailable: Timeout, network or JSON error$/,'A request did not complete or returned unreadable data. Confirm the native FPP page responds before retrying. This alone does not establish a network fault.'],
  [/^(Unsupported endpoint response format|Unrecognized or error response)$/,'The response format could not be interpreted. Review the corresponding native FPP page and confirm the FPP version; do not change settings based on this check alone.']
 ];
 const explained=new Set();
 for(const [pattern,message] of guidance){
  const affected=unavailable.filter(r=>pattern.test(r.result));
  if(affected.length){el('p',affected.map(r=>r.name).join(', ')+': '+message,overview);affected.forEach(r=>explained.add(r));}
 }
 if(unavailable.some(r=>!explained.has(r)))el('p','Other requested information could not be read. Review the corresponding native FPP pages before retrying.',overview);
 el('p','Retry when ready and confirm the affected checks return usable information. No settings will be changed.',overview);
 button('Retry read-only checks',()=>diagnose(symptom,[...answers],diagnosticOption,scope),overview);
}
if(!diagnosticOption){el('h4','What to do next',overview);el('p',recommendations[0]||'Review your setup answers.',overview);}
el('h4','Diagnostic findings',overview);
const reviews=findings.filter(f=>f.level==='Review');
const unknown=findings.filter(f=>f.level==='Unknown');
const information=findings.filter(f=>!['Review','Unknown'].includes(f.level));
el('p',reviews.length+' findings to review; '+unknown.length+' findings could not be verified. These are finding counts, not pass/fail test totals.',overview);
el('h5','Things to review — including other possible problems',overview);
if(!reviews.length)el('p','No review findings from the supported checks. This does not establish that your show is fully configured correctly.',overview);
const explanations=[
 [/daemon is not running/i,'The software that plays your show is not running.','Check FPP Status and logs when the show is not running.','Confirm the daemon reports running and test the original playback symptom when safe.'],
 [/No local FSEQ/i,'No show sequence files were reported on this device. A new setup may not have files yet; live-data receivers may not need them.','If this device plays sequences locally, check the files uploaded from xLights.','Confirm the intended FSEQ files are listed and match the playlist or remote sequence.'],
 [/Weak Wi-Fi/i,'The reported wireless signal may be weak.','Confirm signal strength in FPP and check access point placement.','Recheck reported signal and the original connectivity symptom; signal alone does not establish reliability.'],
 [/subnets overlap/i,'Your network connections use overlapping address ranges, which can make routing ambiguous.','Ask a helper to review the wired and wireless network settings before changing them.','Confirm the intended subnets and controller access; changing an address can disconnect FPP.'],
 [/gateway is outside/i,'The saved address used to reach other networks is outside the reported local network ranges.','Review the network settings with a helper before changing the gateway.','Confirm controller and required internet access after any approved gateway change; routing to other networks may be affected.'],
 [/target is absent/i,'A saved synchronization destination was not found in the reported device list.','Confirm the intended remote is powered on and connected; absence alone does not prove it is offline.','Confirm matching sequences and synchronized playback on the intended remote.'],
 [/operating mode differs/i,'This device reports a different playback role than you selected.','Confirm what this device is intended to do before changing its mode.','Confirm the intended role and test playback or synchronization; changing roles can alter show behavior.'],
 [/Link-local IPv4|DHCP interface has no/i,'The device may not have received its intended network address.','Check the intended DHCP server or router and the address shown in FPP Network settings.','Confirm the intended address was obtained; changing DHCP settings may disconnect FPP.'],
 [/Same IPv4 address/i,'Two local connections report the same network address.','Compare the Ethernet and Wi-Fi addresses in FPP Network settings before making changes.','Confirm distinct intended addresses and access through the required connections.'],
 [/gateway is not a usable/i,'The saved gateway address is invalid.','Compare the saved gateway with your router settings; an isolated show network may not need one.','Confirm required routed destinations remain accessible; a gateway change may interrupt access.'],
 [/DNS server is not a usable/i,'A saved name server address is invalid.','Review DNS in FPP Network settings if this device needs internet or hostname access.','Confirm required hostname resolution; DNS changes do not fix direct pixel output.'],
 [/static IPv4 address or subnet mask is invalid/i,'The manually entered network address or subnet mask is invalid.','Compare the saved address and mask with your intended network plan.','Confirm saved and active addresses match the intended plan; address changes may disconnect FPP.'],
 [/static address or mask differs/i,'The saved manual network settings differ from the currently reported address.','Review saved and active settings in FPP; do not restart networking during playback.','Confirm active settings after an approved maintenance window and verify controller access.'],
 [/DHCP interface may supply a default route/i,'Automatic and manual gateway settings may coexist.','Review which connection should provide internet access; actual routing has not been verified.','Confirm the intended route and required destinations; do not remove a gateway without checking routed networks.'],
 [/static configuration with no saved manual DNS/i,'No manual name servers are saved for the reported static network settings.','Check whether internet or hostname access is needed before adding DNS.','Confirm required hostname resolution before and after any approved DNS change.'],
 [/Selected Wi-Fi connection|Selected Ethernet connection/i,'The connection you selected was not recognized among active network interfaces.','Confirm the intended connection and check FPP Network status.','Confirm the intended connection is active and reaches required devices.'],
 [/No Player role reported/i,'The reported device list does not identify a main show player.','Check the intended player mode and MultiSync inventory on the caller’s FPP page.','Confirm the intended player is identified and remote playback synchronizes.'],
 [/output records have invalid or unsupported channel ranges/i,'Some network output channel ranges cannot be interpreted safely.','Compare the start channels and channel counts in FPP Channel Outputs with xLights.','Confirm ranges match xLights and test affected outputs when safe; changing ranges can affect other props.'],
 [/unicast output destinations are outside/i,'Some lighting data destinations are outside the reported local network ranges.','Check whether routing or an FPP proxy is intentional before changing controller addresses.','Confirm the intended route or proxy and controller response before changing addresses.'],
 [/direct pixel configuration records are invalid or unsupported/i,'Some saved pixel output records could not be included in the totals.','Review the affected configuration in native FPP Channel Outputs and compare with xLights.','Confirm supported pixel records and physical counts match xLights; test affected props when safe.']
];
for(const f of reviews){
 const section=el('div','',overview);section.className='as-finding';
 const match=explanations.find(([pattern])=>pattern.test(f.message));
 el('p',match?match[1]:f.message,section);
 el('p','Next step: '+(match?match[2]:'Review this finding with a helper before changing settings.'),section);
 el('p','Verify: '+(match?match[3]:'Confirm the evidence in native FPP and retest the original symptom before declaring resolution.'),section);
}
el('h5','Could not verify',overview);
if(!unknown.length)el('p','No unavailable findings reported by these checks.',overview);
unknown.forEach(f=>{el('p',f.message,overview).className='as-unknown';});
const observations=el('details','',overview);el('summary','Other observations ('+information.length+')',observations);
information.forEach(f=>el('p',f.message,observations));
el('p','Open technical details for the original findings and configuration evidence.',overview);
el('h4','Technical diagnostic evidence');findings.forEach(f=>el('p',f.level+': '+f.message));
const hw=results[11].data;
el('h4','Local hardware and pixel ports');
for(const [label,value] of [['Platform',hw?.Platform],['Variant',hw?.Variant],['Cape',hw?.capeInfo?.name]])if(typeof value==='string'&&value)el('p',label+': '+value);
const selected=AssistantDiscovery.selectPixels(hw,results[9].data,results[10].data);
const ports=AssistantDiscovery.portDetails(selected.file);
if(!ports.length)el('p','No supported port details available.');
for(const row of ports){
 const section=el('div','');el('h5','Port '+row.port+' (configured output index)',section);
 el('p',!row.complete&&row.pixels===0?'Configured data pixel count unknown (incomplete configuration)':row.pixels+' configured data pixels'+(row.complete?'':' (partial configuration)'),section);
 row.strings.forEach(v=>el('p','Virtual string bank '+v.receiver+': '+v.pixels+' pixels, channels '+v.start+'–'+v.end,section));
 if(!row.complete)continue;
 const label=el('label','Expected physical data pixels (exclude nulls): ',section);
 const input=el('input','',label);input.type='number';input.min='0';input.step='1';input.className='form-control';input.setAttribute('aria-label','Expected pixels for port '+row.port);
 const result=el('p','Enter expected count to compare.',section);
 input.oninput=()=>{const diff=input.value===''?null:AssistantDiscovery.comparePixels(row,Number(input.value));result.textContent=diff===null?'Enter a nonnegative whole number.':diff===0?'Expected and configured counts match.':Math.abs(diff)+' pixel discrepancy: expected count is '+(diff>0?'higher':'lower')+' than configured.';};
}
el('h4','Native FPP cape definitions');
el('p','Inspect a locally available definition. Selection does not establish that the definition matches installed hardware or revision.');
const capeArea=el('div','');
let capeRun=0;
button('Match configured cape',async()=>{
 const token=++capeRun;capeArea.replaceChildren();
 const r=await request('/api/cape/strings');if(run!==generation||token!==capeRun)return;
 const match=AssistantDiscovery.configuredCape(r.data,selected.file);
 if(!match){el('p','No exact configured cape revision found. Use manual definition selection.',capeArea);return;}
 const response=await request('/api/cape/strings/'+encodeURIComponent(match.key));if(run!==generation||token!==capeRun)return;
 const result=AssistantDiscovery.compareCape(match,response.data,hw);
 el('p',result.matched?'Configured cape definition matched: '+match.name+' '+match.version:'Configured cape definition not verified.',capeArea);
 el('p',result.hardwareMatch?'Detected cape ID is listed by this definition; physical board revision remains unverified.':'Detected hardware identity not confirmed by definition.',capeArea);
 result.findings.forEach(v=>el('p',v,capeArea));
 el('p','No pixel capacity or receiver compatibility conclusion. Results remain local.',capeArea);
});
button('List local cape definitions',async()=>{
 const tokenList=++capeRun;
 capeArea.replaceChildren();const r=await request('/api/cape/strings');if(run!==generation||tokenList!==capeRun)return;
 const keys=AssistantDiscovery.capeKeys(r.data);
 if(!keys.length){el('p','No supported local cape definitions available.',capeArea);return;}
 const select=el('select','',capeArea);select.setAttribute('aria-label','Local cape definition');
 const placeholder=el('option','Select definition',select);placeholder.value='';
 for(const key of keys){const option=el('option',key,select);option.value=key;}
 const details=el('div','',capeArea);let token=0;
 select.onchange=async()=>{
 const current=++token;details.replaceChildren();const key=select.value;if(!keys.includes(key))return;
 const response=await request('/api/cape/strings/'+encodeURIComponent(key));if(run!==generation||current!==token||!capeArea.contains(details))return;
 const cap=AssistantDiscovery.capeCapabilities(response.data);
 if(!cap){el('p','Definition unavailable or unsupported.',details);return;}
 el('p','Definition: '+cap.name+'; pinout version: '+(cap.version??'unknown'),details);
 el('p',cap.outputEntries+' output definition entries; serial count: '+(cap.serial??'unknown')+'; smart receiver support: '+(cap.smartReceivers===null?'unknown':cap.smartReceivers?'declared':'not declared supported'),details);
 el('p','Definition inventory only; physical port count, capacity and installed hardware match are not established. Excluded from support reports.',details);
 };
});
el('p','Port details and entered counts stay in this page and are excluded from support reports.');
el('h4','Compare xLights controller addresses (preview)');
el('p','Select xlights_networks.xml from your show folder. Only recognizable Ethernet Controller IP attributes are compared with saved enabled FPP unicast destinations. Differences may be intentional, especially for remotes, proxies and controllers assigned to other players.');
const file=el('input','');file.type='file';file.accept='.xml,text/xml,application/xml';file.setAttribute('aria-label','xLights network configuration');
const comparison=el('div','');
let importedControllers=[];
let importGeneration=0;
file.onchange=async()=>{
 const token=++importGeneration;comparison.replaceChildren();importedControllers=[];
 const selectedFile=file.files[0];if(!selectedFile)return;
 if(selectedFile.size>5*1024*1024){el('p','File exceeds the 5 MiB preview limit.',comparison);return;}
 try{
  const raw=await selectedFile.text();if(run!==generation||token!==importGeneration)return;
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('Unsupported XML declaration');
  const doc=new DOMParser().parseFromString(raw,'application/xml');
  if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='Networks')throw Error('Unsupported network XML');
  const controllers=Array.from(doc.documentElement.children).filter(n=>n.tagName==='Controller'&&n.getAttribute('Type')==='Ethernet');
  for(const n of controllers){
 const guidance=AssistantDiscovery.controllerGuidance(n.getAttribute('Vendor'),n.getAttribute('ActiveState'));
 el('p',(n.getAttribute('Name')||'Unnamed controller')+' — '+guidance.level+': '+guidance.message,comparison);
}
importedControllers=controllers.map(n=>({vendor:n.getAttribute('Vendor'),model:n.getAttribute('Model'),variant:n.getAttribute('Variant')||'',name:n.getAttribute('Name')||'Unnamed'}));
const excluded=controllers.filter(n=>['xlights only','inactive'].includes((n.getAttribute('ActiveState')||'').trim().toLowerCase()));
  const addresses=controllers.filter(n=>!excluded.includes(n)).map(n=>n.getAttribute('IP')).filter(Boolean);
  el('p',excluded.length+' xLights Only or Inactive controllers excluded from expected network destinations.',comparison);
  if(!controllers.length)throw Error('No recognizable Ethernet controllers');
  const result=AssistantDiscovery.compareControllerAddresses(addresses,results[6].data);
  if(!result)throw Error('FPP network output configuration unavailable');
  for(const [label,values] of [['Matching IPv4 addresses',result.matched],['xLights only (review scope)',result.xlightsOnly],['FPP only (review scope)',result.fppOnly]]){
   el('h5',label+': '+values.length,comparison);values.forEach(v=>el('p',v,comparison));
  }
  if(!result.matched.length&&!result.xlightsOnly.length)el('p','No supported xLights IPv4 addresses found.',comparison);
  el('p','Address presence only; protocols, channel ranges, controller ownership and connectivity are not verified. File contents and comparison are excluded from reports.',comparison);
 }catch{if(run===generation&&token===importGeneration)el('p','Cannot compare this file. Select supported xLights network XML without DTDs and verify FPP output availability.',comparison);}
};
el('h4','Inspect xLights controller capabilities (preview)');
el('p','Choose a .xcontroller file from your installed xLights resources. This preview resolves inheritance within the selected file. Cross-file bases and version compatibility remain unverified.');
const capsFile=el('input','');capsFile.type='file';capsFile.accept='.xcontroller,.xml';capsFile.setAttribute('aria-label','xLights capability definition');
const capsResult=el('div','');let capsToken=0;
capsFile.onchange=async()=>{
 const token=++capsToken;capsResult.replaceChildren();const f=capsFile.files[0];if(!f)return;
 if(f.size>5*1024*1024){el('p','Capability file exceeds 5 MiB.',capsResult);return;}
 try{
 const raw=await f.text();if(run!==generation||token!==capsToken)return;
 if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error();
 const doc=new DOMParser().parseFromString(raw,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='Vendor')throw Error();
 const vendor=doc.documentElement,variants=Array.from(vendor.querySelectorAll('Vendor > Controller > Variant'));
 if(!variants.length||variants.length>500)throw Error();
 const select=el('select','',capsResult);select.setAttribute('aria-label','Capability variant');
 const placeholder=el('option','Select model and variant',select);placeholder.value='';
 variants.forEach((v,i)=>{const o=el('option',(v.parentElement.getAttribute('Name')||'Unnamed')+' / '+(v.getAttribute('Name')||'Default'),select);o.value=String(i);});
 const details=el('div','',capsResult);
 const tags=['MaxPixelPort','MaxPixelPortChannels','SupportsSmartRemotes'];
 const record=n=>({base:n.getAttribute('Base')||'',fields:Object.fromEntries(tags.flatMap(tag=>{const nodes=Array.from(n.children).filter(x=>x.tagName===tag);return nodes.length===1?[[tag,nodes[0].textContent.trim()]]:nodes.length>1?[[tag,null]]:[];}))});
 const bases=Object.create(null);
 for(const n of Array.from(vendor.children).filter(n=>n.tagName==='AbstractVariant')){
 const key=(vendor.getAttribute('Name')||'')+':'+n.getAttribute('Name');
 bases[key]=Object.hasOwn(bases,key)?null:record(n);
 }
 const records=variants.map((v,i)=>({vendor:vendor.getAttribute('Name'),model:v.parentElement.getAttribute('Name'),variant:v.getAttribute('Name')||'',index:i}));
 const matchButton=el('button','Match imported xLights controller',capsResult);matchButton.type='button';
 matchButton.onclick=()=>{
 const matches=importedControllers.map(c=>AssistantDiscovery.matchCapability(records,c)).filter(Boolean);
 const unique=[...new Set(matches.map(m=>m.index))];
 if(unique.length!==1){details.replaceChildren();el('p','No unique exact controller variant match; select manually.',details);return;}
 select.value=String(unique[0]);select.onchange();
 };
 select.onchange=()=>{
 details.replaceChildren();if(select.value==='')return;
 const v=variants[Number(select.value)];if(!v)return;
 el('p','Vendor: '+(vendor.getAttribute('Name')||'Unknown'),details);
 const resolved=AssistantDiscovery.resolveCapability(record(v),bases);
 if(!resolved.complete)el('p','Inherited capabilities unresolved; missing fields are unknown.',details);
 for(const [tag,label] of [['MaxPixelPort','Maximum pixel ports'],['MaxPixelPortChannels','Maximum channels per pixel port'],['SupportsSmartRemotes','Smart remote declaration']]){
 const value=resolved.fields[tag];
 el('p',label+': '+(value||'Unknown'),details);
 }
 el('p','Confirm the selected definition and revision apply to this local FPP controller. Comparisons are advisory, not hardware capacity verdicts.',details);
 const confirmLabel=el('label','',details);const confirm=el('input','',confirmLabel);confirm.type='checkbox';confirm.setAttribute('aria-label','Confirm capability applies to local controller');
 confirmLabel.appendChild(document.createTextNode(' I confirm this definition applies to the local controller.'));
 const review=el('div','',details);
 confirm.onchange=()=>{review.replaceChildren();const result=AssistantDiscovery.capabilityReview(resolved,ports,confirm.checked);el('p',result.checked+' populated output rows reviewed.',review);result.findings.forEach(v=>el('p',v,review));};
 el('p','Results remain local; physical pixel limits, timing and receiver compatibility are not established.',details);
 };
 }catch{if(run===generation&&token===capsToken)el('p','Cannot read supported capability XML.',capsResult);}
};
el('h4','Compare xLights model assignments (preview)');
const layout=el('input','');layout.type='file';layout.accept='.xml';layout.setAttribute('aria-label','xLights model configuration');
const controller=el('input','');controller.placeholder='Exact xLights controller name';controller.setAttribute('aria-label','xLights controller name');
const modelResult=el('div','');let layoutToken=0;
async function compareLayout(){
 const token=++layoutToken;modelResult.replaceChildren();
 const f=layout.files[0],name=controller.value.trim();if(!f||!name)return;
 if(f.size>20*1024*1024){el('p','Layout exceeds 20 MiB preview limit.',modelResult);return;}
 try{
 const raw=await f.text();if(run!==generation||token!==layoutToken)return;
 if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error();
 const doc=new DOMParser().parseFromString(raw,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='xrgb')throw Error();
 const models=Array.from(doc.querySelectorAll('xrgb > models > model')).filter(m=>m.getAttribute('Controller')===name);
 el('p',models.length+' models assigned to selected controller.',modelResult);
 const groups=new Map();
 for(const m of models){
 const c=m.querySelector('ControllerConnection'),p=Number(c?.getAttribute('Port'));
 if(!Number.isSafeInteger(p)||p<1)continue;
 if(!groups.has(p))groups.set(p,[]);
 groups.get(p).push(m);
 }
 for(const [p,ms] of [...groups].sort((a,b)=>a[0]-b[0])){
 el('h5','xLights port '+p,modelResult);let total=0,complete=true;
 for(const m of ms){
 const compressed=m.getAttribute('CustomModelCompressed');
 let count=null;
 if(m.getAttribute('DisplayAs')==='Custom'&&m.getAttribute('StringType')==='RGB Nodes'&&compressed){
 const ids=compressed.split(';').filter(Boolean).map(v=>v.split(','));
 if(ids.length&&ids.every(v=>v.length===3&&/^\d+$/.test(v[0])&&Number.isSafeInteger(Number(v[0]))&&Number(v[0])>0)){
 const unique=new Set(ids.map(v=>Number(v[0])));const max=ids.reduce((n,v)=>Math.max(n,Number(v[0])),0);
 if(unique.size===max)count=max;
 }}
 if(count===null)complete=false;else total+=count;
 el('p',m.getAttribute('name')+' — '+(count===null?'pixel count not resolved':count+' nodes')+' — '+(m.getAttribute('StartChannel')||'start unknown'),modelResult);
 }
 const local=ports.filter(r=>r.port===p);
 if(complete&&local.length===1&&local[0].complete)el('p','Custom model node total '+total+'; FPP configured data pixels '+local[0].pixels+'. Verify same physical controller, grouping and receiver mapping before interpreting differences.',modelResult);
 else el('p','Port comparison incomplete; unsupported models or unavailable FPP port.',modelResult);
 }
 }catch{if(run===generation&&token===layoutToken)el('p','Cannot read supported xLights layout XML.',modelResult);}
}
layout.onchange=compareLayout;controller.onchange=compareLayout;
el('p','Model inventory is local only. Multi-string port allocation, receiver mapping and non-custom node counts are not resolved.');
el('p','Findings are based on reported data, not confirmed root causes. No raw configuration is included in the report.');destination=root;button('Download support report',()=>{const report={time:new Date().toISOString(),symptom,answers,...(setupIntent?{setupIntent,setupComparison:intentComparison}:{}),...(diagnosticOption?{symptomContext:diagnosticOption.label,...scopeReport(scope),focusedEvidence:symptomEvidence,affectedPortComparison:portEvidence,reportedHandoff,userReportedVerification:symptomOutcome}:{}),elapsedMs,checks:results.map(({name,result,elapsedMs})=>({name,result,elapsedMs:elapsedMs??null})),findings,recommendations,limitations:'Limited reported-data checks; no root cause confirmed.'};downloadJson(report,'fpp-assistant-report.json');},reportArea||root);}
async function read(path){const r=await request(path);return normalizeResponse(r,path).data;}
async function discover(){view('as-discover');const run=nextRun();root.replaceChildren();el('h3','Equipment and network discovery');el('p','Reading existing FPP information; no active network scan.');const [net,remotes]=await Promise.all([read('/api/network/interface'),read('/api/fppd/multiSyncSystems')]);if(run!==generation)return;const result=AssistantDiscovery.analyze(net), devices=AssistantDiscovery.devices(remotes);el('h4','Local network interfaces');result.interfaces.forEach(x=>el('p',x.name+' — '+x.state+' — '+(x.addresses.map(a=>a.ip+'/'+a.prefix).join(', ')||'No IPv4 address')+(x.signal===null?'':' — '+x.signal+' dBm')));el('h4','Network findings');result.findings.forEach(x=>el('p',x.level+': '+x.message));el('h4','Devices reported by FPP');if(!devices||!devices.length)el('p','No recognizable remote records. This does not establish that devices are missing or offline.');else devices.forEach(x=>el('p',x.name+' — '+x.address+' — '+x.type));el('p','Reported devices may be configured or cached, not currently reachable. Confirm your expected equipment. Physical topology and third-party controllers are not automatically verified.');button('Guide my setup',setup);button('Troubleshoot my show',trouble);button('Download redacted discovery report',()=>{const report={time:new Date().toISOString(),interfaces:result.interfaces.map(x=>({state:['UP','DOWN','UNKNOWN'].includes(x.state)?x.state:'Unknown',addressCount:x.addresses.length,signal:x.signal})),findings:result.findings,reportedDeviceCount:devices===null?null:devices.length,limitations:'Passive inventory only; no reachability or routing validation.'};downloadJson(report,'fpp-assistant-discovery.json');});}
function verbalSteps(symptom,option,scope){
 nextRun();root.replaceChildren();el('h3',symptom);el('p','Caller-reported information only. No local FPP checks will run.');
 el('p','Observed stage: '+scope.stageLabel);el('p','Intended behavior: '+option.label);
 if(scope.pattern){el('p','Reported occurrence: '+scope.pattern.label);el('p',scope.pattern.guidance);}
 const steps=guidanceFor(symptom,option),observations=[];
 let outcome=outcomeChoices[0],reportedHandoff=AssistantDiscovery.handoffRecord(),resetVerification=()=>{},resetHandoff=()=>{};
 function clearCase(reason){const hadDetails=reportedHandoff.causeStatus!=='Not established'||reportedHandoff.action!=='No change reported';resetVerification(reason);resetHandoff();if(hadDetails){note.textContent='An observation was revised. Optional cause and action details were cleared.';note.hidden=false;}}
 resetVerification=guidedChecks(root,steps,option,{id:'as-verbal-step',observe:observations,onOutcome:value=>{outcome=value;},onRevise:()=>clearCase('An observation was revised'),onNavigate:()=>resetVerification('Troubleshooting continued')});
 const closure=el('section','',root);closure.className='as-case-closure';closure.setAttribute('aria-label','Optional caller report');
 const note=el('p','',closure);note.hidden=true;note.className='as-reset-notice';note.setAttribute('role','status');
 const reportArea=el('div','',closure);reportArea.className='as-report-ready';
 el('p','Download the current observations at any time. Unchecked steps remain unknown; nothing is saved automatically.',reportArea);
 button('Download caller observations',()=>{
  downloadJson({symptom,context:option.label,...scopeReport(scope),reportedHandoff,source:'Caller-reported; no FPP API reads',observations:steps.map((check,j)=>({check:AssistantDiscovery.workflowText(check),result:observations[j]||'Not checked or not established'})),userReportedVerification:outcome,limitations:'No root cause confirmed by Assistant; no caller identity or raw configuration.'},'fpp-assistant-caller-observations.json');
 },reportArea);
 resetHandoff=handoffControl(closure,value=>{reportedHandoff=value;resetVerification('Cause or action details changed');},{showDefaultStatus:false});
 button('Change observed stage',()=>showTriage(true));button('Choose another problem',helper);
}
function helper(){
 view('as-helper');nextRun();root.replaceChildren();el('h3','Zoom Room Helper');
 el('p','Are you using the caller’s FPP page, or guiding them from your own computer?');
 button('Guide a caller verbally',()=>showTriage(true));
 button('I am on the caller’s FPP page',()=>{nextRun();root.replaceChildren();el('h3','Caller device checks');el('p','Only continue if this page belongs to the caller’s FPP device.');button('Troubleshoot this device',trouble);});
}
document.getElementById('as-overview').onclick=()=>{nextRun();root.replaceChildren();view('as-overview');};
document.getElementById('as-primary').onclick=()=>diagnose('Configuration review');
document.getElementById('as-home-setup').onclick=setup;
document.getElementById('as-home-helper').onclick=helper;
view('as-overview');
document.getElementById('as-helper').onclick=helper;
document.getElementById('as-discover').onclick=discover;
document.getElementById('as-setup').onclick=setup;document.getElementById('as-trouble').onclick=trouble;
})();
