import {timingSafeEqual} from 'node:crypto';
import {datasets,extractProfile} from '../server/nova-profile.js';
import {evaluateInputGuardrails,normalizeText,sanitizeOutput} from '../server/rumbo/guardrails.ts';
import {cleanControlChars} from '../server/rumbo/security.ts';
import {localRecommendations} from '../src/orientador/recommend.ts';
import {rumboDemoQuestions} from '../src/orientador/rumboDemo.ts';

const limits={native:{recent:[],active:0},proxy:{recent:[],active:0}};
const contextual=/^(¿?(y (el |la |los |las )?)?(costos?|precios?|requisitos?|duración|salidas|matemática|cuánto|cuál|por qué|cómo|qué habilidades?)[? .]*$)/i;
export async function handleRumbo(req,res,native){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'});
 const endpoint=native?null:process.env.RUMBO_WORKER_URL,secret=native?native.secret:process.env.NOVA_DEMO_TOKEN;
 const body=req.body;
 const publicDemo=native?.publicDemo&&typeof body?.profileId==='string'&&/^P(?:0[1-9]|10)$/.test(body.profileId)&&
  rumboDemoQuestions.includes(body.question)&&Object.keys(body).length===2;
 if((!native&&!endpoint)||(!publicDemo&&!native?.teamAuthorized&&(!secret||secret.length<16)))return res.status(503).json({error:'La IA pública solo admite las preguntas de la demo con perfiles ficticios.'});
 const supplied=Buffer.from(String(req.headers.authorization??''));
 const expected=Buffer.from('Bearer '+secret);
 if(!publicDemo&&!native?.teamAuthorized&&(supplied.length!==expected.length||!timingSafeEqual(supplied,expected)))return res.status(401).json({error:'Acceso de demostración requerido.'});
 if(!body||Object.keys(body).some(key=>!['profileId','question','context'].includes(key))||!/^P(?:0[1-9]|10)$/.test(body.profileId??'')||typeof body.question!=='string'||body.question.length>600)
  return res.status(400).json({error:'Usa un perfil ficticio oficial y una pregunta de hasta 600 caracteres.'});
 const guard=evaluateInputGuardrails(body.question);
 const short=contextual.test(body.question.trim());
 if(!guard.allowed&&!(short&&guard.reason==='off_topic'))return res.status(422).json({error:guard.refusalMessage});
 const context=typeof body.context==='string'&&['costos','duración','requisitos','salidas','comparación'].includes(body.context)?body.context:'comparación';
 const question=short||normalizeText(body.question).startsWith('y ')?'Sobre '+context+' en las carreras recomendadas: '+body.question:body.question;
 let url;
 if(!native){
 try{url=new URL(endpoint);}catch{return res.status(503).json({error:'URL de Rumbo inválida.'});}
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/api/chat'||url.search||url.hash)return res.status(503).json({error:'Configura la URL HTTPS autorizada de /api/chat.'});
 }
 const now=Date.now();
 const limit=limits[native?'native':'proxy'];
 limit.recent=limit.recent.filter(time=>now-time<60000);
 if(limit.active>=2||limit.recent.length>=12)return res.status(429).json({error:'Rumbo está ocupado. Intenta en unos segundos.'});
 limit.recent.push(now);limit.active++;
 try{
  const {careers,profiles}=native?.records??await datasets(),sample=profiles.find(p=>p.id===body.profileId);
  if(!sample)return res.status(400).json({error:'Perfil ficticio desconocido.'});
  const recommendations=await localRecommendations.recommend(sample,careers);
  const info=extractProfile(sample);
  const profile={intereses:info.intereses,fortalezas:info.fortalezas,presupuesto:info.presupuesto_mensual_soles,preferencia:info.preferencia,preocupacion:info.preocupacion,
   notas:Object.fromEntries(Object.entries(info).filter(([key,value])=>key.startsWith('nota_')&&value).map(([key,value])=>[key.slice(5),value]))};
  const started=performance.now();
  let result;
  if(native){
   result=await native.run({profile,question,recommendations,careers,context});
  }else{
   const headers={'Content-Type':'application/json'};
   if(process.env.RUMBO_WORKER_TOKEN)headers.Authorization='Bearer '+process.env.RUMBO_WORKER_TOKEN;
   const response=await fetch(url,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(18000),body:JSON.stringify({
     ...(process.env.RUMBO_WORKER_TOKEN?{profileId:sample.id,question:body.question,context}:{profile,question,report:{top3:recommendations.map(({careerId})=>({career:{id:careerId},total:0}))}})
   })});
  if(!response.ok)return res.status(response.status===429?429:502).json({error:'El Worker de Rumbo rechazó la consulta. El explorador local sigue disponible.'});
   result=await response.json();
  }
  if(result.blocked)return res.status(422).json({error:'Rumbo solo atiende consultas vocacionales sin datos personales.'});
  if(result.provider!=='workers-ai')return res.status(502).json({error:'El Worker no devolvió una respuesta de Cloudflare Workers AI.'});
  const reply=typeof result.reply==='string'&&result.reply.trim()&&result.reply.length<=1800?sanitizeOutput(cleanControlChars(result.reply,1800),true):'';
  if(!reply||reply.length>2000)return res.status(502).json({error:'Rumbo devolvió una respuesta inválida.'});
  return res.status(200).json({reply,source:'workers-ai',latencyMs:Math.round(performance.now()-started)});
 }catch{return res.status(502).json({error:'No se pudo conectar con el Worker autorizado de Rumbo.'});}
 finally{limit.active--;}
}

export default function rumbo(req,res){return handleRumbo(req,res);}
