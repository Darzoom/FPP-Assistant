const assert=require('node:assert/strict'), {analyze,devices}=require('./discovery');
const iface=(name,ip,prefix=24)=>({ifname:name,operstate:'UP',addr_info:[{family:'inet',local:ip,prefixlen:prefix}]});
assert.equal(analyze(null).findings[0].level,'Unknown');
const tetherOmitted=[{ifname:'eth0',operstate:'DOWN',addr_info:[]}];
assert(analyze(tetherOmitted).findings.some(x=>x.level==='Unknown'&&x.message.includes('USB tether')));
assert(!analyze(tetherOmitted).findings.some(x=>x.level==='Review'));
assert(analyze([]).findings.some(x=>x.level==='Unknown'&&x.message.includes('USB tether')));
assert(analyze([iface('eth0','10.0.0.1'),iface('wlan0','10.0.0.2')]).findings.some(x=>x.message.includes('overlap')));
assert(!analyze([iface('eth0','10.0.0.1'),iface('wlan0','192.168.1.2')]).findings.some(x=>x.level==='Review'));
assert(analyze([iface('eth0','169.254.1.1')]).findings.some(x=>x.message.includes('Link-local')));
assert(analyze([iface('eth0','10.0.0.1'),iface('wlan0','10.0.0.1')]).findings.some(x=>x.message.includes('Same IPv4')));
assert.equal(devices(null),null);assert.equal(devices([{hostname:'Kulp',ip:'10.0.0.2'}]).length,1);assert.equal(devices([{ip:'invalid'}]).length,0);
assert.equal(analyze([null]).findings[0].level,'Unknown');
assert.equal(analyze([{ifname:'eth0'}]).findings[0].level,'Unknown');
assert.equal(analyze([iface('eth0','10.0.0.999')]).findings[0].level,'Unknown');
assert.equal(analyze([iface('eth0','10.0.0.1',33)]).findings[0].level,'Unknown');
assert.equal(devices([{ip:{toString:null}}]).length,0);
assert.equal(devices([{ip:'10.0.0.1',name:{toString:null}}])[0].name,'Unknown device');
const {diagnose}=require('./discovery');
const snapshot={status:{fppd:'running',mode_name:'player'},network:[iface('eth0','192.0.2.1')],remotes:{systems:[{hostname:'demo',address:'192.0.2.2'}]},sequences:['demo']};
assert(diagnose(snapshot,'player').some(x=>x.message.includes('matches your selected')));
assert(diagnose(snapshot,'remote').some(x=>x.message.includes('differs')));
assert(diagnose({...snapshot,status:{fppd:'Not Running'}}).some(x=>x.message.includes('daemon is not running')));
assert(diagnose({...snapshot,status:null}).some(x=>x.level==='Unknown'&&x.message.includes('daemon health')));
assert(diagnose({...snapshot,sequences:[]}).some(x=>x.message.includes('No local FSEQ')));
assert(diagnose({...snapshot,sequences:[{}]}).some(x=>x.message.includes('inventory unavailable')));
assert(diagnose(snapshot).some(x=>x.message.includes('1 recognizable IPv4')));
assert(diagnose({...snapshot,remotes:null}).some(x=>x.message.includes('MultiSync inventory unavailable')));
const {routing}=require('./discovery');
const net=[iface('eth0','192.0.2.10')];
const good={status:'OK',DNS1:'192.0.2.53'};
assert(routing({GATEWAY:'192.0.2.1'},good,net).some(x=>x.message.includes('matches an active')));
assert(routing({GATEWAY:'198.51.100.1'},good,net).some(x=>x.level==='Review'));
assert(routing({GATEWAY:''},{status:'Not Configured'},net).every(x=>x.level==='Info'));
assert(routing(null,null,net).every(x=>x.level==='Unknown'));
assert(routing({GATEWAY:'invalid'},good,net).some(x=>x.message.includes('gateway is not')));
assert(routing({GATEWAY:''},{status:'OK',DNS1:'bad'},net).some(x=>x.level==='Review'));
assert(routing({GATEWAY:'192.0.2.1'},good,null).some(x=>x.level==='Unknown'));
assert(routing({GATEWAY:''},good,net).some(x=>x.message.includes('resolution is not verified')));
const {configuration,syncRoles}=require('./discovery');
const staticNet=[{...iface('eth0','192.0.2.10'),config:{PROTO:'static',ADDRESS:'192.0.2.10',NETMASK:'255.255.255.0'}}];
assert(configuration(staticNet,null,good,'Ethernet').some(x=>x.message.includes('matches a reported')));
assert(configuration(staticNet,null,{status:'Not Configured'}).some(x=>x.message.includes('no saved manual DNS')));
assert(configuration(staticNet,null,good,'Wi-Fi').some(x=>x.message.includes('Selected Wi-Fi')));
assert(configuration([{...staticNet[0],config:{...staticNet[0].config,NETMASK:'255.0.255.0'}}],null,good).some(x=>x.message.includes('invalid')));
assert(configuration([{...staticNet[0],config:{...staticNet[0].config,ADDRESS:'192.0.2.11'}}],null,good).some(x=>x.message.includes('differs')));
assert(configuration([{...staticNet[0],config:{PROTO:'dhcp'}}],{GATEWAY:'192.0.2.1'},good).some(x=>x.message.includes('alongside')));
assert(configuration([{...iface('eth0','169.254.1.1'),config:{PROTO:'dhcp'}}],null,good).some(x=>x.message.includes('no reported non-link-local')));
assert(syncRoles({systems:[{typeId:1,fppModeString:'master'},{typeId:2,fppModeString:'remote'},{typeId:128,fppModeString:'remote'}]},'remote')[0].message.includes('1 Player and 1 Remote'));
assert(syncRoles({systems:[]},'remote').some(x=>x.level==='Review'));
assert(syncRoles(null)[0].level==='Unknown');
// Recognize the modern Player label without losing the legacy master label.
const modernRoles={systems:[{typeId:65,fppMode:2,fppModeString:'player'},{typeId:65,fppMode:8,fppModeString:'remote'},{typeId:251,fppMode:1,fppModeString:'bridge'}]};
const modernFindings=syncRoles(modernRoles,'remote');
assert(modernFindings[0].message.includes('1 Player and 1 Remote'));
assert(modernFindings[0].message.includes('does not establish current reachability or synchronized playback'));
assert(modernFindings.every(x=>x.level==='Info'));
assert(syncRoles({systems:[...modernRoles.systems,{typeId:65,fppModeString:'master'}]},'remote')[0].message.includes('2 Player and 1 Remote'));
assert(syncRoles({systems:[...modernRoles.systems,{typeId:65,fppModeString:'unexpected'}]},'remote').some(x=>x.level==='Unknown'));
assert(syncRoles({systems:[{typeId:65,fppMode:2}]},'remote').some(x=>x.level==='Unknown'));
const {outputChecks,targetChecks}=require('./discovery');
const out=(...universes)=>({channelOutputs:[{enabled:1,universes}]});
const u=(startChannel,channelCount,universeCount=1)=>({active:1,startChannel,channelCount,universeCount});
assert(outputChecks(null)[0].level==='Unknown');
assert(outputChecks(out(u(1,512),u(513,512))).some(x=>x.message.includes('2 enabled')));
assert(outputChecks(out(u(1,512,2),u(513,512))).some(x=>x.message.includes('overlap')));
assert(outputChecks(out(u(1,512),u(1025,512))).some(x=>x.message.includes('Gaps')));
assert(outputChecks(out(u(0,512))).some(x=>x.level==='Review'));
assert(outputChecks(out({...u(1,512),active:0})).some(x=>x.message.includes('1 inactive')));
assert(targetChecks({value:'192.0.2.2,239.70.80.80'},{value:'1'},snapshot.remotes).some(x=>x.message.includes('1 direct')));
assert(targetChecks({value:'192.0.2.99'},{value:'1'},snapshot.remotes).some(x=>x.level==='Review'));
assert(targetChecks(null,null,null).every(x=>x.level==='Unknown'));
assert(targetChecks({value:''},{value:'0'},snapshot.remotes).some(x=>x.message.includes('disabled')));
const {protocolChecks,pixelChecks}=require('./discovery');
assert(protocolChecks(out({...u(1,512),type:5,address:'192.0.2.20'}),net).some(x=>x.message.includes('DDP output')));
assert(protocolChecks(out({...u(1,512),type:1,address:'198.51.100.20'}),net).some(x=>x.level==='Review'));
assert(protocolChecks(out({...u(1,512),type:0}),net).every(x=>x.level==='Info'));
assert(protocolChecks(out({...u(1,512),type:99}),net).some(x=>x.level==='Unknown'));
assert(protocolChecks(out({...u(1,512),type:3,address:'controller.local'}),net).some(x=>x.message.includes('not recognized IPv4')));
const pixel=(...outputs)=>({channelOutputs:[{type:'BBB48String',enabled:1,outputs}]});
const vs={pixelCount:100,startChannel:0,groupCount:1,colorOrder:'RGB'};
assert(pixelChecks(pixel({virtualStrings:[vs]})).some(x=>x.message.includes('100 configured data pixels and 300')));
assert(pixelChecks(pixel({virtualStrings:[{...vs,pixelCount:101,groupCount:2,colorOrder:'RGBW'}]})).some(x=>x.message.includes('101 configured data pixels and 204')));
assert(pixelChecks(pixel({virtualStrings:[vs],virtualStringsB:[vs]})).some(x=>x.message.includes('1 configured active pixel ports, 200')));
assert(pixelChecks(pixel({virtualStrings:[{...vs,startChannel:-1}]})).some(x=>x.level==='Review'));
assert(pixelChecks(null,null)[0].level==='Unknown');
const {selectPixels,portDetails,comparePixels}=require('./discovery');
const b=pixel({portNumber:6,virtualStrings:[vs],virtualStringsB:[{...vs,pixelCount:112,startChannel:300}]});
assert(selectPixels({Platform:'BeagleBone Black'},b,pixel()).file===b);
assert(selectPixels({Platform:'Raspberry Pi'},b,null).file===null);
assert(selectPixels({},b,b).file===null);
const port=portDetails(b)[0];
assert(port.port===7&&port.pixels===212);
assert(port.strings[0].start===1&&port.strings[0].end===300);
assert(port.strings[1].receiver==='B'&&port.strings[1].end===636);
assert(comparePixels(port,256)===44);
assert(comparePixels(port,212)===0);
assert(comparePixels(port,-1)===null);
// FPP zero and one both mean ungrouped; share semantics between totals and per-port comparison.
for(const g of [0,1,'0','1',undefined]){
 const config=pixel({portNumber:0,virtualStrings:[{...vs,groupCount:g}]});
 const rows=portDetails(config),findings=pixelChecks(config);
 assert.equal(rows[0].complete,true);
 assert.equal(rows[0].strings[0].end,300);
 assert.equal(comparePixels(rows[0],100),0);
 assert(findings.some(x=>x.message.includes('100 configured data pixels and 300')));
 assert(findings.every(x=>x.level==='Info'));
}
const grouped=pixel({portNumber:0,virtualStrings:[{...vs,pixelCount:101,groupCount:2,colorOrder:'RGBW'}]});
assert.equal(portDetails(grouped)[0].strings[0].end,204);
for(const groupCount of [-1,1.5,101,'bad',false]){
 const config=pixel({portNumber:0,virtualStrings:[{...vs,groupCount}]});
 assert.equal(comparePixels(portDetails(config)[0],100),null);
 const findings=pixelChecks(config);
 assert(findings.some(x=>x.level==='Review'));
 assert(findings.some(x=>x.level==='Unknown'&&x.message.includes('unknown count is not zero')));
 assert(!findings.some(x=>x.message.includes('0 configured active pixel ports')));
}
const partial=pixel({portNumber:0,virtualStrings:[{...vs,groupCount:0},{...vs,groupCount:-1}]});
assert(pixelChecks(partial).some(x=>x.message.includes('Partial totals: 1 configured active pixel ports, 100')));
assert.equal(comparePixels(portDetails(partial)[0],100),null);
const empty=pixel({portNumber:0,virtualStrings:[{...vs,pixelCount:0,groupCount:0}]});
assert(pixelChecks(empty).some(x=>x.message.includes('0 configured active pixel ports')));
assert.equal(comparePixels(portDetails(empty)[0],0),0);
const {compareControllerAddresses}=require('./discovery');
const comparisonOut=out({...u(1,512),type:5,address:'192.0.2.20'},{...u(513,512),type:1,address:'192.0.2.30'},{...u(1025,512),type:5,address:'192.0.2.40',active:0});
const compared=compareControllerAddresses(['192.0.2.20','192.0.2.20','192.0.2.50','hostname'],comparisonOut);
assert.deepStrictEqual(compared.matched,['192.0.2.20']);
assert.deepStrictEqual(compared.xlightsOnly,['192.0.2.50']);
assert.deepStrictEqual(compared.fppOnly,['192.0.2.30']);
assert(compareControllerAddresses([],null)===null);
assert(compareControllerAddresses(['invalid'],comparisonOut).xlightsOnly.length===0);
const {controllerGuidance}=require('./discovery');
assert(controllerGuidance('Kulp','xLights Only').level==='Info');
assert(controllerGuidance('Kulp','Active').level==='Review');
assert(controllerGuidance('Kulp','Inactive').level==='Info');
assert(controllerGuidance(' KULP ','XLIGHTS ONLY').level==='Info');
assert(controllerGuidance('Falcon','Active').message.includes('playback mode'));
assert(controllerGuidance('HinksPix','Active').message.includes('model-specific'));
assert(controllerGuidance('WLED','Active').message.includes('protocol'));
assert(controllerGuidance(null,'Active').level==='Unknown');
const {capeKeys,capeCapabilities}=require('./discovery');
assert.deepStrictEqual(capeKeys(['K16A-B','../secret','a/b','K16A-B','a%2fb']),['K16A-B']);
assert.deepStrictEqual(capeKeys(null),[]);
assert.equal(capeCapabilities(null),null);
assert.equal(capeCapabilities({name:'Demo',outputs:[null]}),null);
assert.equal(capeCapabilities({name:'Demo',outputs:[{}],supportsSmartReceivers:true}).smartReceivers,true);
assert.equal(capeCapabilities({name:'Demo',outputs:[]}).smartReceivers,null);
const {configuredCape,compareCape}=require('./discovery');
const cf={channelOutputs:[{type:'BBB48String',enabled:1,subType:'Demo',pinoutVersion:'2.x',outputs:[{portNumber:2,virtualStrings:[vs]}]}]};
const cm=configuredCape(['Demo','Demo-v2'],cf);
assert.equal(cm.key,'Demo-v2');
assert.equal(configuredCape(['Demo'],cf),null);
assert.equal(configuredCape(['Demo-v2'],{channelOutputs:[...cf.channelOutputs,...cf.channelOutputs]}),null);
const cd={name:'Demo',pinoutVersion:'2.x',outputs:[{}],capes:['demo-id'],driver:'BBB48String'};
assert.equal(compareCape(cm,cd,{capeInfo:{id:'demo-id'}}).hardwareMatch,true);
assert.equal(compareCape(cm,cd,{}).hardwareMatch,false);
assert(compareCape(cm,cd,{}).findings.some(x=>x.includes('exceed')));
assert.equal(compareCape(cm,{...cd,pinoutVersion:'1.x'},{}).matched,false);
const {resolveCapability,matchCapability}=require('./discovery');
const base={a:{fields:{ports:'16',channels:'300'},base:'b'},b:{fields:{channels:'600',remote:'4'}}};
const resolved=resolveCapability({fields:{ports:'8'},base:'a'},base);
assert.equal(resolved.fields.ports,'8');
assert.equal(resolved.fields.channels,'300');
assert.equal(resolved.fields.remote,'4');
assert.equal(resolved.complete,true);
assert.equal(resolveCapability({fields:{},base:'missing'},base).complete,false);
assert.equal(resolveCapability({fields:{},base:'a'},{a:{fields:{},base:'a'}}).complete,false);
const cv={vendor:'Demo',model:'Board',variant:'v1'};
assert.equal(matchCapability([cv],cv),cv);
assert.equal(matchCapability([cv,cv],cv),null);
assert.equal(matchCapability([cv],{...cv,variant:''}),null);
const {capabilityReview}=require('./discovery');
const cr={fields:{MaxPixelPort:'1',MaxPixelPortChannels:'200'}};
const rr={port:2,complete:true,strings:[{start:1,end:300}]};
assert.equal(capabilityReview(cr,[rr],false).checked,0);
assert.equal(capabilityReview(cr,[rr],true).checked,1);
assert(capabilityReview(cr,[rr],true).findings.some(x=>x.includes('maximum port')));
assert(capabilityReview(cr,[rr],true).findings.some(x=>x.includes('300 summed')));
assert.equal(capabilityReview(cr,[rr,rr],true).checked,0);
assert(capabilityReview({fields:{MaxPixelPort:'0'}},[rr],true).findings.some(x=>x.includes('Unknown')));
assert.equal(capabilityReview(cr,[{...rr,complete:false}],true).checked,0);
const {FPP_READS,allowedRead}=require('./discovery');
assert.equal(FPP_READS.length,12);
assert.equal(new Set(FPP_READS.map(x=>x[1])).size,12);
for(const [,path] of FPP_READS)assert.equal(allowedRead(path),true);
assert.equal(allowedRead('/api/cape/strings'),true);
assert.equal(allowedRead('/api/cape/strings/Demo-v2'),true);
assert.equal(allowedRead('/api/cape/strings/Demo%20Cape'),true);
for(const path of ['/api/network/wifi/scan/wlan0','/api/system/status?ip=192.0.2.1','/api/system/restart','https://example.com/api/system/status','//example.com/api/system/status','/api/cape/strings/..','/api/cape/strings/%2e%2e','/api/cape/strings/a%2Fb','/api/cape/strings/a?x=1','/api/cape/strings/a#b','/api/cape/strings/%','/api/cape/strings/%44emo',null])assert.equal(allowedRead(path),false,String(path));
const {normalizeResponse}=require('./discovery');
for(const r of [null,{}, {data:null},{data:'OK'},{data:{error:'failure'}},{data:{Error:'failure'}},{data:{status:'Error: unavailable'}},{data:{Status:'ERROR'}}])assert.equal(normalizeResponse(r).data,null);
assert.deepStrictEqual(normalizeResponse({error:'HTTP 404'}),{data:null,result:'Unavailable: HTTP 404'});
assert.deepStrictEqual(normalizeResponse({error:'Cancelled'}),{data:null,result:'Unavailable: Cancelled'});
assert.deepStrictEqual(normalizeResponse({data:[]}).data,[]);
assert.equal(normalizeResponse({data:{status:'Not Configured'}}).data.status,'Not Configured');
assert.equal(normalizeResponse({data:{fppd:'Not Running'}}).data.fppd,'Not Running');
assert(normalizeResponse({data:{}}).result.includes('not yet validated'));
assert(!targetChecks({value:'192.0.2.99'},{value:'0'},snapshot.remotes).some(x=>x.level==='Review'));
assert(diagnose({...snapshot,sequences:[]},null,null,'Receive live lighting data').some(x=>x.level==='Info'&&x.message.includes('No local FSEQ')));
assert(diagnose({...snapshot,sequences:[]},'remote').some(x=>x.level==='Review'&&x.message.includes('No local FSEQ')));
assert(pixelChecks(null)[0].message.includes('panel'));
console.log('Native read and response fixtures passed');

