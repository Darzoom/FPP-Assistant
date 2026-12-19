const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const previewVersion='0.3.0-preview';
async function expectPreviewVersion(page,report){
 expect(report.version).toBe(previewVersion);
 await expect(page.locator('.as-version')).toHaveText('v'+report.version);
 expect(require('../pluginInfo.json').description).toContain('('+report.version+')');
}
async function chooseObservedStage(page,symptom){
 const stage=['Some controllers do not respond','Cannot upload from xLights'].includes(symptom)?'Network, controller access or upload':symptom==='Only part of a prop lights'?'Physical lights, props or timing':'FPP playback, music or scheduling';
 await page.getByRole('button',{name:stage,exact:true}).click();
}
test.beforeEach(async({page,context})=>{
 await context.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:8765'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:8765');
});
async function scenario(page,name){await page.context().addCookies([{name:'scenario',value:name,url:'http://127.0.0.1:8765'}]);}
async function discover(page){await page.locator('#as-discover').click();await expect(page.getByRole('heading',{name:'Network findings'})).toBeVisible();}
for(const [name,expected] of [['healthy','No issues found'],['overlap','subnets overlap'],['weakWifi','Weak Wi-Fi'],['linkLocal','Link-local'],['malformed','Network response unavailable'],['remoteUnavailable','No recognizable remote records'],['timeout','Network response unavailable']]){
 test('discovery: '+name,async({page})=>{await scenario(page,name);await discover(page);await expect(page.locator('#as-work')).toContainText(expected);});
}
test('setup wizard back and completion',async({page})=>{
 await page.locator('#as-setup').click();
 await page.getByRole('button',{name:'Main show player',exact:true}).click();
 await page.getByRole('button',{name:'Back',exact:true}).click();
 await page.getByRole('button',{name:'Remote playing local sequences',exact:true}).click();
 for(const name of ['Separate show network','No music'])await page.getByRole('button',{name,exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('Use Remote mode');
 await page.getByRole('button',{name:'Compare with current FPP'}).click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
 const card=page.getByRole('article',{name:'Playback role'});
 await expect(card).toHaveAttribute('data-state','Review');
 await expect(card).toContainText('Intended: Remote playing local sequences');
 await expect(card).toContainText('Reported: Player');
});
for(const symptom of ['My lights do not work','Some controllers do not respond','My remotes do not play','Music is missing','Show stops or freezes','Cannot upload from xLights','Only part of a prop lights']){
 test('troubleshooting: '+symptom,async({page})=>{await page.locator('#as-trouble').click();await chooseObservedStage(page,symptom);await page.getByRole('button',{name:symptom,exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();await expect(page.locator('#as-work')).toContainText('configuration not yet validated');});
}
for(const [name,expected] of [['daemonUnavailable','HTTP 503'],['invalidJson','Timeout, network or JSON error'],['emptySequences','configuration not yet validated']]){
 test('availability: '+name,async({page})=>{await scenario(page,name);await page.locator('#as-trouble').click();await chooseObservedStage(page,'Show stops or freezes');await page.getByRole('button',{name:'Show stops or freezes'}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();await expect(page.locator('#as-work')).toContainText(expected);});
}
test('cancel obsolete discovery',async({page})=>{await scenario(page,'timeout');await page.locator('#as-discover').click();await page.locator('#as-setup').click();await expect(page.locator('#as-work')).toContainText('Step 1');await page.waitForTimeout(5500);await expect(page.locator('#as-work')).toContainText('Step 1');});
test('redacted report',async({page})=>{await discover(page);const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download redacted discovery report'}).click();const d=await pending;const raw=await fs.readFile(await d.path(),'utf8');expect(raw).not.toContain('192.0.2.');expect(raw).not.toContain('198.51.100.');expect(raw).not.toContain('Simulated-Kulp');const report=JSON.parse(raw);expect(report.reportedDeviceCount).toBe(1);await expectPreviewVersion(page,report);});

for(const [name,expected] of [['daemonStopped','daemon is not running'],['emptySequences','No local FSEQ sequences reported'],['daemonUnavailable','daemon health cannot be established']]){
 test('diagnostic: '+name,async({page})=>{await scenario(page,name);await page.locator('#as-trouble').click();await chooseObservedStage(page,'Show stops or freezes');await page.getByRole('button',{name:'Show stops or freezes'}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('heading',{name:'Diagnostic findings'})).toBeVisible();await expect(page.locator('#as-work')).toContainText(expected);});
}

test('gateway and DNS findings remain redacted',async({page})=>{await scenario(page,'badRouting');await page.locator('#as-trouble').click();await chooseObservedStage(page,'My lights do not work');await page.getByRole('button',{name:'My lights do not work',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.locator('#as-work')).toContainText('outside reported active IPv4 subnets');await expect(page.locator('#as-work')).toContainText('saved DNS server is not');const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();const raw=await fs.readFile(await (await pending).path(),'utf8');expect(raw).not.toContain('203.0.113.1');expect(raw).not.toContain('192.0.2.');});

test('static mismatch and reported MultiSync roles',async({page})=>{await scenario(page,'staticMismatch');await page.locator('#as-trouble').click();await chooseObservedStage(page,'My remotes do not play');await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.locator('#as-work')).toContainText('Saved static address or mask differs');await expect(page.locator('#as-work')).toContainText('1 Player and 1 Remote FPP inventory records');});

test('modern Player role is recognized without inferring live connectivity',async({page})=>{
 await scenario(page,'modernSyncRole');await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'My remotes do not play');
 await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();
 await page.getByRole('button',{name:'An affected FPP Remote intended to play local sequences',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('1 Player and 1 Remote FPP inventory records');
 await expect(page.locator('#as-work')).toContainText('Inventory presence does not establish current reachability or synchronized playback');
 await expect(page.locator('#as-work')).not.toContainText('No Player role reported in MultiSync inventory');
 await expect(page.locator('#as-work')).not.toContainText('Some FPP inventory roles are unavailable or unrecognized');
});

test('network output overlap and absent saved target',async({page})=>{await scenario(page,'outputConflict');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Some controllers do not respond');await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await expect(page.locator('#as-work')).toContainText('Network output channel ranges overlap');await expect(page.locator('#as-work')).toContainText('target is absent from reported inventory');});

test('direct pixel and protocol diagnostics',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await expect(page.locator('#as-work')).toContainText('100 configured data pixels and 300');await expect(page.locator('#as-work')).toContainText('enabled DDP output records');await expect(page.locator('#as-work')).toContainText('outside reported active local IPv4 subnets');});

test('zero group count is ungrouped for summary and confirmed affected port comparison',async({page})=>{
 await scenario(page,'zeroGroupPixelConfig');await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Only part of a prop lights');
 await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();
 await page.getByRole('button',{name:'A pixel port on this FPP device',exact:true}).click();
 await expect(page.getByLabel('Affected saved port').locator('option')).toContainText(['Choose port','Port 1 — 100 configured data pixels']);
 await expect(page.locator('#as-native-step .as-check-location')).toContainText('Input/Output Setup → Channel Outputs');
 await expect(page.locator('#as-native-step .as-check-location')).toContainText('pixel-string tab');
 await page.getByLabel('Affected saved port').selectOption('0');
 await page.getByLabel('Physical pixels on affected port').fill('100');
 await page.getByLabel('Confirm actual affected port and count').check();
 await expect(page.locator('#as-work')).toContainText('Consistent — physical and configured data pixel counts match');
 await expect(page.locator('#as-work')).toContainText('100 configured data pixels and 300');
 await expect(page.locator('#as-work')).not.toContainText('direct pixel configuration records are invalid or unsupported');
});
test('invalid pixel group does not become an observed zero or a port comparison',async({page})=>{
 await scenario(page,'invalidGroupPixelConfig');await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Only part of a prop lights');
 await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();
 await page.getByRole('button',{name:'A pixel port on this FPP device',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('unknown count is not zero');
 await expect(page.locator('#as-work')).toContainText('No complete supported port counts available');
 await expect(page.getByLabel('Affected saved port')).toHaveCount(0);
 await expect(page.locator('#as-work')).toContainText('Configured data pixel count unknown (incomplete configuration)');
 await expect(page.locator('#as-work')).not.toContainText('0 configured active pixel ports');
});

test('expected pixel count comparison stays local',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await expect(page.locator('#as-work')).toContainText('Cape: Simulated cape');await page.getByRole('spinbutton',{name:'Expected pixels for port 1'}).fill('144');await expect(page.locator('#as-work')).toContainText('44 pixel discrepancy');await page.getByRole('spinbutton',{name:'Expected pixels for port 1'}).fill('100');await expect(page.locator('#as-work')).toContainText('Expected and configured counts match');});

test('local xLights network XML comparison',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Some controllers do not respond');await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();const input=page.getByLabel('xLights network configuration');await input.setInputFiles({name:'xlights_networks.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" IP="203.0.113.20"/><Controller Type="Ethernet" IP="192.0.2.99"/></Networks>')});await expect(page.locator('#as-work')).toContainText('Matching IPv4 addresses: 1');await expect(page.locator('#as-work')).toContainText('xLights only (review scope): 1');await input.setInputFiles({name:'bad.xml',mimeType:'text/xml',buffer:Buffer.from('<!DOCTYPE Networks><Networks/>')});await expect(page.locator('#as-work')).toContainText('Cannot compare this file');});

test('xLights only excluded and custom layout inventory',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByLabel('xLights network configuration').setInputFiles({name:'net.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" ActiveState="xLights Only" IP="192.0.2.99"/></Networks>')});await expect(page.locator('#as-work')).toContainText('1 xLights Only or Inactive controllers excluded');await page.getByLabel('xLights controller name').fill('Demo');await page.getByLabel('xLights model configuration').setInputFiles({name:'layout.xml',mimeType:'text/xml',buffer:Buffer.from('<xrgb><models><model name="Demo prop" Controller="Demo" DisplayAs="Custom" StringType="RGB Nodes" CustomModelCompressed="1,0,0;2,0,1"><ControllerConnection Port="1"/></model></models></xrgb>')});await expect(page.locator('#as-work')).toContainText('Demo prop — 2 nodes');});

test('vendor-aware Kulp guidance',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Some controllers do not respond');await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByLabel('xLights network configuration').setInputFiles({name:'net.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" Vendor="Kulp" Name="Demo" ActiveState="xLights Only" IP="192.0.2.99"/><Controller Type="Ethernet" Vendor="Kulp" Name="Demo2" ActiveState="Active" IP="192.0.2.98"/></Networks>')});await expect(page.locator('#as-work')).toContainText('Kulp: xLights Only is expected for FPP-based playback');await expect(page.locator('#as-work')).toContainText('Review: Kulp: xLights Only is expected for normal FPP-based playback');await expect(page.locator('#as-work')).toContainText('xLights only (review scope): 1');});

test('native cape definition lookup',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByRole('button',{name:'List local cape definitions'}).click();await page.getByLabel('Local cape definition').selectOption('DemoCape');await expect(page.locator('#as-work')).toContainText('Definition: DemoCape; pinout version: 1.x');await expect(page.locator('#as-work')).toContainText('1 output definition entries');});

test('no guessed cape revision',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByRole('button',{name:'Match configured cape'}).click();await expect(page.locator('#as-work')).toContainText('No exact configured cape revision found');});

test('local capability preview preserves unknown inherited values',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();const input=page.getByLabel('xLights capability definition');await input.setInputFiles({name:'demo.xcontroller',mimeType:'text/xml',buffer:Buffer.from('<Vendor Name="Demo"><Controller Name="Board"><Variant Name="v1" Base="Demo:base"><MaxPixelPort>16</MaxPixelPort></Variant></Controller></Vendor>')});await page.getByLabel('Capability variant').selectOption('0');await expect(page.locator('#as-work')).toContainText('Maximum pixel ports: 16');await expect(page.locator('#as-work')).toContainText('Maximum channels per pixel port: Unknown');await input.setInputFiles({name:'bad.xml',mimeType:'text/xml',buffer:Buffer.from('<!DOCTYPE Vendor><Vendor/>')});await expect(page.locator('#as-work')).toContainText('Cannot read supported capability XML');});

test('local inherited capabilities and exact network match',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByLabel('xLights network configuration').setInputFiles({name:'net.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" Vendor="Demo" Model="Board" Variant="v1" IP="192.0.2.99"/></Networks>')});await expect(page.locator('#as-work')).toContainText('xLights only (review scope): 1');await page.getByLabel('xLights capability definition').setInputFiles({name:'demo.xcontroller',mimeType:'text/xml',buffer:Buffer.from('<Vendor Name="Demo"><AbstractVariant Name="base"><MaxPixelPort>16</MaxPixelPort><MaxPixelPortChannels>300</MaxPixelPortChannels></AbstractVariant><Controller Name="Board"><Variant Name="v1" Base="Demo:base"><MaxPixelPort>8</MaxPixelPort></Variant></Controller></Vendor>')});await page.getByRole('button',{name:'Match imported xLights controller'}).click();await expect(page.locator('#as-work')).toContainText('Maximum pixel ports: 8');await expect(page.locator('#as-work')).toContainText('Maximum channels per pixel port: 300');});

test('capability comparison requires local controller confirmation',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Only part of a prop lights');await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await page.getByText('Show technical details',{exact:true}).click();await page.getByLabel('xLights capability definition').setInputFiles({name:'demo.xcontroller',mimeType:'text/xml',buffer:Buffer.from('<Vendor Name="Demo"><Controller Name="Board"><Variant Name="v1"><MaxPixelPort>1</MaxPixelPort><MaxPixelPortChannels>200</MaxPixelPortChannels></Variant></Controller></Vendor>')});await page.getByLabel('Capability variant').selectOption('0');await expect(page.locator('#as-work')).not.toContainText('300 summed sequence channels versus declared 200');await page.getByLabel('Confirm capability applies to local controller').check();await expect(page.locator('#as-work')).toContainText('300 summed sequence channels versus declared 200');});

test('beginner details collapsed by default',async({page})=>{await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('heading',{name:'Start here',exact:true})).toBeVisible();await expect(page.getByLabel('xLights capability definition')).toBeHidden();await expect(page.getByRole('button',{name:'List local cape definitions'})).toBeHidden();await expect(page.getByRole('button',{name:'Match configured cape'})).toBeHidden();await page.getByText('Show technical details',{exact:true}).click();await expect(page.getByLabel('xLights capability definition')).toBeVisible();});
test('verbal helper does not query local FPP',async({page})=>{const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url());});await page.locator('#as-helper').click();await page.getByRole('button',{name:'Guide a caller verbally'}).click();await chooseObservedStage(page,'My remotes do not play');await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.locator('#as-work')).toContainText('Suggested check 1 of 3');await page.getByRole('button',{name:'Still having problems — next check'}).click();await expect(page.locator('#as-work')).toContainText('Suggested check 2 of 3');expect(requests).toEqual([]);});

test('beginner sees unrelated review findings without technical details',async({page})=>{await scenario(page,'badRouting');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('heading',{name:'Diagnostic findings',exact:true})).toBeVisible();await expect(page.getByText('The saved address used to reach other networks is outside the reported local network ranges.',{exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'Technical diagnostic evidence'})).toBeHidden();await expect(page.getByRole('heading',{name:'Could not verify'})).toBeVisible();await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();await expect(page.getByText('The saved address used to reach other networks is outside the reported local network ranges.',{exact:true})).toBeVisible();});

