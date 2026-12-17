'use strict';
const iface=(ifname,local,prefixlen=24,level)=>({ifname,operstate:'UP',addr_info:[{family:'inet',local,prefixlen}],...(level===undefined?{}:{wifi:{level}})});
const healthy={
 '/api/cape/strings':['DemoCape'],
 '/api/cape/strings/DemoCape':{name:'DemoCape',pinoutVersion:'1.x',outputs:[{pin:'demo'}],numSerial:0,supportsSmartReceivers:true},
 '/api/system/status':{fppd:'running',status:0,status_name:'idle',mode_name:'player'},
 '/api/network/interface':[iface('eth0','192.0.2.10'),iface('wlan0','198.51.100.10')],
 '/api/fppd/multiSyncSystems':{systems:[{hostname:'Simulated-Kulp',address:'192.0.2.20',typeId:1}]},
 '/api/sequence':['demo'],
 '/api/network/gateway':{GATEWAY:'192.0.2.1'},
 '/api/network/dns':{status:'OK',DNS1:'192.0.2.53'},
 '/api/channel/output/universeOutputs':{status:'OK',channelOutputs:[{enabled:1,universes:[{active:1,startChannel:1,channelCount:512,universeCount:1}]}]},
 '/api/settings/MultiSyncRemotes':{value:'192.0.2.20'},
 '/api/settings/MultiSyncEnabled':{value:'1'},
 '/api/system/info':{Platform:'BeagleBone Black',Variant:'Simulated',capeInfo:{name:'Simulated cape'}},
 '/api/channel/output/co-bbbStrings':{http:404},
 '/api/channel/output/co-pixelStrings':{http:404}
};
const scenarios={
 usbOnlyBlank:{'/api/system/status':{fppd:'running',mode_name:'player',status_name:'idle'},'/api/network/interface':[{ifname:'eth0',operstate:'DOWN',addr_info:[]}],'/api/fppd/multiSyncSystems':{systems:[]},'/api/sequence':[],'/api/network/gateway':{GATEWAY:''},'/api/network/dns':{status:'Not Configured'},'/api/channel/output/universeOutputs':{http:404},'/api/settings/MultiSyncRemotes':[],'/api/settings/MultiSyncEnabled':{value:'0'}},

 remoteMissingOutgoing:{'/api/system/status':{fppd:'running',mode_name:'remote',status_name:'idle'},'/api/fppd/multiSyncSystems':{systems:[{typeId:65,fppModeString:'player',address:'192.0.2.20'}]},'/api/channel/output/universeOutputs':{http:404},'/api/settings/MultiSyncRemotes':[],'/api/settings/MultiSyncEnabled':{name:'MultiSyncEnabled',type:'checkbox',fppModes:['player']}},

 setupUnavailable:{'/api/system/status':{http:503},'/api/network/interface':[{ifname:'eth0'}],'/api/channel/output/universeOutputs':{channelOutputs:[{enabled:'unsupported',universes:[{active:1}]}]},'/api/settings/MultiSyncEnabled':{value:'unsupported'}},
 setupSyncDisabled:{'/api/settings/MultiSyncEnabled':{value:'0'}},

 healthy:{},
 piPlatform:{'/api/system/info':{Platform:'Raspberry Pi'},'/api/channel/output/co-pixelStrings':{channelOutputs:[{type:'RPIWS281X',enabled:1,outputs:[{portNumber:0,virtualStrings:[{pixelCount:100,startChannel:0,groupCount:1,colorOrder:'RGB'}]}]}]}},
 unknownPlatform:{'/api/system/info':{Platform:'Unknown'}},
 unavailablePlatform:{'/api/system/info':{http:503}},
 pixelConfig:{'/api/channel/output/co-bbbStrings':{channelOutputs:[{type:'BBB48String',enabled:1,outputs:[{portNumber:0,virtualStrings:[{pixelCount:100,startChannel:0,groupCount:1,colorOrder:'RGB'}]}]}]},'/api/channel/output/universeOutputs':{channelOutputs:[{enabled:1,universes:[{active:1,type:5,address:'203.0.113.20',startChannel:1,channelCount:300}]}]}},
 zeroGroupPixelConfig:{'/api/channel/output/co-bbbStrings':{channelOutputs:[{type:'BBB48String',enabled:1,outputs:[{portNumber:0,virtualStrings:[{pixelCount:80,startChannel:0,groupCount:0,colorOrder:'RGB'}],virtualStringsB:[{pixelCount:20,startChannel:240,groupCount:0,colorOrder:'RGB'}]}]}]}},
 invalidGroupPixelConfig:{'/api/channel/output/co-bbbStrings':{channelOutputs:[{type:'BBB48String',enabled:1,outputs:[{portNumber:0,virtualStrings:[{pixelCount:80,startChannel:0,groupCount:-1,colorOrder:'RGB'}]}]}]}},
 outputConflict:{'/api/channel/output/universeOutputs':{channelOutputs:[{enabled:1,universes:[{active:1,startChannel:1,channelCount:512,universeCount:2},{active:1,startChannel:513,channelCount:512}]}]},'/api/settings/MultiSyncRemotes':{value:'203.0.113.99'}},
 staticMismatch:{'/api/network/interface':[{...iface('eth0','192.0.2.10'),config:{PROTO:'static',ADDRESS:'192.0.2.11',NETMASK:'255.255.255.0'}}],'/api/fppd/multiSyncSystems':{systems:[{typeId:1,fppModeString:'master'},{typeId:2,fppModeString:'remote'}]}},
 modernSyncRole:{'/api/system/status':{fppd:'running',mode_name:'remote',status_name:'idle'},'/api/fppd/multiSyncSystems':{systems:[{typeId:65,fppMode:2,fppModeString:'player',address:'192.0.2.20'},{typeId:65,fppMode:8,fppModeString:'remote',address:'192.0.2.21'},{typeId:251,fppMode:1,fppModeString:'bridge',address:'192.0.2.22'}]}},
 badRouting:{'/api/network/gateway':{GATEWAY:'203.0.113.1'},'/api/network/dns':{status:'OK',DNS1:'invalid'}},
 daemonStopped:{'/api/system/status':{fppd:'Not Running',status_name:'stopped'}},
 overlap:{'/api/network/interface':[iface('eth0','192.0.2.10'),iface('wlan0','192.0.2.11')]},
 weakWifi:{'/api/network/interface':[iface('wlan0','192.0.2.10',24,-82)]},
 linkLocal:{'/api/network/interface':[iface('eth0','169.254.1.10')]},
 daemonUnavailable:{'/api/system/status':{http:503}},
 remoteUnavailable:{'/api/fppd/multiSyncSystems':{http:503}},
 emptySequences:{'/api/sequence':[]},
 malformed:{'/api/network/interface':[{ifname:'eth0'}],'/api/fppd/multiSyncSystems':{invalid:true}},
 invalidJson:{'/api/system/status':{invalidJson:true}},
 timeout:{'/api/network/interface':{delay:7000}},
};
module.exports={healthy,scenarios};