const targetPath='/api/settings/MultiSyncRemotes',enablePath='/api/settings/MultiSyncEnabled';
for(const [,path] of FPP_READS)if(path!==targetPath)assert.equal(normalizeResponse({data:{}},path).data,null,path);
const playerOnlyMetadata={name:'MultiSyncEnabled',type:'checkbox',fppModes:['player']};
const missingOutgoing={data:{missingSettingValue:true},result:'No saved setting value reported'};
for(const data of [[],{}])assert.deepEqual(normalizeResponse({data},targetPath),missingOutgoing);
assert.deepEqual(normalizeResponse({data:playerOnlyMetadata},enablePath),missingOutgoing);
for(const data of [{...playerOnlyMetadata,value:null},{...playerOnlyMetadata,name:'Other'},{...playerOnlyMetadata,fppModes:['remote']},[]])assert.equal(normalizeResponse({data},enablePath).data,null);
assert.equal(normalizeResponse({data:{value:''}},targetPath).data.value,'');
assert.equal(normalizeResponse({error:'HTTP 404'},targetPath).data,null);
const noOutgoing=missingOutgoing.data;
assert(targetChecks(noOutgoing,noOutgoing,null,'remote').every(x=>x.level==='Info'&&x.message.includes('No saved outgoing')));
for(const mode of ['player',''])assert(targetChecks(noOutgoing,noOutgoing,null,mode).every(x=>x.level==='Unknown'));
assert(targetChecks(null,null,null,'remote').every(x=>x.level==='Unknown'));
assert(diagnose({...snapshot,targets:noOutgoing,syncEnabled:noOutgoing},'remote').filter(x=>x.message.includes('No saved outgoing')).every(x=>x.level==='Unknown'));
assert.equal(outputChecks(null)[0].level,'Unknown');
assert(outputChecks(null)[0].message.includes('may be intentional'));
assert.deepStrictEqual(normalizeResponse({data:[]},'/api/sequence').data,[]);
assert.equal(normalizeResponse({data:{status:'Not Configured'}},'/api/network/dns').data.status,'Not Configured');
assert.equal(normalizeResponse({data:{value:'0'}},'/api/settings/MultiSyncEnabled').data.value,'0');

