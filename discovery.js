(function(g){'use strict';
function ip(s){if(typeof s!=='string'||!/^\d{1,3}(\.\d{1,3}){3}$/.test(s))return null;const a=s.split('.').map(Number);return a.some(x=>x>255)?null:a.reduce((n,x)=>n*256+x,0)>>>0;}
function network(a,p){return (a & (p===0?0:(0xffffffff << (32-p))))>>>0;}
function analyze(data){if(!Array.isArray(data)||data.some(x=>!x||typeof x.ifname!=='string'||!Array.isArray(x.addr_info)||x.addr_info.some(a=>!a||typeof a!=='object'||(a.family==='inet'&&(ip(a.local)===null||!Number.isInteger(a.prefixlen)||a.prefixlen<0||a.prefixlen>32)))))return {interfaces:[],findings:[{level:'Unknown',message:'Network response unavailable or unsupported.'}]};const interfaces=data.filter(x=>x.ifname!=='lo').map(x=>({name:x.ifname,state:x.operstate||'Unknown',addresses:(Array.isArray(x.addr_info)?x.addr_info:[]).filter(a=>a&&a.family==='inet'&&ip(a.local)!==null&&Number.isInteger(a.prefixlen)&&a.prefixlen>=0&&a.prefixlen<=32).map(a=>({ip:a.local,prefix:a.prefixlen})),signal:Number.isFinite(x.wifi?.level)?x.wifi.level:null}));const findings=[];const add=(level,message)=>findings.push({level,message});const active=interfaces.filter(x=>x.state==='UP'||x.state==='UNKNOWN');if(!active.some(x=>x.addresses.length))add('Review','No active non-loopback IPv4 address detected; check cable, Wi-Fi or DHCP.');for(const x of interfaces){if(x.state==='DOWN')add('Info','An interface is down; this may be intentional.');if(x.signal!==null&&x.signal<=-75)add('Review','Weak Wi-Fi signal detected; check placement or use Ethernet.');if(x.addresses.some(a=>a.ip.startsWith('169.254.')))add('Review','Link-local IPv4 address detected; verify intended addressing or DHCP.');}for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)for(const a of active[i].addresses)for(const b of active[j].addresses){const p=Math.min(a.prefix,b.prefix);if(a.ip===b.ip)add('Review','Same IPv4 address on two local interfaces.');else if(network(ip(a.ip),p)===network(ip(b.ip),p))add('Review','Local interface subnets overlap; verify whether this is intentional.');}if(!findings.length)add('Info','No issues found by these limited local IPv4 checks. Routing and connectivity are not verified.');return {interfaces,findings};}
function devices(data){if(data&&Array.isArray(data.systems))data=data.systems;if(!Array.isArray(data))return null;return data.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(x=>({name:[x.hostname,x.hostName,x.HostName,x.name].find(v=>typeof v==='string')||'Unknown device',address:[x.ip,x.address,x.IP,x.ipAddress].find(v=>typeof v==='string')||'',type:[x.type,x.model,x.platform].find(v=>typeof v==='string')||'Unknown'})).filter(x=>ip(x.address)!==null);}
function diagnose(snapshot,expectedRole){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 const status=snapshot.status;
 if(!status||typeof status!=='object'||Array.isArray(status))add('Unknown','System status unavailable; daemon health cannot be established.');
 else {
  const daemon=typeof status.fppd==='string'?status.fppd.toLowerCase():'';
  if(daemon==='not running')add('Review','FPP reports its daemon is not running; inspect native status and logs when safe.');
  else if(daemon==='running')add('Info','FPP reports its daemon is running.');
  else add('Unknown','Daemon state is not recognized.');
  const mode=typeof status.mode_name==='string'?status.mode_name.toLowerCase():'';
  if(expectedRole&&['player','remote'].includes(mode)&&mode!==expectedRole)add('Review','Reported operating mode differs from your selected role.');
  else if(expectedRole&&mode===expectedRole)add('Info','Reported operating mode matches your selected role.');
  else if(expectedRole)add('Unknown','Operating mode cannot be compared.');
 }
 findings.push(...analyze(snapshot.network).findings);
 const remotes=devices(snapshot.remotes);
 if(remotes===null)add('Unknown','MultiSync inventory unavailable or unsupported.');
 else add('Info',remotes.length+' recognizable IPv4 MultiSync records; reachability is not verified.');
 const seq=snapshot.sequences;
 if(!Array.isArray(seq)||seq.some(x=>typeof x!=='string'))add('Unknown','Sequence inventory unavailable or unsupported.');
 else if(!seq.length)add('Review','No local FSEQ sequences reported; this may be intentional for live-data receivers.');
 else add('Info',seq.length+' local FSEQ sequences reported; file matching and playback are not verified.');
 return findings;
}
const api={analyze,devices,diagnose};if(typeof module!=='undefined')module.exports=api;else g.AssistantDiscovery=api;
})(globalThis);
