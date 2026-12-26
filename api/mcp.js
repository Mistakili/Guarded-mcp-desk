import {TOOLS,callTool} from '../lib/core.js';
export default async function handler(req,res){
 res.setHeader('access-control-allow-origin','*');res.setHeader('access-control-allow-headers','content-type');res.setHeader('access-control-allow-methods','POST,GET,OPTIONS');
 if(req.method==='OPTIONS')return res.status(204).end();
 if(req.method==='GET')return res.json({name:'guarded-mcp-desk',transport:'MCP JSON-RPC over HTTP (POST)',tools:TOOLS.map(t=>t.name)});
 const {id=null,method,params={}}=req.body||{};
 const reply=(result)=>res.json({jsonrpc:'2.0',id,result});
 try{
  if(method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'guarded-mcp-desk',version:'1.0.0'}});
  if(method==='tools/list')return reply({tools:TOOLS});
  if(method==='tools/call'){const{result,audit}=await callTool(params.name,params.arguments||{});return reply({content:[{type:'text',text:JSON.stringify({result,audit},null,2)}],structuredContent:{result,audit}});}
  if(method==='ping')return reply({});
  return res.json({jsonrpc:'2.0',id,error:{code:-32601,message:'method not found'}});
 }catch(e){return reply({isError:true,content:[{type:'text',text:e.message}],structuredContent:{audit:e.audit||null}});}
}
