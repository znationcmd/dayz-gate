'use strict';
// A community report may be shared only after explicit human review and consent.
function exportApprovedReport(report,{destinationGuildId,allowedGuilds=[]}={}){
 if(!report?.id||!report.guildId||!destinationGuildId||!allowedGuilds.includes(destinationGuildId)||report.shareConsent!==true||report.status!=='approved'||!report.reviewedBy||!report.reviewedAt||!Array.isArray(report.evidenceIds)||!report.evidenceIds.length||!report.playerId)throw Error('Report not authorized for sharing');
 return {id:report.id,sourceGuildId:report.guildId,destinationGuildId,playerId:report.playerId,category:report.category||'other',evidenceIds:[...report.evidenceIds],reviewedAt:report.reviewedAt,status:'manual_review'};
}
module.exports={exportApprovedReport};
