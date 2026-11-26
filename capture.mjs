// Filtered public diagnostic responses observed through a connected browser, 26 Nov 2026 UTC.
// Captured observation, not a fresh measurement, not a signed network proof.
const info={version:'0.56.0',network:'esmeralda',network_byte:38,current_epoch:13422,transaction_retention_epochs:50,transaction_receipt_retention_epochs:1000,event_retention_epochs:1000,verify_substate_proofs:true,substate_cache_max_serve_lag_secs:300};
const health={current_epoch:13422,db_ok:true,epoch_manager_ok:true,network_ok:true,status:'ok',version:'0.56.0'};
export const capture=['a','b'].map((suffix,i)=>({origin:`https://esme-indexer-${suffix}.ootle.tari.com`,observedAt:['2026-11-26T10:27:19.406Z','2026-11-26T10:27:31.548Z'][i],results:[{path:'/health',status:200,data:{...health}},{path:'/ready',status:200,data:{}},{path:'/info',status:200,data:{...info}}]}));
