'use strict';
const iface=(ifname,local,prefixlen=24,level)=>({ifname,operstate:'UP',addr_info:[{family:'inet',local,prefixlen}],...(level===undefined?{}:{wifi:{level}})});
const healthy={
 '/api/fppd/status':{status:'idle',mode:'player'},
 '/api/network/interface':[iface('eth0','192.0.2.10'),iface('wlan0','198.51.100.10')],
 '/api/remotes':[{hostname:'Simulated-Kulp',ip:'192.0.2.20',type:'K16'}],
 '/api/sequence':['demo.fseq']
};
const scenarios={
 healthy:{},
 overlap:{'/api/network/interface':[iface('eth0','192.0.2.10'),iface('wlan0','192.0.2.11')]},
 weakWifi:{'/api/network/interface':[iface('wlan0','192.0.2.10',24,-82)]},
 linkLocal:{'/api/network/interface':[iface('eth0','169.254.1.10')]},
 daemonUnavailable:{'/api/fppd/status':{http:503}},
 remoteUnavailable:{'/api/remotes':{http:503}},
 emptySequences:{'/api/sequence':[]},
 malformed:{'/api/network/interface':[{ifname:'eth0'}],'/api/remotes':{invalid:true}},
 invalidJson:{'/api/fppd/status':{invalidJson:true}},
 timeout:{'/api/network/interface':{delay:7000}},
};
module.exports={healthy,scenarios};
