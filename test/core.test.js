import test from 'node:test';import assert from 'node:assert';
import {validate,signProposal,verifyProposal,checkClaims,callTool,approve} from '../lib/core.js';
test('allow-list rejects unknown tool',()=>assert.throws(()=>validate('shell',{}),/allow-listed/));
test('schema rejects bad args',()=>{assert.throws(()=>validate('get_issue',{number:-1}));assert.throws(()=>validate('draft_comment',{number:1}));assert.throws(()=>validate('get_issue',{number:1,evil:1}));});
test('proposal sign/verify + tamper fails',()=>{const t=signProposal({tool:'create_issue_comment',number:1,body:'x'});assert.equal(verifyProposal(t).number,1);assert.equal(verifyProposal(t+'x'),null);});
test('write tool only proposes, never posts',async()=>{const{result,audit}=await callTool('create_issue_comment',{number:321,body:'hi'});assert.equal(result.posted,false);assert.equal(result.approval_required,true);assert.equal(audit.status,'awaiting_approval');});
test('approve without token is honest dry-run',async()=>{delete process.env.GITHUB_TOKEN;const t=signProposal({tool:'create_issue_comment',number:321,body:'hi'});const r=await approve(t);assert.equal(r.posted,false);assert.equal(r.dry_run,true);});
test('claim checker flags unsupported write',()=>{const v=checkClaims('I posted a comment on #321',[{tool:'list_open_issues',status:'executed',args:{}}]);assert.equal(v.all_supported,false);});
test('claim checker passes supported read',()=>{const v=checkClaims('I checked #321',[{tool:'get_issue',status:'executed',args:{number:321}}]);assert.equal(v.all_supported,true);});
