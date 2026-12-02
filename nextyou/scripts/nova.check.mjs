import assert from 'node:assert/strict';
import handler from '../api/nova.js';
import {datasets,extractProfile,evaluateCareers,fields,validateRecommendations} from '../server/nova-profile.js';

const {profiles,careers}=await datasets();
assert.equal(profiles.length,10);
assert.equal(careers.length,40);
const environment={...process.env};
process.env.NOVA_PROVIDER='openai';
process.env.OPENAI_API_KEY='test-key';
process.env.NOVA_DEMO_TOKEN='fictional-demo-test-secret';
process.env.GROQ_API_KEY='test-key';
process.env.GROQ_DEMO_TOKEN='fictional-demo-test-secret';
const originalFetch=globalThis.fetch;
let calls=0;
let invalid=false;
let blocked=false,blockOutput=false,moderations=0;
function request(body,authorization='Bearer fictional-demo-test-secret'){
 const res={statusCode:0,headers:{},body:null,setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}};
 return handler({method:'POST',headers:{authorization},body},res).then(()=>res);
}
globalThis.fetch=async (url,options)=>{
 const body=JSON.parse(options.body);
 if(url.endsWith('/moderations')){
  moderations++;
  assert.equal(body.model,'omni-moderation-latest');
  return Response.json({results:[{flagged:blocked||blockOutput&&moderations%2===0}]});
 }
 calls++;
 assert.equal(url,'https://api.openai.com/v1/responses');
 assert.equal(body.model,'gpt-6.1-terra');
 assert.equal(body.store,false);
 const openAiResponse=(value,tokens)=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(value)}]}],usage:{total_tokens:tokens}});
 const input=JSON.parse(body.input);
 if(input.remaining){
  assert.equal(input.evaluated,undefined);
  return openAiResponse({field:input.remaining.at(-1),question:'¿Qué sabes de este dato?'},90);
 }
 assert.equal(input.evaluated.length,40);
 assert.equal(Object.hasOwn(input.facts,'avatar'),false);
 const key=Object.keys(input.facts).find(k=>input.facts[k]!=null&&['intereses','fortalezas','preferencia'].includes(k));
 const recommendations=input.evaluated.slice(0,3).map(({career})=>({careerId:career.id,reason:'Explicación para la prueba.',develop:'Explorar la materia.',evidence:[key],catalogEvidence:[career.area]}));
 if(invalid)recommendations[1].careerId=recommendations[0].careerId;
 return openAiResponse({recommendations},500);
};
try{
 for(const sample of profiles){
  const facts=extractProfile(sample);
  assert.equal(Object.keys(facts).length,Object.keys(fields).length);
  const evaluated=evaluateCareers(facts,careers);
  assert.equal(new Set(evaluated.map(row=>row.career.id)).size,40);
  assert.throws(()=>validateRecommendations({recommendations:[]},facts,evaluated));
  const output=await request({profileId:sample.id});
  assert.equal(output.statusCode,200,sample.id);
  assert.equal(output.body.recommendations.length,3);
  assert.equal(output.body.careerCount,40);
  assert.equal(output.body.tokens,500);
  assert.ok(output.body.latencyMs>=0);
 }
 invalid=true;
 assert.equal((await request({profileId:profiles[0].id})).statusCode,502);
 invalid=false;
 const profileId=profiles[0].id;
 const first=await request({profileId,action:'turn'});
 assert.equal(first.statusCode,200);
 assert.equal((await request({profileId,action:'turn',session:first.body.session+'x',answer:'skip'})).statusCode,400);
 assert.equal((await request({profileId:profiles[1].id,action:'turn',session:first.body.session,answer:'skip'})).statusCode,400);
 const next=await request({profileId,action:'turn',session:first.body.session,answer:'reveal'});
 assert.equal(next.statusCode,200);
 assert.notEqual(next.body.field,first.body.field);
 assert.deepEqual(next.body.memory.facts[first.body.field],first.body.officialAnswer);
 const third=await request({profileId,action:'turn',session:next.body.session,answer:'skip'});
 assert.equal(third.statusCode,200);
 assert.deepEqual(third.body.memory.skipped,[next.body.field]);
 assert.equal((await request({profileId,action:'turn',answer:'personal data'})).statusCode,400);
 assert.equal((await request({profileId,action:'transcribe'})).statusCode,400);
 assert.equal(calls,14);
 assert.equal(moderations,28);
 blockOutput=true;
 assert.equal((await request({profileId,action:'turn'})).statusCode,422);
 blockOutput=false;blocked=true;
 assert.equal((await request({profileId,action:'turn'})).statusCode,422);
 assert.equal(calls,15);
 const publicAttempt=await request({action:'turn',answer:'texto real'});
 assert.equal(publicAttempt.statusCode,400);
}finally{
 globalThis.fetch=originalFetch;
 for(const key of ['GROQ_API_KEY','GROQ_DEMO_TOKEN','NOVA_PROVIDER','OPENAI_API_KEY','NOVA_DEMO_TOKEN']){
  if(environment[key]===undefined)delete process.env[key];else process.env[key]=environment[key];
 }
}
console.log('Nova: 10 perfiles × 40 carreras, memoria firmada, evidencia y telemetría verificados con transporte de prueba.');

