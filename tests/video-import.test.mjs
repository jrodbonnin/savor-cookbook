import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVideoUrl } from '../lib/recipes/video-policy.ts';
import { retrieveVideoSource, assembleSource } from '../lib/recipes/video-source.ts';
import { VideoImportSchema, SaveSchema } from '../lib/recipes/schema.ts';
const url='https://www.youtube.com/watch?v=4QcK3MXl9sg';
const description='Mix 2 cups flour with milk and eggs. Fry spoonfuls in a pan until both sides are golden.';
function page(extra={}) { return 'var ytInitialPlayerResponse = '+JSON.stringify({playabilityStatus:{status:'OK'},videoDetails:{title:'Pancakes',shortDescription:description,lengthSeconds:'180'},...extra})+';'; }
const response=(s,type='text/html')=>new Response(s,{headers:{'content-type':type}});

test('only canonical supported video URLs can reach the fetcher',()=>{
 assert.equal(normalizeVideoUrl('https://youtu.be/4QcK3MXl9sg?si=tracking').url,url);
 assert.equal(normalizeVideoUrl('https://www.youtube.com/shorts/4QcK3MXl9sg').url,url);
 assert.equal(normalizeVideoUrl('https://www.tiktok.com/@cook/video/7627915104280956174?x=1').platform,'tiktok');
 for(const bad of ['http://youtube.com/watch?v=4QcK3MXl9sg','https://localhost/a','https://127.0.0.1/a','https://[::1]/a','https://youtube.com.evil.test/watch?v=4QcK3MXl9sg','https://youtube.com@evil.test/a','https://user:pass@youtube.com/watch?v=4QcK3MXl9sg','https://www.youtube.com:444/watch?v=4QcK3MXl9sg','https://www.youtube.com/redirect?q=http://localhost','https://vm.tiktok.com/abc/','https://www.instagram.com/accounts/login/']) assert.throws(()=>normalizeVideoUrl(bad));
});

test('TikTok redirects, oversized bodies, and login walls fail safely',async()=>{
 for(const r of [new Response(null,{status:302,headers:{location:'http://127.0.0.1/'}}),response('x'.repeat(2500001)),response('<html>Sign in to continue</html>')]){
 let count=0;await assert.rejects(retrieveVideoSource('https://www.tiktok.com/@cook/video/7627915104280956174',async()=>{count++;return r;}));assert.equal(count,1);
 }
});

test('Instagram uses an explicit paste fallback without repurposing oEmbed',async()=>{
 let calls=0;await assert.rejects(retrieveVideoSource('https://www.instagram.com/reel/ABCdef12345/',async()=>{calls++;throw Error();}),/Paste the creator caption/);assert.equal(calls,0);
});

test('TikTok extracts public creator caption state, not a video title alone',async()=>{
 const html='<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">'+JSON.stringify({__DEFAULT_SCOPE__:{'webapp.video-detail':{itemInfo:{itemStruct:{desc:description}}}}})+'</script>';
 const r=await retrieveVideoSource('https://www.tiktok.com/@cook/video/7627915104280956174',async()=>response(html));
 assert.equal(r.video.descriptionRetrieved,true);assert.equal(r.video.transcriptRetrieved,false);assert.match(r.text,/2 cups flour/);
 await assert.rejects(retrieveVideoSource('https://www.tiktok.com/@cook/video/7627915104280956174',async()=>response('<title>Pancakes</title>')));
});

test('caption decoding and source limits retain both channels, with truncation disclosed',()=>{
 const result=assembleSource({url,platform:'youtube',title:'A'.repeat(140),method:'retrieved',descriptionRetrieved:true,transcriptRetrieved:true,transcriptKind:'creator'},'d'.repeat(10000),'t'.repeat(10000));
 assert.ok(result.text.length<=6000);assert.equal(result.video.truncated,true);assert.match(result.text,/subtitles/);
});

test('video requests reject caller-supplied identity, fetch targets and model controls',()=>{
 const request={url,requestId:'b4b4844e-9665-4cef-967d-b53da13b024b'};
 assert.equal(VideoImportSchema.safeParse(request).success,true);
 for(const extra of [{userId:'other'},{model:'expensive'},{transcriptUrl:'http://localhost'},{fallbackText:'short'}])assert.equal(VideoImportSchema.safeParse({...request,...extra}).success,false);
 const recipe={title:'Pancakes',titleInferred:false,ingredients:[{name:'flour',nameInferred:false,quantity:'',quantityInferred:false}],instructions:[{text:'Cook',inferred:false}],cookingTime:{minutes:null,inferred:false},notes:[]};
 const metadata={url,platform:'youtube',title:'Pancakes',method:'retrieved',descriptionRetrieved:true,transcriptRetrieved:false,transcriptKind:'unavailable',truncated:false};
 assert.equal(SaveSchema.safeParse({id:request.requestId,recipe,sourceText:description,sourceVideo:metadata}).success,true);
 assert.equal(SaveSchema.safeParse({id:request.requestId,recipe,sourceText:description,sourceVideo:{...metadata,url:'http://localhost'}}).success,false);
});