test('static mismatch gives safe native corrective guidance',async({page})=>{await scenario(page,'staticMismatch');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByText('The saved manual network settings differ from the currently reported address.',{exact:true})).toBeVisible();await expect(page.getByText('Next step: Review saved and active settings in FPP; do not restart networking during playback.',{exact:true})).toBeVisible();});

test('only applicable pixel output endpoint is requested',async({page})=>{const paths=[];page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/'))paths.push(u.pathname);});await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();expect(paths.length).toBe(11);expect(paths).toContain('/api/channel/output/co-bbbStrings');expect(paths).not.toContain('/api/channel/output/co-pixelStrings');});

for(const [name,count,selected] of [['piPlatform',11,'/api/channel/output/co-pixelStrings'],['unknownPlatform',10,null],['unavailablePlatform',10,null]])test('hardware selection: '+name,async({page})=>{await scenario(page,name);const paths=[];page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/'))paths.push(u.pathname);});await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();expect(paths.length).toBe(count);expect(paths.filter(p=>p==='/api/channel/output/co-bbbStrings'||p==='/api/channel/output/co-pixelStrings')).toEqual(selected?[selected]:[]);if(selected)await expect(page.locator('#as-work')).toContainText('100 configured data pixels and 300');else await expect(page.locator('#as-work')).toContainText('Hardware platform not recognized');});

test('support report includes timing without raw configuration',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();const raw=await fs.readFile(await (await pending).path(),'utf8');const report=JSON.parse(raw);expect(report.elapsedMs).toBeGreaterThanOrEqual(0);expect(report.checks.filter(c=>Number.isInteger(c.elapsedMs)&&c.elapsedMs>=0)).toHaveLength(11);expect(report.checks.filter(c=>c.elapsedMs===null)).toHaveLength(1);for(const secret of ['192.0.2.','198.51.100.','203.0.113.20','Simulated-Kulp','virtualStrings','capeInfo'])expect(raw).not.toContain(secret);for(const check of report.checks)expect(Object.keys(check).sort()).toEqual(['elapsedMs','name','result']);});

test('isolated diagnostic timing baseline',async({page})=>{const samples=[];for(let i=0;i<5;i++){await scenario(page,'healthy');await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();const report=JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));expect(Number.isInteger(report.elapsedMs)).toBeTruthy();samples.push(report.elapsedMs);}const sorted=[...samples].sort((a,b)=>a-b);console.log('ISOLATED API COLLECTION BASELINE ms '+JSON.stringify({samples,min:sorted[0],median:sorted[2],max:sorted[4]}));});

test('cancel diagnostic before delayed hardware selection',async({page})=>{let release;const gate=new Promise(r=>release=r);const paths=[];page.on('request',r=>paths.push(new URL(r.url()).pathname));await page.route('**/api/system/info?simple=1',async route=>{await gate;await route.abort().catch(()=>{});});await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();await expect.poll(()=>paths.includes('/api/system/info')).toBeTruthy();await page.locator('#as-helper').click();release();await expect(page.locator('#as-work')).toContainText('Guide a caller');expect(paths.filter(p=>p.includes('co-bbbStrings')||p.includes('co-pixelStrings'))).toEqual([]);await expect(page.getByRole('button',{name:'Download support report'})).toHaveCount(0);});

 test('partial failure preserves findings and user retry recovers status',async({page})=>{
 await scenario(page,'daemonUnavailable');
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Show stops or freezes');await page.getByRole('button',{name:'Show stops or freezes',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Some information could not be read'})).toBeVisible();
 await expect(page.locator('#as-work')).toContainText('daemon health cannot be established');
 await expect(page.locator('#as-work')).toContainText('1 local FSEQ sequences reported');
 await scenario(page,'pixelConfig');
 await page.getByRole('button',{name:'Retry read-only checks'}).click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
 await expect(page.locator('#as-work')).toContainText('FPP reports its daemon is running');
 await expect(page.locator('#as-work')).not.toContainText('daemon health cannot be established');
 await expect(page.getByRole('heading',{name:'Some information could not be read'})).toHaveCount(0);
 });

