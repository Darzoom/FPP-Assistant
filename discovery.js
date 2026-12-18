(function(g){'use strict';
function ip(s){if(typeof s!=='string'||!/^\d{1,3}(\.\d{1,3}){3}$/.test(s))return null;const a=s.split('.').map(Number);return a.some(x=>x>255)?null:a.reduce((n,x)=>n*256+x,0)>>>0;}
function network(a,p){return (a & (p===0?0:(0xffffffff << (32-p))))>>>0;}
function validNetwork(data){return !(!Array.isArray(data)||data.some(x=>!x||typeof x.ifname!=='string'||!Array.isArray(x.addr_info)||x.addr_info.some(a=>!a||typeof a!=='object'||(a.family==='inet'&&(ip(a.local)===null||!Number.isInteger(a.prefixlen)||a.prefixlen<0||a.prefixlen>32)))));}
function analyze(data){if(!validNetwork(data))return {interfaces:[],findings:[{level:'Unknown',message:'Network response unavailable or unsupported.'}]};const interfaces=data.filter(x=>x.ifname!=='lo').map(x=>({name:x.ifname,state:x.operstate||'Unknown',addresses:(Array.isArray(x.addr_info)?x.addr_info:[]).filter(a=>a&&a.family==='inet'&&ip(a.local)!==null&&Number.isInteger(a.prefixlen)&&a.prefixlen>=0&&a.prefixlen<=32).map(a=>({ip:a.local,prefix:a.prefixlen})),signal:Number.isFinite(x.wifi?.level)?x.wifi.level:null}));const findings=[];const add=(level,message)=>findings.push({level,message});const active=interfaces.filter(x=>x.state==='UP'||x.state==='UNKNOWN');if(!active.some(x=>x.addresses.length))add('Unknown','No active IPv4 address in the reported FPP network interfaces. FPP may omit USB tether and temporary access-point interfaces; confirm which connection is intended before changing network settings.');for(const x of interfaces){if(x.state==='DOWN')add('Info','An interface is down; this may be intentional.');if(x.signal!==null&&x.signal<=-75)add('Review','Weak Wi-Fi signal detected; check placement or use Ethernet.');if(x.addresses.some(a=>a.ip.startsWith('169.254.')))add('Review','Link-local IPv4 address detected; verify intended addressing or DHCP.');}for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)for(const a of active[i].addresses)for(const b of active[j].addresses){const p=Math.min(a.prefix,b.prefix);if(a.ip===b.ip)add('Review','Same IPv4 address on two local interfaces.');else if(network(ip(a.ip),p)===network(ip(b.ip),p))add('Review','Local interface subnets overlap; verify whether this is intentional.');}if(!findings.length)add('Info','No issues found by these limited local IPv4 checks. Routing and connectivity are not verified.');return {interfaces,findings};}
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
 if(!validNetwork(net))return [{level:'Unknown',message:'Saved interface configuration cannot be compared.'}];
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
 const players=fpp.filter(x=>['master','player'].includes(x.fppModeString)).length;
 const findings=[{level:'Info',message:players+' Player and '+remotes+' Remote FPP inventory records reported; records may include local or duplicate devices. Inventory presence does not establish current reachability or synchronized playback.'}];
 if(expectedRole==='remote'&&!players)findings.push({level:'Review',message:'No Player role reported in MultiSync inventory; verify the intended player if using synchronization.'});
 if(fpp.some(x=>!['master','player','remote','bridge'].includes(x.fppModeString)))findings.push({level:'Unknown',message:'Some FPP inventory roles are unavailable or unrecognized.'});
 return findings;
}
function outputChecks(data){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 if(!Array.isArray(data?.channelOutputs))return [{level:'Unknown',message:'Saved network output configuration unavailable. If this device is not intended to send network lighting data, a missing configuration may be intentional.'}];
 const ranges=[];let enabled=0,disabled=0,invalid=0,unknownFlags=0;
 const flag=v=>[true,1,'1'].includes(v)?true:[false,0,'0'].includes(v)?false:null;
 const num=v=>typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))?Number(v):NaN;
 for(const group of data.channelOutputs){
  if(!group||!Array.isArray(group.universes)){add('Unknown','An output group has an unsupported format.');continue;}
  for(const u of group.universes){
   if(!u||typeof u!=='object'){invalid++;continue;}
   const g=flag(group.enabled),a=flag(u.active);
   if(g===null||a===null){unknownFlags++;continue;}
   if(!g||!a){disabled++;continue;}
   enabled++;
   const start=num(u.startChannel),count=num(u.channelCount),n=num(u.universeCount??1),end=start+count*n-1;
   if(![start,count,n,end].every(Number.isSafeInteger)||start<1||count<1||n<1){invalid++;continue;}
   ranges.push({start,end});
  }
 }
 add('Info',enabled+' enabled network output records and '+disabled+' inactive records reported.');
 if(invalid)add('Review',invalid+' output records have invalid or unsupported channel ranges.');
 if(unknownFlags)add('Unknown',unknownFlags+' output records have unsupported enable or active flags; counts exclude those records.');
 ranges.sort((a,b)=>a.start-b.start);
 let end=0,overlap=false,gap=false;
 for(const r of ranges){if(end&&r.start<=end)overlap=true;if(end&&r.start>end+1)gap=true;end=Math.max(end,r.end);}
 if(overlap)add('Info','Network output channel ranges overlap; intentional duplication or multicast may be valid.');
 if(gap)add('Info','Gaps exist between network output channel ranges; unused channels may be intentional.');
 return findings;
}
function targetChecks(setting,enabled,inventory,actualMode){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 const absenceLevel=actualMode==='remote'?'Info':'Unknown';
 const absenceContext=actualMode==='remote'?' This outgoing setting may be intentionally absent on a Remote; it does not establish incoming synchronization.':' Confirm whether sending MultiSync is intended.';
 if(enabled?.missingSettingValue===true)add(absenceLevel,'No saved outgoing MultiSync enable value reported.'+absenceContext);
 else if(!['0','1',0,1,false,true].includes(enabled?.value))add('Unknown','Saved MultiSync enable state unavailable.');
 else add('Info',String(enabled.value)==='1'||enabled.value===true?'MultiSync is enabled in saved settings.':'MultiSync is disabled in saved settings.');
 if(setting?.missingSettingValue===true){add(absenceLevel,'No saved outgoing MultiSync target value reported.'+absenceContext);return findings;}
 if(typeof setting?.value!=='string'){add('Unknown','Saved MultiSync target list unavailable.');return findings;}
 const targets=[...new Set(setting.value.split(',').map(x=>x.trim()).filter(Boolean))];
 const special=targets.filter(x=>['255.255.255.255','239.70.80.80'].includes(x));
 const direct=targets.filter(x=>!special.includes(x));
 add('Info',direct.length+' direct MultiSync targets and '+special.length+' broadcast/multicast targets saved.');
 const known=devices(inventory);
 if(['1',1,true].includes(enabled?.value)&&known!==null&&direct.some(x=>ip(x)!==null&&!known.some(d=>d.address===x)))add('Review','A saved IPv4 MultiSync target is absent from reported inventory; verify intended devices, not connectivity.');
 if(direct.some(x=>ip(x)===null))add('Unknown','Some MultiSync targets are not IPv4 literals; comparison is limited.');
 return findings;
}
function protocolChecks(data,net){
 if(!Array.isArray(data?.channelOutputs))return [];
 const names=['E1.31 Multicast','E1.31 Unicast','ArtNet Broadcast','ArtNet Unicast','DDP Raw','DDP','KiNet v1','KiNet v2','Twinkly','ArtNet Unicast'];
 const counts=new Map(),findings=[];let offSubnet=0,unknownDest=0;
 const flag=v=>v===true||v===1||v==='1';
 const active=analyze(net).interfaces.filter(x=>['UP','UNKNOWN'].includes(x.state)).flatMap(x=>x.addresses);
 for(const g of data.channelOutputs){
  if(!flag(g?.enabled)||!Array.isArray(g.universes))continue;
  for(const u of g.universes){
   if(!flag(u?.active))continue;
   const t=typeof u.type==='number'||(typeof u.type==='string'&&/^\d+$/.test(u.type))?Number(u.type):-1;
   const name=names[t]||'Unknown protocol';counts.set(name,(counts.get(name)||0)+1);
   if(![1,3,4,5,9].includes(t))continue;
   const dest=ip(u.address);
   if(dest===null||dest===0||dest===4294967295){unknownDest++;continue;}
   if(active.length&&!active.some(a=>network(ip(a.ip),a.prefix)===network(dest,a.prefix)))offSubnet++;
  }
 }
 for(const [name,count] of counts)findings.push({level:name==='Unknown protocol'?'Unknown':'Info',message:count+' enabled '+name+' output records.'});
 if(unknownDest)findings.push({level:'Unknown',message:unknownDest+' unicast output destinations are missing or not recognized IPv4 literals; verify destination format.'});
 if(offSubnet)findings.push({level:'Review',message:offSubnet+' unicast output destinations are outside reported active local IPv4 subnets; routing or proxy may be intentional.'});
 return findings;
}
// FPP represents ungrouped pixels with 0 or 1; use an effective divisor of one.
// Exact upstream build 26f2982d3: PixelString::ReadVirtualString and co-pixelStrings.php.
function pixelGroupSize(value){
 const raw=value??1;
 const n=typeof raw==='number'||(typeof raw==='string'&&/^\d+$/.test(raw))?Number(raw):NaN;
 return Number.isSafeInteger(n)&&n>=0?Math.max(1,n):NaN;
}
function pixelChecks(...files){
 const findings=[];const add=(level,message)=>findings.push({level,message});
 const groups=files.filter(f=>Array.isArray(f?.channelOutputs)).flatMap(f=>f.channelOutputs).filter(g=>g&&['BBB48String','BBShiftString','DPIPixels','spixels','RPIWS281X'].includes(g.type));
 if(!groups.length)return [{level:'Unknown',message:'No supported direct pixel configuration reported; this may be intentional for network-only, panel or other output configurations.'}];
 const flag=v=>v===true||v===1||v==='1';
 const num=v=>typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))?Number(v):NaN;
 let ports=0,pixels=0,channels=0,bad=0;
 for(const g of groups){
  if(!flag(g.enabled))continue;
  if(!Array.isArray(g.outputs)){bad++;continue;}
  for(const p of g.outputs){
   if(!p||typeof p!=='object'){bad++;continue;}
   let portPixels=0,portChannels=0;
   for(const key of ['virtualStrings','virtualStringsB','virtualStringsC','virtualStringsD','virtualStringsE','virtualStringsF']){
    if(p[key]===undefined)continue;
    if(!Array.isArray(p[key])){bad++;continue;}
    for(const v of p[key]){
     const px=num(v?.pixelCount);
     if(px===0)continue;
     const start=num(v?.startChannel),group=pixelGroupSize(v?.groupCount),order=v?.colorOrder??'RGB';
     if(![px,start,group].every(Number.isSafeInteger)||px<1||start<0||group<1||group>px||typeof order!=='string'||!(/^(?:[RGBW]{3,4})$/.test(order))||new Set(order).size!==order.length){bad++;continue;}
     const count=order.length*Math.ceil(px/group);
     if(!Number.isSafeInteger(start+count)||!Number.isSafeInteger(portPixels+px)||!Number.isSafeInteger(portChannels+count)){bad++;continue;}
     portPixels+=px;portChannels+=count;
    }
   }
   if(portPixels){ports++;pixels+=portPixels;channels+=portChannels;}
  }
 }
 if(bad&&!ports)add('Unknown','Configured pixel totals cannot be established from the supported records; an unknown count is not zero.');
 else add('Info',(bad?'Partial totals: ':'')+ports+' configured active pixel ports, '+pixels+' configured data pixels and '+channels+' summed sequence channel assignments (not unique channels).'+(bad?' Totals are incomplete.':''));
 if(bad)add('Review',bad+' direct pixel configuration records are invalid or unsupported; totals exclude those records.');
 add('Info','Configured pixel totals exclude null pixels and do not establish physical pixel counts, receiver capacity or wire timing.');
 return findings;
}
function selectPixels(info,bbb,pi){
 const platform=info?.Platform;
 if(typeof platform==='string'&&/^Beagle(?:Bone|Board)/i.test(platform))return {file:bbb,source:'BeagleBone'};
 if(platform==='Raspberry Pi')return {file:pi,source:'Raspberry Pi'};
 return {file:null,source:null};
}
function portDetails(file){
 const rows=[];
 for(const g of Array.isArray(file?.channelOutputs)?file.channelOutputs:[]){
  if(!g||![true,1,'1'].includes(g.enabled)||!['BBB48String','BBShiftString','DPIPixels','spixels','RPIWS281X'].includes(g.type)||!Array.isArray(g.outputs))continue;
  for(const p of g.outputs){
   if(!p||!Number.isSafeInteger(p.portNumber)||p.portNumber<0)continue;
   const strings=[];let complete=Array.isArray(p.virtualStrings);
   for(const key of ['virtualStrings','virtualStringsB','virtualStringsC','virtualStringsD','virtualStringsE','virtualStringsF']){
    if(p[key]===undefined)continue;
    if(!Array.isArray(p[key])){complete=false;continue;}
    for(const v of p[key]){
     if(!v||!Number.isSafeInteger(v.pixelCount)||v.pixelCount<0){complete=false;continue;}
     if(!v.pixelCount)continue;
     const order=v.colorOrder??'RGB',group=pixelGroupSize(v.groupCount),start=v.startChannel;
     if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(group)||group<1||group>v.pixelCount||typeof order!=='string'||!(/^[RGBW]{3,4}$/.test(order))||new Set(order).size!==order.length){complete=false;continue;}
     const end=start+order.length*Math.ceil(v.pixelCount/group);
     if(!Number.isSafeInteger(end)){complete=false;continue;}
     strings.push({receiver:key==='virtualStrings'?'A':key.slice(-1),pixels:v.pixelCount,start:start+1,end});
    }
   }
   const pixels=strings.reduce((n,v)=>n+v.pixels,0);
   if(!Number.isSafeInteger(pixels))complete=false;
   rows.push({port:p.portNumber+1,pixels,complete,strings});
  }
 }
 const counts=new Map();for(const row of rows)counts.set(row.port,(counts.get(row.port)||0)+1);
 for(const row of rows)if(counts.get(row.port)>1)row.complete=false;
 return rows;
}
function comparePixels(row,expected){
 if(!row?.complete||!Number.isSafeInteger(expected)||expected<0)return null;
 return expected-row.pixels;
}
function capabilityReview(resolved,rows,confirmed){
 if(!confirmed)return {checked:0,findings:['Confirm the selected definition applies to this local controller before comparing.']};
 const limit=k=>{const v=resolved?.fields?.[k];return typeof v==='string'&&/^[1-9][0-9]*$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):null;};
 const maxPort=limit('MaxPixelPort'),maxChannels=limit('MaxPixelPortChannels');
 const findings=[];let checked=0;
 if(maxPort===null)findings.push('Unknown: maximum pixel ports not established.');
 if(maxChannels===null)findings.push('Unknown: maximum channels per pixel port not established.');
 if(!Array.isArray(rows)||!rows.length)return {checked,findings:[...findings,'No local pixel output rows available.']};
 for(const row of rows){
 if(!row||!row.complete||!Number.isSafeInteger(row.port)||row.port<1||!Array.isArray(row.strings)||rows.filter(r=>r?.port===row.port).length!==1){findings.push('Unknown: incomplete or duplicate output index; comparison skipped.');continue;}
 if(!row.strings.length)continue;
 const channels=row.strings.reduce((n,v)=>n+(v.end-v.start+1),0);
 if(!Number.isSafeInteger(channels)||channels<1){findings.push('Unknown: invalid channel total.');continue;}
 checked++;
 if(maxPort!==null&&row.port>maxPort)findings.push('Review: port '+row.port+' exceeds declared maximum port '+maxPort+'; verify expansion mapping.');
 if(maxChannels!==null&&channels>maxChannels)findings.push('Review: port '+row.port+' has '+channels+' summed sequence channels versus declared '+maxChannels+'; verify receiver mapping, grouping and limit semantics.');
 }
 if(!findings.length)findings.push(checked?'No discrepancies found by limited declared port and channel checks.':'No populated complete output rows to compare.');
 return {checked,findings};
}
function resolveCapability(variant,bases){
 const fields=Object.create(null),seen=new Set();let node=variant;
 for(let depth=0;depth<32;depth++){
 if(!node||!node.fields||typeof node.fields!=='object')return {fields,complete:false};
 for(const [k,v] of Object.entries(node.fields))if(!Object.hasOwn(fields,k))fields[k]=v;
 if(!node.base)return {fields,complete:true};
 if(seen.has(node.base)||!Object.hasOwn(bases,node.base))return {fields,complete:false};
 seen.add(node.base);node=bases[node.base];
 }
 return {fields,complete:false};
}
function matchCapability(variants,controller){
 if(!controller||!controller.vendor||!controller.model)return null;
 const models=variants.filter(v=>v.vendor===controller.vendor&&v.model===controller.model);
 const matches=models.filter(v=>v.variant===controller.variant);
 return matches.length===1?matches[0]:null;
}
function capeKeys(data){
 return Array.isArray(data)?[...new Set(data.filter(k=>typeof k==='string'&&/^[A-Za-z0-9_-][A-Za-z0-9_. -]{0,127}$/.test(k)&&!k.includes('..')))].slice(0,100):[];
}
function configuredCape(keys,file){
 const groups=(Array.isArray(file?.channelOutputs)?file.channelOutputs:[]).filter(g=>g&&[1,'1',true].includes(g.enabled)&&['BBB48String','BBShiftString','DPIPixels','spixels','RPIWS281X'].includes(g.type));
 if(groups.length!==1)return null;
 const group=groups[0],name=group.subType,version=group.pinoutVersion;
 if(typeof name!=='string'||!['1.x','2.x','3.x'].includes(version))return null;
 const key=name+({'1.x':'','2.x':'-v2','3.x':'-v3'}[version]);
 return capeKeys(keys).includes(key)?{key,name,version,group}:null;
}
function compareCape(match,definition,hardware){
 const cap=capeCapabilities(definition);
 if(!match||!cap||cap.name!==match.name||cap.version!==match.version)return {matched:false,hardwareMatch:false,findings:['Configured definition name or pinout revision could not be verified.']};
 const id=hardware?.capeInfo?.id;
 const hardwareMatch=typeof id==='string'&&id!==''&&!['Unsupported','Unknown','No Cape!'].includes(id)&&Array.isArray(definition.capes)&&definition.capes.includes(id);
 const findings=[];
 const g=match.group;
 if(typeof definition.driver==='string'&&definition.driver!==g.type)findings.push('Review: configured driver differs from the definition; migration or alternate driver may be intentional.');
 if(Array.isArray(g.outputs)){
 const outside=g.outputs.filter(p=>p&&Number.isSafeInteger(p.portNumber)&&p.portNumber>=cap.outputEntries&&['virtualStrings','virtualStringsB','virtualStringsC','virtualStringsD','virtualStringsE','virtualStringsF'].some(k=>Array.isArray(p[k])&&p[k].some(v=>Number(v?.pixelCount)>0)));
 if(outside.length)findings.push('Review: '+outside.length+' populated output indices exceed native definition rows; verify expansion mapping.');
 }
 if(!findings.length)findings.push('No discrepancies found by limited driver and output-index checks.');
 return {matched:true,hardwareMatch,findings};
}
function capeCapabilities(data){
 if(!data||typeof data.name!=='string'||!Array.isArray(data.outputs)||!data.outputs.every(o=>o&&typeof o==='object'&&!Array.isArray(o)))return null;
 return {name:data.name,version:typeof data.pinoutVersion==='string'?data.pinoutVersion:null,outputEntries:data.outputs.length,smartReceivers:typeof data.supportsSmartReceivers==='boolean'?data.supportsSmartReceivers:null,serial: Number.isSafeInteger(data.numSerial)&&data.numSerial>=0?data.numSerial:null};
}
function controllerGuidance(vendor,state){
 const v=typeof vendor==='string'?vendor.trim().toLowerCase():'';
 const st=typeof state==='string'?state.trim().toLowerCase():'';
 if(st==='inactive')return {level:'Info',message:'Inactive controller: excluded from expected network destinations.'};
 if(v==='kulp'||v==='kulp lights'||v==='kulp lights llc'){
  if(st==='xlights only')return {level:'Info',message:'Kulp: xLights Only is expected for FPP-based playback. Validate local pixel outputs and MultiSync only if this device is an intended Remote.'};
  return {level:'Review',message:'Kulp: xLights Only is expected for normal FPP-based playback. Confirm intended architecture before changing the active state.'};
 }
 if(['falcon','falcon christmas','pixelcontroller'].includes(v))return {level:'Info',message:'Falcon: confirm live network data versus local playback mode before checking destinations or sequence storage.'};
 if(['hinkspix','hinks pix','holidaycoro','holiday coro'].includes(v))return {level:'Info',message:'HinksPix/HolidayCoro: confirm exact model and live-data or standalone playback mode; receiver compatibility is model-specific.'};
 if(v==='wled')return {level:'Info',message:'WLED: for live network playback, verify configured protocol, destination and channel range. xLights Only may be intentional for other architectures.'};
 return {level:'Unknown',message:'Vendor-specific architecture not established. Confirm intended playback mode and controller capabilities.'};
}
function compareControllerAddresses(controllers,outputs){
 if(!Array.isArray(controllers)||!Array.isArray(outputs?.channelOutputs))return null;
 const configured=new Set();
 for(const g of outputs.channelOutputs){
  if(!g||![1,'1',true].includes(g.enabled)||!Array.isArray(g.universes))continue;
  for(const u of g.universes)if(u&&[1,'1',true].includes(u.active)&&[1,3,4,5,9].includes(Number(u.type))&&ip(u.address)!==null)configured.add(u.address);
 }
 const expected=new Set(controllers.filter(x=>typeof x==='string'&&ip(x)!==null&&ip(x)!==0&&ip(x)!==4294967295));
 return {matched:[...expected].filter(x=>configured.has(x)),xlightsOnly:[...expected].filter(x=>!configured.has(x)),fppOnly:[...configured].filter(x=>!expected.has(x))};
}
// xLights Automation contract: inventory, not proof of ownership or reachability.
function xlightsInventory(reply){
 if(!reply||reply.res!==200||!Array.isArray(reply.controllers)||reply.controllers.length>5000)return null;
 const str=v=>typeof v==='string'&&v.length<=256?v:'';
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const rows=[];
 for(const c of reply.controllers){
  if(!c||typeof c!=='object'||Array.isArray(c)||!str(c.name)||!str(c.type))return null;
  const address=c.type==='Ethernet'&&ip(c.ip)!==null&&ip(c.ip)!==0&&ip(c.ip)!==4294967295?c.ip:null;
  rows.push({name:str(c.name),type:str(c.type),vendor:str(c.vendor),model:str(c.model),protocol:str(c.protocol),address,
   start:count(c.startchannel),channels:count(c.channels),active:typeof c.active==='boolean'?c.active:null});
 }
 return rows;
}
// Intent is supplied by the user; observations come only from the local read snapshot.
function setupComparison(snapshot,intent,guided=true){
 const {role,topology,audio}=intent;
 const rows=[];
 const add=(label,intended,observed,state,reason,next,verify,source)=>rows.push({label,intended,observed,state,reason,next,verify,source});
 const expected=['Main show player','Main show player coordinating FPP Remotes'].includes(role)?'player':role==='Remote playing local sequences'?'remote':null;
 const mode=typeof snapshot.status?.mode_name==='string'?snapshot.status.mode_name.toLowerCase():'';
 const knownMode=['player','remote'].includes(mode);
 const modeText=knownMode?(mode==='player'?'Player':'Remote'):'Operating mode not established by the supported response';
 const localPlayback=expected!==null;
 add('Playback role',role,modeText,expected&&knownMode?(mode===expected?'Consistent':'Review'):'Unknown',
  expected&&knownMode?(mode===expected?'The reported mode matches the selected responsibility. This does not verify playback.':'The reported mode differs from the selected responsibility.'):'The intended role or supported operating mode is not established.',
  'Confirm the device responsibility in FPP Status/Control and Settings before changing mode.',
  'Confirm the intended role and perform a controlled playback or input test when safe.','FPP status');

 let interfaces='Interface evidence unavailable',connectionState='Unknown';
 if(validNetwork(snapshot.network)){
  const active=snapshot.network.filter(x=>x.ifname!=='lo'&&['UP','UNKNOWN'].includes(x.operstate)&&x.addr_info.some(a=>a.family==='inet'&&!/^169\.254\.|^127\./.test(a.local)&&![0,4294967295].includes(ip(a.local))));
  let wired=0,wifi=0,other=0;
  for(const x of active){if(x.wifi||/^wl/.test(x.ifname))wifi++;else if(/^eth|^en/.test(x.ifname))wired++;else other++;}
  interfaces=active.length+' reported active interface(s) with non-link-local IPv4: '+wired+' Ethernet, '+wifi+' Wi-Fi, '+other+' other/unknown (classified by interface name or Wi-Fi metadata).';
  const expectedNetwork=['Home network','Separate show network','Both direct pixel ports and network controllers'].includes(topology);
  const linkLocal=snapshot.network.some(x=>['UP','UNKNOWN'].includes(x.operstate)&&x.addr_info.some(a=>a.family==='inet'&&a.local.startsWith('169.254.')));
  connectionState=active.length?'Observed':expectedNetwork||linkLocal?'Review':'Unknown';
 }
 add('Current network interfaces',topology,interfaces,connectionState,
  'FPP may omit USB tether and temporary access-point interfaces. Reported interfaces do not establish controller reachability, cabling, routes or whether networks are physically separate.',
  'Review FPP Network settings against the intended network; do not change addressing solely because a reported interface differs from expectations.',
  'Confirm access to the intended controller(s) or remote(s) from the intended network.','Network interfaces');

 const file=selectPixels(snapshot.hardware,snapshot.bbbPixels,snapshot.piPixels);
 add('Hardware platform','Use the actual device hardware',file.source||'Platform not established by the supported response',file.source?'Observed':'Unknown',
  'The reported platform selects the matching pixel configuration; it does not establish physical board revision or receiver capacity.',
  'Confirm the controller or cape model and revision if needed in native FPP.',
  'Compare physical labels with the native configuration before applying hardware-specific guidance.','Hardware information');

 const knownSeq=Array.isArray(snapshot.sequences)&&snapshot.sequences.every(x=>typeof x==='string'&&x.trim().length>0);
 const seqCount=knownSeq?snapshot.sequences.length:0;
 add('Local sequence files',localPlayback?'Play sequences locally':role==='Receive live lighting data'?'Receive streamed lighting data':'Not sure',knownSeq?seqCount+' local sequence record(s) reported':'Sequence inventory unavailable or unsupported',
  !knownSeq?'Unknown':localPlayback&&!seqCount?'Review':'Observed',
  localPlayback&&knownSeq&&!seqCount?'Local playback requires the intended files; none were reported.':'File listing alone does not verify matching files, media, compatibility or playback.',
  localPlayback?'Check the intended FSEQ files in native FPP and compare with xLights.':'Local files may be unnecessary for live-data reception; confirm the intended role.',
  'Confirm the intended files and perform a controlled playback or streamed-input test when safe.','Sequence listing');

 // Only recognized flags and well-formed rows contribute to a complete count.
 const flag=v=>[true,1,'1'].includes(v)?true:[false,0,'0'].includes(v)?false:null;
 let networkCount=0,networkComplete=Array.isArray(snapshot.outputs?.channelOutputs);
 const num=v=>typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))?Number(v):NaN;
 if(networkComplete)for(const group of snapshot.outputs.channelOutputs){
  const enabled=flag(group?.enabled);
  if(enabled===null||!Array.isArray(group?.universes)){networkComplete=false;continue;}
  for(const row of group.universes){
   const active=flag(row?.active);
   if(active===null){networkComplete=false;continue;}
   if(!enabled||!active)continue;
   networkCount++;
   const start=num(row.startChannel),count=num(row.channelCount),n=num(row.universeCount??1);
   if(![start,count,n,start+count*n-1].every(Number.isSafeInteger)||start<1||count<1||n<1)networkComplete=false;
  }
 }
 const wantsNetwork=['Home network','Separate show network','Both direct pixel ports and network controllers'].includes(topology);
 const wantsNoNetwork=['Direct pixel outputs only','No lighting outputs on this device'].includes(topology);
 const networkConflict=(wantsNoNetwork&&networkCount>0)||(wantsNetwork&&networkComplete&&networkCount===0);
 add('Saved network lighting outputs',topology,networkComplete?networkCount+' enabled network output record(s) reported':networkCount?'At least '+networkCount+' enabled record(s); some output evidence is incomplete':'Network output evidence unavailable or incomplete',
  networkConflict?'Review':networkComplete?'Observed':'Unknown',
  networkConflict?(wantsNoNetwork?'Enabled live network output records differ from your selected design; existing records may be intentional.':'No enabled network output records were reported, but the selected design needs them.'):
  wantsNoNetwork&&!networkComplete&&!networkCount?'Network outputs are not required by your selected design. Saved configuration remains unverified; a missing file may be intentional.':'Saved records do not establish the actual network path, correct destinations, channel mapping or controller response.',
  'Compare the intended live-output ownership and destinations with native FPP Channel Outputs and xLights. Do not remove or create outputs solely on this finding.',
  'Confirm intended controller responses in a controlled output test when safe.','Network outputs');

 const portRows=portDetails(file.file);
 const activePorts=portRows.filter(row=>row.complete&&row.pixels>0).length;
 const wantsPixels=['Direct pixel outputs only','Both direct pixel ports and network controllers'].includes(topology);
 const noLocal=topology==='No lighting outputs on this device';
 add('Saved direct pixel configuration',topology,activePorts?'At least '+activePorts+' supported configured pixel port(s) with data pixels reported':'No supported populated pixel ports established by these reads',
  noLocal&&activePorts?'Review':activePorts?'Observed':'Unknown',
  noLocal&&activePorts?'The reported local pixel configuration differs from the no-local-output intent. It may be intentional.':'Supported pixel configuration does not establish physical wiring or whether other output types exist.',
  wantsPixels||noLocal?'Review the native pixel output definitions and compare with the intended physical port plan.':'Confirm local pixel outputs, if any, are intentional.',
  'Compare mapped ports and physical pixel counts with xLights; test the intended outputs when safe.','Platform-specific pixel configuration');

 const enabled=flag(snapshot.syncEnabled?.value);
 const coordinates=role==='Main show player coordinating FPP Remotes';
 const targetKnown=typeof snapshot.targets?.value==='string';
 const targets=targetKnown?[...new Set(snapshot.targets.value.split(',').map(x=>x.trim()).filter(Boolean))]:[];
 const syncConflict=coordinates&&(enabled===false||(enabled===true&&targetKnown&&targets.length===0));
 const missingEnable=snapshot.syncEnabled?.missingSettingValue===true,missingTargets=snapshot.targets?.missingSettingValue===true;
 const syncObserved=(missingEnable?'No saved outgoing MultiSync enable value reported':enabled===null?'Enable state unavailable':enabled?'Enabled in saved settings':'Disabled in saved settings')+'; '+(missingTargets?'no saved outgoing MultiSync target value reported':targetKnown?targets.length+' saved target record(s)':'target list unavailable');
 add('MultiSync',coordinates?'Coordinate FPP Remotes':role==='Remote playing local sequences'?'Receive synchronization from the intended Player':'Not specifically established',syncObserved,
  syncConflict?'Review':enabled===null||!targetKnown?'Unknown':'Observed',
  syncConflict?'The coordinating-player intent needs a reviewed synchronization configuration. Saved settings differ or targets are not established.':mode==='remote'&&(missingEnable||missingTargets)?'These outgoing settings may be intentionally absent on a Remote. They do not establish incoming synchronization.':'Saved synchronization settings do not establish actual timing traffic, intended device identity or synchronized playback.',
  'Review the intended Player, Remote roles and synchronization targets in native FPP MultiSync. Do not enable or change synchronization without confirming the design.',
  'Confirm matching files and synchronized playback on the intended devices when safe.','MultiSync enabled and targets');
 add('Audio responsibility',audio,'Physical sound and selected output device are not established by these reads','Unknown',
  'The current read-only endpoints cannot verify where music should play, the configured audio device or what can be heard.',
  'Review native audio settings and media on the intended player; no audio changes are recommended automatically.',
  'Confirm actual sound during a controlled playback test when relevant.','Manual verification required');

 // Only a declared setup choice can make an operational test unnecessary.
 // Keep the reported evidence, state and actual discrepancies visible.
 if(guided){
  const row=label=>rows.find(r=>r.label===label);
  const remote=role==='Remote playing local sequences',stream=role==='Receive live lighting data';
  if(!wantsNetwork&&wantsNoNetwork&&!coordinates&&!remote&&!stream&&role!=='Not sure'){
   const network=row('Current network interfaces');
   network.next='Review access to this FPP for management or file transfer if needed; do not change addressing solely on this finding.';
   network.verify='Confirm the intended management connection. No network lighting controller access test is required by this design.';
  }else if(!wantsNetwork&&(coordinates||remote||stream)){
   row('Current network interfaces').verify=stream?'Confirm access from the intended input source.':'Confirm access to the intended Player and Remotes.';
  }
  if(wantsNoNetwork){
   const outputs=row('Saved network lighting outputs');
   if(outputs.state==='Review'){
    outputs.next='Review the reported enabled network output records against your intended design. Do not remove or create outputs solely on this finding.';
    outputs.verify='Establish whether the existing records are intentional; test their actual destinations only if those outputs are needed.';
   }else{
    outputs.reason='Network lighting outputs are not required by your selected design. '+(networkComplete?'Reported records are evidence, not proof of physical operation.':'Saved configuration remains unverified; a missing file may be intentional.');
    outputs.next='No network lighting output configuration is required by this design. Review existing records only if you intend to use them.';
    outputs.verify='No network lighting output test is required by this design.';
   }
  }
  if(noLocal){
   const pixels=row('Saved direct pixel configuration');
   if(pixels.state==='Review'){
    pixels.next='Review the reported populated local port records against your intended design before editing anything.';
    pixels.verify='Establish whether existing local port records are intentional; test physical ports only if the design actually uses them.';
   }else{
    pixels.reason='Direct pixel outputs are not required by your selected design. Supported saved configuration remains unverified; this does not prove physical ports are absent.';
    pixels.next='No direct pixel mapping is required by this design. Review existing records only if you intend to use them.';
    pixels.verify='No physical pixel port test is required by this design.';
   }
  }
  if(role==='Main show player'||stream){
   const sync=row('MultiSync'),reportedSync=enabled===true||targets.length>0;
   sync.intended='Outgoing synchronization not required by selected role';
   sync.reason='Outgoing MultiSync is not specifically required by your selected role. '+(reportedSync?'Existing saved synchronization evidence is shown; confirm whether it is intentional.':'The reported settings may be incomplete; this does not prove synchronization is absent.');
   sync.next=reportedSync?'Review whether the reported saved MultiSync settings are intentional; do not change them solely on this finding.':'No synchronization changes are needed solely for this design.';
   sync.verify=reportedSync?'Verify synchronized playback only if those reported settings serve an intended Remote.':'No synchronized playback test is required by this design.';
  }
  if(audio==='No music'||audio==='On another player'){
   const sound=row('Audio responsibility');
   sound.reason='Local audio playback is not required by your selected design. Audio hardware, media and settings are still unverified by these reads.';
   sound.next=audio==='No music'?'No local audio configuration is required by this design.':'Review audio and media on the designated player if needed, not this device.';
   sound.verify=audio==='No music'?'No audible sound test is required by this design.':'No local sound test is required; confirm sound on the designated player when safe.';
  }
 }
 return rows;
}
// Symptom knowledge controls wording and scope; only these recognized evidence categories can run.
const symptomRole={player:'Main show player',coordinator:'Main show player coordinating FPP Remotes',remote:'Remote playing local sequences',local:'Main show player',stream:'Receive live lighting data',unknown:'Not sure'};
const evidenceKeys=['daemon','role','network','sequences','outputs','pixels','sync','audio'];
function validSymptomOption(o){
 const str=v=>typeof v==='string'&&v.trim().length>0;
 return !!o&&str(o.label)&&Object.hasOwn(symptomRole,o.role)&&['pixel','network','sync','unknown'].includes(o.path)&&Array.isArray(o.checks)&&o.checks.length>0&&new Set(o.checks).size===o.checks.length&&o.checks.every(k=>evidenceKeys.includes(k))&&str(o.next)&&str(o.verify);
}
// One structured plan is selected from the operator's stated context. Known
// contexts cannot silently fall back to generic instructions. A profile may
// reuse a complete default check by zero-based index rather than copy its text.
function validGuidedCheck(step){
 const str=v=>typeof v==='string'&&v.trim().length>0;
 return !!step&&typeof step==='object'&&!Array.isArray(step)&&Object.keys(step).length===3&&str(step.what)&&str(step.where)&&str(step.why);
}
function resolveWorkflow(knowledge,symptom,option){
 const plan=knowledge?.workflows?.[symptom],key=option?.guidance;
 if(!plan||!Array.isArray(plan.default)||typeof key!=='string')return [];
 const selected=key==='default'?plan.default:Object.hasOwn(plan.profiles||{},key)?plan.profiles[key]:null;
 if(!Array.isArray(selected)||!selected.length)return [];
 const steps=selected.map(step=>Number.isSafeInteger(step)&&step>=0?plan.default[step]:step);
 return steps.every(validGuidedCheck)?steps:[];
}
function validWorkflowKnowledge(knowledge,symptoms){
 const workflows=knowledge?.workflows,object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 return knowledge?.schemaVersion===5&&object(workflows)&&Object.keys(workflows).length===symptoms.length&&symptoms.every(symptom=>{
  const plan=workflows[symptom],options=knowledge.diagnostics?.[symptom]?.options;
  if(!object(plan)||Object.keys(plan).length!==2||!Array.isArray(plan.default)||!plan.default.length||!plan.default.every(validGuidedCheck)||!object(plan.profiles)||!Array.isArray(options)||!options.length)return false;
  const keys=options.map(o=>o?.guidance);
  if(!keys.every(k=>typeof k==='string'&&/^[a-z][a-z0-9-]*$/.test(k))||new Set(keys).size!==keys.length||!options.every(o=>(o.label==='Not sure')===(o.guidance==='default')))return false;
  if(Object.keys(plan.profiles).length!==keys.length-1||!keys.filter(k=>k!=='default').every(k=>Object.hasOwn(plan.profiles,k)))return false;
  return options.every(o=>{
   const steps=resolveWorkflow(knowledge,symptom,o);
   return steps.length>0&&new Set(steps.map(workflowText)).size===steps.length;
  });
 });
}
function workflowText(step){return step.what+' Where to check: '+step.where+' Why it matters: '+step.why;}
function validDiagnosticKnowledge(knowledge,symptoms){
 const profiles=knowledge?.diagnostics;
 return !!profiles&&typeof profiles==='object'&&!Array.isArray(profiles)&&Object.keys(profiles).length===symptoms.length&&symptoms.every(k=>{
  const p=profiles[k];
  return p&&typeof p.question==='string'&&p.question.trim()&&Array.isArray(p.options)&&p.options.length>=2&&p.options.every(validSymptomOption)&&new Set(p.options.map(o=>o.label)).size===p.options.length&&p.options.some(o=>o.label==='Not sure'&&o.role==='unknown'&&o.path==='unknown');
 });
}
// Triage records the observed stage, never an assumed fault origin.
function validTriageKnowledge(knowledge,symptoms){
 const t=knowledge?.triage,ids=['playback','network','physical','service','xlights','unsure'],manualIds=['timing','access','desktop','mixed'];
 const str=v=>typeof v==='string'&&v.trim().length>0;
 const unique=(list,allowed)=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(v=>allowed.includes(v));
 if(!t||!Array.isArray(t.stages)||t.stages.length!==ids.length||!unique(t.stages.map(s=>s?.id),ids)||new Set(t.stages.map(s=>s.label)).size!==ids.length||!t.manual||Object.keys(t.manual).length!==manualIds.length)return false;
 if(!manualIds.every(id=>{const m=t.manual[id];return m&&str(m.label)&&str(m.description)&&Array.isArray(m.steps)&&m.steps.length&&m.steps.every(str)&&str(m.verify)&&unique(m.handoffs,ids);}))return false;
 if(!t.stages.every(s=>str(s.label)&&str(s.description)&&unique(s.symptoms,symptoms)&&unique(s.manual,manualIds)&&s.manual.length&&(!['xlights','unsure'].includes(s.id)||s.symptoms.length===0)))return false;
 if(!symptoms.every(k=>t.stages.some(s=>s.symptoms.includes(k))))return false;
 return Array.isArray(t.patterns)&&t.patterns.length===5&&t.patterns.every(p=>p&&str(p.label)&&str(p.guidance))&&new Set(t.patterns.map(p=>p.label)).size===t.patterns.length&&t.patterns[0].label==='Not sure / not yet tested';
}
const handoffOptions={
 causeStatus:['Not established','Suspected, not confirmed','Caller or user reports cause confirmed'],
 cause:['Not recorded','Physical prop placement or pixel wiring','Port count or channel mapping','Controller power or physical connection','Network addressing or route','Player/Remote role or MultiSync configuration','Missing, mismatched or incompatible sequence/media','Playlist or audio output configuration','FPP service or software/upgrade failure','xLights model, effect, render or desktop issue','Other cause (details not captured)'],
 basis:['Not recorded','Observed discrepancy and targeted test','Actual error or log evidence','Independent comparison of intended and actual configuration','Other evidence (details not captured)'],
 action:['No change reported','Corrected physical prop placement or wiring','Corrected port count or channel mapping','Restored controller power or physical connection','Corrected network or address configuration','Corrected playback mode or MultiSync settings','Corrected or transferred sequence/media','Corrected playlist or audio settings','Completed software repair or upgrade','Corrected xLights model/effect/render/desktop issue','Other action (details not captured)'],
 reason:['Not recorded','Corrected an observed mismatch','Addressed actual error or log evidence','Isolated problem using a controlled comparison or test','Other reason (details not captured)']
};
function handoffRecord(raw={}){
 const select=k=>handoffOptions[k].includes(raw[k])?raw[k]:handoffOptions[k][0];
 let status=select('causeStatus'),cause=select('cause'),basis=select('basis'),action=select('action'),reason=select('reason');
 if(status===handoffOptions.causeStatus[0]){cause=handoffOptions.cause[0];basis=handoffOptions.basis[0];}
 if(status===handoffOptions.causeStatus[2]&&(cause===handoffOptions.cause[0]||basis===handoffOptions.basis[0]))status='Confirmation details not established';
 if(action===handoffOptions.action[0])reason=handoffOptions.reason[0];
 return {source:'User or caller report only; not confirmed by Assistant',causeStatus:status,cause,basis,action,reason};
}
function symptomComparison(snapshot,option){
 if(!validSymptomOption(option))return [];
 const role=symptomRole[option.role];
 // The network path does not identify a particular home or show subnet.
 const topology=option.path==='network'?'Home network':option.path==='pixel'?'Direct pixel outputs only':'Not sure';
 const rows=setupComparison(snapshot,{role,topology,audio:option.label},false);
 const get=label=>({...rows.find(r=>r.label===label)});
 const sourceMap={
  role:'Playback role',network:'Current network interfaces',sequences:'Local sequence files',outputs:'Saved network lighting outputs',pixels:'Saved direct pixel configuration',sync:'MultiSync',audio:'Audio responsibility'
 };
 const out=[];
 for(const key of option.checks){
  if(key==='daemon'){
   const state=typeof snapshot.status?.fppd==='string'?snapshot.status.fppd.toLowerCase():'';
   out.push({label:'FPP playback service',intended:'FPP service available for the intended operation',observed:state==='running'?'FPP reports its daemon is running':state==='not running'?'FPP reports its daemon is not running':'Daemon state unavailable or unrecognized',state:state==='running'?'Observed':state==='not running'?'Review':'Unknown',reason:state==='running'?'A running daemon alone does not establish playback, input, synchronization or output.':state==='not running'?'The reported service stopped state may explain unavailable playback. Its cause has not been established.':'Unavailable status does not establish that the daemon stopped.',next:'Inspect native FPP Status and logs; do not restart or reinstall during a live show.',verify:'Confirm the reported service state and retest the original symptom when safe.',source:'FPP status'});
   continue;
  }
  const row=get(sourceMap[key]);
  if(key==='network')row.intended=option.path==='network'?'Network path to intended controller or source':option.path==='sync'?'Network path to intended synchronization devices':'Connection relevant to the reported symptom';
  if(key==='outputs')row.intended=option.path==='network'?'Live lighting data to affected network controller(s)':'Review the intended saved network output mapping';
  if(key==='pixels')row.intended=option.path==='pixel'?'Affected physical pixel port on this FPP':'Local pixel output comparison only if applicable';
  if(key==='role'&&option.role==='local'){row.intended='Local sequence playback; Player/Remote role not specified';row.state='Unknown';row.reason='Local playback alone does not select Player or Remote mode.';}
  if(key==='audio')row.reason='The reported symptom concerns audio; the supported APIs do not establish playlist media, selected audio hardware or audible sound.';
  // The Remote's outgoing saved targets are not a test of incoming synchronization.
  if(key==='sync'&&option.role==='remote'){row.intended='Receive synchronization from the intended Player';row.state='Unknown';row.reason='These settings describe local saved MultiSync configuration, not incoming timing or the Player’s targets.';}
  out.push(row);
 }
 out.push({label:'Symptom verification',intended:option.label,observed:'Operational result not established by these read-only checks',state:'Unknown',reason:'Check the missing evidence before making a change; the reported symptom is not a confirmed root cause.',next:option.next,verify:option.verify,source:'Manual verification required'});
 return out;
}
function affectedPortComparison(row,expected,confirmed){
 if(!confirmed||!row?.complete||!Number.isSafeInteger(expected)||expected<0)return null;
 const diff=comparePixels(row,expected);
 if(diff===null)return null;
 return {port:row.port,expected,configured:row.pixels,difference:diff,state:diff===0?'Consistent':'Review'};
}
function diagnose(snapshot,expectedRole,connection,intendedRole){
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
 findings.push(...analyze(snapshot.network).findings,...routing(snapshot.gateway,snapshot.dns,snapshot.network),...configuration(snapshot.network,snapshot.gateway,snapshot.dns,connection),...syncRoles(snapshot.remotes,expectedRole),...outputChecks(snapshot.outputs),...protocolChecks(snapshot.outputs,snapshot.network),...pixelChecks(selectPixels(snapshot.hardware,snapshot.bbbPixels,snapshot.piPixels).file),...targetChecks(snapshot.targets,snapshot.syncEnabled,snapshot.remotes,typeof status?.mode_name==='string'?status.mode_name.toLowerCase():''));
 const selection=selectPixels(snapshot.hardware,snapshot.bbbPixels,snapshot.piPixels);
 add(selection.source?'Info':'Unknown',selection.source?'Platform-specific pixel configuration selected: '+selection.source+'.':'Hardware platform not recognized or unavailable; pixel configuration files are not combined.');
 const remotes=devices(snapshot.remotes);
 if(remotes===null)add('Unknown','MultiSync inventory unavailable or unsupported.');
 else add('Info',remotes.length+' recognizable IPv4 MultiSync records; reachability is not verified.');
 const seq=snapshot.sequences;
 if(!Array.isArray(seq)||seq.some(x=>typeof x!=='string'))add('Unknown','Sequence inventory unavailable or unsupported.');
 else if(!seq.length)add(['Receive live lighting data','Not sure'].includes(intendedRole)?'Info':'Review','No local FSEQ sequences reported; this may be intentional during initial setup or for live-data receivers.');
 else add('Info',seq.length+' local FSEQ sequences reported; file matching and playback are not verified.');
 return findings;
}
const FPP_READS=[['FPP status','/api/system/status'],['Network interfaces','/api/network/interface'],['Remote configuration','/api/fppd/multiSyncSystems'],['Sequence listing','/api/sequence'],['Saved gateway','/api/network/gateway'],['Saved DNS','/api/network/dns'],['Network outputs','/api/channel/output/universeOutputs'],['MultiSync targets','/api/settings/MultiSyncRemotes'],['MultiSync enabled','/api/settings/MultiSyncEnabled'],['BeagleBone pixel outputs','/api/channel/output/co-bbbStrings'],['Pi pixel outputs','/api/channel/output/co-pixelStrings'],['Hardware information','/api/system/info?simple=1']];
const allowedReads=new Set(FPP_READS.map(([,path])=>path));
allowedReads.add('/api/cape/strings');
function allowedRead(path){
 if(allowedReads.has(path))return true;
 const prefix='/api/cape/strings/';
 if(typeof path!=='string'||!path.startsWith(prefix))return false;
 try{const key=decodeURIComponent(path.slice(prefix.length));return capeKeys([key]).includes(key)&&path===prefix+encodeURIComponent(key);}catch{return false;}
}

