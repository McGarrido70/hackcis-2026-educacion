import type { Career, StudentProfile } from './model.ts';

export type Recommendation={careerId:string;reason:string;matchedStrengths?:string[];develop?:string;affordability?:string;evidence?:{label:string;value:string|number|string[]|null}[];catalogEvidence?:string[]};
export interface RecommendationService{
  recommend(profile:StudentProfile,catalog:Career[]):Promise<Recommendation[]>;
}
export type AgentRequest=(input:{profile:StudentProfile;catalog:Career[]})=>Promise<unknown>;

// Inject the future transport here. The application currently selects the local mock.
export function adaptAgent(request:AgentRequest):RecommendationService{
  return {
    async recommend(profile,catalog){
      const result=await request({profile,catalog});
      if(!Array.isArray(result))throw new Error('Respuesta de recomendaciones inválida.');
      const known=new Set(catalog.map(c=>c.id));
      const found=new Set<string>();
      const recommendations:Recommendation[]=[];
      for(const value of result){
        if(typeof value?.careerId!=='string'||typeof value?.reason!=='string')continue;
        const {careerId,reason}=value;
        if(!known.has(careerId)||found.has(careerId)||!reason.trim())continue;
        recommendations.push({careerId,reason:reason.trim()});
        found.add(careerId);
        if(recommendations.length===3)break;
      }
      if(recommendations.length!==3)throw new Error('Se requieren tres recomendaciones válidas del catálogo.');
      return recommendations;
    }
  };
}
