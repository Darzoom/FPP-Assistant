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
click('Write/verification failed');heading('Recover from an imaging failure');click('Review safety checks for a retry');assert.ok(button('Show imaging instructions').disabled);allChecks();click('Show imaging instructions');click('Write and verification succeeded');heading('Start FPP and establish a connection');click('I cannot connect');heading('Establish connectivity');click('I can open the correct FPP interface');heading('Configure your show');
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
for(const [route,expected] of [['FPP is installed but I cannot connect','Establish connectivity'],['FPP is running and I need to configure it','Configure your show'],['I have a problem with my show','Identify the symptom'],['I am helping another hobbyist','Establish the caller’s starting point']]){restart();click(route);heading(expected)}
console.log('PASS existing-install uncertainty, storage capacity stop and original entry routes');
restart();assert.equal(ids.summary.textContent,'Your setupYour choices will appear here.');assert.equal(ids.restart.hidden,true);
console.log('PASS reset');
