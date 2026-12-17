const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {cases,path}=require('./field-cases');
const origin='http://127.0.0.1:8765';
async function chooseObservedStage(page,symptom){
 const stage=['Some controllers do not respond','Cannot upload from xLights'].includes(symptom)?'Network, controller access or upload':symptom==='Only part of a prop lights'?'Physical lights, props or timing':'FPP playback, music or scheduling';
 await page.getByRole('button',{name:stage,exact:true}).click();
}
async function openReplay(page,c){
 const requests=[];
 // Reconstruct only explicitly provided field evidence. Never merge healthy
 // defaults into an incomplete case and never contact a real device.
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==origin)return route.abort();
  if(!url.pathname.startsWith('/api/'))return route.continue();
  const key=url.pathname+url.search;
  requests.push({method:request.method(),key});
  if(request.method()!=='GET')return route.fulfill({status:405,body:'read only fixture'});
  return Object.hasOwn(c.api,key)
   ?route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(c.api[key])})
   :route.fulfill({status:503,contentType:'application/json',body:'{"error":"field evidence not provided"}'});
 });
 await page.goto(origin);
 return requests;
}
async function selectCase(page,c){
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,c.symptom);await page.getByRole('button',{name:c.symptom,exact:true}).click();
 await page.getByRole('button',{name:c.context,exact:true}).click();
 await expect(page.locator('#as-symptom-evidence')).toBeVisible();
 return page.locator('#as-symptom-evidence');
}
async function supportReport(page,button='Download support report'){
 const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:button,exact:true}).click();
 const raw=await fs.readFile(await (await pending).path(),'utf8');
 expect(raw).not.toContain('sample-sequence');
 expect(raw).not.toContain('field evidence not provided');
 return JSON.parse(raw);
}
function verifyReadOnly(requests){
 expect(requests.length).toBeGreaterThan(0);
 expect(requests.every(r=>r.method==='GET'&&Object.values(path).includes(r.key))).toBeTruthy();
}
test('FIELD-01 actual port mismatch and user-reported retest replay',async({page})=>{
 const c=cases.partialProp,requests=await openReplay(page,c);
 const evidence=await selectCase(page,c);
 await expect(evidence.getByRole('article',{name:'Saved direct pixel configuration'})).toHaveAttribute('data-state','Observed');
 await expect(page.getByLabel('Affected saved port').locator('option')).toContainText(['Choose port','Port 7 — 212 configured data pixels']);
 await page.getByLabel('Affected saved port').selectOption('0');
 await page.getByLabel('Physical pixels on affected port').fill('256');
 await expect(evidence).not.toContainText('44 pixel discrepancy');
 await page.getByLabel('Confirm actual affected port and count').check();
 await expect(evidence).toContainText('44 pixel discrepancy');
 await expect(evidence).toContainText('Compare model placement and xLights mapping before changing the port or replacing pixels.');
 let report=await supportReport(page);
 expect(report.affectedPortComparison).toEqual({port:7,expected:256,configured:212,difference:44,state:'Review'});
 expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
 // Reproduce the documented physical correction but require explicit new
 // user confirmation. No config write, auto-repair or automatic retest.
 await page.getByLabel('Physical pixels on affected port').fill('212');
 await expect(page.getByLabel('Confirm actual affected port and count')).not.toBeChecked();
 await page.getByLabel('Confirm actual affected port and count').check();
 await expect(evidence).toContainText('Consistent — physical and configured data pixel counts match');
 await expect(evidence.getByRole('article',{name:'Symptom verification'})).toHaveAttribute('data-state','Unknown');
 await page.getByRole('button',{name:'Original symptom no longer occurs in a controlled test',exact:true}).click();
 report=await supportReport(page);
 expect(report.affectedPortComparison).toEqual({port:7,expected:212,configured:212,difference:0,state:'Consistent'});
 expect(report.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
 verifyReadOnly(requests);
 expect(requests.map(r=>r.key)).toContain(path.bbbPixels);
 expect(requests.map(r=>r.key)).not.toContain(path.piPixels);
});
test('FIELD-02 daemon stopped, missing upgrade logs do not infer upgrade diagnosis',async({page})=>{
 const requests=await openReplay(page,cases.stoppedDaemon);
 const evidence=await selectCase(page,cases.stoppedDaemon);
 const daemon=evidence.getByRole('article',{name:'FPP playback service'});
 await expect(daemon).toHaveAttribute('data-state','Review');
 await expect(daemon).toContainText('cause has not been established');
 await expect(daemon).toContainText('do not restart or reinstall during a live show');
 await expect(evidence).toContainText('An incomplete upgrade is one possible cause, not a confirmed diagnosis');
 const report=await supportReport(page);
 expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
 verifyReadOnly(requests);
});
for(const c of [cases.remotePlayer,cases.remoteReceiver]){
 test(c.id+' '+c.context+' — do not confuse sync and pixel streaming',async({page})=>{
  const requests=await openReplay(page,c);
  const evidence=await selectCase(page,c);
  await expect(evidence.getByRole('article',{name:'MultiSync'})).toHaveAttribute('data-state','Unknown');
  await expect(evidence.getByRole('article',{name:'Playback role'})).toHaveAttribute('data-state','Unknown');
  await expect(evidence.getByRole('article',{name:'Saved network lighting outputs'})).toHaveCount(0);
  if(c===cases.remoteReceiver){
   await expect(evidence.getByRole('article',{name:'Local sequence files'})).toHaveAttribute('data-state','Observed');
   await expect(evidence.getByRole('article',{name:'MultiSync'})).toContainText('not incoming timing');
  }else{
   await expect(evidence.getByRole('article',{name:'Local sequence files'})).toHaveAttribute('data-state','Unknown');
   await expect(evidence).toContainText('verify each affected Remote separately');
  }
  const report=await supportReport(page);
  expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
  verifyReadOnly(requests);
 });
}
test('FIELD-03 verbal Helper preserves unresolved caller-reported evidence',async({page})=>{
 const c=cases.remoteReceiver,requests=await openReplay(page,c);
 await page.locator('#as-helper').click();
 await page.getByRole('button',{name:'Guide a caller verbally'}).click();
 await chooseObservedStage(page,c.symptom);await page.getByRole('button',{name:c.symptom,exact:true}).click();
 await page.getByRole('button',{name:c.context,exact:true}).click();
 // The reported presence of files does not establish matching files.
 for(let step=0;step<3;step++){
  await page.getByRole('button',{name:'Not checked or not established',exact:true}).click();
  if(step<2)await page.getByRole('button',{name:'Next check',exact:true}).click();
 }
 const report=await supportReport(page,'Download caller observations');
 expect(report.observations.map(o=>o.result)).toEqual(Array(3).fill('Not checked or not established'));
 expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
 expect(report.source).toContain('no FPP API reads');
 expect(requests).toEqual([]);
});
test('FIELD-04 missing music after sequence transition stays unverified',async({page})=>{
 const requests=await openReplay(page,cases.audioTransition);
 const evidence=await selectCase(page,cases.audioTransition);
 await expect(evidence.getByRole('article',{name:'Audio responsibility'})).toHaveAttribute('data-state','Unknown');
 await expect(evidence).toContainText('consecutive sequences and media lifecycle');
 await expect(evidence).toContainText('through the transition');
 const report=await supportReport(page);
 expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
 verifyReadOnly(requests);
});
test('FIELD-04 reported freeze with synthetic currently-running daemon does not establish recovery',async({page})=>{
 const requests=await openReplay(page,cases.freezeTransition);
 const evidence=await selectCase(page,cases.freezeTransition);
 const daemon=evidence.getByRole('article',{name:'FPP playback service'});
 await expect(daemon).toHaveAttribute('data-state','Observed');
 await expect(daemon).toContainText('does not establish playback');
 await expect(evidence.getByRole('article',{name:'Symptom verification'})).toHaveAttribute('data-state','Unknown');
 await expect(evidence).toContainText('logs around the observed stop');
 await expect(page.getByRole('button',{name:'Not tested / unsafe to test',exact:true})).toHaveAttribute('aria-pressed','true');
 verifyReadOnly(requests);
});
