'use strict';
// Build an offline feedback artifact from the frozen native Assistant. No
// changes to the plugin source, runtime dependencies, or FPP connections.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {healthy,scenarios}=require('../qa/fixtures');
const sampleIds=['pixelConfig','daemonStopped','setupUnavailable','remoteMissingOutgoing'];
const samples=Object.fromEntries(sampleIds.map(id=>[id,scenarios[id]]));
const safeJSON=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const runtime=`(()=>{
  'use strict';
  const baseline=${safeJSON(healthy)}, samples=${safeJSON(samples)};
  const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  let selected='pixelConfig', reads=0;
  Object.defineProperty(window,'FPPDemo',{value:Object.freeze({
    get scenario(){return selected;},
    get readCount(){return reads;},
    select(id){if(owns(samples,id)) selected=id;}
  })});
  // The native browser code can only receive these embedded fixtures. No
  // network fallback, no URL resolution, no device access.
  Object.defineProperty(window,'fetch',{value:async (route,options={})=>{
    if(options.signal?.aborted)throw new DOMException('Aborted','AbortError');
    if((options.method||'GET')!=='GET')return new Response('Read-only simulator',{status:405});
    if(typeof route!=='string'||!owns(baseline,route))return new Response('Unknown simulated route',{status:404});
    reads++;
    const value=owns(samples[selected],route)?samples[selected][route]:baseline[route];
    if(value?.http)return new Response(JSON.stringify({error:'simulated unavailable'}),{status:value.http,headers:{'Content-Type':'application/json'}});
    return new Response(value?.invalidJson?'not JSON':JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
  },writable:false,configurable:false});
})();`;
const controls=`(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  $('demo-scenario').addEventListener('change',()=>{
    FPPDemo.select($('demo-scenario').value);
    $('as-overview').click();
    for(const id of ['player','network','devices','config'])$('as-status-'+id).textContent='Not checked';
    const p=document.createElement('p');p.textContent='No diagnostic checks have been run.';
    $('as-summary').replaceChildren(p);
  });
  const ids=['demo-first-choice','demo-clear','demo-change'];
  function ready(){ $('demo-download').disabled=!ids.some(id=>$(id).value.trim()); }
  for(const id of ids)$(id).addEventListener('input',ready);
  $('demo-download').addEventListener('click',()=>{
    const scenario=$('demo-scenario').selectedOptions[0].textContent;
    const text=['FPP Assistant — reviewer feedback','Build: 5584ab6 (simulation only)','Experience: '+$('demo-experience').value,'Selected example: '+scenario,'','First choice and why:', $(ids[0]).value.trim()||'(No response)','','Clear or confusing:',$(ids[1]).value.trim()||'(No response)','','Suggested improvements:',$(ids[2]).value.trim()||'(No response)'].join('\\n');
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='fpp-assistant-feedback.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('demo-feedback-status').textContent='Feedback downloaded. Send the file to the person who shared this demo.';
  });
})();`;
let source=read('assistant.js');
function replaceOne(text,needle,replacement){
  if(text.split(needle).length!==2)throw Error('Expected exactly one marker: '+needle);
  return text.replace(needle,()=>replacement);
}
// Only the demo copy labels the downloaded reports and filenames as synthetic;
// the native app and diagnostic engine in the frozen commit are unchanged.
source=replaceOne(source,'JSON.stringify({version:ASSISTANT_VERSION,...data},null,2)','JSON.stringify({version:ASSISTANT_VERSION,...data,simulation:true,simulationScenario:FPPDemo.scenario},null,2)');
source=replaceOne(source,'a.download=name;','a.download=\'simulation-\'+name;');
const page=read('assistant.php');
const nativeMarkup=page.slice(0,page.indexOf('<script>'));
if(!page.includes('<?php readfile(__DIR__ . \'/assistant.js\'); ?>'))throw Error('Unexpected native markup');
for(const script of [runtime,controls,source,read('discovery.js')])if(/<\/script/i.test(script))throw Error('Unexpected HTML script delimiter in source');
let html=read('feedback-demo/shell.html');
for(const [marker,content] of [
  ['<!--DEMO_RUNTIME-->',runtime],
  ['<!--APP-->',nativeMarkup+'<script>window.AssistantKnowledge = '+safeJSON(JSON.parse(read('knowledge/workflows.json')))+';\n'+read('discovery.js')+'\n'+source+'\n</script>'],
  ['<!--DEMO_CONTROLS-->',controls],
  ['<!--LICENSE-->',read('LICENSE')]
])html=replaceOne(html,marker,content);
if(html.includes('<?php'))throw Error('PHP must not be required by the offline demo');
const out=path.resolve(process.argv[2]||'FPP-Assistant-Feedback-Demo.html');
fs.writeFileSync(out,html);
console.log('Offline feedback demo written: '+out);
