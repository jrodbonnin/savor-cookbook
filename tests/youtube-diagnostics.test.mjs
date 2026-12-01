import test from 'node:test';
import assert from 'node:assert/strict';
import { retrieveVideoSource } from '../lib/recipes/video-source.ts';
import { diagnosticContentType, diagnosticPlayability, logYouTubeDiagnostic } from '../lib/recipes/youtube-diagnostics.ts';
const url = 'https://www.youtube.com/watch?v=4QcK3MXl9sg';
const secret = 'PRIVATE_SENTINEL_DO_NOT_LOG';
const page = value => `var ytInitialPlayerResponse = ${JSON.stringify(value)};`;
const details = { title: 'Toast', lengthSeconds: '60', shortDescription: 'Toast two slices of bread. Add chopped tomato and olive oil, then serve immediately.' };

async function check(body, expected, status = 200, type = 'text/html', succeeds = false) {
  const events = [];
  const run = retrieveVideoSource(url, async () => new Response(body, { status, headers: { 'content-type': type, 'set-cookie': secret } }), value => events.push(value));
  if (succeeds) await run; else await assert.rejects(run);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { httpStatus: status, contentType: diagnosticContentType(type), ...expected });
  const serialized = JSON.stringify(events);
  assert.ok(serialized.length < 250);
  assert.ok(!serialized.includes(secret));
  assert.ok(!serialized.includes('youtube.com'));
}
test('HTML challenges, changed assignments, malformed and primitive player responses are distinguished safely', async () => {
  for (const body of [`<html>${secret}</html>`, `const ytInitialPlayerResponse = ${JSON.stringify({ videoDetails: details })};`, 'var ytInitialPlayerResponse = {broken', 'var ytInitialPlayerResponse = null;']) {
    await check(body, { playerParsed: false, videoDetailsPresent: false, playabilityCategory: 'unknown' });
  }
});
test('known restrictions and unknown playability never expose provider reason or arbitrary status', async () => {
  for (const [status, category] of [['LOGIN_REQUIRED', 'login_required'], ['UNPLAYABLE', 'unplayable'], ['ERROR', 'error'], ['LIVE_STREAM_OFFLINE', 'live_stream_offline'], ['CONTENT_CHECK_REQUIRED','content_check_required'], ['AGE_CHECK_REQUIRED','age_check_required'], [secret, 'unknown'], [null, 'unknown'], [{ reason: secret }, 'unknown']]) {
    await check(page({ videoDetails: details, playabilityStatus: { status, reason: secret } }), { playerParsed: true, videoDetailsPresent: true, playabilityCategory: category });
  }
});
test('missing video details are separate from successful player parsing', async () => {
  await check(page({playabilityStatus:{status:'OK'}}), { playerParsed: true, videoDetailsPresent: false, playabilityCategory:'ok' });
  await check(page({}), { playerParsed:true,videoDetailsPresent:false,playabilityCategory:'unknown' });
});
test('HTTP restrictions and unexpected content types are observed before parsing', async () => {
  await check(secret, { playerParsed:false,videoDetailsPresent:false,playabilityCategory:'not_received' }, 403);
  await check(secret, { playerParsed:false,videoDetailsPresent:false,playabilityCategory:'not_received' }, 429);
  await check(secret, { playerParsed:false,videoDetailsPresent:false,playabilityCategory:'not_received' }, 200, 'application/octet-stream');
});
test('network failures produce a single safe event without an error message', async () => {
  const events=[];
  await assert.rejects(retrieveVideoSource(url, async()=>{throw Error(secret)}, e=>events.push(e)));
  assert.deepEqual(events,[{httpStatus:null,contentType:'missing',playerParsed:false,videoDetailsPresent:false,playabilityCategory:'not_received'}]);
});
test('successful retrieval logs once and logging failure cannot break imports', async () => {
  await check(page({videoDetails:details,playabilityStatus:{status:'OK'}}), {playerParsed:true,videoDetailsPresent:true,playabilityCategory:'ok'},200,`text/html; private=${secret}`,true);
  const result=await retrieveVideoSource(url,async()=>new Response(page({videoDetails:details,playabilityStatus:{status:'OK'}})),()=>{throw Error(secret)});
  assert.equal(result.video.descriptionRetrieved,true);
});
test('non-YouTube retrieval does not emit YouTube diagnostics', async () => {
  let count=0;
  await assert.rejects(retrieveVideoSource('https://www.instagram.com/reel/SavorSmokeTest/',async()=>{throw Error(secret)},()=>count++));
  assert.equal(count,0);
});
test('category mapping and actual logger output contain only the approved fields',()=>{
  assert.equal(diagnosticContentType(`private/${secret}`),'other');
  assert.equal(diagnosticPlayability(secret),'unknown');
  const original=console.info, output=[];
  try { console.info=(...args)=>output.push(args);logYouTubeDiagnostic({httpStatus:200,contentType:'html',playerParsed:false,videoDetailsPresent:false,playabilityCategory:'unknown',html:secret,cookie:secret,url:secret}); }
  finally { console.info=original; }
  assert.equal(output.length,1);assert.equal(output[0][0],'[savor-youtube-retrieval]');
  assert.deepEqual(Object.keys(JSON.parse(output[0][1])).sort(),['contentType','httpStatus','playabilityCategory','playerParsed','videoDetailsPresent'].sort());
});
