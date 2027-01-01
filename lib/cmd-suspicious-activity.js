'use strict';
// Review signals only: observed actions must be supplied by a trusted game-log adapter.
function detectSuspiciousActivity(events,{windowMs=60000,threshold=10,now=Date.now()}={}){
 if(!Number.isSafeInteger(threshold)||threshold<2||!Number.isFinite(windowMs)||windowMs<=0)throw Error('Invalid settings');
 const groups=new Map();
 for(const e of events){if(!e?.guildId||!e.serverId||!e.playerId||!e.id||e.kind!=='verified_rule_violation')continue;const t=Date.parse(e.occurredAt);if(!Number.isFinite(t)||t<now-windowMs||t>now)continue;const k=JSON.stringify([e.guildId,e.serverId,e.playerId]);if(!groups.has(k))groups.set(k,{guildId:e.guildId,serverId:e.serverId,playerId:e.playerId,ids:new Set()});groups.get(k).ids.add(e.id);}
 return [...groups.values()].filter(g=>g.ids.size>=threshold).map(g=>({guildId:g.guildId,serverId:g.serverId,playerId:g.playerId,evidence:[...g.ids],status:'manual_review'}));
}
module.exports={detectSuspiciousActivity};
