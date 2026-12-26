import {checkClaims} from '../lib/core.js';
export default function handler(req,res){if(req.method!=='POST')return res.status(405).json({error:'POST only'});res.json(checkClaims(req.body?.text,req.body?.audit||[]));}
