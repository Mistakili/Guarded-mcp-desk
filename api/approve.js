import {approve} from '../lib/core.js';
export default async function handler(req,res){if(req.method!=='POST')return res.status(405).json({error:'POST only'});try{res.json(await approve(req.body?.proposal));}catch(e){res.status(400).json({error:e.message});}}
