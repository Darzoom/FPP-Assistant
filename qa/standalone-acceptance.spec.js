// Real-browser acceptance on the offline standalone file, never on an FPP host.
// All answers are simulated. The test never opens a device link or executes a physical test.
const {test,expect}=require('@playwright/test');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'../standalone/index.html')).href;
const rx=s=>new RegExp('^'+s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
async function setup(page,width,height){
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\//,route=>{requests.push(route.request().url());return route.abort()});
 await page.setViewportSize({width,height});
 await page.goto(url);
 return {errors,requests};
}
function flow(page){
 const button=label=>page.getByRole('button',{name:rx(label)});
 const click=async label=>button(label).click();
 const heading=async name=>expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
 const text=async (id,value)=>page.locator('#'+id).fill(value);
 const checks=()=>page.locator('#screen input[type="checkbox"]');
 const gate=async label=>{
  await expect(button(label)).toBeDisabled();
  const boxes=await checks().all();expect(boxes.length).toBeGreaterThan(0);
  for(const box of boxes.slice(0,-1))await box.check();
  await expect(button(label)).toBeDisabled();
  await boxes.at(-1).check();await expect(button(label)).toBeEnabled();await click(label);
 };
 const noOverflow=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const fill=async values=>{for(const [id,value] of Object.entries(values))await text(id,value)};
 return {button,click,heading,text,gate,checks,noOverflow,fill};
}
async function install(f,device){
 const {click,heading,gate,text,noOverflow}=f;
 await heading('Where are you in your lightshow journey?');await noOverflow();
 await click('I am completely new to FPP');await click('I am completely new to lightshows');await heading('How the show works');await click('Continue to hardware identification');
 if(device==='kulp'){await click('Kulp controller');await click('BeagleBone / PocketBeagle');await click('BeagleBone Black, Green')}
 else{await click('Raspberry Pi');await click('Pi 3, Pi 4, Pi 5')}
 await click('No, I need a fresh installation');await click('New or empty removable card');await click('Use Raspberry Pi Imager');
 await gate('Show imaging instructions');await click('Write and verification succeeded');await click('Continue to network setup');await click('Wired Ethernet on my home network');await click('I know the IP address');
 // The local address is only an inert link; no actual network request is made.
 await text('device-ip',device==='kulp'?'192.168.1.42':'192.168.1.41');
 await click('Continue to verification');await gate('Confirm network access');await click('Continue to FPP configuration');
}
test('new Kulp hobbyist: installed scoped show through scheduler, desktop',async({page})=>{
 test.setTimeout(90000);
 const observed=await setup(page,1280,900),f=flow(page);
 const {click,heading,gate,text,fill,checks,noOverflow,button}=f;
 await install(f,'kulp');await click('I see the FPP Initial Setup wizard');await gate('Continue to device role');
 await click('Run my own show');await heading('Recommended mode: Player');await click('Continue to device name');await text('cfg-hostname','BeginnerKulp');await gate('Continue to time and location');
 await click('Network time (NTP)');await click('Pixel controller cape/HAT');await text('cfg-cape-model','K16A-B rev 1.1');await gate('Continue to audio');await click('This FPP will play audio');await click('Manufacturer’s integrated audio');
 await click('Check the native settings after setup');await gate('Confirm foundational settings');await click('Continue to controller and channel outputs');await click('Continue with this FPP device');await gate('Continue to output routes');
 await page.locator('#screen label').filter({hasText:'Drive local pixel port'}).locator('input').check();await click('Continue to xLights mapping');await gate('Continue to FPP Connect decisions');await click('This FPP plays local audio');
 await click('Continue to actual mapping checks');await click('Check a local pixel port');await click('Simple RGB port');
 await fill({'audit-target':'Port 7 ornament','audit-xlStart':'1001','audit-xlEnd':'1636','audit-xlPixels':'212','audit-actualPixels':'212','audit-fppStart':'1001','audit-fppEnd':'1636','audit-fppPixels':'212'});await gate('Compare entered values');
 await heading('Entered values agree');await click('Record this checked mapping');await gate('Finish controller mapping review');await click('Continue to operational validation');await click('Validate this FPP device');
 await expect(page.locator('#val-host')).toHaveValue('BeginnerKulp');await gate('Continue to test scope');await click('Test on the intended installed show network');
 await fill({'val-scope':'Front yard single known-good prop','val-targets':'K16 port 7 ornament'});await gate('Continue to device health');await gate('Record device health observations');
 await fill({'val-target':'Port 7 ornament','val-expected':'212 expected RGB pixels'});await gate('Review the controlled output test');await expect(page.getByRole('button',{name:'Start over',exact:true})).not.toBeVisible();await gate('Record this observed output test');await gate('Continue to playback preparation');
 await click('This FPP plays local audio/video');await text('val-test','KnownSafeA.fseq; KnownSafeB.fseq');await gate('Record file checks and continue');await gate('Record observed playback test');await click('Yes — verify automatic start and stop');await gate('Continue to scheduler test');
 await text('val-schedule-evidence','Dec 16 16:40-16:41 local, play-once completion');await gate('Record observed scheduling test');await heading('Scoped operational validation recorded');
 await expect(page.locator('#summary')).toContainText('BeginnerKulp');await expect(page.locator('#summary')).toContainText('192.168.1.42');await expect(page.locator('#screen')).toContainText('Temporary entry cleaned up');await expect(page.locator('#screen')).toContainText('do not certify electrical safety');await noOverflow();
 expect(observed.errors).toEqual([]);expect(observed.requests).toEqual([]);
});
test('mobile: selected Pi/DDP test fails without false pass or unsafe in-app escape',async({page})=>{
 test.setTimeout(90000);
 const observed=await setup(page,390,844),f=flow(page);
 const {click,heading,gate,text,fill,checks,noOverflow,button}=f;
 await install(f,'pi');await noOverflow();await click('Validate a running FPP setup');await click('Identify the device being tested');await click('Player — Player sending live channel data');
 await text('val-host','BeginnerPi');await gate('Continue to test scope');await click('Test a bench or staging setup');await fill({'val-scope':'Bench setup','val-targets':'DDP Yard controller'});await gate('Continue to device health');await gate('Record device health observations');await fill({'val-target':'DDP Yard controller','val-expected':'Expected only known prop'});await gate('Review the controlled output test');await noOverflow();await click('Partial output, wrong color or wrong target');
 await heading('Observed output differs from the expected target');await expect(page.getByRole('button',{name:'Start over',exact:true})).not.toBeVisible();await expect(page.getByRole('button',{name:'← Back',exact:true})).not.toBeVisible();await text('val-observation','Unexpected prop on output');await expect(button('End with a limited validation result')).toBeDisabled();await checks().first().check();await click('End with a limited validation result');
 await heading('Limited operational validation');await expect(page.locator('#screen')).toContainText('Bench scope only');await expect(page.locator('#screen')).toContainText('Blocked — Observed output differs');await expect(page.locator('#screen')).toContainText('Not tested — No completed observation');await noOverflow();
 expect(observed.errors).toEqual([]);expect(observed.requests).toEqual([]);
});
