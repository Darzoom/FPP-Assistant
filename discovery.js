(function(g){'use strict';
function ip(s){if(typeof s!=='string'||!/^\d{1,3}(\.\d{1,3}){3}$/.test(s))return null;const a=s.split('.').map(Number);return a.some(x=>x>255)?null:a.reduce((n,x)=>n*256+x,0)>>>0;}
function network(a,p){return (a & (p===0?0:(0xffffffff << (32-p))))>>>0;}
function analyze(data){if(!Array.isArray(data)||data.some(x=>!x||typeof x.ifname!=='string'||!Array.isArray(x.addr_info)||x.addr_info.some(a=>!a||typeof a!=='object'||(a.family==='inet'&&(ip(a.local)===null||!Number.isInteger(a.prefixlen)||a.prefixlen<0||a.prefixlen>32)))))return {interfaces:[],findings:[{level:'Unknown',message:'Network response unavailable or unsupported.'}]};const interfaces=data.filter(x=>x.ifname!=='lo').map(x=>({name:x.ifname,state:x.operstate||'Unknown',addresses:(Array.isArray(x.addr_info)?x.addr_info:[]).filter(a=>a&&a.family==='inet'&&ip(a.local)!==null&&Number.isInteger(a.prefixlen)&&a.prefixlen>=0&&a.prefixlen<=32).map(a=>({ip:a.local,prefix:a.prefixlen})),signal:Number.isFinite(x.wifi?.level)?x.wifi.level:null}));const findings=[];const add=(level,message)=>findings.push({level,message});const active=interfaces.filter(x=>x.state==='UP'||x.state==='UNKNOWN');if(!active.some(x=>x.addresses.length))add('Review','No active non-loopback IPv4 address detected; check cable, Wi-Fi or DHCP.');for(const x of interfaces){if(x.state==='DOWN')add('Info','An interface is down; this may be intentional.');if(x.signal!==null&&x.signal<=-75)add('Review','Weak Wi-Fi signal detected; check placement or use Ethernet.');if(x.addresses.some(a=>a.ip.startsWith('169.254.')))add('Review','Link-local IPv4 address detected; verify intended addressing or DHCP.');}for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)for(const a of active[i].addresses)for(const b of active[j].addresses){const p=Math.min(a.prefix,b.prefix);if(a.ip===b.ip)add('Review','Same IPv4 address on two local interfaces.');else if(network(ip(a.ip),p)===network(ip(b.ip),p))add('Review','Local interface subnets overlap; verify whether this is intentional.');}if(!findings.length)add('Info','No issues found by these limited local IPv4 checks. Routing and connectivity are not verified.');return {interfaces,findings};}
function devices(data){if(data&&Array.isArray(data.systems))data=data.systems;if(!Array.isArray(data))return null;return data.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(x=>({name:[x.hostname,x.hostName,x.HostName,x.name].find(v=>typeof v==='string')||'Unknown device',address:[x.ip,x.address,x.IP,x.ipAddress].find(v=>typeof v==='string')||'',type:[x.type,x.model,x.platform].find(v=>typeof v==='string')||'Unknown'})).filter(x=>ip(x.address)!==null);}
function routing(gateway,dns,net){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 const g=gateway?.GATEWAY;
 if(typeof g!=='string')add('Unknown','Saved gateway configuration unavailable.');
 else if(!g)add('Info','No global gateway saved; DHCP or an isolated show network may be intentional.');
 else if(ip(g)===null||ip(g)===0||ip(g)===4294967295)add('Review','Saved gateway is not a usable IPv4 address.');
 else {
  const n=analyze(net);
  const active=n.interfaces.filter(x=>['UP','UNKNOWN'].includes(x.state)).flatMap(x=>x.addresses);
  if(!active.length)add('Unknown','Saved gateway cannot be compared with active IPv4 subnets.');
  else if(active.some(a=>network(ip(a.ip),a.prefix)===network(ip(g),a.prefix)))add('Info','Saved gateway matches an active local subnet; routing is not verified.');
  else add('Review','Saved gateway is outside reported active IPv4 subnets; review network configuration.');
 }
 if(dns?.status==='Not Configured')add('Info','No manual DNS configuration saved; DHCP may supply DNS.');
 else if(dns?.status!=='OK')add('Unknown','Saved DNS configuration unavailable.');
 else {
  const values=[dns.DNS1,dns.DNS2].filter(x=>x!==undefined&&x!=='');
  if(values.some(x=>ip(x)===null||ip(x)===0||ip(x)===4294967295))add('Review','A saved DNS server is not a usable IPv4 address.');
  else if(!values.length)add('Info','No manual DNS servers saved; DHCP may supply DNS.');
  else add('Info','Saved DNS addresses have valid IPv4 syntax; name resolution is not verified.');
 }
 return findings;
}
function configuration(net,gateway,dns,connection){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 if(analyze(net).findings.some(x=>x.level==='Unknown'))return [{level:'Unknown',message:'Saved interface configuration cannot be compared.'}];
 const active=net.filter(x=>x.ifname!=='lo'&&['UP','UNKNOWN'].includes(x.operstate));
 const modes=active.map(x=>x.config?.PROTO);
 for(const x of active){
  const c=x.config;
  if(c?.PROTO==='dhcp'){
   add('Info','An active interface is configured for DHCP.');
   if(!x.addr_info.some(a=>a.family==='inet'&&!a.local.startsWith('169.254.')))add('Review','A DHCP interface has no reported non-link-local IPv4 address.');
  }else if(c?.PROTO==='static'){
   const mask=ip(c.NETMASK),addr=ip(c.ADDRESS);
   const bits=mask===null?'':mask.toString(2).padStart(32,'0');
   if(addr===null||mask===null||!/^1*0*$/.test(bits))add('Review','Saved static IPv4 address or subnet mask is invalid.');
   else if(!x.addr_info.some(a=>a.family==='inet'&&ip(a.local)===addr&&a.prefixlen===bits.replace(/0/g,'').length))add('Review','Saved static address or mask differs from reported active IPv4 configuration.');
   else add('Info','Saved static IPv4 configuration matches a reported address.');
  }else add('Unknown','Saved addressing mode unavailable for an active interface.');
 }
 if(modes.includes('dhcp')&&ip(gateway?.GATEWAY)!==null)add('Review','An active DHCP interface may supply a default route alongside the saved gateway; actual routing is not verified.');
 if(modes.length&&modes.every(x=>x==='static')&&(dns?.status==='Not Configured'||(dns?.status==='OK'&&!dns.DNS1&&!dns.DNS2)))add('Review','Active interfaces report static configuration with no saved manual DNS; review if internet access is needed.');
 const wifi=active.some(x=>x.wifi||/^wl/.test(x.ifname)),wired=active.some(x=>/^eth|^en/.test(x.ifname)&&!x.wifi);
 if((connection==='Wi-Fi'||connection==='Both')&&!wifi)add('Review','Selected Wi-Fi connection is not recognizable among active interfaces.');
 if((connection==='Ethernet'||connection==='Both')&&!wired)add('Review','Selected Ethernet connection is not recognizable among active interfaces.');
 return findings;
}
function syncRoles(data,expectedRole){
 const rows=Array.isArray(data?.systems)?data.systems:Array.isArray(data)?data:null;
 if(!rows)return [{level:'Unknown',message:'MultiSync roles unavailable.'}];
 const fpp=rows.filter(x=>x&&Number.isInteger(Number(x.typeId))&&Number(x.typeId)>=1&&Number(x.typeId)<128);
 const remotes=fpp.filter(x=>x.fppModeString==='remote').length;
 const players=fpp.filter(x=>x.fppModeString==='master').length;
 const findings=[{level:'Info',message:players+' Player and '+remotes+' Remote FPP inventory records reported; records may include local or duplicate devices.'}];
 if(expectedRole==='remote'&&!players)findings.push({level:'Review',message:'No Player role reported in MultiSync inventory; verify the intended player if using synchronization.'});
 if(fpp.some(x=>!['master','remote','bridge'].includes(x.fppModeString)))findings.push({level:'Unknown',message:'Some FPP inventory roles are unavailable or unrecognized.'});
 return findings;
}
function outputChecks(data){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 if(!Array.isArray(data?.channelOutputs))return [{level:'Unknown',message:'Saved network output configuration unavailable.'}];
 const ranges=[];let enabled=0,disabled=0,invalid=0;
 const flag=v=>v===true||v===1||v==='1';
 const num=v=>typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))?Number(v):NaN;
 for(const group of data.channelOutputs){
  if(!group||!Array.isArray(group.universes)){add('Unknown','An output group has an unsupported format.');continue;}
  for(const u of group.universes){
   if(!u||typeof u!=='object'){invalid++;continue;}
   if(!flag(group.enabled)||!flag(u.active)){disabled++;continue;}
   enabled++;
   const start=num(u.startChannel),count=num(u.channelCount),n=num(u.universeCount??1),end=start+count*n-1;
   if(![start,count,n,end].every(Number.isSafeInteger)||start<1||count<1||n<1){invalid++;continue;}
   ranges.push({start,end});
  }
 }
 add('Info',enabled+' enabled network output records and '+disabled+' inactive records reported.');
 if(invalid)add('Review',invalid+' output records have invalid or unsupported channel ranges.');
 ranges.sort((a,b)=>a.start-b.start);
 let end=0,overlap=false,gap=false;
 for(const r of ranges){if(end&&r.start<=end)overlap=true;if(end&&r.start>end+1)gap=true;end=Math.max(end,r.end);}
 if(overlap)add('Info','Network output channel ranges overlap; intentional duplication or multicast may be valid.');
 if(gap)add('Info','Gaps exist between network output channel ranges; unused channels may be intentional.');
 return findings;
}
function targetChecks(setting,enabled,inventory){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 if(!['0','1',0,1,false,true].includes(enabled?.value))add('Unknown','Saved MultiSync enable state unavailable.');
 else add('Info',String(enabled.value)==='1'||enabled.value===true?'MultiSync is enabled in saved settings.':'MultiSync is disabled in saved settings.');
 if(typeof setting?.value!=='string'){add('Unknown','Saved MultiSync target list unavailable.');return findings;}
 const targets=[...new Set(setting.value.split(',').map(x=>x.trim()).filter(Boolean))];
 const special=targets.filter(x=>['255.255.255.255','239.70.80.80'].includes(x));
 const direct=targets.filter(x=>!special.includes(x));
 add('Info',direct.length+' direct MultiSync targets and '+special.length+' broadcast/multicast targets saved.');
 const known=devices(inventory);
 if(known!==null&&direct.some(x=>ip(x)!==null&&!known.some(d=>d.address===x)))add('Review','A saved IPv4 MultiSync target is absent from reported inventory; verify intended devices, not connectivity.');
 if(direct.some(x=>ip(x)===null))add('Unknown','Some MultiSync targets are not IPv4 literals; comparison is limited.');
 return findings;
}
function diagnose(snapshot,expectedRole,connection){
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
 findings.push(...analyze(snapshot.network).findings,...routing(snapshot.gateway,snapshot.dns,snapshot.network),...configuration(snapshot.network,snapshot.gateway,snapshot.dns,connection),...syncRoles(snapshot.remotes,expectedRole),...outputChecks(snapshot.outputs),...targetChecks(snapshot.targets,snapshot.syncEnabled,snapshot.remotes));
 const remotes=devices(snapshot.remotes);
 if(remotes===null)add('Unknown','MultiSync inventory unavailable or unsupported.');
 else add('Info',remotes.length+' recognizable IPv4 MultiSync records; reachability is not verified.');
 const seq=snapshot.sequences;
 if(!Array.isArray(seq)||seq.some(x=>typeof x!=='string'))add('Unknown','Sequence inventory unavailable or unsupported.');
 else if(!seq.length)add('Review','No local FSEQ sequences reported; this may be intentional for live-data receivers.');
 else add('Info',seq.length+' local FSEQ sequences reported; file matching and playback are not verified.');
 return findings;
}
const api={analyze,devices,diagnose,routing,configuration,syncRoles,outputChecks,targetChecks};if(typeof module!=='undefined')module.exports=api;else g.AssistantDiscovery=api;
})(globalThis);