const {safeQuestion,safeTopics}=await import('../src/orientador/novaLocalSafety.ts');
assert.deepEqual(safeTopics(['Programación', 'Economía', 'correo privado']),['programación','economía']);
assert.equal(safeQuestion('¿Qué proyecto te gustaría crear?'),'¿Qué proyecto te gustaría crear?');
assert.equal(safeQuestion('¿Cuál es tu dirección y teléfono?'),null);
assert.equal(safeQuestion('Hola. ¿Qué proyecto te gustaría crear?'),null);

assert.equal(safeQuestion('¿Qué habilidad te ayuda a programar?'),'¿Qué habilidad te ayuda a programar?');

{
 const {complete,cloudflareModel}=await import('../server/nova-provider.js');
 const saveFetch=globalThis.fetch;
 const chunks=['data: {"response":"{\\"field\\":\\"intereses\\","}\n','\ndata: {"response":"\\"question\\":\\"¿Qué disfrutas aprender?\\"}","usage":{"total_tokens":70}}\n\ndata: [DONE]\n\n'];
 const fixture={provider:'cloudflare',system:'Nova',instruction:'Ask one question.',input:{remaining:['intereses']},key:'fixture',account:'a'.repeat(32),max:100};
 try{
  globalThis.fetch=async(url,options)=>{
   assert.ok(url.endsWith('/ai/run/'+cloudflareModel));
   const request=JSON.parse(options.body);
   assert.equal(request.stream,true);
   assert.equal(request.max_tokens,100);
   return new Response(new ReadableStream({start(stream){
    for(const chunk of chunks)stream.enqueue(new TextEncoder().encode(chunk));
    stream.close();
   }}),{headers:{'Content-Type':'text/event-stream'}});
  };
  const result=await complete(fixture);
  assert.deepEqual(result,{value:{field:'intereses',question:'¿Qué disfrutas aprender?'},tokens:70});
  chunks[1]=chunks[1].replace('data: [DONE]','');
  await assert.rejects(complete(fixture),/Incomplete Cloudflare stream/);
 }finally{globalThis.fetch=saveFetch;}
}

{
 const prior={...process.env},originalFetch=globalThis.fetch;
 const {cloudflareModel}=await import('../server/nova-provider.js');
 Object.assign(process.env,{NOVA_PROVIDER:'cloudflare',CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'fixture',NOVA_DEMO_TOKEN:'fictional-demo-test-secret'});
 try{
  globalThis.fetch=async(url,options)=>{
   assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+'a'.repeat(32)+'/ai/run/'+cloudflareModel);
   const {messages}=JSON.parse(options.body);
   const {evaluated}=JSON.parse(messages[1].content);
   assert.equal(evaluated.length,40);
   const recommendations=evaluated.slice(0,3).map(({career})=>({careerId:career.id,reason:'Explicación para la prueba.',develop:'Explora el área.',evidence:['intereses'],catalogEvidence:[career.area]}));
   return new Response('data: '+JSON.stringify({response:JSON.stringify(recommendations)})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
  };
  const result=await request({profileId:profiles[0].id});
  assert.equal(result.statusCode,200);
  assert.equal(result.body.recommendations.length,3);
 }finally{
  globalThis.fetch=originalFetch;
  for(const key of ['NOVA_PROVIDER','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_API_TOKEN','NOVA_DEMO_TOKEN']){
   if(prior[key]===undefined)delete process.env[key];else process.env[key]=prior[key];
  }
 }
}

