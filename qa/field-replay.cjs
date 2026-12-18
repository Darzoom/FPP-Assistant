'use strict';
const assert=require('node:assert/strict');
const D=require('../discovery');
const knowledge=require('../knowledge/workflows.json');
const {cases,path}=require('./field-cases');
function snapshotOf(c){
 return Object.fromEntries(Object.entries(path).map(([key,p])=>[key,D.normalizeResponse(Object.hasOwn(c.api,p)?{data:c.api[p]}:{error:'HTTP 503'},p).data]));
}
function evidenceOf(c,snapshot=snapshotOf(c)){
 const option=knowledge.diagnostics[c.symptom].options.find(o=>o.label===c.context);
 assert(option,'Field case context is not supported: '+c.id);
 return Object.fromEntries(D.symptomComparison(snapshot,option).map(row=>[row.label,row]));
}
let count=0;
function run(label,fn){fn();count++;console.log('PASS field replay: '+label);}
run('FIELD-01 physical 256 vs configured 212, without treating a mismatch as root cause',()=>{
 const c=cases.partialProp,s=snapshotOf(c),e=evidenceOf(c,s);
 const ports=D.portDetails(D.selectPixels(s.hardware,s.bbbPixels,s.piPixels).file);
 const p=ports.find(r=>r.port===7);
 assert.equal(p.pixels,212);
 assert.equal(D.affectedPortComparison(p,256,false),null);
 assert.deepEqual(D.affectedPortComparison(p,256,true),{port:7,expected:256,configured:212,difference:44,state:'Review'});
 // After actual model placement is corrected, compare the new physical count.
 // Matching counts alone do not demonstrate the show has been repaired.
 assert.equal(D.affectedPortComparison(p,212,true).state,'Consistent');
 assert.equal(e['Symptom verification'].state,'Unknown');
 assert.match(e['Symptom verification'].next,/model placement.*before replacing pixels or changing counts/i);
 assert.match(e['Symptom verification'].verify,/test.*original sequence/i);
});
run('FIELD-01 missing or incomplete applicable pixel records are not zero',()=>{
 const c=cases.partialProp,s=snapshotOf(c);
 assert.equal(evidenceOf(c,{...s,bbbPixels:null})['Saved direct pixel configuration'].state,'Unknown');
 const bad=structuredClone(s.bbbPixels);
 bad.channelOutputs[0].outputs[0].virtualStrings[1].startChannel=null;
 const p=D.portDetails(bad)[0];
 assert.equal(p.complete,false);
 assert.equal(D.affectedPortComparison(p,256,true),null);
});
run('FIELD-02 stopped daemon is evidence, failed upgrade is not inferred',()=>{
 const c=cases.stoppedDaemon,e=evidenceOf(c);
 assert.equal(e['FPP playback service'].state,'Review');
 assert.match(e['FPP playback service'].reason,/cause has not been established/);
 assert.match(e['FPP playback service'].next,/logs.*do not restart or reinstall/i);
 assert.equal(e['Symptom verification'].state,'Unknown');
 assert(knowledge.workflows[c.symptom].default.some(v=>/incomplete upgrade.*not a confirmed diagnosis/i.test(v.why)));
 assert.equal(evidenceOf(c,{...snapshotOf(c),status:null})['FPP playback service'].state,'Unknown');
});
run('FIELD-03 Player scope: required sync evidence missing, not a demand for pixel UDP',()=>{
 const e=evidenceOf(cases.remotePlayer);
 assert(Object.values(e).every(r=>r.state==='Unknown'));
 assert(!Object.hasOwn(e,'Saved network lighting outputs'));
 assert.match(e['Symptom verification'].next,/each affected Remote separately/i);
 assert.match(e['Symptom verification'].verify,/in time with the Player/);
});
run('FIELD-03 Remote scope: local FSEQ presence does not prove matching or sync',()=>{
 const e=evidenceOf(cases.remoteReceiver);
 assert.equal(e['Local sequence files'].state,'Observed');
 assert.equal(e.MultiSync.state,'Unknown');
 assert.equal(e['Playback role'].state,'Unknown');
 assert.match(e.MultiSync.reason,/not incoming timing/);
 assert.match(e['Symptom verification'].next,/Compare this Remote's local FSEQ/);
 assert(!Object.hasOwn(e,'Saved network lighting outputs'));
});
run('FIELD-04 audio after first sequence: no fault inferred without media evidence',()=>{
 const e=evidenceOf(cases.audioTransition);
 assert.equal(e['Audio responsibility'].state,'Unknown');
 assert.match(e['Symptom verification'].next,/transitions.*consecutive sequences and media lifecycle/);
 assert.match(e['Symptom verification'].verify,/through the transition/);
 assert.equal(e['Symptom verification'].state,'Unknown');
});
run('FIELD-04 current running status cannot rule out past playback freeze',()=>{
 const e=evidenceOf(cases.freezeTransition);
 assert.equal(e['FPP playback service'].state,'Observed');
 assert.match(e['FPP playback service'].reason,/alone does not establish playback/);
 assert.match(e['Symptom verification'].next,/logs around the observed stop.*storage space.*transition/);
 assert.equal(e['Symptom verification'].state,'Unknown');
});
assert.equal(count,7);
console.log('7 field replay checks passed (four distinct cases; synthetic evidence, not physical acceptance).');
