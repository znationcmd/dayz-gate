'use strict';
// Repeated observed item identifiers are review signals, not proof of cheating.
function detectDuplicateItems(records){
 const groups=new Map();
 for(const r of records){if(!r?.guildId||!r.serverId||!r.snapshotId||!r.itemId||!r.locationId)continue;const key=JSON.stringify([r.guildId,r.serverId,r.snapshotId,r.itemId]);if(!groups.has(key))groups.set(key,{guildId:r.guildId,serverId:r.serverId,snapshotId:r.snapshotId,itemId:r.itemId,locations:new Set()});groups.get(key).locations.add(r.locationId);}
 return [...groups.values()].filter(g=>g.locations.size>1).map(g=>({...g,locations:[...g.locations],status:'manual_review'}));
}
module.exports={detectDuplicateItems};