for(const [status,expected] of [[401,'Access was denied'],[403,'Access was denied'],[404,'A requested resource was not found'],[429,'FPP reported too many requests'],[503,'FPP returned a server error']]){
 test('recovery guidance HTTP '+status,async({page})=>{
 await scenario(page,'pixelConfig');
 await page.route('**/api/system/status',route=>route.fulfill({status,body:'private error detail'}));
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Show stops or freezes');await page.getByRole('button',{name:'Show stops or freezes',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.getByRole('button',{name:'Retry read-only checks'})).toBeVisible();
 await expect(page.locator('#as-work')).toContainText('FPP status: '+expected);
 await expect(page.locator('#as-work')).not.toContainText('private error detail');
 });
}
for(const [name,expected] of [['invalidJson','returned unreadable data'],['malformed','response format could not be interpreted'],['timeout','did not complete']]){
 test('recovery guidance '+name,async({page})=>{
 await scenario(page,name);
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.getByRole('button',{name:'Retry read-only checks'})).toBeVisible();
 await expect(page.locator('#as-work')).toContainText(expected);
 });
}

 test('corrective guidance explains verification and change impact',async({page})=>{
 await scenario(page,'staticMismatch');
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Music is missing');await page.getByRole('button',{name:'Music is missing',exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Diagnostic findings'})).toBeVisible();
 await expect(page.getByText('Verify: Confirm active settings after an approved maintenance window and verify controller access.',{exact:true})).toBeVisible();
 await expect(page.getByText('Next step: Review saved and active settings in FPP; do not restart networking during playback.',{exact:true})).toBeVisible();
 });

