/** @typedef {'operational'|'degraded'|'outage'|'maintenance'|'reachable'|'unknown'} Level */
/** @typedef {{id:string,name:string,category:string,kind:'statuspage'|'probe',api?:string,probeUrl?:string,link:string,linkLabel?:string}} Service */
/** @typedef {{level:Level,label:string,detail:string,detailKey?:string}} ServiceResult */
/** @typedef {{id:string,name:string,groupName:string,level:Level,updatedAt:string|null}} Component */
/** @typedef {{name:string,status:string,body:string,updatedAt:string|null}} Incident */
/** @typedef {{name:string,scheduledFor:string|null}} Maintenance */
/** @typedef {{level:Level,description:string,components:Component[],incidents:Incident[],maintenances:Maintenance[]}} Summary */
/** @typedef {{operational:number,degraded:number,outage:number,maintenance:number,unverified:number}} LevelTally */
/** @typedef {'all'|'outage'|'degraded'|'maintenance'|'operational'} Filter */
export {};
