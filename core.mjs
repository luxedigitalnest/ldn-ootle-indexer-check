// SPDX-License-Identifier: MIT
// Read-only Ootle public-indexer diagnostics. Never asserts consensus or settlement.
export const NETWORKS=Object.freeze({
  esmeralda:Object.freeze(['https://esme-indexer-a.ootle.tari.com','https://esme-indexer-b.ootle.tari.com']),
  mainnet:Object.freeze(['https://indexer-a.ootle.tari.com','https://indexer-b.ootle.tari.com'])
});
const PATHS=Object.freeze(['/health','/ready','/info']);
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const natural=x=>Number.isSafeInteger(x)&&x>=0;
const retained=x=>natural(x)||x==='forever';
const isEpoch=x=>natural(x)&&x>0;
export function checkOrigin(network,origin){
  if(!Object.hasOwn(NETWORKS,network)||!NETWORKS[network].includes(origin))throw new Error('Unknown network/indexer origin');
}
export async function collect(network,origin,{fetcher=globalThis.fetch,signal,clock=()=>new Date()}={}){
  checkOrigin(network,origin);
  const results=await Promise.all(PATHS.map(async path=>{
    try{
      const timer=AbortSignal.timeout(12000);
      const response=await fetcher(origin+path,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([signal,timer]):timer,headers:{accept:'application/json'}});
      const status=response.status;
      if(status!==200)return {path,status,error:`HTTP ${status}`};
      const type=response.headers.get('content-type')||'';
      if(!type.toLowerCase().includes('application/json'))return {path,status,error:'Unexpected content type'};
      // Bound the public response before parsing. Do not store arbitrary payload fields.
      const reader=response.body?.getReader();if(!reader)return {path,status,error:'No response body'};
      let total=0;const chunks=[];
      try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>262144){await reader.cancel();throw new Error('Response too large')}chunks.push(value)}}finally{reader.releaseLock()}
      const all=new Uint8Array(total);let n=0;for(const c of chunks){all.set(c,n);n+=c.byteLength}
      const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(all));
      if(!isRecord(raw))return {path,status,error:'Expected JSON object'};
      const keys=path==='/health'?['current_epoch','db_ok','epoch_manager_ok','network_ok','status','version']:path==='/info'?['version','network','network_byte','current_epoch','transaction_retention_epochs','transaction_receipt_retention_epochs','event_retention_epochs','verify_substate_proofs','substate_cache_max_serve_lag_secs']:[];
      return {path,status,data:Object.fromEntries(keys.filter(k=>Object.hasOwn(raw,k)).map(k=>[k,raw[k]]))};
    }catch(e){return {path,status:null,error:e?.name==='TimeoutError'||e?.name==='AbortError'?'Request timed out or canceled':'Request unavailable or invalid JSON'}}
  }));
  return {origin,observedAt:clock().toISOString(),results};
}
export function evaluate(network,sample){
  if(!isRecord(sample))throw new Error('Missing sample');checkOrigin(network,sample.origin);
  const issues=[];
  const found={};
  for(const path of PATHS){const matches=Array.isArray(sample.results)?sample.results.filter(x=>isRecord(x)&&x.path===path):[];if(matches.length!==1){issues.push(`${path}: missing or duplicate observation`);continue;}const r=matches[0];if(r.status!==200||r.error||!isRecord(r.data)){issues.push(`${path}: unavailable or malformed`);continue;}found[path]=r.data;}
  const h=found['/health'],i=found['/info'];
  const networkOk=!!i&&i.network===network&&(network!=='esmeralda'||i.network_byte===38);
  if(i&&!networkOk)issues.push('Network does not match selection');
  if(h&&!(h.status==='ok'&&h.db_ok===true&&h.epoch_manager_ok===true&&h.network_ok===true))issues.push('Health flags are not all healthy');
  const epoch=networkOk&&isEpoch(i?.current_epoch)?i.current_epoch:null;
  if(i&&epoch===null)issues.push('Missing/invalid indexer epoch');
  if(h&&(!isEpoch(h.current_epoch)||epoch===null||h.current_epoch!==epoch))issues.push('Health and info epochs differ or are invalid (possibly sampled during rollover)');
  if(i&&(typeof i.version!=='string'||!i.version.trim()||i.version!==h?.version))issues.push('Version missing or inconsistent');
  const body=i&&networkOk&&retained(i.transaction_retention_epochs)?i.transaction_retention_epochs:null;
  const receipts=i&&networkOk&&retained(i.transaction_receipt_retention_epochs)?i.transaction_receipt_retention_epochs:null;
  const events=i&&networkOk&&retained(i.event_retention_epochs)?i.event_retention_epochs:null;
  if(i&&[body,receipts,events].some(x=>x===null))issues.push('Retention configuration incomplete');
  if(i&&i.verify_substate_proofs!==true)issues.push('Indexer proof-verification flag is not true');
  if(!Number.isFinite(Date.parse(sample.observedAt)))issues.push('Invalid observation time');
  return {origin:sample.origin,observedAt:sample.observedAt,network:networkOk?network:null,epoch,version:networkOk&&typeof i.version==='string'?i.version:null,body,receipts,events,proofFlag:networkOk&&i.verify_substate_proofs===true,status:issues.length?'CHECK_REQUIRED':'REPORTED_READY',issues};
}
export function compare(network,samples){
  if(!Object.hasOwn(NETWORKS,network))throw new Error('Unsupported network');
  const seen=new Set();const rows=[];
  for(const s of samples){if(seen.has(s?.origin))throw new Error('Duplicate indexer sample');seen.add(s?.origin);rows.push(evaluate(network,s))}
  if(rows.length!==2||rows.some(x=>x.status!=='REPORTED_READY'))return {rows,status:'INSUFFICIENT_OR_UNHEALTHY',epochGap:null,note:'Both configured indexers must report valid health, readiness and matching network. No consensus or payment conclusion.'};
  const gap=Math.abs(rows[0].epoch-rows[1].epoch);
  const configDiff=['body','receipts','events','version','proofFlag'].some(k=>rows[0][k]!==rows[1][k]);
  return {rows,status:gap===0&&!configDiff?'REPORTS_AGREE':'REPORTS_DIFFER',epochGap:gap,note:gap===0&&!configDiff?'The two reports agree on sampled fields. Both may still be stale or share failures. This is not consensus or payment proof.':'The reports differ. Recheck near epoch rollover and investigate retention, version or node health before relying on the result.'};
}
export function parseEpoch(text){if(typeof text!=='string'||!/^[1-9][0-9]*$/.test(text.trim()))throw new Error('Enter a positive integer epoch');const n=Number(text.trim());if(!isEpoch(n))throw new Error('Epoch exceeds safe integer range');return n}
export function retention(row,requestedEpoch,kind){
  if(!['body','receipts','events'].includes(kind)||!isEpoch(requestedEpoch))throw new Error('Invalid epoch or record type');
  if(row.status!=='REPORTED_READY'||!isEpoch(row.epoch)||!retained(row[kind]))return 'UNKNOWN';
  if(requestedEpoch>row.epoch)return 'AFTER_REPORTED_EPOCH';
  if(row[kind]==='forever')return 'NO_CONFIGURED_LIMIT';
  const age=row.epoch-requestedEpoch;
  return age>=row[kind]?'AT_OR_BEYOND_CONFIGURED_WINDOW':'WITHIN_CONFIGURED_WINDOW';
}