// Unknown enable state must not imply enabled MultiSync.
for(const state of [null,{}, {value:'unsupported'}]){
 const findings=targetChecks({value:'192.0.2.99'},state,snapshot.remotes);
 assert(findings.some(x=>x.level==='Unknown'&&x.message.includes('enable state')));
 assert(!findings.some(x=>x.level==='Review'));
}

// Missing primary bank and duplicate output indices cannot support count comparisons.
assert.equal(comparePixels(portDetails(pixel({portNumber:0}))[0],0),null);
const duplicatePortFile=pixel({portNumber:0,virtualStrings:[vs]});
duplicatePortFile.channelOutputs[0].outputs.push({portNumber:0,virtualStrings:[vs]});
assert.equal(portDetails(duplicatePortFile).length,2);
assert(portDetails(duplicatePortFile).every(row=>!row.complete&&comparePixels(row,100)===null));
assert.equal(normalizeResponse({data:[iface('eth0','169.254.1.1')]},'/api/network/interface').data.length,1);
assert.equal(normalizeResponse({data:[iface('eth0','invalid')]},'/api/network/interface').data,null);

// Unexpected error details must never enter diagnostic reports.
for(const error of ['Failed at 192.0.2.10','HTTP 404 private-host','Cancelled secret'])assert.deepStrictEqual(normalizeResponse({error}),{data:null,result:'Unavailable: Unclassified read error'});
assert.equal(normalizeResponse({error:'Timeout, network or JSON error'}).result,'Unavailable: Timeout, network or JSON error');

