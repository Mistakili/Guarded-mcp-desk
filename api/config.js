export default function handler(req,res){res.json({siteKey:process.env.TENSORPASS_SITE_KEY||null,mcp:'/api/mcp'});}
