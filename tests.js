const assert=require('node:assert/strict'), {analyze,devices}=require('./discovery');
const iface=(name,ip,prefix=24)=>({ifname:name,operstate:'UP',addr_info:[{family:'inet',local:ip,prefixlen:prefix}]});
assert.equal(analyze(null).findings[0].level,'Unknown');
assert(analyze([iface('eth0','10.0.0.1'),iface('wlan0','10.0.0.2')]).findings.some(x=>x.message.includes('overlap')));
assert(!analyze([iface('eth0','10.0.0.1'),iface('wlan0','192.168.1.2')]).findings.some(x=>x.level==='Review'));
assert(analyze([iface('eth0','169.254.1.1')]).findings.some(x=>x.message.includes('Link-local')));
assert(analyze([iface('eth0','10.0.0.1'),iface('wlan0','10.0.0.1')]).findings.some(x=>x.message.includes('Same IPv4')));
assert.equal(devices(null),null);assert.equal(devices([{hostname:'Kulp',ip:'10.0.0.2'}]).length,1);assert.equal(devices([{ip:'invalid'}]).length,0);
console.log('8 fixture assertions passed');