// Setup intent is kept separate from current, limited API evidence.
const {setupComparison}=require('./discovery');
const selection=(s,intent={role:'Main show player',topology:'Direct pixel outputs only',audio:'On this device'})=>Object.fromEntries(setupComparison(s,intent).map(row=>[row.label,row]));
const observed={...snapshot,hardware:{Platform:'BeagleBone Black'},bbbPixels:pixel({portNumber:0,virtualStrings:[vs]}),outputs:{channelOutputs:[{enabled:1,universes:[{active:1,startChannel:1,channelCount:512}]}]},syncEnabled:{value:'1'},targets:{value:'192.0.2.20'}};
let setupRows=selection(observed);
assert.equal(setupRows['Playback role'].state,'Consistent');
assert.equal(setupRows['Current network interfaces'].state,'Observed');
assert.match(setupRows['Current network interfaces'].observed,/1 Ethernet, 0 Wi-Fi/);
assert.equal(setupRows['Hardware platform'].observed,'BeagleBone');
assert.equal(setupRows['Saved network lighting outputs'].state,'Review');
assert.match(setupRows['Saved direct pixel configuration'].observed,/At least 1 supported configured pixel port/);
assert.equal(setupRows['Audio responsibility'].state,'Unknown');
assert(!JSON.stringify(setupRows).includes('192.0.2.'));
setupRows=selection({}, {role:'Main show player coordinating FPP Remotes',topology:'Separate show network',audio:'On another player'});
assert(Object.values(setupRows).every(row=>row.state==='Unknown'));
setupRows=selection({...observed,status:{fppd:'running',mode_name:'remote'},sequences:[]});
assert.equal(setupRows['Playback role'].state,'Review');
assert.equal(setupRows['Local sequence files'].state,'Review');
setupRows=selection({...observed,status:{fppd:'running',mode_name:'bridge'},sequences:[{}]});
assert.equal(setupRows['Playback role'].state,'Unknown');
assert.equal(setupRows['Local sequence files'].state,'Unknown');
const unknownOutputs={channelOutputs:[{enabled:'unknown',universes:[{active:1,startChannel:1,channelCount:512}]}]};
assert.equal(selection({...observed,outputs:unknownOutputs})['Saved network lighting outputs'].state,'Unknown');
assert(outputChecks(unknownOutputs).some(x=>x.level==='Unknown'&&x.message.includes('unsupported enable')));
assert(!outputChecks(unknownOutputs).some(x=>x.message.includes('1 inactive')));
const homeIntent={role:'Main show player',topology:'Home network',audio:'No music'};
assert.equal(selection({...observed,outputs:{channelOutputs:[]}},homeIntent)['Saved network lighting outputs'].state,'Review');
assert.equal(selection({...observed,outputs:unknownOutputs},homeIntent)['Saved network lighting outputs'].state,'Unknown');
assert.equal(selection({...observed,network:[iface('wlan0','169.254.1.2')]})['Current network interfaces'].state,'Review');
assert.equal(selection({...observed,network:[{ifname:'eth0'}]})['Current network interfaces'].state,'Unknown');
const blankNetwork=selection({...observed,network:tetherOmitted})['Current network interfaces'];
assert.equal(blankNetwork.state,'Unknown');
assert(blankNetwork.reason.includes('USB tether'));
assert.equal(selection({...observed,network:tetherOmitted},homeIntent)['Current network interfaces'].state,'Review');
assert(diagnose({...observed,network:tetherOmitted,sequences:[]},null,null,'Not sure').some(x=>x.level==='Info'&&x.message.includes('initial setup')));
assert(diagnose({...observed,network:tetherOmitted,sequences:[]},'player',null,'Main show player').some(x=>x.level==='Review'&&x.message.includes('No local FSEQ')));
const syncIntent={role:'Main show player coordinating FPP Remotes',topology:'No lighting outputs on this device',audio:'On this device'};
assert.equal(selection({...observed,syncEnabled:{value:'0'}},syncIntent).MultiSync.state,'Review');
assert.equal(selection({...observed,targets:{value:''}},syncIntent).MultiSync.state,'Review');
assert.equal(selection({...observed,syncEnabled:{value:'bogus'}},syncIntent).MultiSync.state,'Unknown');
assert.equal(selection(observed,syncIntent).MultiSync.state,'Observed');
const remoteIntent={role:'Remote playing local sequences',topology:'Direct pixel outputs only',audio:'No music'};
const missingRemote={...observed,status:{fppd:'running',mode_name:'remote'},targets:noOutgoing,syncEnabled:noOutgoing,outputs:null};
const remoteRows=selection(missingRemote,remoteIntent);
assert.equal(remoteRows.MultiSync.state,'Unknown');
assert(remoteRows.MultiSync.observed.includes('No saved outgoing'));
assert(remoteRows.MultiSync.reason.includes('do not establish incoming'));
assert.equal(remoteRows['Saved network lighting outputs'].state,'Unknown');
assert(remoteRows['Saved network lighting outputs'].reason.includes('may be intentional'));
assert.equal(selection({...observed,targets:noOutgoing,syncEnabled:noOutgoing},syncIntent).MultiSync.state,'Unknown');
assert.equal(selection(observed,syncIntent)['Saved direct pixel configuration'].state,'Review');
const receiveIntent={role:'Receive live lighting data',topology:'Home network',audio:'No music'};
assert.equal(selection({...observed,sequences:[]},receiveIntent)['Local sequence files'].state,'Observed');
assert.equal(selection(observed,receiveIntent)['Playback role'].state,'Unknown');
assert.equal(selection({...observed,hardware:{Platform:'Unknown'}})['Saved direct pixel configuration'].state,'Unknown');
// Declared no-output/no-audio design is not evidence that records are absent.
const noOutputIntent={role:'Main show player',topology:'No lighting outputs on this device',audio:'No music'};
const emptyDesign={...observed,network:tetherOmitted,sequences:[],outputs:null,bbbPixels:null,targets:noOutgoing,syncEnabled:noOutgoing};
const noOutputRows=selection(emptyDesign,noOutputIntent);
for(const [label,verify] of [
 ['Current network interfaces','No network lighting controller access test is required'],
 ['Saved network lighting outputs','No network lighting output test is required'],
 ['Saved direct pixel configuration','No physical pixel port test is required'],
 ['MultiSync','No synchronized playback test is required'],
 ['Audio responsibility','No audible sound test is required']
]){
 assert.equal(noOutputRows[label].state,'Unknown');
 assert(noOutputRows[label].verify.includes(verify));
}
assert.equal(noOutputRows['Local sequence files'].state,'Review');
assert(noOutputRows['Saved network lighting outputs'].reason.includes('remains unverified'));
assert(noOutputRows['Saved direct pixel configuration'].reason.includes('remains unverified'));
assert(noOutputRows['Audio responsibility'].reason.includes('still unverified'));
const contradiction=selection(observed,noOutputIntent);
assert.equal(contradiction['Saved network lighting outputs'].state,'Review');
assert.equal(contradiction['Saved direct pixel configuration'].state,'Review');
assert(contradiction.MultiSync.reason.includes('Existing saved synchronization evidence'));
assert(contradiction.MultiSync.verify.includes('only if'));
const intendedSync=selection(emptyDesign,{...noOutputIntent,role:'Main show player coordinating FPP Remotes'});
assert(intendedSync.MultiSync.verify.includes('Confirm matching files and synchronized playback'));
assert(intendedSync['Current network interfaces'].verify.includes('Player and Remotes'));
assert(selection(emptyDesign,{...noOutputIntent,role:'Remote playing local sequences'}).MultiSync.verify.includes('synchronized playback'));
assert(selection(emptyDesign,{...noOutputIntent,audio:'On another player'})['Audio responsibility'].verify.includes('designated player'));
assert(selection(emptyDesign,{...noOutputIntent,audio:'On this device'})['Audio responsibility'].verify.includes('controlled playback test'));
console.log('Setup intention/evidence comparison fixtures passed');

