const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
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
 for(const name of ['Ethernet','Separate show network','No music'])await page.getByRole('button',{name,exact:true}).click();
 await expect(page.locator('#as-work')).toContainText('Use Remote mode');
 await page.getByRole('button',{name:'Run read-only checks'}).click();
 await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();
});
for(const symptom of ['My lights do not work','Some controllers do not respond','My remotes do not play','Music is missing','Show stops or freezes','Cannot upload from xLights','Only part of a prop lights']){
 test('troubleshooting: '+symptom,async({page})=>{await page.locator('#as-trouble').click();await page.getByRole('button',{name:symptom,exact:true}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();await expect(page.locator('#as-work')).toContainText('configuration not yet validated');});
}
for(const [name,expected] of [['daemonUnavailable','HTTP 503'],['invalidJson','Timeout, network or JSON error'],['emptySequences','configuration not yet validated']]){
 test('availability: '+name,async({page})=>{await scenario(page,name);await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Show stops or freezes'}).click();await expect(page.getByRole('button',{name:'Download support report'})).toBeVisible();await expect(page.locator('#as-work')).toContainText(expected);});
}
test('cancel obsolete discovery',async({page})=>{await scenario(page,'timeout');await page.locator('#as-discover').click();await page.locator('#as-setup').click();await expect(page.locator('#as-work')).toContainText('Step 1');await page.waitForTimeout(5500);await expect(page.locator('#as-work')).toContainText('Step 1');});
test('redacted report',async({page})=>{await discover(page);const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download redacted discovery report'}).click();const d=await pending;const raw=await fs.readFile(await d.path(),'utf8');expect(raw).not.toContain('192.0.2.');expect(raw).not.toContain('198.51.100.');expect(raw).not.toContain('Simulated-Kulp');expect(JSON.parse(raw).reportedDeviceCount).toBe(1);});

for(const [name,expected] of [['daemonStopped','daemon is not running'],['emptySequences','No local FSEQ sequences reported'],['daemonUnavailable','daemon health cannot be established']]){
 test('diagnostic: '+name,async({page})=>{await scenario(page,name);await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Show stops or freezes'}).click();await expect(page.getByRole('heading',{name:'Diagnostic findings'})).toBeVisible();await expect(page.locator('#as-work')).toContainText(expected);});
}

test('gateway and DNS findings remain redacted',async({page})=>{await scenario(page,'badRouting');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'My lights do not work',exact:true}).click();await expect(page.locator('#as-work')).toContainText('outside reported active IPv4 subnets');await expect(page.locator('#as-work')).toContainText('saved DNS server is not');const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download support report'}).click();const raw=await fs.readFile(await (await pending).path(),'utf8');expect(raw).not.toContain('203.0.113.1');expect(raw).not.toContain('192.0.2.');});

test('static mismatch and reported MultiSync roles',async({page})=>{await scenario(page,'staticMismatch');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'My remotes do not play',exact:true}).click();await expect(page.locator('#as-work')).toContainText('Saved static address or mask differs');await expect(page.locator('#as-work')).toContainText('1 Player and 1 Remote FPP inventory records');});

test('network output overlap and absent saved target',async({page})=>{await scenario(page,'outputConflict');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();await expect(page.locator('#as-work')).toContainText('Network output channel ranges overlap');await expect(page.locator('#as-work')).toContainText('target is absent from reported inventory');});

test('direct pixel and protocol diagnostics',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await expect(page.locator('#as-work')).toContainText('100 configured data pixels and 300');await expect(page.locator('#as-work')).toContainText('enabled DDP output records');await expect(page.locator('#as-work')).toContainText('outside reported active local IPv4 subnets');});

test('expected pixel count comparison stays local',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await expect(page.locator('#as-work')).toContainText('Cape: Simulated cape');await page.getByRole('spinbutton',{name:'Expected pixels for port 1'}).fill('144');await expect(page.locator('#as-work')).toContainText('44 pixel discrepancy');await page.getByRole('spinbutton',{name:'Expected pixels for port 1'}).fill('100');await expect(page.locator('#as-work')).toContainText('Expected and configured counts match');});

test('local xLights network XML comparison',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();const input=page.getByLabel('xLights network configuration');await input.setInputFiles({name:'xlights_networks.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" IP="203.0.113.20"/><Controller Type="Ethernet" IP="192.0.2.99"/></Networks>')});await expect(page.locator('#as-work')).toContainText('Matching IPv4 addresses: 1');await expect(page.locator('#as-work')).toContainText('xLights only (review scope): 1');await input.setInputFiles({name:'bad.xml',mimeType:'text/xml',buffer:Buffer.from('<!DOCTYPE Networks><Networks/>')});await expect(page.locator('#as-work')).toContainText('Cannot compare this file');});

test('xLights only excluded and custom layout inventory',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByLabel('xLights network configuration').setInputFiles({name:'net.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" ActiveState="xLights Only" IP="192.0.2.99"/></Networks>')});await expect(page.locator('#as-work')).toContainText('1 xLights Only or Inactive controllers excluded');await page.getByLabel('xLights controller name').fill('Demo');await page.getByLabel('xLights model configuration').setInputFiles({name:'layout.xml',mimeType:'text/xml',buffer:Buffer.from('<xrgb><models><model name="Demo prop" Controller="Demo" DisplayAs="Custom" StringType="RGB Nodes" CustomModelCompressed="1,0,0;2,0,1"><ControllerConnection Port="1"/></model></models></xrgb>')});await expect(page.locator('#as-work')).toContainText('Demo prop — 2 nodes');});

test('vendor-aware Kulp guidance',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Some controllers do not respond',exact:true}).click();await page.getByLabel('xLights network configuration').setInputFiles({name:'net.xml',mimeType:'text/xml',buffer:Buffer.from('<Networks><Controller Type="Ethernet" Vendor="Kulp" Name="Demo" ActiveState="xLights Only" IP="192.0.2.99"/><Controller Type="Ethernet" Vendor="Kulp" Name="Demo2" ActiveState="Active" IP="192.0.2.98"/></Networks>')});await expect(page.locator('#as-work')).toContainText('Kulp: xLights Only is expected for FPP-based playback');await expect(page.locator('#as-work')).toContainText('Review: Kulp: xLights Only is expected for normal FPP-based playback');await expect(page.locator('#as-work')).toContainText('xLights only (review scope): 1');});

test('native cape definition lookup',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'List local cape definitions'}).click();await page.getByLabel('Local cape definition').selectOption('DemoCape');await expect(page.locator('#as-work')).toContainText('Definition: DemoCape; pinout version: 1.x');await expect(page.locator('#as-work')).toContainText('1 output definition entries');});

test('no guessed cape revision',async({page})=>{await scenario(page,'pixelConfig');await page.locator('#as-trouble').click();await page.getByRole('button',{name:'Only part of a prop lights',exact:true}).click();await page.getByRole('button',{name:'Match configured cape'}).click();await expect(page.locator('#as-work')).toContainText('No exact configured cape revision found');});