const workflowExpectations=[
 ['My lights do not work',['separates a playback problem','compare before editing','independently of sequence playback','disconnect power before handling wiring']],
 ['Some controllers do not respond',['do not establish data delivery','address changes may disconnect devices','different delivery paths']],
 ['My remotes do not play',['intended architecture is known','absence alone does not prove','do not establish synchronization']],
 ['Music is missing',['device intended to play music','verify the file before replacing it','playlist and audio lifecycle evidence']],
 ['Show stops or freezes',['unavailable status response alone proves none','outside scheduled playback','not a confirmed diagnosis']],
 ['Cannot upload from xLights',['upload-specific failure','do not disable security','before deleting files or changing permissions']],
 ['Only part of a prop lights',['verify physical model placement','actual wiring before editing','does not prove either is faulty']]
];
for(const [symptom,steps] of workflowExpectations){
 test('hobbyist educational workflow: '+symptom,async({page})=>{
  await scenario(page,'pixelConfig');
  await page.locator('#as-trouble').click();
  await chooseObservedStage(page,symptom);await page.getByRole('button',{name:symptom,exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
  await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
  // A successful safe retest can be recorded immediately without completing the other checks.
  await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
  await expect(page.locator('#as-native-step')).toContainText('No more checks required for this symptom.');
  await expect(page.locator('#as-native-step')).toContainText('Suggested check 1 of '+steps.length);
  const early=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
  const earlyReport=JSON.parse(await fs.readFile(await (await early).path(),'utf8'));
  expect(earlyReport.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
  expect(earlyReport.reportedHandoff.causeStatus).toBe('Not established');
  // Every rule can still be followed one at a time, with the full reference optional.
  for(let i=0;i<steps.length;i++){
   await expect(page.locator('#as-native-step')).toContainText('Suggested check '+(i+1)+' of '+steps.length);
   await expect(page.locator('#as-native-step .as-current-check')).toContainText(steps[i]);
   const current=page.locator('#as-native-step .as-current-check');
   for(const label of ['What to check','Where to check','Why it matters'])await expect(current.getByRole('heading',{name:label,exact:true})).toBeVisible();
   await expect(current.locator('.as-check-location')).not.toBeEmpty();
   await expect(page.locator('#as-native-step details').filter({has:page.getByText('Guidance for your selected situation (optional)',{exact:true})})).not.toHaveAttribute('open','');
   if(i<steps.length-1)await page.getByRole('button',{name:'Still having problems — next check',exact:true}).click();
  }
  await page.getByText('All troubleshooting checks (optional reference)',{exact:true}).click();
  for(const step of steps)await expect(page.locator('#as-work li').filter({hasText:step}).first()).toBeVisible();
 });
 test('verbal helper educational workflow: '+symptom,async({page})=>{
  const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url());});
  await page.locator('#as-helper').click();
  await page.getByRole('button',{name:'Guide a caller verbally'}).click();
  await chooseObservedStage(page,symptom);await page.getByRole('button',{name:symptom,exact:true}).click();await page.getByRole('button',{name:'Not sure',exact:true}).click();
  const downloadReport=async()=>{
   const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download caller observations',exact:true}).click();
   return JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));
  };
  const untouched=await downloadReport();
  expect(untouched.observations.map(o=>o.result)).toEqual(Array(steps.length).fill('Not checked or not established'));
  expect(untouched.userReportedVerification).toBe('Not tested / unsafe to test');
  await expect(page.getByLabel('Reported cause status',{exact:true})).not.toBeVisible();
  await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
  await expect(page.locator('#as-verbal-step')).toContainText('No more checks required for this symptom.');
  const solved=await downloadReport();
  expect(solved.userReportedVerification).toBe('Original symptom no longer occurs in a controlled test');
  expect(solved.reportedHandoff.causeStatus).toBe('Not established');
  expect(solved.observations).toEqual(untouched.observations);
  for(let i=0;i<steps.length;i++){
   await expect(page.getByText('Suggested check '+(i+1)+' of '+steps.length,{exact:true})).toBeVisible();
   await expect(page.locator('#as-verbal-step .as-current-check')).toContainText(steps[i]);
   const current=page.locator('#as-verbal-step .as-current-check');
   for(const label of ['What to check','Where to check','Why it matters'])await expect(current.getByRole('heading',{name:label,exact:true})).toBeVisible();
   await expect(current.locator('.as-check-location')).not.toBeEmpty();
   await expect(page.locator('#as-verbal-step details').filter({has:page.getByText('Guidance for your selected situation (optional)',{exact:true})})).not.toHaveAttribute('open','');
   if(i===0)await page.getByText('Guidance for your selected situation (optional)',{exact:true}).click();
   if(i<steps.length-1)await page.getByRole('button',{name:'Still having problems — next check'}).click();
  }
  expect((await downloadReport()).userReportedVerification).toBe('Not tested / unsafe to test');
  await expect(page.getByText('Did that solve the problem?',{exact:true})).toBeVisible();
  await expect(page.getByText('No further suggested checks.',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Previous',exact:true}).click();
  await expect(page.locator('#as-verbal-step .as-current-check')).toContainText(steps[steps.length-2]);
  await page.getByRole('button',{name:'Choose another problem'}).click();
  await expect(page.getByRole('button',{name:'Guide a caller verbally'})).toBeVisible();
  expect(requests).toEqual([]);
 });
}