// Every symptom has limited, maintainable intent-based evidence and explicit manual verification.
const {validDiagnosticKnowledge,symptomComparison,affectedPortComparison}=require('./discovery');
const knowledge=require('./knowledge/workflows.json');
const allSymptoms=Object.keys(knowledge.workflows);
assert(validDiagnosticKnowledge(knowledge,allSymptoms));
const {validWorkflowKnowledge,workflowText,resolveWorkflow}=require('./discovery');
assert(validWorkflowKnowledge(knowledge,allSymptoms));
assert.equal(Object.values(knowledge.workflows).flatMap(p=>p.default).length,22);
let contextCount=0;
for(const [symptom,profile] of Object.entries(knowledge.diagnostics)){
 for(const option of profile.options){
  const steps=resolveWorkflow(knowledge,symptom,option);contextCount++;
  assert(steps.length>0);
  assert.equal(new Set(steps.map(workflowText)).size,steps.length);
  for(const step of steps){
   assert(step.what.trim()&&step.where.trim()&&step.why.trim());
   assert.equal(workflowText(step),step.what+' Where to check: '+step.where+' Why it matters: '+step.why);
  }
  if(option.guidance==='default')assert.deepEqual(steps,knowledge.workflows[symptom].default);
 }
}
assert.equal(contextCount,27);
const plan=(symptom,key)=>resolveWorkflow(knowledge,symptom,knowledge.diagnostics[symptom].options.find(o=>o.guidance===key));
const partialCheck=plan('Only part of a prop lights','pixel')[0];
assert.match(partialCheck.where,/Input\/Output Setup → Channel Outputs/);
assert.match(plan('Only part of a prop lights','network')[0].where,/actual external controller/);
assert.match(plan('My remotes do not play','player')[1].where,/MultiSync/);
const streamed=plan('My remotes do not play','stream');
assert.match(streamed[0].what,/sending device/);
assert.match(streamed[0].why,/live stream/);
assert.match(streamed[1].where,/Channel Inputs/);
assert.match(streamed[2].what,/incoming lighting data produces the expected output/);
assert(!streamed.map(workflowText).join(' ').match(/MultiSync|matching FSEQ|Player\/Remote|local sequence files/i));
assert.match(plan('Music is missing','other')[0].what,/Do not change audio settings on this silent FPP/);
assert.match(plan('Cannot upload from xLights','configuration')[1].what,/configuration upload/);
assert.match(plan('Cannot upload from xLights','files')[1].what,/sequence\/media transfer/);
assert.equal(resolveWorkflow(knowledge,'My remotes do not play',{guidance:'missing'}).length,0);
for(const change of [
 k=>k.schemaVersion=4,
 k=>delete k.workflows['Music is missing'].profiles.other,
 k=>k.workflows['Music is missing'].default[0].what=' ',
 k=>k.workflows['Music is missing'].profiles.local[0].why=123,
 k=>k.workflows['Music is missing'].profiles.local[0]=999,
 k=>k.workflows['Music is missing'].profiles.local[0]=-1,
 k=>k.workflows['Music is missing'].profiles.local[0]=k.workflows['Music is missing'].profiles.local[1],
 k=>k.diagnostics['Music is missing'].options[0].guidance='default',
 k=>k.diagnostics['Music is missing'].options[0].guidance='missing'
]){const bad=structuredClone(knowledge);change(bad);assert(!validWorkflowKnowledge(bad,allSymptoms));}
console.log('All 27 selected-context plans, shared references and fail-closed validation passed');
for(const [symptom,profile] of Object.entries(knowledge.diagnostics)){
 for(const option of profile.options){
  const evidence=symptomComparison({},option);
  assert(evidence.length>1, symptom+': '+option.label);
  assert(evidence.every(r=>r.state==='Unknown'));
  assert(evidence.every(r=>r.next&&r.verify&&r.source&&r.reason));
  assert.equal(evidence.at(-1).label,'Symptom verification');
  const available=symptomComparison(observed,option);
  assert(!JSON.stringify(available).includes('192.0.2.'));
  assert.equal(available.at(-1).state,'Unknown');
 }
}
const choose=(symptom,index=0)=>knowledge.diagnostics[symptom].options[index];
const focus=(s,option)=>Object.fromEntries(symptomComparison(s,option).map(r=>[r.label,r]));
assert.equal(focus({...observed,outputs:{channelOutputs:[]}},choose('Some controllers do not respond'))['Saved network lighting outputs'].state,'Review');
assert(!focus(observed,choose('Some controllers do not respond')).MultiSync);
assert.equal(focus({...observed,syncEnabled:{value:'0'}},choose('Some controllers do not respond',1)).MultiSync.state,'Review');
assert(!focus(observed,choose('Some controllers do not respond',1))['Saved network lighting outputs']);
assert.equal(focus(observed,choose('My remotes do not play',1))['Playback role'].state,'Review');
assert.equal(focus(observed,choose('My remotes do not play',1)).MultiSync.state,'Unknown');
assert.equal(focus({...observed,sequences:[]},choose('My lights do not work'))['Local sequence files'].state,'Review');
assert(!focus({...observed,sequences:[]},choose('My lights do not work',2))['Local sequence files']);
assert.equal(focus({...observed,sequences:[]},choose('Cannot upload from xLights'))['Local sequence files'].state,'Observed');
assert.equal(focus({...observed,status:{fppd:'Not Running'}},choose('Show stops or freezes'))['FPP playback service'].state,'Review');
assert.equal(focus(observed,choose('Music is missing',1))['Audio responsibility'].state,'Unknown');
assert(!focus(observed,choose('Music is missing',1))['FPP playback service']);
const documentedPort=portDetails(observed.bbbPixels)[0];
assert.equal(affectedPortComparison(documentedPort,144,false),null);
assert.equal(affectedPortComparison(documentedPort,-1,true),null);
assert.deepEqual(affectedPortComparison(documentedPort,144,true),{port:1,expected:144,configured:100,difference:44,state:'Review'});
assert.equal(affectedPortComparison(documentedPort,100,true).state,'Consistent');
assert.equal(affectedPortComparison({...documentedPort,complete:false},144,true),null);
const badKnowledge=structuredClone(knowledge);badKnowledge.diagnostics['Music is missing'].options[0].checks=['unrecognized'];
assert(!validDiagnosticKnowledge(badKnowledge,allSymptoms));
assert.deepEqual(symptomComparison(observed,badKnowledge.diagnostics['Music is missing'].options[0]),[]);
console.log('All seven symptom context, evidence, and physical port comparison fixtures passed');

