import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import * as age from '../lib/auth/age.ts';
import * as google from '../lib/auth/google.ts';
const path=fileURLToPath(new URL('../app/api/auth/[...path]/route.ts',import.meta.url));
const require=createRequire(import.meta.url), forwarded=[];
const handler=async(request)=>{forwarded.push({headers:request.headers,body:await request.json()});return Response.json({forwarded:true});};
const module=new Module(path);module.require=id=>id==='@/lib/auth/server'?{getAuth:()=>({handler:()=>({POST:handler,GET:async()=>Response.json({session:null})})})}:id==='@/lib/auth/google'?google:id==='@/lib/auth/age'?age:require(id);
module._compile(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,path);
const {POST,GET}=module.exports;
function request(endpoint,value,body={}){return new Request('http://localhost:3000/api/auth/'+endpoint,{method:'POST',headers:{'content-type':'application/json',...(value!==undefined?{[age.ADULT_ATTESTATION_HEADER]:value}:{})},body:JSON.stringify(body)});}
const context=endpoint=>({params:Promise.resolve({path:endpoint.split('/')})});

test('real route rejects unattested signup before invoking Neon, including an attestation supplied in JSON',async()=>{
 for(const endpoint of ['sign-up/email','sign-in/social'])for(const value of [undefined,'','false','true','18','18-or-older, false']){
  const before=forwarded.length,r=await POST(request(endpoint,value,{adultConfirmed:true}),context(endpoint));
  assert.equal(r.status,400);assert.equal((await r.json()).code,'ADULT_ATTESTATION_REQUIRED');assert.equal(forwarded.length,before);
 }
});
test('attested email signup preserves the normal request body and reaches the Neon handler',async()=>{
 const body={name:'Disposable route fixture',email:'adult-fixture@example.invalid',password:'fixture-only-password',callbackURL:'/dashboard'};
 const r=await POST(request('sign-up/email','18-or-older',body),context('sign-up/email'));
 assert.equal(r.status,200);assert.deepEqual(forwarded.at(-1).body,body);
});
test('both attested Google entry points preserve fixed callback URLs and never enable linking or extra scopes',async()=>{
 const old=process.env.SAVOR_GOOGLE_AUTH_ENABLED;process.env.SAVOR_GOOGLE_AUTH_ENABLED='true';
 try{
  for(const mode of ['login','signup']){
   const body=google.googleSignInOptions(mode),r=await POST(request('sign-in/social','18-or-older',body),context('sign-in/social'));
   assert.equal(r.status,200);assert.deepEqual(forwarded.at(-1).body,body);
  }
  for(const body of [{...google.googleSignInOptions('signup'),scopes:['private-scope']},{...google.googleSignInOptions('login'),callbackURL:'https://other.example'}]){
   const before=forwarded.length,r=await POST(request('sign-in/social','18-or-older',body),context('sign-in/social'));
   assert.equal(r.status,400);assert.equal(forwarded.length,before);
  }
  assert.equal((await POST(request('link-social','18-or-older'),context('link-social'))).status,403);
  process.env.SAVOR_GOOGLE_AUTH_ENABLED='false';assert.equal((await POST(request('sign-in/social','18-or-older',google.googleSignInOptions('login')),context('sign-in/social'))).status,403);
 }finally{if(old===undefined)delete process.env.SAVOR_GOOGLE_AUTH_ENABLED;else process.env.SAVOR_GOOGLE_AUTH_ENABLED=old;}
});
test('existing password login, verification and logout do not require new attestation',async()=>{
 for(const endpoint of ['sign-in/email','email-otp/verify-email','sign-out'])assert.equal((await POST(request(endpoint),context(endpoint))).status,200);
 assert.equal((await GET(new Request('http://localhost:3000/api/auth/get-session'),context('get-session'))).status,200);
});
