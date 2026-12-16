// Dependency-free workflow test; lightweight DOM simulation (not a layout/browser test).
// Run: node standalone/workflow.test.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Element {
  constructor(tag, text = '') {
    this.tagName = tag;
    this.text = text;
    this.children = [];
    this.listeners = {};
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.classList = {toggle() {}};
  }
  set textContent(v) {this.text = v; this.children = []}
  get textContent() {return this.text + this.children.map(c=>c.textContent).join('')}
  append(...nodes) {this.children.push(...nodes)}
  replaceChildren(...nodes) {this.text='';this.children=nodes}
  addEventListener(event, fn) {this.listeners[event]=fn}
  setAttribute(key,value) {this[key]=value}
  focus() {}
  click() {if (!this.disabled) this.listeners.click?.()}
  check() {this.checked = true; this.listeners.change?.()}
  fill(value) {this.value=value;this.listeners.input?.()}
}
const ids = Object.fromEntries(['restart','progress','workspace','screen','summary'].map(id=>[id,new Element('div')]));
const walk = root => [root,...root.children.flatMap(walk)];
const document = {
  getElementById(id) {return ids[id] || walk(ids.screen).find(n=>n.id===id)},
  createElement: tag=>new Element(tag),
  createTextNode: text=>new Element('#text',text)
};
vm.runInNewContext(js,{document,window:{scrollTo(){}}});
const all = tag=>walk(ids.screen).filter(n=>n.tagName===tag);
const button = label=>{
  const matches=all('button').filter(n=>n.textContent.startsWith(label));
  assert.equal(matches.length,1,'Button not unique: '+label+' '+matches.map(x=>x.textContent));
  return matches[0];
};
const click = label=>{const b=button(label);assert.equal(b.disabled,false,'Disabled: '+label);b.click()};
const heading = name=>assert.equal(document.getElementById('title').textContent,name);
const includes = text=>assert.ok(ids.screen.textContent.includes(text),text);
const restart = ()=>{ids.restart.click();heading('Where are you in your lightshow journey?')};
const allChecks=()=>all('input').forEach(n=>n.check());
function ready(){restart();click('I have equipment but have not installed FPP');click('I understand FPP and am ready to install it');heading('What device will run FPP?')}
function fresh(){click('No, I need a fresh installation');heading('Prepare your storage')}
function card(){click('New or empty removable card');heading('Select the correct FPP image')}
function safety(method){click(method);heading('Before you write the image');assert.ok(button('Show imaging instructions').disabled);all('input')[0].check();assert.ok(button('Show imaging instructions').disabled);allChecks();click('Show imaging instructions');heading('Write and verify the FPP image')}
restart();click('I am completely new to FPP');click('I am completely new to lightshows');heading('How the show works');click('Continue to hardware identification');heading('What device will run FPP?');
click('Raspberry Pi');click('Pi 3, Pi 4, Pi 5');fresh();card();includes('Image family: Pi64');safety('Use Raspberry Pi Imager');
click('Write/verification failed');heading('Recover from an imaging failure');click('Review safety checks for a retry');assert.ok(button('Show imaging instructions').disabled);allChecks();click('Show imaging instructions');click('Write and verification succeeded');heading('Start FPP and establish a connection');click('Continue to network setup');heading('How will FPP connect to your network?');click('Wired Ethernet on my home network');heading('Connect FPP using Ethernet');click('I know the IP address');heading('Enter the FPP device’s IP address');all('input')[0].fill('192.168.1.42');click('Continue to verification');heading('Verify the correct FPP interface');allChecks();click('Confirm network access');heading('FPP network access confirmed');click('Continue to FPP configuration');heading('Configure your show');
console.log('PASS beginner Pi64, verification failure and recovery, connection handoff');
ready();click('Raspberry Pi');click('Original Pi Zero');fresh();card();includes('Image family: Pi');safety('The matching image is not listed in Imager');includes('Select the official image');click('I cannot find the correct image');heading('Resolve image or destination uncertainty');
console.log('PASS Pi32 custom image and uncertainty stop');
ready();click('Kulp controller');click('BeagleBone / PocketBeagle');click('BeagleBone Black, Green');fresh();click('Previously used removable microSD card');heading('Protect the existing card');assert.ok(button('Continue to image selection').disabled);allChecks();click('Continue to image selection');includes('Image family: BBB');click('← Back');assert.ok(button('Continue to image selection').disabled);click('← Back');click('Internal eMMC');heading('Use board-specific storage guidance');
console.log('PASS Kulp BBB, backup gate, back-state reset, internal storage stop');
ready();click('Kulp controller');click('BeagleBone / PocketBeagle');click('PocketBeagle 2 Industrial');includes('Internal storage may already contain FPP');click('Yes, or I have a card supplied with FPP');heading('Start FPP and establish a connection');
console.log('PASS Kulp PB2 Industrial pre-installed bypass');
ready();click('BeagleBone / PocketBeagle');const pb=all('button').find(n=>n.children[0]?.textContent==='PocketBeagle 2');assert.ok(pb);pb.click();fresh();card();includes('Image family: BB64');click('I have no way to image a card');click('I have a compatible pre-imaged card');heading('Start FPP and establish a connection');
console.log('PASS PocketBeagle 2 BB64, pre-imaged alternative');
for(const [choice,expected] of [['Other hardware','Verify hardware support'],['I have not purchased equipment','Choose hardware before buying'],['I am not sure','Identify the exact hardware first']]){ready();click(choice);heading(expected)}
ready();click('Kulp controller');click('I cannot identify the host');heading('Identify the exact hardware first');
ready();click('Raspberry Pi');click('Another model / I am unsure');heading('Identify the exact hardware first');
console.log('PASS unsupported/unidentified/purchase paths');
ready();click('Raspberry Pi');click('Pi 3, Pi 4, Pi 5');click('I do not know');heading('Check before imaging');click('Continue to connection guidance');heading('Start FPP and establish a connection');
ready();click('Raspberry Pi');click('Pi 3, Pi 4, Pi 5');fresh();click('The card is under 16 GB');heading('Check card capacity and availability');
for(const [route,expected] of [['FPP is installed but I cannot connect','How will FPP connect to your network?'],['FPP is running and I need to configure it','Configure your show'],['I have a problem with my show','Identify the symptom'],['I am helping another hobbyist','Establish the caller’s starting point']]){restart();click(route);heading(expected)}
console.log('PASS existing-install uncertainty, storage capacity stop and original entry routes');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');assert.equal(ids.restart.hidden,true);
console.log('PASS reset');
// Network regressions: navigate the actual rendered choices and verify gates.
function connect(){restart();click('FPP is installed but I cannot connect');heading('How will FPP connect to your network?');assert.equal(walk(ids.progress).filter(x=>x['aria-current']==='step')[0].textContent,'Connect')}
function addr(ip){heading('Enter the FPP device’s IP address');all('input')[0].fill(ip);click('Continue to verification');heading('Verify the correct FPP interface')}
function verify(label){assert.ok(button(label).disabled);all('input')[0].check();assert.ok(button(label).disabled);allChecks();click(label)}
function summaryIncludes(s){assert.ok(ids.summary.textContent.includes(s),s)}
connect();click('Wired Ethernet on my home network');includes('differential receivers or DMX');click('I know the IP address');
for(const value of ['http://192.168.1.42','1.1.1.1','127.0.0.1','169.254.10.2','192.168.1.256','192.168.01.2','192.168.1.2:80','192.168.1.2/path','javascript:alert(1)','172.15.1.2','172.32.1.2','192.168.1','']){all('input')[0].fill(value);assert.ok(button('Continue to verification').disabled,value)}
for(const value of ['10.10.0.2','172.16.0.2','172.31.255.254','192.168.1.42']){all('input')[0].fill(value);assert.equal(button('Continue to verification').disabled,false,value)}
addr('192.168.1.42');assert.ok(all('a').some(a=>a.href==='http://192.168.1.42/'&&a.target==='_blank'));verify('Confirm network access');heading('FPP network access confirmed');summaryIncludes('Selected LAN access reported by user');
click('← Back');assert.ok(button('Confirm network access').disabled);click('The page is not FPP');heading('What did you observe?');includes('Wrong device or duplicate hostname');assert.ok(!ids.summary.textContent.includes('Selected LAN access reported by user'));click('Still unresolved');heading('Pause and collect the evidence');
console.log('PASS private IPv4 input, explicit local link, verification gate, back, wrong-device recovery');
connect();click('Mixed wired and wireless on the same network');click('FPP uses Ethernet');heading('Connect FPP using Ethernet');summaryIncludes('Mixed devices / home LAN');click('I do not know its address');click('This is a new FPP device');assert.ok(all('a').some(a=>a.href==='http://fpp.local/'));click('The page did not open');includes('Address found but browser cannot connect');click('A different symptom is present');click('Ethernet has no physical link');includes('known-good Ethernet cable');click('I found a current address');click('I found the target’s IP address');addr('10.0.0.5');verify('Confirm network access');heading('FPP network access confirmed');
console.log('PASS mixed wired LAN, default hostname, link and retry recovery');
connect();click('Wi-Fi on my home network');click('FPP is already configured for my Wi-Fi');click('I found the target’s IP address');addr('192.168.0.9');verify('Confirm network access');heading('FPP network access confirmed');
console.log('PASS existing home Wi-Fi (no configuration changes)');
connect();click('Wi-Fi on my home network');click('FPP has a supported Wi-Fi setup hotspot');includes('not your home Wi-Fi');click('I joined the intended FPP hotspot');assert.ok(all('a').some(a=>a.href==='http://192.168.8.1/'));verify('Confirm temporary FPP access');heading('Prepare to change Wi-Fi settings');summaryIncludes('home Wi-Fi not verified');verify('Show Wi-Fi configuration instructions');heading('Configure FPP to join your home Wi-Fi');click('I saved the intended Wi-Fi settings');heading('Reconnect through your home network');click('I found FPP’s new Wi-Fi IP address');addr('192.168.1.55');verify('Confirm network access');heading('FPP network access confirmed');summaryIncludes('192.168.1.55');assert.ok(!ids.summary.textContent.includes('192.168.8.1'));
console.log('PASS Wi-Fi hotspot, temporary confirmation, backup gate, true LAN re-verification');
connect();click('Mixed wired and wireless on the same network');click('FPP uses Wi-Fi');click('I can temporarily connect FPP by Ethernet');click('I know the IP address');addr('192.168.1.50');verify('Confirm temporary FPP access');verify('Show Wi-Fi configuration instructions');click('I saved the intended Wi-Fi settings');click('FPP did not reconnect');includes('Lost access after changing network settings');click('I need to recover via a temporary connection');heading('Does FPP already have your Wi-Fi settings?');click('FPP has a supported Wi-Fi setup hotspot');click('No hotspot appears');includes('Wi-Fi hotspot missing');click('Still unresolved');heading('Pause and collect the evidence');
console.log('PASS Wi-Fi via wired staging, lost connection and hotspot failure recovery');
connect();click('Dedicated show network or two networks');includes('will not enable those settings');click('Use a temporary wired home connection');click('I know the IP address');addr('10.0.0.10');verify('Confirm network access');heading('Temporary network access confirmed');summaryIncludes('final network not configured');click('Continue to FPP configuration');includes('intended show network has not been established');
connect();click('Standalone or no home network');click('Use an existing FPP setup hotspot only');click('I joined the intended FPP hotspot');verify('Confirm temporary FPP access');heading('Local FPP access confirmed');summaryIncludes('no LAN verified');click('Continue to FPP configuration');includes('intended show network has not been established');
console.log('PASS isolated network staging and standalone tether limits');
connect();click('I am not sure');heading('Which connection do you actually need?');click('Choose my connection');heading('How will FPP connect to your network?');click('Wi-Fi on my home network');click('No Ethernet or confirmed hotspot support');heading('Pause and collect the evidence');
connect();click('Wired Ethernet on my home network');click('I do not know its address');click('I still cannot identify');includes('No suitable/current IP address');click('A different symptom is present');click('No power or boot indication');includes('No power or boot indication');click('Still unresolved');includes('Do not include passwords');
console.log('PASS uncertainty, unsupported Wi-Fi, missing address and no-boot stop');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');assert.equal(ids.restart.hidden,true);
console.log('PASS network state reset');
// Foundational device configuration regressions.
function config(intent='FPP is already on the Status page'){restart();click('FPP is running and I need to configure it');heading('Configure your show');click(intent);verify('Continue to device role');heading('What job will THIS FPP device perform?');assert.equal(walk(ids.progress).filter(x=>x['aria-current']==='step')[0].textContent,'Configure')}
function role(choice,mode){click(choice);heading('Recommended mode: '+mode);click('Continue to device name');heading('Give the device a unique name')}
function name(value='ShowPlayer'){
 const inputs=all('input');inputs[0].fill(value);assert.ok(button('Continue to time and location').disabled);inputs[1].check();click('Continue to time and location');heading('How will FPP keep accurate time?')
}
function cape(model='K16A-B rev 1.1'){
 heading('Identify the exact attached board');const inputs=all('input');inputs[0].fill(model);const next=all('button').find(b=>b.textContent==='Continue to audio'||b.textContent==='Continue to initial wizard plan');assert.ok(next.disabled);inputs[1].check();assert.equal(next.disabled,false);next.click()
}
function checkConfig(){click('Check the native settings after setup');heading('Verify the foundational settings');verify('Confirm foundational settings');heading('Foundational configuration checked')}
config();role('Run my own show','Player');
for(const bad of ['a b','fpp.local','-start','end-','a/b','x'.repeat(64),'','<bad>']){all('input')[0].fill(bad);all('input')[1].check();assert.ok(button('Continue to time and location').disabled,bad)}
all('input')[1].checked=false;name();click('Network time (NTP)');click('No local cape/HAT');click('This FPP will play audio');click('USB sound device');heading('Review your configuration plan');includes('Player');includes('ShowPlayer');includes('USB sound device');checkConfig();summaryIncludes('Foundational settings reported consistent');includes('does not establish that a show actually plays');click('← Back');assert.ok(button('Confirm foundational settings').disabled);
console.log('PASS independent Player role, hostname validation, USB audio, and foundational verification gate');
config('I see the FPP Initial Setup wizard');role('Run the show and synchronize','Player');includes('unique name');name('MainPlayer');click('The device has a supported real-time clock');click('Pixel controller cape/HAT');cape();click('This FPP will play audio');click('Manufacturer’s integrated audio');heading('Review your configuration plan');includes('Privacy and security');includes('MultiSync and outputs are the next step');checkConfig();includes('RTC configuration was checked');includes('still need to be configured');
console.log('PASS wizard Player/MultiSync, exact cape, integrated audio, RTC limits');
config('Review an existing configuration without changes');role('Follow another FPP Player','Remote');name('FrontYardRemote');click('Network time (NTP)');click('Pixel controller cape/HAT');cape('Exact Cape rev 2');click('Audio is handled by another device');heading('Review your intended settings');includes('Compare only');click('Check the existing values');verify('Confirm foundational settings');heading('Foundational review complete');summaryIncludes('read-only review');
console.log('PASS MultiSync Remote and read-only mode');
config();role('Receive live channel data','Remote');name('LiveInput');click('Offline with no confirmed automatic time source');click('No local cape/HAT');click('This FPP will play audio');heading('Streamed channel data is not audio');click('Return to the previous decision');click('This show or device does not require audio');includes('Streamed input remains unconfigured');checkConfig();includes('Scheduling not ready');summaryIncludes('time persistence unresolved');
console.log('PASS streamed input/audio distinction and offline clock limit');
for(const [choice,expect] of [['Run the show and send live pixel data','Player'],['Run the show using both live data','Player']]){config();role(choice,expect);name('OutputPlayer');click('Network time (NTP)');click('Local LED panel');cape('Panel board rev A');click('This FPP will play audio');click('HDMI audio');checkConfig()}
console.log('PASS streamed and mixed Player plans, panel board and HDMI');
config();click('I am not sure which describes');heading('What actually travels between the devices?');click('I still cannot establish the role');heading('Resolve the playback role');
config();role('Run my own show','Player');name('SomeFPP');click('I cannot determine the time source');heading('Establish reliable clock settings');
config();role('Run my own show','Player');name('ShowPlayer');click('Network time (NTP)');click('I cannot identify the actual hardware');heading('Resolve board identification');
config();role('Run my own show','Player');name('ShowPlayer');click('Network time (NTP)');click('No local cape/HAT');click('I need network audio');heading('Identify the audio signal path');
config();role('Run my own show','Player');name('ShowPlayer');click('Network time (NTP)');click('No local cape/HAT');click('This FPP will play audio');click('Built-in / cape analog audio');click('Check the native settings after setup');click('The expected cape/HAT is missing');heading('Resolve board identification');assert.ok(!ids.summary.textContent.includes('Foundational settings reported consistent'));
console.log('PASS unclear role, time, hardware, audio and verification mismatch stops');
connect();click('Wi-Fi on my home network');click('FPP has a supported Wi-Fi setup hotspot');click('I joined the intended FPP hotspot');verify('Confirm temporary FPP access');verify('Show Wi-Fi configuration instructions');click('The FPP Initial Setup wizard is still visible');verify('Continue to device role');assert.equal(walk(ids.progress).filter(x=>x['aria-current']==='step')[0].textContent,'Connect');role('Run my own show','Player');name('FirstPlayer');click('Network time (NTP)');click('No local cape/HAT');heading('Complete the initial wizard using your plan');verify('Return to Wi-Fi setup');heading('Configure FPP to join your home Wi-Fi');click('I saved the intended Wi-Fi settings');click('I found FPP’s new Wi-Fi IP address');addr('192.168.1.25');verify('Confirm network access');click('Continue to FPP configuration');click('Resume my earlier first-time device plan');heading('Resume the same device plan');verify('Continue to audio');click('This show or device does not require audio');heading('Review your configuration plan');assert.ok(!ids.screen.textContent.includes('Finish Setup —'));assert.ok(ids.screen.textContent.includes('Confirm FPP mode'));checkConfig();summaryIncludes('FirstPlayer');
console.log('PASS initial wizard during Wi-Fi setup, temporary connection, plan resume without repeating wizard');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');assert.equal(ids.restart.hidden,true);
console.log('PASS configuration state reset');
restart();click('FPP is running and I need to configure it');click('FPP is already on the Status page');assert.ok(button('Continue to device role').disabled);click('I cannot confirm the version');heading('Confirm the prerequisites');
ready();click('Kulp controller');click('BeagleBone / PocketBeagle');click('BeagleBone Black, Green');click('Yes, or I have a card supplied with FPP');click('Continue to network setup');click('Wired Ethernet on my home network');click('I know the IP address');addr('192.168.1.40');verify('Confirm network access');click('Continue to FPP configuration');click('FPP is already on the Status page');verify('Continue to device role');role('Run my own show','Player');name('KulpPlayer');click('Network time (NTP)');click('No local cape/HAT');heading('Resolve board identification');
console.log('PASS version/safety gate and contradiction with identified Kulp controller');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');
// Controller/output regression groups.
function outputBegin(role,name='ShowPlayer'){
 restart();click('FPP is running and I need to configure it');click('Review controller and FPP Connect settings');heading('Plan the controller and channel outputs');click('Identify the FPP device and role');click(role);heading('Identify this FPP device');
 all('input')[0].fill(name);assert.ok(button('Continue to safeguards').disabled);all('input')[1].check();click('Continue to safeguards');heading('Before reviewing controller configuration');verify('Continue to output routes');heading('What must this FPP actually do?');
}
function routes(keys){
 const labels=all('label');for(const key of keys){const l=labels.find(n=>n.textContent.startsWith(key));assert.ok(l,'Missing route: '+key);l.children[0].check()}
 assert.equal(button('Continue to xLights mapping').disabled,false);click('Continue to xLights mapping');heading('Check the xLights controller and model mapping');verify('Continue to FPP Connect decisions');
}
function planNo(){click('This FPP does not play local audio or video');assert.ok(document.getElementById('title').textContent.startsWith('FPP Connect plan for '))}
function openReview(){click('Continue to actual mapping checks');heading('Check actual controller mappings')}
function fillAudit(data){for(const [key,value] of Object.entries(data)){const input=all('input').find(i=>i.id==='audit-'+key);assert.ok(input,key);input.fill(String(value))}for(const i of all('input').filter(i=>i.type==='checkbox'))i.check()}
function localValues(overrides={}){return {target:'Port 7 ornaments',xlStart:1001,xlEnd:1636,xlPixels:212,actualPixels:212,fppStart:1001,fppEnd:1636,fppPixels:212,...overrides}}
function networkValues(overrides={}){return {target:'Yard controller',xlIP:'192.168.1.50',fppIP:'192.168.1.50',xlStart:2001,xlEnd:2510,fppStart:2001,fppEnd:2510,...overrides}}
function syncRecord(label,host){click(label);const ins=all('input');ins[0].fill(host);assert.ok(button('Record the MultiSync mapping review').disabled);for(const i of ins.filter(i=>i.type==='checkbox'))i.check();click('Record the MultiSync mapping review');heading('Check actual controller mappings')}
outputBegin('Player — Independent show player');routes(['Drive local pixel port']);planNo();includes('UDP OutNone');includes('does not establish that old active output rows are absent');includes('Compare the choices');assert.ok(!ids.screen.textContent.includes('use the manufacturer-supported xLights Upload Outputs method'));openReview();
assert.ok(!all('button').some(b=>b.textContent.startsWith('Finish controller mapping review')));click('Check a local pixel port');click('Simple RGB port');fillAudit(localValues({actualPixels:256}));click('Compare entered values');heading('Mapping discrepancy found');includes('Physical pixels vs xLights256212Mismatch');assert.ok(!all('button').some(b=>b.textContent.startsWith('Record this checked mapping')));click('Return to compare the actual values');assert.equal(all('input').find(i=>i.id==='audit-actualPixels').value,'256');
fillAudit(localValues({xlEnd:1768,xlPixels:256,actualPixels:256,fppEnd:1768,fppPixels:256}));click('Compare entered values');heading('Entered values agree');click('Record this checked mapping');heading('Check actual controller mappings');summaryIncludes('Checked mapping entries1');verify('Finish controller mapping review');heading('Controller mapping review recorded');includes('operational testing pending');
console.log('PASS local-only UDP None, physical 256 vs configured 212 mismatch, corrected RGB mapping and read-only finish');
outputBegin('Player — Independent show player');routes(['Drive local pixel port']);planNo();openReview();click('Check a local pixel port');click('Simple RGBW port');fillAudit(localValues({target:'RGBW port 2',xlStart:1,xlEnd:40,xlPixels:10,actualPixels:10,fppStart:1,fppEnd:40,fppPixels:10}));click('Compare entered values');heading('Entered values agree');click('Record this checked mapping');click('Check a local pixel port');click('Grouped, virtual, differential');heading('Manufacturer-specific mapping required');click('Record this route as deferred');includes('Deferred — not verified');click('Check a local pixel port');click('Simple RGB port');fillAudit(localValues({target:'Port 3'}));click('Compare entered values');click('Record this checked mapping');includes('Deferred — not verified');verify('Finish controller mapping review');heading('Limited controller mapping review recorded');
console.log('PASS RGBW mapping and specialty deferral retained after later simple checks');
outputBegin('Player — Player sending live channel data');assert.ok(button('Continue to xLights mapping').disabled);routes(['Send live DDP']);heading('Which UDP outputs belong to THIS FPP?');click('All eligible network outputs belong');planNo();includes('All — conditional');openReview();click('Check an outgoing network controller');click('DDP');fillAudit(networkValues({fppIP:'192.168.1.55'}));click('Compare entered values');heading('Mapping discrepancy found');includes('Destination IPv4192.168.1.50192.168.1.55Mismatch');click('Return to compare the actual values');fillAudit(networkValues());click('Compare entered values');heading('Entered values agree');click('Record this checked mapping');verify('Finish controller mapping review');heading('Controller mapping review recorded');
console.log('PASS conditional UDP All, DDP destination discrepancy and corrected comparison');
outputBegin('Player — Player sending live channel data');routes(['Send live DDP']);click('Only a subset belongs');planNo();includes('None for a broad upload; targeted native rows');openReview();click('Check an outgoing network controller');click('E1.31 unicast');
const e131={xlUniverse:5,fppUniverse:6,xlUCount:1,fppUCount:1,xlUSize:510,fppUSize:512};fillAudit(networkValues(e131));click('Compare entered values');heading('Mapping discrepancy found');includes('First universe56Mismatch');includes('Universe size510512Mismatch');click('Return to compare the actual values');fillAudit(networkValues({...e131,fppUniverse:5,fppUSize:510}));click('Compare entered values');heading('Entered values agree');click('Record this checked mapping');verify('Finish controller mapping review');
console.log('PASS partial UDP ownership and E1.31 universe number/size mismatches');
outputBegin('Player — Player with streamed outputs and FPP Remotes');const routeLabels=all('label');routeLabels.find(n=>n.textContent.startsWith('Send live DDP')).children[0].check();assert.ok(button('Continue to xLights mapping').disabled);routes(['Send MultiSync timing']);click('Only a subset belongs');click('This FPP plays local audio');includes('Select associated local media needed');includes('MultiSync is independent');openReview();syncRecord('Check an intended MultiSync Remote','YardRemote');assert.ok(!all('button').some(b=>b.textContent.startsWith('Finish controller mapping review')));click('Check an outgoing network controller');click('ArtNet unicast');fillAudit(networkValues({xlUniverse:0,fppUniverse:0,xlUCount:1,fppUCount:1,xlUSize:510,fppUSize:510}));click('Compare entered values');heading('Entered values agree');click('Record this checked mapping');verify('Finish controller mapping review');heading('Controller mapping review recorded');summaryIncludes('Checked mapping entries2');
console.log('PASS mixed Player requires both live and MultiSync routes; ArtNet zero-based normalized block');
outputBegin('Remote — MultiSync Remote (local sequence playback)','FrontRemote');routes(['Receive MultiSync','Drive local pixel port']);planNo();includes('UDP OutNone');includes('V2 Sparse only with validated per-device ranges');openReview();syncRecord('Check this Remote’s MultiSync source','ShowPlayer');click('Check a local pixel port');click('Simple RGB port');fillAudit(localValues({target:'Remote port 1'}));click('Compare entered values');click('Record this checked mapping');verify('Finish controller mapping review');heading('Controller mapping review recorded');includes('actual data/port output');
console.log('PASS MultiSync Remote, local FSEQ/sparse guidance, no redundant UDP');
outputBegin('Remote — FPP receiving live channel data','InputRemote');routes(['Receive streamed channel data','Drive local pixel port']);click('This FPP plays local audio');heading('Resolve the playback media responsibility');click('Return to previous decision');planNo();includes('No sequence for a purely streamed-input role');includes('UDP Out concerns outgoing data');openReview();click('Check incoming live data configuration');all('input')[0].fill('xLights source');for(const i of all('input').filter(i=>i.type==='checkbox'))i.check();click('Record the input mapping review');click('Check a local pixel port');click('Simple RGB port');fillAudit(localValues());click('Compare entered values');click('Record this checked mapping');verify('Finish controller mapping review');heading('Controller mapping review recorded');
console.log('PASS live-input Remote, audio distinction and input/local output reviews');
outputBegin('Player — Player sending live channel data');routes(['Send live DDP']);click('This device is intended as a verified proxy host');planNo();includes('Defer — advanced proxy');openReview();assert.ok(!all('button').some(b=>b.textContent.startsWith('Check an outgoing network controller')));verify('Finish controller mapping review');heading('Limited controller mapping review recorded');includes('Unresolved routes remain');
outputBegin('Player — Player sending live channel data');routes(['Send live DDP']);click('I cannot confirm the complete list');heading('Resolve live-output ownership');
console.log('PASS deferred proxy and unknown UDP ownership stops');
config();role('Run my own show','Player');name('BarePlayer');click('Network time (NTP)');click('No local cape/HAT');click('This show or device does not require audio');checkConfig();click('Continue to controller and channel outputs');heading('Plan the controller and channel outputs');click('Continue with this FPP device');heading('Before configuring controller outputs');verify('Continue to output routes');const local=all('label').find(n=>n.textContent.startsWith('Drive local pixel port'));local.children[0].check();assert.ok(button('Continue to xLights mapping').disabled);includes('no local cape/HAT');local.children[0].checked=false;local.children[0].listeners.change();routes(['Send live DDP']);click('All eligible network outputs belong');planNo();includes('Only perform an intentional native upload');openReview();click('Check an outgoing network controller');click('DDP');fillAudit(networkValues());click('Compare entered values');click('Record this checked mapping');verify('Finish controller mapping review');heading('Controller mapping review recorded');click('Review another FPP device');heading('Plan the controller and channel outputs');assert.ok(!ids.summary.textContent.includes('Checked mapping entries'));
console.log('PASS foundational configuration handoff, setup safeguards, hardware contradiction, next-device reset');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');console.log('PASS output state reset');
// Operational validation regressions: report observations only; never control hardware.
function valBegin(role,host='ShowPlayer',scope='Test on the intended installed show network'){
 restart();click('FPP is running and I need to configure it');click('Validate a running FPP setup');heading('Validate a running FPP setup');assert.equal(walk(ids.progress).filter(x=>x['aria-current']==='step')[0].textContent,'Validate');
 click('Identify the device being tested');click(role);heading('Confirm the validation target');
 all('input')[0].fill('bad host');all('input').filter(i=>i.type==='checkbox').forEach(i=>i.check());assert.ok(button('Continue to test scope').disabled);
 all('input')[0].fill(host);click('Continue to test scope');heading('Define the scope of this test');click(scope);heading('Prepare a safe, controlled test');
 valFields({'val-scope':'Front yard bounded test','val-targets':'port 7; yard controller / intended remotes'},'Continue to device health');heading('Check device health before testing');
}
function valFields(values,next){
 for(const [id,value] of Object.entries(values)){const i=all('input').find(x=>x.id===id);assert.ok(i,id);i.fill(value)}
 const checks=all('input').filter(x=>x.type==='checkbox');assert.ok(checks.length);assert.ok(button(next).disabled,next);checks.slice(0,-1).forEach(i=>i.check());assert.ok(button(next).disabled,next);checks.at(-1).check();click(next);
}
function valHealth(){verify('Record device health observations');heading('Choose one controlled output target')}
function valTarget(target='Port 7 / ornament',expected='212 expected RGB pixels'){
 valFields({'val-target':target,'val-expected':expected},'Review the controlled output test');heading('Observe the selected output');assert.equal(ids.restart.hidden,true);assert.ok(!all('button').some(b=>b.textContent==='← Back'));includes('do not');includes('Enable Test Mode')
}
function valOutput(){valTarget();verify('Record this observed output test');heading('Review your controlled output tests');summaryIncludes('Observed output samples1');verify('Continue to playback preparation');heading('Identify the actual playback and media path')}
function valFiles(media='This test requires lighting only'){click(media);heading('Verify the test sequence and media first');valFields({'val-test':'KnownSafeA.fseq; KnownSafeB.fseq'},'Record file checks and continue');assert.equal(ids.restart.hidden,true)}
function valObserve(label='Record observed playback test'){verify(label);assert.equal(ids.restart.hidden,false)}
function valIssueSafe(note,mode='retry'){
 const input=all('input').find(i=>i.id==='val-observation');
 const checks=all('input').filter(i=>i.type==='checkbox');assert.ok(button('Retry the relevant check').disabled);assert.ok(button('End with a limited validation result').disabled);
 input.fill(note);assert.ok(button('End with a limited validation result').disabled);
 checks[0].check();assert.ok(button('Retry the relevant check').disabled);assert.equal(button('End with a limited validation result').disabled,false);
 if(mode==='retry'){checks[1].check();click('Retry the relevant check')}
 else if(mode==='restart')click('Restart validation of this device');
 else click('End with a limited validation result');
}
const solo='Player — Independent show player',stream='Player — Player sending live channel data',sync='Player — Player coordinating FPP Remotes',mixed='Player — Player with streamed outputs and FPP Remotes',remote='Remote — MultiSync Remote (local sequence playback)',inputRole='Remote — FPP receiving live channel data';
valBegin(solo);valHealth();valOutput();valFiles('This FPP plays local audio/video');heading('Play the controlled sequence or playlist');includes('transitions between test items');valObserve();heading('Does this Player need scheduled playback?');click('Yes — verify automatic start and stop');heading('Verify the scheduling Player’s clock');verify('Continue to scheduler test');heading('Observe an actual automatic start and stop');includes('A play-once playlist ending naturally');assert.equal(ids.restart.hidden,true);
valFields({'val-schedule-evidence':'Dec 16, 14:10–14:11, play-once completion'},'Record observed scheduling test');heading('Scoped operational validation recorded');includes('Observed pass — Reported scheduled operation');includes('Temporary entry cleaned up');includes('Not applicable — No MultiSync');includes('not certify electrical safety');summaryIncludes('Scoped user-reported operational tests completed');
console.log('PASS operational Player: health/safety, output stop, files/media, playback and actual schedule/cleanup');
valBegin(solo);click('Daemon, storage or health issue');heading('Device health check failed');includes('do not treat repeated daemon restarts as a fix');valIssueSafe('FPPD not running; incomplete upgrade suspected','finish');heading('Limited operational validation');includes('Blocked — Device health check failed');includes('Not tested — No completed observation');assert.ok(!ids.screen.textContent.includes('Observed pass'));
console.log('PASS failed health check blocks all downstream observations');
valBegin(stream,'StreamPlayer');valHealth();valTarget();click('Partial output, wrong color or wrong target');heading('Observed output differs from the expected target');assert.equal(ids.restart.hidden,true);assert.ok(!all('button').some(b=>b.textContent==='← Back'));includes('Compare the physical model/port and pixel counts');valIssueSafe('Port 7 lit only 212 of 256 expected pixels');heading('Choose one controlled output target');valTarget('Port 7 / correct ornament','256 expected RGB pixels');verify('Record this observed output test');click('Test another output target');valTarget('Arch / DDP controller','Expected arch segments');verify('Record this observed output test');summaryIncludes('Observed output samples2');verify('Continue to playback preparation');valFiles();valObserve();click('No — this is intentionally manual operation');heading('Scoped operational validation recorded');includes('Not applicable — Intended manual-only playback');includes('Earlier failed observations / retries');includes('Port 7 lit only 212 of 256 expected pixels');includes('not an inferred root cause');
console.log('PASS physical mismatch recovery, mandatory stop, multiple distinct samples and preserved earlier evidence');
valBegin(solo,'BenchPlayer','Test a bench or staging setup');valHealth();valOutput();valFiles();valObserve();click('Scheduling is required but cannot be tested now');heading('Limited operational validation');includes('Bench scope only');includes('Not tested — Automatic scheduling is required but deferred');
console.log('PASS bench scope and explicit schedule deferral');
for(const role of [sync,mixed]){
 valBegin(role);valHealth();valOutput();valFiles('Audio/video is produced by another device');includes('EVERY intended in-scope MultiSync Remote');includes('fresh synchronization activity');const checks=all('input');for(const c of checks.slice(0,-2))c.check();checks.at(-1).check();assert.ok(button('Record observed playback test').disabled,'MultiSync confirmation required');checks.at(-2).check();click('Record observed playback test');click('No — this is intentionally manual operation');heading('Scoped operational validation recorded');includes('MultiSyncObserved pass');includes('required media observed');
}
console.log('PASS sync and mixed Player require fresh per-Remote timing and actual media observations');
valBegin(remote,'YardRemote');valHealth();valOutput();valFiles();heading('Observe playback from the actual MultiSync Player');includes('do not start local manual playback on the Remote');valObserve();heading('Scoped operational validation recorded');includes('Not applicable — This device does not own show scheduling');includes('actual scheduling Player must be validated separately');
console.log('PASS MultiSync Remote uses actual Player and local FSEQ; scheduler not applicable');
valBegin(inputRole,'InputRemote');valHealth();valOutput();click('Continue to incoming-data test');heading('Prepare the actual live source');valFields({'val-test':'xLights bench sender / DDP'},'Continue to the live data test');heading('Test the actual incoming channel data');includes('Do not start a local playlist');valObserve('Record observed live input test');heading('Scoped operational validation recorded');includes('Not applicable — Local FSEQ/media not required');includes('Not applicable — No MultiSync');includes('Actual incoming data and intended visible response');
console.log('PASS live input Remote skips local FSEQ/MultiSync/schedule and verifies actual sender and receiving output');
valBegin(mixed);valHealth();valOutput();valFiles('This FPP plays local audio/video');click('Remote is not synchronized');heading('MultiSync observation failed');valIssueSafe('YardRemote stale sync and no advancing elapsed time');heading('Verify the test sequence and media first');valFields({'val-test':'KnownSafeA.fseq'},'Record file checks and continue');click('Audio/video missing or incorrect');heading('Required media did not play as expected');valIssueSafe('Second song silent','finish');heading('Limited operational validation');includes('Blocked — Required media did not play as expected');includes('Not tested — No completed observation was recorded.');includes('YardRemote stale sync');includes('Second song silent');
console.log('PASS sync and media failures force recheck and prevent stale file/playback passes');
valBegin(solo);valHealth();valOutput();valFiles();valObserve();click('Yes — verify automatic start and stop');verify('Continue to scheduler test');click('I cannot confirm safe cleanup');heading('Stop and make the test safe');assert.equal(ids.restart.hidden,true);includes('temporary test schedule');const obs=all('input').find(i=>i.id==='val-observation');obs.fill('Temporary test entry still enabled');assert.ok(button('End with a limited validation result').disabled);assert.ok(button('Retry the relevant check').disabled);all('input').filter(i=>i.type==='checkbox')[0].check();click('End with a limited validation result');heading('Limited operational validation');includes('SchedulingBlocked');includes('Temporary test entry still enabled');
console.log('PASS scheduler cleanup gate cannot be bypassed via in-app Back, Start over or result until safe cleanup');
valBegin(solo);valHealth();valTarget();click('Unsafe, unexpected behavior or cannot stop');heading('Stop and make the test safe');valIssueSafe('Safe now; mapping corrected','restart');heading('Confirm the validation target');assert.equal(all('input')[0].value,'ShowPlayer');assert.ok(!ids.summary.textContent.includes('Observed output samples'));
console.log('PASS changed configuration restarts evidence from device identity');
outputBegin(solo);routes(['Drive local pixel port']);planNo();openReview();click('Check a local pixel port');click('Simple RGB port');fillAudit(localValues());click('Compare entered values');click('Record this checked mapping');verify('Finish controller mapping review');click('Continue to operational validation');heading('Validate a running FPP setup');includes('Controller mapping handoff');click('Validate this FPP device');heading('Confirm the validation target');assert.equal(all('input')[0].value,'ShowPlayer');all('input')[0].fill('DifferentDevice');all('input').filter(i=>i.type==='checkbox').forEach(i=>i.check());assert.ok(button('Continue to test scope').disabled);all('input')[0].fill('ShowPlayer');click('Continue to test scope');heading('Define the scope of this test');
outputBegin(solo);routes(['Drive local pixel port']);planNo();openReview();click('Check a local pixel port');click('Grouped, virtual, differential');click('Record this route as deferred');verify('Finish controller mapping review');heading('Limited controller mapping review recorded');assert.ok(!all('button').some(b=>b.textContent==='Continue to operational validation'));
console.log('PASS mapping handoff preserves verified device identity and blocks deferred mapping');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');console.log('PASS validation state reset');
valBegin(solo);valHealth();valTarget();click('Cancel without recording a pass');heading('Test canceled or not completed');valIssueSafe('Did not enable a pattern because the range was not verified','finish');heading('Limited operational validation');includes('Blocked — Test canceled or not completed');assert.ok(!ids.screen.textContent.includes('Controlled outputObserved pass'));
console.log('PASS cancel-before-start cannot fabricate a test pass');
