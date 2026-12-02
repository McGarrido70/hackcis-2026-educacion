import {createPublicKey,verify} from 'node:crypto';

export async function teamAccess(request,env){
 const team=env.RUMBO_ACCESS_TEAM,audience=env.RUMBO_ACCESS_AUD;
 if(!team||!audience||!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team))return false;
 const token=request.headers.get('Cf-Access-Jwt-Assertion');
 if(!token||token.length>8192)return false;
 try{
  const parts=token.split('.');
  if(parts.length!==3||!parts.every(part=>/^[a-zA-Z0-9_-]+$/.test(part)))return false;
  const [header,claims]=parts.slice(0,2).map(part=>JSON.parse(Buffer.from(part,'base64url').toString()));
  const issuer='https://'+team,now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.iss!==issuer||
     !Array.isArray(claims.aud)||!claims.aud.includes(audience)||!Number.isFinite(claims.exp)||claims.exp<=now||
     (claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>now))||typeof claims.email!=='string')return false;
  const response=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});
  if(!response.ok)return false;
  const {keys}=await response.json();
  const key=keys?.find(entry=>entry.kid===header.kid&&entry.kty==='RSA');
  return !!key&&verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),createPublicKey({key,format:'jwk'}),Buffer.from(parts[2],'base64url'));
 }catch{return false;}
}