function normalizeResponse(r,path){
 if(typeof r?.error==='string'&&r.error){
 const safe=/^HTTP [1-5][0-9]{2}$/.test(r.error)||['Cancelled','Timeout, network or JSON error','Unsupported read endpoint'].includes(r.error);
 return {data:null,result:'Unavailable: '+(safe?r.error:'Unclassified read error')};
}
 const d=r?.data;
 if(!d||typeof d!=='object'||d.error||d.Error||/^error/i.test(String(d.status??d.Status??'')))return {data:null,result:'Unrecognized or error response'};
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 // FPP 10.6 GetSetting returns metadata (or []) and only adds a value if saved.
 // Recognize the documented no-value shapes for these two outgoing settings.
 const missingTargets=path==='/api/settings/MultiSyncRemotes'&&Object.keys(d).length===0;
 const missingEnable=path==='/api/settings/MultiSyncEnabled'&&obj(d)&&!Object.hasOwn(d,'value')&&d.name==='MultiSyncEnabled'&&d.type==='checkbox'&&Array.isArray(d.fppModes)&&d.fppModes.length===1&&d.fppModes[0]==='player';
 if(missingTargets||missingEnable)return {data:{missingSettingValue:true},result:'No saved setting value reported'};
 const validators={
 '/api/system/status':v=>obj(v)&&typeof v.fppd==='string',
 '/api/network/interface':validNetwork,
 '/api/fppd/multiSyncSystems':v=>Array.isArray(v)||Array.isArray(v.systems),
 '/api/sequence':v=>Array.isArray(v)&&v.every(x=>typeof x==='string'),
 '/api/network/gateway':v=>obj(v)&&typeof v.GATEWAY==='string',
 '/api/network/dns':v=>obj(v)&&typeof v.status==='string',
 '/api/channel/output/universeOutputs':v=>obj(v)&&Array.isArray(v.channelOutputs),
 '/api/channel/output/co-bbbStrings':v=>obj(v)&&Array.isArray(v.channelOutputs),
 '/api/channel/output/co-pixelStrings':v=>obj(v)&&Array.isArray(v.channelOutputs),
 '/api/settings/MultiSyncRemotes':v=>obj(v)&&typeof v.value==='string',
 '/api/settings/MultiSyncEnabled':v=>obj(v)&&['0','1',0,1,false,true].includes(v.value),
 '/api/system/info?simple=1':v=>obj(v)&&typeof v.Platform==='string'
 };
 if(validators[path]&&!validators[path](d))return {data:null,result:'Unsupported endpoint response format'};
 return {data:d,result:'JSON response received; configuration not yet validated'};
}
const api={validWorkflowKnowledge,workflowText,resolveWorkflow,validTriageKnowledge,handoffOptions,handoffRecord,validDiagnosticKnowledge,symptomComparison,affectedPortComparison,setupComparison,FPP_READS,allowedRead,normalizeResponse,analyze,devices,diagnose,routing,configuration,syncRoles,outputChecks,targetChecks,protocolChecks,pixelChecks,selectPixels,portDetails,comparePixels,compareControllerAddresses,xlightsInventory,controllerGuidance,capeKeys,capeCapabilities,configuredCape,compareCape,resolveCapability,matchCapability,capabilityReview};if(typeof module!=='undefined')module.exports=api;else g.AssistantDiscovery=api;
})(globalThis);