const contextKnowledge=require('../knowledge/workflows.json');
const {resolveWorkflow,workflowText}=require('../discovery');
test('context guidance has correctly punctuated output navigation',()=>{
 const rules=['My lights do not work','My remotes do not play'];
 for(const symptom of rules){
  const stream=contextKnowledge.diagnostics[symptom].options.find(o=>o.guidance==='stream');
  const plan=resolveWorkflow(contextKnowledge,symptom,stream);
  expect(plan.some(step=>step.where.includes('Channel Outputs, if applicable.'))).toBe(true);
 }
 expect(JSON.stringify(contextKnowledge)).not.toMatch(/Channel Outputs\. (?:if applicable|for the actual connected output)/);
});
for(const [symptom,profile] of Object.entries(contextKnowledge.diagnostics)){
 for(const option of profile.options.filter(o=>o.guidance!=='default')){
  test('selected context coherent guidance: '+symptom+' / '+option.guidance,async({page})=>{
   const expected=resolveWorkflow(contextKnowledge,symptom,option),text=expected.map(workflowText);
   // Verify the native path and its report, then the caller-only path and report.
   const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.method());});
   await scenario(page,'pixelConfig');await focusSymptom(page,symptom,option.label);
   const native=page.locator('#as-native-step');
   async function checkStep(panel,i){
    await expect(panel).toContainText('Suggested check '+(i+1)+' of '+expected.length);
    const rows=panel.locator('.as-current-check p');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toHaveText(expected[i].what);
    await expect(rows.nth(1)).toHaveText(expected[i].where);
    await expect(rows.nth(2)).toHaveText(expected[i].why);
   }
   await checkStep(native,0);
   const support=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report',exact:true}).click();
   const report=JSON.parse(await fs.readFile(await (await support).path(),'utf8'));
   expect(report.recommendations).toEqual(text);
   await expectPreviewVersion(page,report);
   expect(report.userReportedVerification).toBe('Not tested / unsafe to test');
   for(let i=1;i<expected.length;i++){
    await page.getByRole('button',{name:'Still having problems — next check',exact:true}).click();await checkStep(native,i);
   }
   await expect(native).toContainText('review the evidence with a helper');
   const before=requests.length;expect(before).toBeGreaterThan(0);
   await page.locator('#as-helper').click();
   await page.getByRole('button',{name:'Guide a caller verbally',exact:true}).click();
   await chooseObservedStage(page,symptom);await page.getByRole('button',{name:symptom,exact:true}).click();
   await page.getByRole('button',{name:option.label,exact:true}).click();
   const verbal=page.locator('#as-verbal-step');
   for(let i=0;i<expected.length;i++){
    await checkStep(verbal,i);
    if(i<expected.length-1)await page.getByRole('button',{name:'Still having problems — next check',exact:true}).click();
   }
   await expect(page.getByRole('button',{name:'Still having problems — next check',exact:true})).toBeHidden();
   const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download caller observations',exact:true}).click();
   const caller=JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));
   await expectPreviewVersion(page,caller);
   await expect(verbal).toContainText('review the evidence with the caller and escalate if needed');
   await expect(verbal).not.toContainText('review the evidence with a helper');
   expect(caller.observations.map(o=>o.check)).toEqual(text);
   expect(caller.observations.map(o=>o.result)).toEqual(Array(text.length).fill('Not checked or not established'));
   expect(caller.userReportedVerification).toBe('Not tested / unsafe to test');
   expect(requests.length).toBe(before);expect(requests.every(method=>method==='GET')).toBe(true);
  });
 }
}
for(const data of [null,{schemaVersion:99,workflows:{}}]){
 test('invalid local knowledge fails safely '+JSON.stringify(data),async({page})=>{
 await page.route('**/knowledge.js',route=>route.fulfill({contentType:'text/javascript',body:'window.AssistantKnowledge='+JSON.stringify(data)+';'}));
 await page.reload();
 await page.locator('#as-trouble').click();
 await expect(page.getByText('Troubleshooting knowledge is missing or invalid.',{exact:false})).toBeVisible();
 await page.locator('#as-helper').click();
 await page.getByRole('button',{name:'Guide a caller verbally'}).click();
 await expect(page.getByText('Troubleshooting knowledge is missing or invalid.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Music is missing',exact:true})).toHaveCount(0);
 });
}

