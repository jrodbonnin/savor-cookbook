import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import ts from 'typescript';
import * as schema from '../lib/recipes/schema.ts';

// Run the actual extractor with only Next's server marker and HTTP error class
// replaced. The provider transport is explicitly mocked; no API credit is used.
class RecipeError extends Error { constructor(status,code,message){super(message);this.status=status;this.code=code;} }
const path=fileURLToPath(new URL('../lib/recipes/extract.ts',import.meta.url));
const require=createRequire(path), module=new Module(path);
module.filename=path; module.paths=Module._nodeModulePaths(dirname(path));
module.require=id=>id==='server-only'?{}:id==='./http'?{RecipeError}:id==='./schema'?schema:require(id);
module._compile(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,path);
const {extractRecipe}=module.exports;

test('description-only AI requests require ingredients and directions while preserving provider safeguards',async()=>{
 const fetchBefore=globalThis.fetch,keyBefore=process.env.OPENAI_API_KEY,requests=[];
 process.env.OPENAI_API_KEY='unit-only-not-a-real-key';
 try {
  globalThis.fetch=async(url,options)=>{
   assert.equal(url,'https://api.openai.com/v1/responses');const body=JSON.parse(options.body);requests.push(body);
   return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({isRecipe:false,reason:'Promotional description only.',recipe:null})}]}]});
  };
  for(const mode of [false,true])await assert.rejects(extractRecipe('Visit my pancake website and subscribe for more recipe videos.',mode),e=>e.code==='NOT_A_RECIPE');
  assert.ok(!requests[0].instructions.includes('This source is a YouTube description only.'));
  assert.match(requests[1].instructions,/ingredients AND cooking directions/);
  assert.match(requests[1].instructions,/return isRecipe=false/);
  assert.match(requests[1].instructions,/Do not reconstruct a recipe from general knowledge/);
  for(const body of requests){assert.equal(body.store,false);assert.equal(body.max_output_tokens,3500);assert.equal(body.text.format.type,'json_schema');}
 } finally {globalThis.fetch=fetchBefore;if(keyBefore===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=keyBefore;}
});
