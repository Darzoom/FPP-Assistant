'use strict';
// Anonymized field-case reconstructions, not captured FPP responses.
// Only reported facts are encoded. Protocol envelopes, indexes, and sample names
// are synthetic. All unprovided endpoints return unavailable in the replay.
const path={
 status:'/api/system/status',network:'/api/network/interface',remotes:'/api/fppd/multiSyncSystems',
 sequences:'/api/sequence',gateway:'/api/network/gateway',dns:'/api/network/dns',
 outputs:'/api/channel/output/universeOutputs',targets:'/api/settings/MultiSyncRemotes',
 syncEnabled:'/api/settings/MultiSyncEnabled',bbbPixels:'/api/channel/output/co-bbbStrings',
 piPixels:'/api/channel/output/co-pixelStrings',hardware:'/api/system/info?simple=1'
};
const pixel=(count,start)=>({pixelCount:count,startChannel:start,groupCount:1,colorOrder:'RGB'});
const port7={channelOutputs:[{type:'BBB48String',enabled:1,outputs:[
 {portNumber:6,virtualStrings:[pixel(100,0),pixel(112,300)]}
]}]};
const cases={
 partialProp:{
  id:'FIELD-01',symptom:'Only part of a prop lights',context:'A pixel port on this FPP device',
  knownOutcome:'Two models had been installed in swapped positions; correct placement restored the show.',
  notes:'Physical count 256; saved port count 212; correct installation restores 212. No captured API response or channel addresses. Do not infer the cause of red pixels.',
  api:{[path.hardware]:{Platform:'BeagleBone Black'},[path.bbbPixels]:port7}
 },
 stoppedDaemon:{
  id:'FIELD-02',symptom:'Show stops or freezes',context:'Not sure',
  knownOutcome:'An incomplete or failed upgrade was reported as the cause of the stopped daemon; actual recovery procedure not recorded.',
  notes:'Stopped daemon message reconstructed. Upgrade logs were not provided.',
  api:{[path.status]:{fppd:'Not Running'}}
 },
 remotePlayer:{
  id:'FIELD-03',symptom:'My remotes do not play',context:'Main FPP Player intended to synchronize Remotes',
  knownOutcome:null,
  notes:'Pi Player with BeagleBone/Kulp Remotes and locally stored sequences. No actual Player mode/status, saved targets, sync enable state, inventory, or Player files provided; intended device role is not actual configuration.',
  api:{}
 },
 remoteReceiver:{
  id:'FIELD-03',symptom:'My remotes do not play',context:'An affected FPP Remote intended to play local sequences',
  knownOutcome:null,
  notes:'Alternate scope within same unresolved case. Local sequences were reported present; one synthetic name represents presence only, not matching content, count, actual mode or current sync.',
  api:{[path.sequences]:['sample-sequence']}
 },
 audioTransition:{
  id:'FIELD-04',symptom:'Music is missing',context:'This FPP should play the music',
  knownOutcome:null,
  notes:'FPP 10.4 show music played for first sequence, then stopped; sequences also reportedly froze. The device responsible for music must be confirmed (local responsibility is a test assumption). Audio file, playlist, sound hardware, logs and current service status not captured.',
  api:{}
 },
 freezeTransition:{
  id:'FIELD-04',symptom:'Show stops or freezes',context:'Play local sequences and media',
  knownOutcome:null,
  notes:'Alternate symptom from same unresolved audio/freeze report. Local playback is a test assumption; a running daemon is a counterfactual fresh read, not a historical observation.',
  api:{[path.status]:{fppd:'running'}}
 }
};
module.exports={path,cases};
