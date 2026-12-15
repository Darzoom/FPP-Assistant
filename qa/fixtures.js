'use strict';
const iface=(ifname,local,prefixlen=24,level)=>({ifname,operstate:'UP',addr_info:[{family:'inet',local,prefixlen}],...(level===undefined?{}:{wifi:{level}})});
const healthy={
 '/api/system/status':{fppd:'running',status:0,status_name:'idle',mode_name:'player'},
 '/api/network/interface':[iface('eth0','192.0.2.10'),iface('wlan0','198.51.100.10')],
 '/api/fppd/multiSyncSystems':{systems:[{hostname:'Simulated-Kulp',address:'192.0.2.20',typeId:1}]},
 '/api/sequence':['demo'],
 '/api/network/gateway':{GATEWAY:'192.0.2.1'},
 '/api/network/dns':{status:'OK',DNS1:'192.0.2.53'}
};
const scenarios={
 healthy:{},
 staticMismatch:{'/api/network/interface':[{...iface('eth0','192.0.2.10'),config:{PROTO:'static',ADDRESS:'192.0.2.11',NETMASK:'255.255.255.0'}}],'/api/fppd/multiSyncSystems':{systems:[{typeId:1,fppModeString:'master'},{typeId:2,fppModeString:'remote'}]}},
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