test('dashboard does not read FPP until explicitly requested',async({page})=>{
 const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url());});
 await page.reload();
 await expect(page.locator('#as-status-player')).toHaveText('Not checked');
 await page.locator('#as-setup').click();
 await expect(page.getByRole('progressbar',{name:'Setup progress'})).toBeVisible();
 await page.locator('#as-overview').click();
 await expect(page.locator('#as-home')).toBeVisible();
 expect(requests).toHaveLength(0);
});
for(const [name,player] of [['healthy','Running'],['daemonStopped','Not running / unknown'],['daemonUnavailable','Unavailable']]){
 test('dashboard evidence: '+name,async({page})=>{
 await scenario(page,name);
 await page.locator('#as-primary').click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
 await page.locator('#as-overview').click();
 await expect(page.locator('#as-status-player')).toHaveText(player);
 await expect(page.locator('#as-summary')).toContainText('Not a full health verdict');
 });
}
test('dashboard narrow viewport has no horizontal overflow',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await expect(page.locator('#as-home')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Music is missing');
 await expect(page.getByRole('button',{name:'Music is missing',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('simulator renders approved dashboard CSS',async({page})=>{
 const bg=await page.locator('#fpp-assistant').evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(bg).toBe('rgb(16, 28, 45)');
 const padding=await page.locator('#fpp-assistant').evaluate(el=>getComputedStyle(el).paddingTop);
 expect(parseInt(padding,10)).toBeGreaterThan(0);
});

async function setupIntent(page,role,topology,audio){
 await page.locator('#as-setup').click();
 for(const name of [role,topology,audio])await page.getByRole('button',{name,exact:true}).click();
 await page.getByRole('button',{name:'Compare with current FPP'}).click();
 await expect(page.locator('#as-setup-comparison')).toBeVisible();
}
test('setup compares intent with reported facts, no speculative requests, report redacted',async({page})=>{
 const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push({method:r.method(),path:new URL(r.url()).pathname});});
 await scenario(page,'pixelConfig');
 await page.locator('#as-setup').click();
 await expect(page.locator('#as-work')).toContainText('Step 1 of 3');
 await page.getByRole('button',{name:'Main show player',exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('Step 2 of 3');
 await expect(page.getByRole('button',{name:'Ethernet',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Direct pixel outputs only',exact:true}).click();
 await page.getByRole('button',{name:'On this device',exact:true}).click();
 expect(requests).toHaveLength(0);
 await page.getByRole('button',{name:'Compare with current FPP'}).click();
 const section=page.locator('#as-setup-comparison');
 await expect(section).toBeVisible();
 await expect(section.getByRole('article',{name:'Playback role'})).toHaveAttribute('data-state','Consistent');
 await expect(section.getByRole('article',{name:'Current network interfaces'})).toContainText('1 Ethernet, 1 Wi-Fi');
 await expect(section.getByRole('article',{name:'Saved network lighting outputs'})).toHaveAttribute('data-state','Review');
 await expect(section.getByRole('article',{name:'Saved direct pixel configuration'})).toContainText('At least 1 supported configured pixel port(s)');
 await expect(section.getByRole('article',{name:'Audio responsibility'})).toHaveAttribute('data-state','Unknown');
 await expect(section.getByRole('article',{name:'Saved network lighting outputs'})).toContainText('Do not remove or create outputs solely');
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
 const raw=await fs.readFile(await (await pending).path(),'utf8');
 expect(raw).not.toMatch(/192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|Simulated-Kulp/);
 const report=JSON.parse(raw);
 expect(report.setupIntent).toEqual({role:'Main show player',topology:'Direct pixel outputs only',audio:'On this device'});
 expect(report.setupComparison).toHaveLength(8);
 expect(requests.every(r=>r.method==='GET')).toBe(true);
 expect(requests.map(r=>r.path)).not.toContain('/api/channel/output/co-pixelStrings');
 expect(requests).toHaveLength(11);
});
test('setup handles unsupported data and retry preserves intent',async({page})=>{
 await scenario(page,'setupUnavailable');
 await setupIntent(page,'Main show player coordinating FPP Remotes','Separate show network','On another player');
 for(const label of ['Playback role','Current network interfaces','Saved network lighting outputs','MultiSync','Audio responsibility'])await expect(page.getByRole('article',{name:label})).toHaveAttribute('data-state','Unknown');
 await expect(page.locator('#as-setup-comparison [data-state=Consistent]')).toHaveCount(0);
 await expect(page.locator('#as-work')).toContainText('Some information could not be read');
 await scenario(page,'healthy');
 await page.getByRole('button',{name:'Retry read-only checks'}).click();
 await expect(page.getByRole('article',{name:'Playback role'})).toHaveAttribute('data-state','Consistent');
 await expect(page.getByRole('article',{name:'MultiSync'})).toContainText('Coordinate FPP Remotes');
 await expect(page.getByRole('article',{name:'Audio responsibility'})).toContainText('On another player');
 await page.getByRole('button',{name:'Revise intended setup'}).click();
 await expect(page.locator('#as-work')).toContainText('Step 1 of 3');
});
test('setup coordinates remote intent without assuming synchronization works',async({page})=>{
 await scenario(page,'setupSyncDisabled');
 await setupIntent(page,'Main show player coordinating FPP Remotes','No lighting outputs on this device','On this device');
 const sync=page.getByRole('article',{name:'MultiSync'});
 await expect(sync).toHaveAttribute('data-state','Review');
 await expect(sync).toContainText('Disabled in saved settings');
 await expect(sync).toContainText('Confirm matching files and synchronized playback');
});
test('setup cancelled while collecting evidence does not replace other navigation',async({page})=>{
 await scenario(page,'timeout');
 await page.locator('#as-setup').click();
 for(const name of ['Main show player','Home network','No music'])await page.getByRole('button',{name,exact:true}).click();
 await page.getByRole('button',{name:'Compare with current FPP'}).click();
 await page.locator('#as-trouble').click();
 await page.waitForTimeout(5500);
 await expect(page.getByRole('heading',{name:'Where are you seeing the problem?'})).toBeVisible();
 await expect(page.locator('#as-setup-comparison')).toHaveCount(0);
});

async function focusSymptom(page,symptom,context){
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,symptom);await page.getByRole('button',{name:symptom,exact:true}).click();
 await page.getByRole('button',{name:context,exact:true}).click();
 await expect(page.locator('#as-symptom-evidence')).toBeVisible();
}
test('symptom context first, network vs synchronized playback',async({page})=>{
 const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.method());});
 await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'Some controllers do not respond');await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();
 expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Live network lighting data (DDP, E1.31 or Art-Net)',exact:true}).click();
 const evidence=page.locator('#as-symptom-evidence');
 await expect(evidence.getByRole('article',{name:'Saved network lighting outputs'})).toBeVisible();
 await expect(evidence.getByRole('article',{name:'MultiSync'})).toHaveCount(0);
 await page.getByRole('button',{name:'Revise symptom context'}).click();
 await page.getByRole('button',{name:'FPP Remote plays its own matching sequence (this page is the intended Player)',exact:true}).click();
 await expect(evidence.getByRole('article',{name:'MultiSync'})).toBeVisible();
 await expect(evidence.getByRole('article',{name:'Saved network lighting outputs'})).toHaveCount(0);
 expect(requests.every(r=>r==='GET')).toBeTruthy();
});
test('affected port comparison requires confirmed full physical pixel count and records verification',async({page})=>{
 await scenario(page,'pixelConfig');
 await focusSymptom(page,'Only part of a prop lights','A pixel port on this FPP device');
 await page.getByLabel('Affected saved port').selectOption('0');
 await page.getByLabel('Physical pixels on affected port').fill('144');
 await expect(page.locator('#as-symptom-evidence')).not.toContainText('44 pixel discrepancy');
 await page.getByLabel('Confirm actual affected port and count').check();
 await expect(page.locator('#as-symptom-evidence')).toContainText('44 pixel discrepancy');
 await page.getByText('Record other test result (optional)',{exact:true}).click();
 await page.getByRole('button',{name:'Original symptom still occurs',exact:true}).click();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
 const raw=await fs.readFile(await (await download).path(),'utf8');
 expect(raw).not.toMatch(/192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|Simulated-Kulp/);
 const report=JSON.parse(raw);
 expect(report.affectedPortComparison).toEqual({port:1,expected:144,configured:100,difference:44,state:'Review'});
 expect(report.userReportedVerification).toBe('Original symptom still occurs');
 await page.getByLabel('Physical pixels on affected port').fill('100');
 await expect(page.getByLabel('Confirm actual affected port and count')).not.toBeChecked();
 await expect(page.locator('button[data-outcome="Not tested / unsafe to test"]')).toHaveAttribute('aria-pressed','true');
 await page.getByLabel('Confirm actual affected port and count').check();
 await expect(page.locator('#as-symptom-evidence')).toContainText('Consistent — physical and configured data pixel counts match');
});
test('partial prop external controller does not offer misleading local port comparison',async({page})=>{
 await scenario(page,'pixelConfig');
 await focusSymptom(page,'Only part of a prop lights','An external network controller');
 await expect(page.locator('#as-native-step .as-check-location')).toContainText('actual external controller');
 await expect(page.getByLabel('Affected saved port')).toHaveCount(0);
 await expect(page.locator('#as-symptom-evidence')).toContainText("This FPP cannot establish the external controller's pixels.");
});
test('audio on another device and unavailable status do not infer fault',async({page})=>{
 await scenario(page,'daemonUnavailable');
 await focusSymptom(page,'Music is missing','Another device should play the music');
 const evidence=page.locator('#as-symptom-evidence');
 await expect(evidence.getByRole('article',{name:'Audio responsibility'})).toHaveAttribute('data-state','Unknown');
 await expect(evidence.getByRole('article',{name:'FPP playback service'})).toHaveCount(0);
 await expect(evidence).toContainText('Do not change audio settings on this device');
 await page.getByText('Record other test result (optional)',{exact:true}).click();
 await page.getByRole('button',{name:'Original symptom still occurs',exact:true}).click();
 await scenario(page,'pixelConfig');
 await page.getByRole('button',{name:'Retry read-only checks'}).click();
 await expect(evidence).toContainText('Another device should play the music');
 await expect(page.locator('button[data-outcome="Not tested / unsafe to test"]')).toHaveAttribute('aria-pressed','true');
});
test('verbal context and documented observation never read helpers own FPP',async({page})=>{
 const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.url());});
 await page.locator('#as-helper').click();
 await page.getByRole('button',{name:'Guide a caller verbally'}).click();
 await chooseObservedStage(page,'My remotes do not play');await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();
 await page.getByRole('button',{name:'An affected FPP Remote intended to play local sequences',exact:true}).click();
 await expect(page.getByRole('button',{name:'Still having problems — next check'})).toBeEnabled();
 await expect(page.getByRole('button',{name:'Download caller observations'})).toBeVisible();
 for(const [i,observation] of ['Possible discrepancy reported','Not checked or not established','No discrepancy reported'].entries()){
  await page.getByText('Record check observation (optional)',{exact:true}).click();
  await page.getByRole('button',{name:observation,exact:true}).click();
  if(i<2)await page.getByRole('button',{name:'Still having problems — next check'}).click();
 }
 await page.getByText('Record other test result (optional)',{exact:true}).click();
 await page.getByRole('button',{name:'Original symptom still occurs',exact:true}).click();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download caller observations'}).click();
 const report=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 expect(report.observations.map(r=>r.result)).toEqual(['Possible discrepancy reported','Not checked or not established','No discrepancy reported']);
 expect(report.userReportedVerification).toBe('Original symptom still occurs');
 expect(report.source).toContain('no FPP API reads');
 await page.getByRole('button',{name:'Previous',exact:true}).click();
 await page.getByText('Record check observation (optional)',{exact:true}).click();
 await page.getByRole('button',{name:'Possible discrepancy reported'}).click();
 await page.getByRole('button',{name:'Still having problems — next check'}).click();
 await expect(page.getByRole('button',{name:'Download caller observations'})).toBeVisible();
 await expect(page.locator('button[data-outcome="Not tested / unsafe to test"]')).toHaveAttribute('aria-pressed','true');
 const revisedDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Download caller observations'}).click();
 const revised=JSON.parse(await fs.readFile(await (await revisedDownload).path(),'utf8'));
 expect(revised.observations.map(r=>r.result)).toEqual(['Possible discrepancy reported','Possible discrepancy reported','Not checked or not established']);
 expect(requests).toEqual([]);
});

