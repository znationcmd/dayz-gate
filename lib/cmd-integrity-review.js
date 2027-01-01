'use strict';
function reviewSignals(events,{guildId,serverId,maxSpeed,windowMs=60000}){
 if(!guildId||!serverId||!Number.isFinite(maxSpeed)||maxSpeed<=0)throw Error('Invalid scope or speed');
 const last=new Map(),out=[];
 for(const e of events.filter(e=>e.guildId===guildId&&e.serverId===serverId&&e.playerId&&e.id&&Number.isFinite(e.x)&&Number.isFinite(e.z)&&Number.isFinite(Date.parse(e.occurredAt))).sort((a,b)=>Date.parse(a.occurredAt)-Date.parse(b.occurredAt))){
 const p=last.get(e.playerId),dt=p?Date.parse(e.occurredAt)-Date.parse(p.occurredAt):0;
 if(p&&dt>0&&dt<=windowMs&&!e.teleportAuthorized&&!p.teleportAuthorized&&Math.hypot(e.x-p.x,e.z-p.z)/(dt/1000)>maxSpeed)out.push({playerId:e.playerId,evidence:[p.id,e.id],status:'manual_review'});
 last.set(e.playerId,e);
 }return out;
}
function linkedAccounts(records,guildId){const m=new Map();for(const r of records){if(r.guildId!==guildId||r.verified!==true||!r.accountId||!r.ownerId)continue;if(!m.has(r.ownerId))m.set(r.ownerId,new Set());m.get(r.ownerId).add(r.accountId);}return [...m.values()].filter(s=>s.size>1).map(s=>({accounts:[...s],status:'linked_accounts_not_proof_of_abuse'}));}
module.exports={reviewSignals,linkedAccounts};
