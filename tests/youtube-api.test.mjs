import test from 'node:test';
import assert from 'node:assert/strict';
import { youtubeMetadata, youtubeDurationSeconds } from '../lib/recipes/youtube-api.ts';
import { retrieveVideoSource } from '../lib/recipes/video-source.ts';
import { SaveSchema, VideoImportSchema } from '../lib/recipes/schema.ts';
const id='4QcK3MXl9sg', url=`https://www.youtube.com/watch?v=${id}`, key='unit-fixture-not-a-real-api-key';
const description='Mix 2 cups flour, 1 cup milk and 1 egg. Fry small pancakes in a lightly oiled pan until golden on both sides.';
const item=()=>({id,snippet:{title:'Pancakes',description,liveBroadcastContent:'none'},contentDetails:{duration:'PT3M',caption:'true'},status:{privacyStatus:'public',uploadStatus:'processed'}});
const response=data=>new Response(JSON.stringify(data),{headers:{'content-type':'application/json'}});
const run=(data,apiKey=key)=>youtubeMetadata(id,apiKey,async()=>response(data),AbortSignal.timeout(1000));
const reject=data=>assert.rejects(run(data),e=>!e.message.includes(key)&&/Paste/.test(e.message));

test('official metadata uses one fixed HTTPS endpoint and a header key, with bounded fields and no redirects',async()=>{
 let calls=0;
 const result=await retrieveVideoSource(url,async(target,options)=>{
  calls++; const u=new URL(target); assert.equal(u.origin,'https://www.googleapis.com');assert.equal(u.pathname,'/youtube/v3/videos');
  assert.equal(u.searchParams.get('part'),'snippet,contentDetails,status');assert.equal(u.searchParams.get('id'),id);assert.ok(u.searchParams.get('fields').includes('description'));
  assert.ok(!target.includes(key));assert.ok(!u.searchParams.has('key'));assert.equal(options.headers['X-Goog-Api-Key'],key);
  assert.equal(options.redirect,'manual');assert.equal(options.cache,'no-store');assert.ok(options.signal instanceof AbortSignal);
  return response({items:[item()]});
 },key);
 assert.equal(calls,1);assert.equal(result.video.url,url);assert.equal(result.video.descriptionRetrieved,true);
 assert.equal(result.video.transcriptRetrieved,false);assert.equal(result.video.transcriptKind,'unavailable');
 assert.match(result.text,/2 cups flour/);assert.match(result.text,/No spoken transcript/);
});
test('all existing YouTube URL formats normalize identically and preserve a saved source',async()=>{
 for(const u of [url,`https://youtu.be/${id}?si=tracking`,`https://www.youtube.com/shorts/${id}`,`https://www.youtube.com/embed/${id}`,`https://m.youtube.com/watch?v=${id}`]) {
  const out=await retrieveVideoSource(u,async()=>response({items:[item()]}),key);
  assert.equal(out.video.url,url);
  const recipe={title:'Pancakes',titleInferred:false,ingredients:[{name:'flour',nameInferred:false,quantity:'2 cups',quantityInferred:false}],instructions:[{text:'Mix and fry.',inferred:false}],cookingTime:{minutes:null,inferred:false},notes:[]};
  assert.equal(SaveSchema.safeParse({id:'b4b4844e-9665-4cef-967d-b53da13b024b',recipe,sourceText:out.text,sourceVideo:out.video}).success,true);
 }
});
test('no API key means a manual fallback with zero external calls',async()=>{
 let calls=0; await assert.rejects(retrieveVideoSource(url,async()=>{calls++;throw Error(key)}),/configuration.*Paste/);assert.equal(calls,0);
});
test('client input cannot supply an API key or external endpoint',()=>{
 const input={url,requestId:'b4b4844e-9665-4cef-967d-b53da13b024b'};
 for(const extra of [{youtubeApiKey:key},{apiKey:key},{endpoint:'https://localhost/private'}])assert.equal(VideoImportSchema.safeParse({...input,...extra}).success,false);
});
test('private, missing, mismatched, unlisted and unprocessed videos fail closed',async()=>{
 await reject({items:[]});await reject({items:[{...item(),id:'vkcHmpKxFwg'}]});
 for(const privacyStatus of ['private','unlisted'])await reject({items:[{...item(),status:{privacyStatus,uploadStatus:'processed'}}]});
 await reject({items:[{...item(),status:{privacyStatus:'public',uploadStatus:'uploaded'}}]});
});
test('live, upcoming, age-restricted and overlong videos are rejected without extra requests',async()=>{
 for(const liveBroadcastContent of ['live','upcoming'])await reject({items:[{...item(),snippet:{...item().snippet,liveBroadcastContent}}]});
 for(const duration of ['PT30M1S','P1DT1S','PT0S','invalid','PT'])await reject({items:[{...item(),contentDetails:{duration}}]});
 await reject({items:[{...item(),contentDetails:{duration:'PT3M',contentRating:{ytRating:'ytAgeRestricted'}}}]});
 await run({items:[{...item(),contentDetails:{duration:'PT30M'}}]});
});
test('ISO duration parsing fails closed and handles zero components',()=>{
 for(const [text,value] of [['PT1H2M3S',3723],['PT1M0S',60],['PT0.5S',0.5],['P1DT0H',86400]])assert.equal(youtubeDurationSeconds(text),value);
 for(const text of ['PT','P','-PT1M','PT0S','PTInfinityS'])assert.equal(youtubeDurationSeconds(text),null);
});
test('empty and short descriptions offer manual entry instead of title-based inference',async()=>{
 for(const description of ['', 'Visit the recipe link.'])await reject({items:[{...item(),snippet:{...item().snippet,description}}]});
});
test('long descriptions are bounded and honestly labeled without retrieving linked content',async()=>{
 let calls=0;const out=await retrieveVideoSource(url,async()=>{calls++;return response({items:[{...item(),snippet:{...item().snippet,description:description+' https://localhost/private '+ 'x'.repeat(6000)}}]})},key);
 assert.equal(calls,1);assert.equal(out.video.truncated,true);assert.ok(out.text.length<=6000);
});
test('API authentication, quota, server and redirect errors never expose provider payloads',async()=>{
 for(const status of [400,401,403,404,429,500,503,302]){
  let calls=0;
  await assert.rejects(youtubeMetadata(id,key,async()=>{calls++;return new Response(key,{status,headers:{location:'https://localhost/private'}})},AbortSignal.timeout(1000)),e=>!e.message.includes(key)&&/Paste/.test(e.message));
  assert.equal(calls,1);
 }
});
test('malformed JSON, missing metadata and unexpected shapes fail safely',async()=>{
 for(const data of [null,{}, {items:null},{items:[{}]},{items:[{...item(),contentDetails:{}}]},{items:[item(),item()]}])await reject(data);
 await assert.rejects(youtubeMetadata(id,key,async()=>new Response('{bad',{headers:{'content-type':'application/json'}}),AbortSignal.timeout(1000)),/unexpected/);
});
test('response byte caps apply with and without Content-Length and bodies are cancelled',async()=>{
 for(const headers of [{'content-type':'application/json','content-length':'100001'},{'content-type':'application/json'}]){
  let cancelled=false;
  const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('x'.repeat(100001)));},cancel(){cancelled=true;}});
  await assert.rejects(youtubeMetadata(id,key,async()=>new Response(stream,{headers}),AbortSignal.timeout(1000)),/safe import limit|unreadable/);
  assert.equal(cancelled,true);
 }
 await assert.rejects(youtubeMetadata(id,key,async()=>new Response('<html>'+key+'</html>'),AbortSignal.timeout(1000)),/unreadable/);
});
test('network, timeout and interrupted body failures use fixed messages with no retries',async()=>{
 const aborted=AbortSignal.abort(key);let calls=0;
 await assert.rejects(youtubeMetadata(id,key,async(_u,o)=>{calls++;assert.equal(o.signal,aborted);throw Error(key)},aborted),e=>!e.message.includes(key)&&/time|reached/.test(e.message));assert.equal(calls,1);
 await assert.rejects(youtubeMetadata(id,key,async()=>new Response(new ReadableStream({start(c){c.error(Error(key));}}),{headers:{'content-type':'application/json'}}),AbortSignal.timeout(1000)),e=>!e.message.includes(key)&&/read in time/.test(e.message));
});
