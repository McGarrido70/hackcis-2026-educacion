import {defineConfig,loadEnv} from 'vite';
import nova from './api/nova.js';
import rumbo from './api/rumbo.js';

export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),['GROQ_','OPENAI_','NOVA_','CLOUDFLARE_','RUMBO_']);
 for(const [key,value] of Object.entries(env))process.env[key]??=value;
 function installNova(server){
   for(const [route,handler] of [['/api/nova',nova],['/api/rumbo',rumbo]])server.middlewares.use(route,async(req,res)=>{
    const reply={write:chunk=>res.write(chunk),end:chunk=>res.end(chunk),setHeader:(key,value)=>res.setHeader(key,value),status(code){res.statusCode=code;return this;},json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));}};
    try{
     if(route==='/api/rumbo'&&!req.headers.authorization){
      const loopback=['127.0.0.1','::1','::ffff:127.0.0.1'];
      const host=req.headers.host??'';
      const origin=req.headers.origin;
      if(loopback.includes(req.socket.remoteAddress)&&loopback.includes(req.socket.localAddress)&&
        /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)&&origin==='http://'+host&&process.env.NOVA_DEMO_TOKEN){
       req.headers.authorization='Bearer '+process.env.NOVA_DEMO_TOKEN;
      }
     }
     if(req.method==='POST'){
      let size=0;const chunks=[];
      for await(const chunk of req){size+=chunk.length;if(size>1250000){reply.status(413).json({error:'Solicitud demasiado grande.'});return;}chunks.push(chunk);}
      try{req.body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{reply.status(400).json({error:'Solicitud inválida.'});return;}
     }
     await handler(req,reply);
    }catch{if(!res.headersSent)reply.status(500).json({error:'No se pudo conectar con el servidor local de Nova.'});}
   });
 }
 return {plugins:[{name:'nextyou-local-nova',configureServer:installNova,configurePreviewServer:installNova}]};
});
