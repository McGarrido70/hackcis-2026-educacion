import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCsv} from './csv.ts';
import {loadCareers,loadSamples,subjects} from './model.ts';
import {chapters,chapterLead,profileFrom,questions} from './interview.ts';
import {mockRecommendations} from './recommend.ts';
import {missionRegistry} from './bridge.ts';

const read=name=>readFileSync(new URL('./data/manantial-'+name+'.csv',import.meta.url),'utf8');
const careers=loadCareers(read('carreras')),samples=loadSamples(read('perfiles'));
assert.equal(careers.length,40);
assert.equal(new Set(careers.map(c=>c.id)).size,40);
assert.equal(samples.length,10);
assert.equal(new Set(samples.map(p=>p.id)).size,10);
assert.equal(careers.find(c=>c.id==='C21')?.nombre,'Derecho');
assert.equal(careers.find(c=>c.id==='C11')?.nombre,'Medicina Humana');
assert.equal(missionRegistry.C11.story,'sintoma-invisible');
assert.equal(missionRegistry.C21.story,'expediente-027-v3');
assert.equal(careers.find(c=>c.id==='C01')?.nombre,'Ingeniería de Sistemas');
assert.equal(missionRegistry.C01.story,'protocolo-cero');
assert.equal(careers.find(c=>c.id==='C22')?.nombre,'Ciencias de la Comunicación');
assert.equal(missionRegistry.C22.story,'noticia-nadie-publico');
assert.equal(careers.find(c=>c.id==='C13')?.nombre,'Psicología');
assert.equal(missionRegistry.C13.story,'detras-del-silencio');
assert.equal(careers.find(c=>c.id==='C17')?.nombre,'Contabilidad');
assert.equal(missionRegistry.C17.story,'numeros-fantasma');
assert.equal(careers.find(c=>c.id==='C18')?.nombre,'Economía');
assert.equal(missionRegistry.C18.story,'precio-de-sobrevivir');
assert.equal(careers.find(c=>c.id==='C25')?.nombre,'Arquitectura');
assert.equal(missionRegistry.C25.story,'los-planos-del-olvido');
assert.equal(careers.find(c=>c.id==='C07')?.nombre,'Ingeniería Civil');
assert.equal(missionRegistry.C07.story,'cimientos-de-la-verdad');
assert.equal(careers.find(c=>c.id==='C06')?.nombre,'Ingeniería Industrial');
assert.equal(missionRegistry.C06.story,'fabrica-que-nunca-duerme');
assert.equal(careers.find(c=>c.id==='C24')?.nombre,'Trabajo Social');
assert.equal(missionRegistry.C24.story,'barrio-nadie-escuchaba');
assert.equal(careers.find(c=>c.id==='C12')?.nombre,'Enfermería');
assert.equal(missionRegistry.C12.story,'horas-nadie-veia');
assert.equal(careers.find(c=>c.id==='C34')?.nombre,'Enfermería Técnica');
assert.equal(missionRegistry.C34.story,'pacientes-habitacion-siete');
assert.equal(careers.find(c=>c.id==='C15')?.nombre,'Nutrición y Dietética');
assert.equal(missionRegistry.C15.story,'alimento-detras-etiqueta');
assert.equal(careers.find(c=>c.id==='C14')?.nombre,'Odontología');
assert.equal(missionRegistry.C14.story,'misterio-sonrisas-perdidas');
assert.equal(careers.find(c=>c.id==='C03')?.nombre,'Ingeniería de Software');
assert.equal(missionRegistry.C03.story,'codigo-nadie-comprendia');
assert.equal(careers.find(c=>c.id==='C02')?.nombre,'Ciencia de Datos');
assert.equal(missionRegistry.C02.story,'patron-invisible');
assert.equal(careers.find(c=>c.id==='C04')?.nombre,'Ciberseguridad');
assert.equal(missionRegistry.C04.story,'proyecto-centinela');
assert.equal(careers.find(c=>c.id==='C27')?.nombre,'Desarrollo de Software');
assert.equal(missionRegistry.C27.story,'aplicacion-mil-problemas');
assert.equal(careers.find(c=>c.id==='C28')?.nombre,'Redes y Computación en la Nube');
assert.equal(missionRegistry.C28.story,'ciudad-desconectada');
assert.equal(careers.find(c=>c.id==='C29')?.nombre,'Soporte de Tecnologías de la Información');
assert.equal(missionRegistry.C29.story,'misterio-error-404');
assert.equal(careers.find(c=>c.id==='C30')?.nombre,'Diseño y Desarrollo Web');
assert.equal(missionRegistry.C30.story,'pagina-nadie-visitaba');
assert.equal(careers.find(c=>c.id==='C31')?.nombre,'Electrónica y Automatización Industrial');
assert.equal(missionRegistry.C31.story,'fabrica-inteligente');
assert.equal(careers.find(c=>c.id==='C32')?.nombre,'Mecatrónica Automotriz');
assert.equal(missionRegistry.C32.story,'automovil-del-manana');
assert.equal(questions.length,16);
assert.equal(new Set(questions.map(q=>q.chapter)).size,6);
assert.equal(chapterLead.length,chapters.length);
assert.deepEqual(readCsv('\ufeffid,dato\r\n1,"título; uno, dos ""tres"""'),[{id:'1',dato:'título; uno, dos "tres"'}]);
const profile=profileFrom({avatar:'sol',alias:'Astral',step:0,answers:{
  age:'Otra edad','age-extra':'18',city:'Otra ciudad','city-extra':'Tacna',interests:['Debatir y defender ideas'],
  'grades-Comunicación':'AD',favorites:['Comunicación'],career:'Derecho'
}});
assert.equal(profile.apodo,'Astral');
assert.equal(profile.ciudad,'Tacna');
assert.equal(profile.edad,18);
assert.equal(profile['nota_Comunicación'],'AD');
assert.equal(profile['nota_Matemática'],null);
assert.equal(profile.presupuesto_mensual_soles,null);
assert.equal((await mockRecommendations.recommend(profile,careers))[0].careerId,'C21');
for(const sample of samples){
  assert.equal(subjects.filter(s=>Object.hasOwn(sample,'nota_'+s)).length,7);
  const recs=await mockRecommendations.recommend(sample,careers);
  assert.equal(new Set(recs.map(r=>r.careerId)).size,3);
  assert.ok(recs.every(r=>careers.some(c=>c.id===r.careerId)&&r.reason));
}
console.log('40 carreras, diez perfiles, entrevista, CSV y recomendaciones verificados.');

