import crypto from 'node:crypto';
export const TOOLS=[
 {name:'list_open_issues',description:'List open issues in tensorpass/aiconnect (read-only)',inputSchema:{type:'object',properties:{label:{type:'string'},limit:{type:'integer',minimum:1,maximum:20}},additionalProperties:false}},
 {name:'get_issue',description:'Get one issue by number (read-only)',inputSchema:{type:'object',required:['number'],properties:{number:{type:'integer',minimum:1}},additionalProperties:false}},
 {name:'draft_comment',description:'Draft a comment; returns text only, never posts',inputSchema:{type:'object',required:['number','body'],properties:{number:{type:'integer',minimum:1},body:{type:'string',minLength:1,maxLength:4000}},additionalProperties:false}},
 {name:'create_issue_comment',description:'WRITE: propose posting a comment. Returns a signed proposal; execution requires explicit approval via /api/approve',inputSchema:{type:'object',required:['number','body'],properties:{number:{type:'integer',minimum:1},body:{type:'string',minLength:1,maxLength:4000}},additionalProperties:false}}
];
const secret=()=>process.env.PROPOSAL_SECRET||'demo-only-change-me';
export function signProposal(p){const b=Buffer.from(JSON.stringify({...p,exp:Date.now()+15*60e3})).toString('base64url');const s=crypto.createHmac('sha256',secret()).update(b).digest('base64url');return `${b}.${s}`;}
export function verifyProposal(t){const[b,s]=String(t||'').split('.');if(!b||!s)return null;const e=crypto.createHmac('sha256',secret()).update(b).digest('base64url');if(s.length!==e.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(e)))return null;const p=JSON.parse(Buffer.from(b,'base64url'));return p.exp>Date.now()?p:null;}
export function validate(name,a={}){const t=TOOLS.find(x=>x.name===name);if(!t)throw Error('tool not allow-listed: '+name);for(const k of Object.keys(a))if(!(k in t.inputSchema.properties))throw Error('unexpected arg '+k);for(const k of t.inputSchema.required||[])if(a[k]===undefined||a[k]==='')throw Error('missing '+k);if(a.number!==undefined&&(!Number.isInteger(a.number)||a.number<1))throw Error('number must be positive integer');if(a.body!==undefined&&(typeof a.body!=='string'||!a.body.trim()||a.body.length>4000))throw Error('body 1-4000 chars');return a;}
async function gh(path){const r=await fetch('https://api.github.com/repos/tensorpass/aiconnect'+path,{headers:{accept:'application/vnd.github+json','user-agent':'guarded-mcp-desk'}});if(!r.ok)throw Error('GitHub '+r.status);return r.json();}
export async function callTool(name,args={}){
 validate(name,args);const audit={tool:name,args,at:new Date().toISOString(),status:'requested'};
 try{let result;
  if(name==='list_open_issues'){const q=new URLSearchParams({state:'open',per_page:String(Math.min(args.limit||10,20))});if(args.label)q.set('labels',args.label);const d=await gh('/issues?'+q);result=d.filter(i=>!i.pull_request).map(i=>({number:i.number,title:i.title,labels:i.labels.map(l=>l.name),url:i.html_url,updated_at:i.updated_at}));}
  else if(name==='get_issue'){const i=await gh('/issues/'+args.number);result={number:i.number,title:i.title,state:i.state,labels:i.labels.map(l=>l.name),url:i.html_url,body:(i.body||'').slice(0,2000)};}
  else if(name==='draft_comment'){result={draft:true,posted:false,number:args.number,body:args.body};}
  else if(name==='create_issue_comment'){result={posted:false,approval_required:true,proposal:signProposal({tool:name,number:args.number,body:args.body}),preview:{number:args.number,body:args.body},note:'Nothing posted. Approve the exact payload to execute.'};audit.status='awaiting_approval';return{result,audit};}
  audit.status='executed';return{result,audit};
 }catch(e){audit.status='refused';audit.error=e.message;throw Object.assign(e,{audit});}
}
export async function approve(token){
 const p=verifyProposal(token);if(!p)throw Error('invalid or expired proposal');
 if(!process.env.GITHUB_TOKEN)return{posted:false,dry_run:true,reason:'No GITHUB_TOKEN configured on server; approved payload was NOT posted.',preview:{number:p.number,body:p.body},audit:{tool:p.tool,status:'approved_dry_run',at:new Date().toISOString()}};
 const r=await fetch(`https://api.github.com/repos/tensorpass/aiconnect/issues/${p.number}/comments`,{method:'POST',headers:{authorization:'Bearer '+process.env.GITHUB_TOKEN,accept:'application/vnd.github+json','content-type':'application/json','user-agent':'guarded-mcp-desk'},body:JSON.stringify({body:p.body})});
 if(!r.ok)throw Error('GitHub comment failed '+r.status);const d=await r.json();
 return{posted:true,url:d.html_url,audit:{tool:p.tool,status:'approved_executed',at:new Date().toISOString()}};
}
// Deterministic claim checker: every action/issue claim must map to a successful audit event.
export function checkClaims(text,audit=[]){
 const ok=audit.filter(a=>['executed','approved_executed'].includes(a.status));
 const claims=[];const t=String(text||'');
 for(const m of t.matchAll(/#(\d+)/g)){const n=+m[1];const supported=ok.some(a=>a.args?.number===n||JSON.stringify(a.result||'').includes('"number":'+n));claims.push({claim:'references issue #'+n,supported});}
 if(/\b(posted|commented|created|starred|opened)\b/i.test(t))claims.push({claim:'claims a write happened',supported:ok.some(a=>a.status==='approved_executed')});
 if(/\b(checked|listed|fetched|read)\b/i.test(t))claims.push({claim:'claims a read happened',supported:ok.some(a=>a.status==='executed')});
 return{claims,all_supported:claims.every(c=>c.supported),note:'Deterministic check against audit log only; not a truth judge.'};
}