// Field-report reconstructions are independently repeatable and do not contact FPP.
require('./qa/field-replay.cjs');

// Classification contracts keep unknown and desktop-only cases manual.
const {validTriageKnowledge,handoffRecord,handoffOptions}=require('./discovery');
assert(validTriageKnowledge(knowledge,allSymptoms));
const stageIds=knowledge.triage.stages.map(s=>s.id);
assert.equal(new Set(stageIds).size,6);
for(const stage of knowledge.triage.stages)for(const symptom of stage.symptoms)assert(allSymptoms.includes(symptom));
for(const id of ['xlights','unsure'])assert.deepEqual(knowledge.triage.stages.find(s=>s.id===id).symptoms,[]);
const badTriage=structuredClone(knowledge);
badTriage.triage.stages.find(s=>s.id==='xlights').symptoms=['Show stops or freezes'];
assert(!validTriageKnowledge(badTriage,allSymptoms));
const unknownHandoff=handoffRecord();
assert.equal(unknownHandoff.causeStatus,'Not established');assert.equal(unknownHandoff.action,'No change reported');
assert.equal(handoffRecord({causeStatus:handoffOptions.causeStatus[2]}).causeStatus,'Confirmation details not established');
assert.equal(handoffRecord({causeStatus:handoffOptions.causeStatus[2],cause:handoffOptions.cause[1]}).causeStatus,'Confirmation details not established');
assert.deepEqual(handoffRecord({causeStatus:handoffOptions.causeStatus[2],cause:handoffOptions.cause[1],basis:handoffOptions.basis[1],action:handoffOptions.action[1],reason:handoffOptions.reason[1]}),{source:'User or caller report only; not confirmed by Assistant',causeStatus:handoffOptions.causeStatus[2],cause:handoffOptions.cause[1],basis:handoffOptions.basis[1],action:handoffOptions.action[1],reason:handoffOptions.reason[1]});
assert.deepEqual(handoffRecord({cause:'192.0.2.10',basis:'private-file',action:'secret',reason:'secret'}),unknownHandoff);
console.log('Observed-stage classification, safe scope and handoff normalization fixtures passed');
const xl=require('./discovery.js').xlightsInventory;
assert.equal(xl(null),null);
assert.equal(xl({res:503,controllers:[]}),null);
assert.equal(xl({res:200,controllers:[null]}),null);
assert.equal(xl({res:200,controllers:[{name:'A'}]}),null);
assert.deepEqual(xl({res:200,controllers:[]}),[]);
const xlRows=xl({res:200,controllers:[
 {name:'Test controller',type:'Ethernet',ip:'192.0.2.5',protocol:'DDP',startchannel:1,channels:150,active:true},
 {name:'Serial',type:'Serial',ip:'192.0.2.6',channels:-5,active:'true'},
 {name:'Unknown Ethernet',type:'Ethernet',ip:'malformed'}
]});
assert.equal(xlRows[0].address,'192.0.2.5');
assert.equal(xlRows[0].channels,150);
assert.equal(xlRows[1].address,null);
assert.equal(xlRows[1].channels,null);
assert.equal(xlRows[1].active,null);
assert.equal(xlRows[2].address,null);
console.log('xLights inventory contract fixtures passed');