test('Remote missing outgoing settings are not API failures',async({page})=>{
 await scenario(page,'remoteMissingOutgoing');await page.locator('#as-trouble').click();
 await chooseObservedStage(page,'My remotes do not play');await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();
 await page.getByRole('button',{name:'An affected FPP Remote intended to play local sequences',exact:true}).click();
 const evidence=page.getByRole('article',{name:'MultiSync',exact:true});
 await expect(evidence).toContainText('No saved outgoing MultiSync enable value reported');
 await expect(evidence).toContainText('no saved outgoing MultiSync target value reported');
 await expect(evidence).toContainText('not incoming timing');
 await expect(evidence).toContainText('Unknown');
 await page.getByText('Show technical details',{exact:true}).click();
 const work=page.locator('#as-work');
 await expect(work).toContainText('Info: No saved outgoing MultiSync enable value reported');
 await expect(work).toContainText('Info: No saved outgoing MultiSync target value reported');
 await expect(work).not.toContainText('MultiSync is disabled in saved settings');
 await expect(work).toContainText('HTTP 404');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
 const report=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 expect(report.checks.filter(c=>c.result==='No saved setting value reported').map(c=>c.name).sort()).toEqual(['MultiSync enabled','MultiSync targets']);
});

test('native-tether equivalent overview does not report missing USB interfaces or initial files as faults',async({page})=>{
 await scenario(page,'usbOnlyBlank');await page.locator('#as-primary').click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
 const report=JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));
 expect(report.findings).toContainEqual({level:'Unknown',message:expect.stringContaining('USB tether')});
 expect(report.findings).toContainEqual({level:'Info',message:expect.stringContaining('No local FSEQ')});
 expect(report.findings.filter(x=>x.level==='Review')).toHaveLength(0);
 await setupIntent(page,'Main show player','No lighting outputs on this device','No music');
 const network=page.getByRole('article',{name:'Current network interfaces'});
 await expect(network).toHaveAttribute('data-state','Unknown');
 await expect(network).toContainText('USB tether');
 await expect(page.getByRole('article',{name:'Local sequence files'})).toHaveAttribute('data-state','Review');
 for(const [label,reason,verify] of [
  ['Saved network lighting outputs','Network lighting outputs are not required','No network lighting output test is required'],
  ['Saved direct pixel configuration','Direct pixel outputs are not required','No physical pixel port test is required'],
  ['MultiSync','Outgoing MultiSync is not specifically required','No synchronized playback test is required'],
  ['Audio responsibility','Local audio playback is not required','No audible sound test is required']
 ]){
  const article=page.getByRole('article',{name:label});
  await expect(article).toHaveAttribute('data-state','Unknown');
  await expect(article).toContainText(reason);
  await article.locator('summary').click();
  await expect(article).toContainText(verify);
 }
 const saved=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();
 const setupReport=JSON.parse(await fs.readFile(await (await saved).path(),'utf8'));
 expect(setupReport.setupComparison.find(row=>row.label==='Local sequence files').state).toBe('Review');
 expect(setupReport.setupComparison.find(row=>row.label==='Audio responsibility').verify).toContain('No audible sound test is required');
});
test('no-output intent keeps real saved-output discrepancies visible',async({page})=>{
 await scenario(page,'pixelConfig');await setupIntent(page,'Main show player','No lighting outputs on this device','No music');
 for(const label of ['Saved network lighting outputs','Saved direct pixel configuration']){
  const row=page.getByRole('article',{name:label});
  await expect(row).toHaveAttribute('data-state','Review');
  await expect(row).toContainText('Establish whether');
 }
 await expect(page.getByRole('article',{name:'Audio responsibility'})).toContainText('Local audio playback is not required');
});
test('diagnostics dispatch at most three reads and select hardware first',async({page})=>{
 await scenario(page,'pixelConfig');
 let active=0,peak=0;const paths=[];
 await page.route('**/api/**',async route=>{
  const u=new URL(route.request().url());paths.push(u.pathname);active++;peak=Math.max(peak,active);
  try{await new Promise(r=>setTimeout(r,120));const response=await route.fetch();active--;await route.fulfill({response});}
  catch(e){active=Math.max(0,active-1);throw e;}
 });
 await page.locator('#as-primary').click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
 expect(peak).toBe(3);expect(paths).toHaveLength(11);
 expect(paths.slice(0,3)).toEqual(expect.arrayContaining(['/api/system/info','/api/system/status','/api/network/interface']));
 expect(paths).toContain('/api/channel/output/co-bbbStrings');
 expect(paths).not.toContain('/api/channel/output/co-pixelStrings');
});
test('cancellation stops queued diagnostic reads',async({page})=>{
 let release;const gate=new Promise(r=>release=r);const paths=[];
 await page.route('**/api/**',async route=>{paths.push(new URL(route.request().url()).pathname);await gate;await route.abort().catch(()=>{});});
 await page.locator('#as-primary').click();
 await expect.poll(()=>paths.length).toBe(3);
 await page.locator('#as-helper').click();
 release();
 await expect(page.locator('#as-work')).toContainText('Guide a caller');
 await page.waitForTimeout(200);
 expect(paths).toHaveLength(3);
 await expect(page.getByRole('button',{name:'Download support report'})).toHaveCount(0);
});


