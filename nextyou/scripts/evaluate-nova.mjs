import {datasets} from '../server/nova-profile.js';

const endpoint=process.env.NOVA_EVAL_URL,token=process.env.NOVA_DEMO_TOKEN??process.env.GROQ_DEMO_TOKEN;
if(!endpoint||!token){console.error('Set NOVA_EVAL_URL and the authorized NOVA_DEMO_TOKEN.');process.exit(1);}
const url=new URL(endpoint);
if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error('Use HTTPS or a local endpoint.');
const {profiles}=await datasets();
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(const {id} of profiles){
 const started=performance.now();
 try{
  let result;
  for(let attempt=0;attempt<3;attempt++){
   result=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},signal:AbortSignal.timeout(35000),body:JSON.stringify({profileId:id})});
   if(result.status!==429||attempt===2)break;
   await sleep(Math.max(1000,Math.min(60000,(Number(result.headers.get('Retry-After'))||15)*1000)));
  }
  const data=await result.json();
  if(!result.ok)throw Error(result.status+' '+(data.error??'Error'));
  console.log(JSON.stringify({profileId:id,variables:Object.keys(data.profile).filter(key=>data.profile[key]!==null),careerCount:data.careerCount,recommendations:data.recommendations,providerTokens:data.tokens,serverLatencyMs:data.latencyMs,clientElapsedMs:Math.round(performance.now()-started)}));
 }catch(error){process.exitCode=1;console.log(JSON.stringify({profileId:id,error:error.message,clientElapsedMs:Math.round(performance.now()-started)}));}
}
