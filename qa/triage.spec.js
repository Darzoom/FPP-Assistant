const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const knowledge=require('../knowledge/workflows.json');
const {handoffOptions}=require('../discovery');
const origin='http://127.0.0.1:8765';
test.beforeEach(async({page,context})=>{
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await page.goto(origin);
});
function track(page){const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push({method:r.method(),path:new URL(r.url()).pathname});});return requests;}
async function stage(page,id){await page.getByRole('button',{name:knowledge.triage.stages.find(s=>s.id===id).label,exact:true}).click();}
async function report(page,name){const pending=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();const raw=await fs.readFile(await (await pending).path(),'utf8');expect(raw).not.toMatch(/192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|Simulated-Kulp/);const parsed=JSON.parse(raw);expect(parsed.version).toBe('0.3.0-preview');await expect(page.locator('.as-version')).toHaveText('v'+parsed.version);return parsed;}
async function fillHandoff(page){
 const details=page.locator('details.as-case-details');
 if(!await details.evaluate(el=>el.open))await details.locator('summary').click();
 await page.getByLabel('Reported cause status',{exact:true}).selectOption({label:handoffOptions.causeStatus[2]});
 await expect(page.locator('#as-work')).toContainText('Cause not recorded as confirmed');
 await page.getByLabel('Reported cause category',{exact:true}).selectOption({label:handoffOptions.cause[1]});
 await page.getByLabel('Evidence supporting the cause',{exact:true}).selectOption({label:handoffOptions.basis[1]});
 await page.getByLabel('Corrective action actually taken',{exact:true}).selectOption({label:handoffOptions.action[1]});
 await page.getByLabel('Reason for the action',{exact:true}).selectOption({label:handoffOptions.reason[1]});
}
test('FIELD-06 desktop import problem is manual and cannot accidentally read FPP',async({page})=>{
 const requests=track(page);await page.locator('#as-trouble').click();
 await expect(page.getByRole('heading',{name:'Where are you seeing the problem?'})).toBeVisible();
 await stage(page,'xlights');
 await expect(page.getByRole('heading',{name:'xLights desktop guidance'})).toBeVisible();
 await expect(page.locator('#as-work')).toContainText('imported effect or model mismatch');
 await expect(page.locator('#as-work')).toContainText('No FPP fault has been established');
 await expect(page.locator('#as-symptom-evidence')).toHaveCount(0);
 const r=await report(page,'Download manual guidance report');
 expect(r.source).toContain('no FPP API reads');
 expect(r.userReportedVerification).toBe('Not tested / unsafe to test');
 expect(requests).toEqual([]);
 // Explicit transfer handoff, still no read until context is chosen.
 await stage(page,'network');
 await page.getByRole('button',{name:'Cannot upload from xLights',exact:true}).click();
 expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Sequences and/or media files',exact:true}).click();
 await expect(page.locator('#as-symptom-evidence')).toBeVisible();
 expect(requests.length).toBeGreaterThan(0);expect(requests.every(r=>r.method==='GET')).toBe(true);
});
test('FIELD-05 delayed or intermittent prop starts with stage comparison, not a guessed hardware fault',async({page})=>{
 const requests=track(page);await page.setViewportSize({width:375,height:812});
 await page.locator('#as-trouble').click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await stage(page,'physical');
 await page.getByRole('button',{name:'Lights start late, run intermittently or are out of sync',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('correct preview does not prove the rendered file');
 await expect(page.getByLabel('When does the problem occur?',{exact:true})).toBeHidden();
 await page.getByText('Add when the problem occurs (optional)',{exact:true}).click();
 await page.getByLabel('When does the problem occur?',{exact:true}).selectOption({label:'At the same sequence, transition or show time'});
 await expect(page.locator('#as-work')).toContainText('Compare the same sequence or transition with a working one');
 const r=await report(page,'Download manual guidance report');
 expect(r.failurePattern).toBe('At the same sequence, transition or show time');
 expect(r.reportedHandoff.causeStatus).toBe('Not established');
 expect(r.userReportedVerification).toBe('Not tested / unsafe to test');
 expect(requests).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('FIELD-07 multiple symptoms remain separate and do not infer wrong local FPP',async({page})=>{
 const requests=track(page);
 await page.locator('#as-helper').click();await page.getByRole('button',{name:'Guide a caller verbally',exact:true}).click();
 await stage(page,'unsure');
 await expect(page.locator('#as-work')).toContainText('Keep remaining issues separate');
 await expect(page.locator('#as-work')).toContainText('no FPP API reads will run');
 await stage(page,'xlights');
 await expect(page.locator('#as-work')).toContainText('xLights desktop guidance');
 await stage(page,'network');
 await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();
 await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('Caller-reported information only');
 expect(requests).toEqual([]);
});
test('FIELD-02 choose page access versus an explicitly reported daemon failure',async({page})=>{
 const requests=track(page);
 await page.locator('#as-trouble').click();await stage(page,'service');
 await page.getByRole('button',{name:'I cannot open the intended FPP page',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('does not establish the playback daemon state');
 expect(requests).toEqual([]);
 await stage(page,'service');
 await page.getByRole('button',{name:'Show stops or freezes',exact:true}).click();
 expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.locator('#as-symptom-evidence')).toBeVisible();
 expect(requests.length).toBeGreaterThan(0);
});
test('user can switch native context to verbal without any local reads',async({page})=>{
 const requests=track(page);await page.locator('#as-trouble').click();await stage(page,'network');
 await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();
 await page.getByRole('button',{name:'Guide without local FPP reads',exact:true}).click();
 await page.getByRole('button',{name:'Live network lighting data (DDP, E1.31 or Art-Net)',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('Caller-reported information only');
 expect(requests).toEqual([]);
});
test('FIELD-04 same transition observation carried on retry; outcome and action reset',async({page})=>{
 await page.context().addCookies([{name:'scenario',value:'daemonUnavailable',url:origin}]);
 await page.locator('#as-trouble').click();await stage(page,'playback');
 await page.getByRole('button',{name:'Music is missing',exact:true}).click();
 await expect(page.getByLabel('When does the problem occur?',{exact:true})).toBeHidden();
 await page.getByText('Add when the problem occurs (optional)',{exact:true}).click();
 await page.getByLabel('When does the problem occur?',{exact:true}).selectOption({label:'At the same sequence, transition or show time'});
 await page.getByRole('button',{name:'This FPP should play the music',exact:true}).click();
 const e=page.locator('#as-symptom-evidence');await expect(e).toContainText('Reported occurrence: At the same sequence, transition or show time');
 await fillHandoff(page);
 await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
 let r=await report(page,'Download support report');
 expect(r.observedStage).toBe('FPP playback, music or scheduling');
 expect(r.failurePattern).toBe('At the same sequence, transition or show time');
 expect(r.reportedHandoff.causeStatus).toBe(handoffOptions.causeStatus[2]);
 expect(r.reportedHandoff.cause).toBe(handoffOptions.cause[1]);
 expect(r.reportedHandoff.action).toBe(handoffOptions.action[1]);
 expect(r.reportedHandoff.reason).toBe(handoffOptions.reason[1]);
 expect(r.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
 // Changing the reported action clears the recorded retest.
 await page.getByLabel('Corrective action actually taken',{exact:true}).selectOption({label:handoffOptions.action[2]});
 await expect(page.locator('button[data-outcome="Not tested / unsafe to test"]')).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Retry read-only checks',exact:true}).click();
 await expect(e).toContainText('Reported occurrence: At the same sequence, transition or show time');
 r=await report(page,'Download support report');
 expect(r.reportedHandoff.causeStatus).toBe('Not established');
 expect(r.reportedHandoff.action).toBe('No change reported');
 expect(r.userReportedVerification).toBe('Not tested / unsafe to test');
});
test('verbal handoff records caller cause/action only with explicit evidence basis and retest',async({page})=>{
 const requests=track(page);
 await page.locator('#as-helper').click();await page.getByRole('button',{name:'Guide a caller verbally',exact:true}).click();
 await stage(page,'physical');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();
 await page.getByRole('button',{name:'A pixel port on this FPP device',exact:true}).click();
 for(let i=0;i<3;i++){await page.getByText('Record check observation (optional)',{exact:true}).click();await page.getByRole('button',{name:'Possible discrepancy reported',exact:true}).click();if(i<2)await page.getByRole('button',{name:'Still having problems — next check',exact:true}).click();}
 const closure=page.getByRole('region',{name:'Optional caller report'});
 await expect(closure).toBeVisible();
 await expect(closure.locator('details')).not.toHaveAttribute('open','');
 await expect(closure.getByLabel('Reported cause status',{exact:true})).not.toBeVisible();
 await expect(closure).toContainText('Download the current observations at any time.');
 // No closure details are required to export.
 let initial=await report(page,'Download caller observations');
 expect(initial.reportedHandoff.causeStatus).toBe('Not established');
 await fillHandoff(page);
 await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
 const r=await report(page,'Download caller observations');
 expect(r.observedStage).toBe('Physical lights, props or timing');
 expect(r.reportedHandoff.causeStatus).toBe(handoffOptions.causeStatus[2]);
 expect(r.reportedHandoff.cause).toBe(handoffOptions.cause[1]);
 expect(r.reportedHandoff.source).toContain('not confirmed by Assistant');
 expect(r.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
 // Reproduce the native Helper-003 evidence withdrawal, without a new operational test.
 await page.getByLabel('Evidence supporting the cause',{exact:true}).selectOption({label:'Not recorded'});
 await expect(closure).toContainText('Recorded cause status: Confirmation details not established');
 await expect(page.locator('#as-verbal-step')).toContainText('Previous verification cleared; record a new result only after a safe retest.');
 await expect(page.locator('button[data-outcome="Not tested / unsafe to test"]')).toHaveAttribute('aria-pressed','true');
 await closure.locator('summary').click();
 await expect(closure).toContainText('Recorded cause status: Confirmation details not established');
 await expect(closure.locator('.as-case-status')).toBeVisible();
 const revised=await report(page,'Download caller observations');
 expect(revised.reportedHandoff.causeStatus).toBe('Confirmation details not established');
 expect(revised.reportedHandoff.basis).toBe('Not recorded');
 expect(revised.reportedHandoff.action).toBe(r.reportedHandoff.action);
 expect(revised.userReportedVerification).toBe('Not tested / unsafe to test');
 expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Previous',exact:true}).click();
 await page.getByText('Record check observation (optional)',{exact:true}).click();
 await page.getByRole('button',{name:'Not checked or not established',exact:true}).click();
 await page.getByRole('button',{name:'Still having problems — next check',exact:true}).click();
 await expect(page.getByRole('button',{name:'Download caller observations',exact:true})).toBeVisible();
 const reopened=await report(page,'Download caller observations');
 expect(reopened.reportedHandoff.causeStatus).toBe('Not established');
 expect(reopened.userReportedVerification).toBe('Not tested / unsafe to test');
 expect(reopened.observations[2].result).toBe('Not checked or not established');
});
test('cause cannot become confirmed merely because retest appears successful',async({page})=>{
 await page.locator('#as-trouble').click();await stage(page,'playback');
 await page.getByRole('button',{name:'My lights do not work',exact:true}).click();
 await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.locator('#as-symptom-evidence')).toBeVisible();
 await page.getByText('Record cause, action and reason (optional)',{exact:true}).click();
 await page.getByLabel('Reported cause status',{exact:true}).selectOption({label:handoffOptions.causeStatus[2]});
 await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
 const r=await report(page,'Download support report');
 expect(r.reportedHandoff.causeStatus).toBe('Confirmation details not established');
 expect(r.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
});

test('candidate home offers direct beginner goals without automatic API reads',async({page})=>{
 const requests=track(page);
 await expect(page.getByRole('heading',{name:'What would you like to do?'})).toBeVisible();
 for(const id of ['as-home-setup','as-home-trouble','as-primary','as-home-helper','as-discover'])await expect(page.locator('#'+id)).toBeVisible();
 await page.locator('#as-home-setup').click();
 await expect(page.getByRole('heading',{name:/What should this FPP device do/})).toBeVisible();
 await page.locator('#as-overview').click();await page.locator('#as-home-trouble').click();
 await expect(page.getByRole('heading',{name:'Where are you seeing the problem?'})).toBeVisible();
 await page.locator('#as-overview').click();await page.locator('#as-home-helper').click();
 await expect(page.getByRole('button',{name:'Guide a caller verbally',exact:true})).toBeVisible();
 expect(requests).toEqual([]);
 await page.locator('#as-overview').click();await page.locator('#as-primary').click();
 await expect(page.locator('#as-device-findings')).toBeVisible();
 expect(requests.length).toBeGreaterThan(0);expect(requests.every(r=>r.method==='GET')).toBe(true);
});
for(const [stageId,id] of [['physical','timing'],['service','access'],['xlights','desktop'],['unsure','mixed']]){
 test('candidate manual '+id+' reveals one check, preserves complete export and stays read-free',async({page})=>{
  const requests=track(page),manual=knowledge.triage.manual[id];
  await page.locator('#as-home-trouble').click();await stage(page,stageId);
  if(knowledge.triage.stages.find(s=>s.id===stageId).symptoms.length)await page.getByRole('button',{name:manual.label,exact:true}).click();
  const panel=page.locator('#as-manual-step'),current=panel.locator('.as-current-check'),reference=panel.locator('details').filter({hasText:'All manual checks (optional reference)'});
  await expect(current.locator('p')).toHaveText(manual.steps[0]);
  await expect(reference.locator('li').first()).toBeHidden();
  await expect(panel.getByRole('button',{name:'Previous',exact:true})).toBeHidden();
  let r=await report(page,'Download manual guidance report');
  expect(r.checks).toEqual(manual.steps);expect(r.userReportedVerification).toBe('Not tested / unsafe to test');
  await panel.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
  r=await report(page,'Download manual guidance report');
  expect(r.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
  // Synthetic retest; continuing invalidates the prior reported outcome.
  for(let i=1;i<manual.steps.length;i++){
   await panel.getByRole('button',{name:'Still having problems — next check',exact:true}).click();
   await expect(current.locator('p')).toHaveText(manual.steps[i]);
  }
  await expect(panel.getByRole('button',{name:'Still having problems — next check',exact:true})).toBeHidden();
  r=await report(page,'Download manual guidance report');
  expect(r.checks).toEqual(manual.steps);expect(r.userReportedVerification).toBe('Not tested / unsafe to test');
  await reference.locator('summary').click();await expect(reference.locator('li')).toHaveText(manual.steps);
  await expect(reference.locator('li').first()).toBeVisible();
  await panel.getByRole('button',{name:'Previous',exact:true}).click();
  await expect(current.locator('p')).toHaveText(manual.steps[manual.steps.length-2]);
  await expect(reference.locator('li').first()).toBeHidden();
  expect(requests).toEqual([]);
 });
}
test('candidate retains full manual list for verbal Helper with no FPP reads',async({page})=>{
 const requests=track(page);await page.locator('#as-home-helper').click();await page.getByRole('button',{name:'Guide a caller verbally',exact:true}).click();await stage(page,'unsure');
 const list=page.locator('#as-work > ol li');await expect(list).toHaveText(knowledge.triage.manual.mixed.steps);
 for(const li of await list.all())await expect(li).toBeVisible();
 const r=await report(page,'Download manual guidance report');expect(r.source).toContain('Caller-reported');expect(r.checks).toEqual(knowledge.triage.manual.mixed.steps);expect(requests).toEqual([]);
});