test('beginner does not see a full plan during data collection',async({page})=>{
 let release;const gate=new Promise(r=>release=r);let entered=false;
 await page.route('**/api/system/status',async route=>{entered=true;await gate;await route.continue();});
 try{
  await page.locator('#as-trouble').click();await chooseObservedStage(page,'Music is missing');
  await page.getByRole('button',{name:'Music is missing',exact:true}).click();
  await page.getByRole('button',{name:'Not sure',exact:true}).click();
  await expect.poll(()=>entered).toBe(true);
  await expect(page.getByText('Checking this device in small batches. No settings will be changed.',{exact:true})).toBeVisible();
  await expect(page.locator('#as-work li')).toHaveCount(0);
 }finally{release();}
 await expect(page.locator('#as-native-step')).toBeVisible();
 const reference=page.locator('details').filter({has:page.getByText('All troubleshooting checks (optional reference)',{exact:true})});
 await expect(reference).not.toHaveAttribute('open','');
 await expect(reference.locator('li').first()).toBeHidden();
 await reference.locator('summary').click();
 await expect(reference.locator('li').first()).toBeVisible();
});

test('compact setup results retain every comparison and visible next steps',async({page})=>{
 await scenario(page,'pixelConfig');await setupIntent(page,'Main show player','Direct pixel outputs only','On this device');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report',exact:true}).click();
 const report=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 const section=page.locator('#as-setup-comparison');
 await expect(section.locator('article')).toHaveCount(report.setupComparison.length);
 for(const row of report.setupComparison){
  const card=section.getByRole('article',{name:row.label,exact:true});
  await expect(card).toBeVisible();await expect(card).toHaveAttribute('data-state',row.state);
  await expect(card.getByText(row.reason,{exact:true})).toBeVisible();
  const disclosure=card.locator('details');
  await expect(disclosure).not.toHaveAttribute('open','');
  await expect(disclosure.getByText('Verify: '+row.verify,{exact:true})).toBeHidden();
  if(['Review','Unknown'].includes(row.state))await expect(card.getByText('Next step: '+row.next,{exact:true})).toBeVisible();
  else await expect(card.getByText('Reported: '+row.observed,{exact:true})).toBeVisible();
  await disclosure.locator('summary').click();
  await expect(card.getByText('Intended: '+row.intended,{exact:true})).toBeVisible();
  await expect(card.getByText('Reported: '+row.observed,{exact:true})).toBeVisible();
  await expect(card.getByText('Verify: '+row.verify,{exact:true})).toBeVisible();
  await expect(card.getByText('Source: '+row.source,{exact:true})).toBeVisible();
  await disclosure.locator('summary').click();
 }
});

test('beginner shows suggested action then all device review and unknown findings before technical evidence',async({page})=>{
 const requests=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push(r.method());});
 await scenario(page,'badRouting');await focusSymptom(page,'Music is missing','Not sure');
 const native=page.locator('#as-native-step'),findings=page.locator('#as-device-findings');
 await expect(native).toBeVisible();await expect(findings).toBeVisible();
 expect(await page.evaluate(()=>Boolean(document.querySelector('#as-native-step').compareDocumentPosition(document.querySelector('#as-device-findings'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report',exact:true}).click();
 const report=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 await expect(findings.locator('.as-finding')).toHaveCount(report.findings.filter(f=>f.level==='Review').length);
 await expect(findings.locator('.as-unknown')).toHaveCount(report.findings.filter(f=>f.level==='Unknown').length);
 for(const card of await findings.locator('.as-finding,.as-unknown').all())await expect(card).toBeVisible();
 for(const row of report.focusedEvidence){
  const card=page.locator('#as-symptom-evidence').getByRole('article',{name:row.label,exact:true});
  await expect(card).toBeVisible();await expect(card).toHaveAttribute('data-state',row.state);
  await expect(card.locator('details')).not.toHaveAttribute('open','');
 }
 await expect(page.getByRole('heading',{name:'Technical diagnostic evidence'})).toBeHidden();
 await page.getByRole('button',{name:'Problem solved — verified',exact:true}).click();
 await expect(findings.getByText('The saved address used to reach other networks is outside the reported local network ranges.',{exact:true})).toBeVisible();
 expect(requests.length).toBeGreaterThan(0);expect(requests.every(m=>m==='GET')).toBe(true);
});