{
const {exploration,museumProgress}=await import('./museumProgress.ts');
const {fresh,persist,load,currentStory}=await import('../game/state.ts');
const ids=careers.map(c=>c.id).sort(),registryIds=Object.keys(missionRegistry).sort();
assert.deepEqual(registryIds,ids);
assert.equal(new Set(Object.values(missionRegistry).map(row=>row.story)).size,40);
const campaignSource=readFileSync(new URL('../game/campaign.ts',import.meta.url),'utf8');
const loaders=[...campaignSource.matchAll(/^  (C\d{2}):[\s\S]*?import\('\.\/stories\/([^']+)\.json'\)/gm)];
assert.deepEqual(loaders.map(row=>row[1]).sort(),ids);
const previousLocation=globalThis.location,previousStorage=globalThis.localStorage;
const entries=new Map();
globalThis.localStorage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key)};
for(const [,id,filename] of loaders){
 const story=missionRegistry[id].story;
 const source=JSON.parse(readFileSync(new URL('../game/stories/'+filename+'.json',import.meta.url),'utf8'));
 assert.equal(source.id,story);
 assert.ok(source.missions.length>0);
 globalThis.location={search:'?juego=1&mision='+id};
 assert.equal(currentStory(),story);
 const save={...fresh('iris'),alias:id,mission:1,evidence:['e1']};
 assert.ok(persist(save,false,story));
}
for(const [id,record] of Object.entries(missionRegistry))assert.equal(load(false,record.story).alias,id);
const record=missionRegistry.C40;
persist({...load(false,record.story),ending:'historias',tourismChoices:{itinerario:['1:550','2:620']}},false,record.story);
const progress=museumProgress(careers);
assert.equal(progress.entries.length,40);
assert.equal(progress.explored,40);
assert.equal(progress.completed,1);
assert.equal(progress.pending,39);
assert.equal(progress.activities,40);
assert.equal(progress.projects,1);
assert.equal(museumProgress(careers,true).explored,0);
const archive=exploration(load(false,record.story));
persist({...fresh('iris'),priorExploration:archive},false,record.story);
assert.equal(museumProgress(careers).completed,1);
assert.equal(museumProgress(careers).projects,1);
globalThis.location=previousLocation;
globalThis.localStorage=previousStorage;
console.log('Integración global: 40 carreras, 40 historias, 40 cargas diferidas y espacios de guardado independientes verificados.');
}

{
const {defaultAppearance,drawAvatar}=await import('./appearance.ts');
const art=[];
const avatar={...defaultAppearance('iris'),style:4,accessory:3};
drawAvatar((...rect)=>art.push(rect),avatar,true,1);
assert.ok(art.some(rect=>rect[4]===avatar.top&&rect[2]===24));
assert.ok(art.some(rect=>rect[4]===avatar.accent));
const {default:handler}=await import('../../api/nova.js');
const call=async req=>{
 const response={code:0,body:null,setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 await handler(req,response);return response.code;
};
assert.equal(await call({method:'GET'}),405);
const savedKey=process.env.GROQ_API_KEY,savedToken=process.env.GROQ_DEMO_TOKEN,savedProvider=process.env.NOVA_PROVIDER;
process.env.NOVA_PROVIDER='groq';
try{
 delete process.env.GROQ_API_KEY;
 assert.equal(await call({method:'POST',headers:{}}),503);
 process.env.GROQ_API_KEY='test-placeholder';
 process.env.GROQ_DEMO_TOKEN='test-mechanism-token';
 assert.equal(await call({method:'POST',headers:{authorization:'Bearer invalid'}}),401);
 const headers={authorization:'Bearer test-mechanism-token'};
 assert.equal(await call({method:'POST',headers,body:{profileId:samples[0].id,personalText:'invalid extra field'}}),400);
 assert.equal(await call({method:'POST',headers,body:{profileId:'unknown'}}),400);
}finally{
 if(savedProvider===undefined)delete process.env.NOVA_PROVIDER;else process.env.NOVA_PROVIDER=savedProvider;
 if(savedKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=savedKey;
 if(savedToken===undefined)delete process.env.GROQ_DEMO_TOKEN;else process.env.GROQ_DEMO_TOKEN=savedToken;
}
console.log('NextYou: avatar por capas y restricciones de la demo verificadas sin contactar a Groq.');
}