{
 const {default:rumbo}=await import('../api/rumbo.js');
 const {localRecommendations}=await import('../src/orientador/recommend.ts');
 const originalFetch=globalThis.fetch,oldUrl=process.env.RUMBO_WORKER_URL,oldToken=process.env.NOVA_DEMO_TOKEN;
 let sent=0;
 process.env.RUMBO_WORKER_URL='https://rumbo.example.workers.dev/api/chat';
 process.env.NOVA_DEMO_TOKEN='fictional-demo-test-secret';
 const request=async body=>{
  const res={statusCode:0,body:null,setHeader(){},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}};
  await rumbo({method:'POST',headers:{authorization:'Bearer fictional-demo-test-secret'},body},res);return res;
 };
 try{
  assert.equal((await request({profileId:'P01',question:'Mi correo es prueba@example.com'})).statusCode,422);
  assert.equal((await request({profileId:'local',question:'¿Cuánto cuesta?'})).statusCode,400);
  globalThis.fetch=async (url,req)=>{
   sent++;
   assert.equal(new URL(url).pathname,'/api/chat');
   assert.equal(req.headers.Origin,undefined);
   const input=JSON.parse(req.body);
   assert.equal(input.report.top3.length,3);
   assert.equal(input.profile.apodo,undefined);
   assert.equal(input.profile.ciudad,undefined);
   assert.match(input.question,/costos/);
   return Response.json({provider:'workers-ai',reply:'Consulta la pensión de referencia del catálogo.'});
  };
  for(const profile of profiles){
   const recommendations=await localRecommendations.recommend(profile,careers);
   assert.equal(new Set(recommendations.map(row=>row.careerId)).size,3);
   assert.ok(recommendations.every(row=>careers.some(c=>c.id===row.careerId)));
   const result=await request({profileId:profile.id,question:'¿Y el costo?',context:'costos'});
   assert.equal(result.statusCode,200,profile.id);
   assert.equal(result.body.source,'workers-ai');
  }
  assert.equal(sent,10);
 }finally{
  globalThis.fetch=originalFetch;
  if(oldUrl===undefined)delete process.env.RUMBO_WORKER_URL;else process.env.RUMBO_WORKER_URL=oldUrl;
  if(oldToken===undefined)delete process.env.NOVA_DEMO_TOKEN;else process.env.NOVA_DEMO_TOKEN=oldToken;
 }
}
{
 const {createRumboWorker,model}=await import('../server/rumbo/worker.js');
 const worker=createRumboWorker({careers,profiles}),url='https://nextyou.example/api/rumbo';
 const key='fictional-worker-test-secret';
 let calls=0;
 const env={NOVA_DEMO_TOKEN:key,AI:{async run(selected,payload){
  calls++;
  assert.equal(selected,model);
  assert.equal(payload.max_tokens,320);
  assert.match(payload.messages[0].content,/TOP 3 CAMINOS VERIFICADOS/);
  assert.match(payload.messages[0].content,/Tema anterior: costos/);
  assert.doesNotMatch(payload.messages[0].content,/Aventurero P\d\d/);
  return {response:'Puedes comparar la pensión de referencia de las tres carreras.'};
 }}};
 const invoke=(body,opts={})=>worker.fetch(new Request(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,...opts},body:JSON.stringify(body)}),env);
 const health=await worker.fetch(new Request('https://nextyou.example/api/health'),env);
 assert.equal((await health.json()).bindingConfigured,true);
 assert.equal((await invoke({profileId:'P01',question:'¿Y el costo?'},{Origin:'https://otro.example'})).status,403);
 assert.equal((await invoke({profileId:'P01',question:'¿Y el costo?'},{Authorization:'Bearer incorrecto'})).status,401);
 assert.equal((await invoke({profileId:'local',question:'¿Y el costo?'})).status,400);
 for(const profile of profiles){
  const response=await invoke({profileId:profile.id,question:'¿Y el costo?',context:'costos'});
  assert.equal(response.status,200,profile.id);
  assert.equal((await response.json()).source,'workers-ai');
 }
 assert.equal(calls,10);
}
