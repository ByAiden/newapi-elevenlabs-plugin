import test from "node:test";
import assert from "node:assert/strict";
import * as plugin from "../plugin.js";

const lip = "eleven_lipsync_v1", dub = "dubbing_v2.5", voice = "eleven_ttv_v4";
const source = "https://example.org/source.mp4";
const decode = (name, value) => plugin.native[name]({body:name === "decodeDesign" ? {kind:"json", value} : {
  kind:"multipart", files:[], fields:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,[typeof v === "string" ? v : JSON.stringify(v)]]))
}});
const ctx = {baseUrl:"https://example.org", apiKey:"test", publicTaskId:"public", taskId:"private"};
const chain = {...ctx, upstream:{kind:"new_api"}, authHeader:"token"};

test("new profiles have complete examples and cannot enter the speech routes", () => {
  for (const model of [lip,dub,voice]) {
    assert.ok(plugin.meta.models.includes(model));
    const profiles = plugin.meta.usageProfiles.filter(p => p.models.includes(model));
    assert.equal(profiles.length,1);
    for (const e of profiles[0].examples) assert.deepEqual(Object.keys(e.facts),Object.keys(profiles[0].schema));
    assert.throws(()=>plugin.taskSpeechBody({text:"test"},model));
    assert.throws(()=>plugin.buildUpstream({input:"hello",voice:"alloy"},model,{}));
  }
});

test("lipsync upload, optional audio, status, privacy, duration and refreshed download", () => {
  const file = {field:"video_file",ref:"request_file:video_file",size:12};
  const intent = plugin.native.decodeLip({body:{kind:"multipart",fields:{audio_url:[source]},files:[file]}});
  const c = {...ctx,...intent,files:[file]};
  const before = structuredClone(c);
  const r = plugin.buildSubmitRequest(c);
  assert.equal(r.url,ctx.baseUrl+"/v1/lipsync");
  assert.equal(r.headers["xi-api-key"],ctx.apiKey);
  assert.ok(r.parts.some(x=>x.fileRef===file.ref));
  assert.deepEqual(c,before);
  assert.deepEqual(plugin.extractUsage(c),{seconds:3600});
  const b = {lipsync_id:"private",status:"completed",duration_s:3.25,outputs:{synced_video:source}};
  assert.equal(plugin.parseSubmitResponse(c,{body:b}).taskId,"private");
  assert.equal(plugin.buildQueryRequest(c).url,r.url+"/private");
  assert.equal(plugin.parseTaskResult(c,b).status,"SUCCESS");
  for (const status of ["failed","rejected"]) assert.equal(plugin.parseTaskResult(c,{status}).status,"FAILURE");
  assert.equal(plugin.parseTaskResult(c,{status:"novel"}).status,"UNKNOWN");
  assert.deepEqual(plugin.extractUsageOnComplete(c,{},b),{seconds:3.25});
  const task = {...c,status:"SUCCESS",task_id:"public",data:b};
  const reply = plugin.native.presentMedia({},task);
  assert.doesNotMatch(JSON.stringify(reply),/private|example.org/);
  assert.equal(reply.duration_s,3.25);
  globalThis.utils={fetch:()=>({status:200,body:{outputs:{synced_video:source+"?new"}}})};
  try {assert.deepEqual(plugin.buildContentRequest({...task,upstreamTaskId:"private",artifactKey:"synced_video"}),{url:source+"?new",credentialless:true});}
  finally {delete globalThis.utils;}
});

test("dubbing waits for language, returns FLAC and captions, chains via authenticated gateway", () => {
  const i = decode("decodeDub",{source_url:source,target_language:"fr",keyterms:["test"],disable_voice_cloning:true});
  const c = {...ctx,...i};
  const b = {status:"ready",language_ids:["fr1"],media:{duration_s:30}};
  const language = {status:"queued",outputs:{lossless_audio:source,subtitles:source}};
  globalThis.utils={fetch:r=>{assert.ok(r.url.endsWith("/private/language/fr1"));return {status:200,body:language};}};
  try {
    assert.equal(plugin.parseTaskResult(c,b).status,"QUEUED");
    language.status="completed";
    assert.equal(plugin.parseTaskResult(c,b).status,"SUCCESS");
    assert.deepEqual(plugin.extractUsageOnComplete(c,{},b),{minutes:0.5});
    const outer = {...chain,...i,upstreamTaskId:"middle"};
    assert.equal(plugin.buildSubmitRequest(outer).headers.Authorization,"Bearer token");
    assert.ok(plugin.buildQueryRequest(outer).url.endsWith("/jobs/middle"));
    for(const artifactKey of ["lossless_audio","subtitles"]) {
      assert.equal(plugin.buildContentRequest({...c,data:b,upstreamTaskId:"private",artifactKey}).url,source);
      const d=plugin.buildContentRequest({...outer,artifactKey});
      assert.equal(d.url,ctx.baseUrl+"/v1/tasks/middle/artifacts/"+artifactKey+"/content");
      assert.equal(d.headers.Authorization,"Bearer token");
    }
  } finally {delete globalThis.utils;}
});

test("design returns audio previews without workspace identifiers",()=>{
  const i=decode("decodeDesign",{voice_description:"A warm and thoughtful narrator",text:"x".repeat(100),seed:0});
  const c={...ctx,...i};
  assert.equal(plugin.buildSubmitRequest(c).body.model_id,voice);
  assert.deepEqual(plugin.extractUsage(c),{characters:100});
  const preview={audio_base_64:"YQ==",media_type:"audio/mpeg",duration_secs:1};
  const res=plugin.parseSubmitResponse(c,{body:{previews:[{...preview,generated_voice_id:"private"}],text:i.requestBody.text}});
  assert.deepEqual(res.taskData.previews,[preview]);
  assert.equal(res.immediate.status,"SUCCESS");
});

test("refuse invalid sources, workspace operations, paid add-ons and model changes",()=>{
  for(const b of [{},{video_url:"file:///a"},{video_url:source,video_file:"bad"},{video_url:source,model_id:dub},{video_url:source,webhook_ids:[]}]) assert.throws(()=>decode("decodeLip",b));
  for(const b of [{},{target_language:"fr",lipsync:true},{target_language:"de",priority:12}]) assert.throws(()=>decode("decodeDub",{source_url:source,...b}));
  assert.throws(()=>decode("decodeDesign",{voice_description:"too short",auto_generate_text:true}));
  assert.throws(()=>plugin.buildSubmitRequest({...ctx,...decode("decodeLip",{video_url:source}),upstreamModel:dub}));
});

test("gateway task IDs, status transitions, billing limits and safe failures", () => {
  const c = {...chain, ...decode("decodeLip",{video_url:source})};
  assert.equal(plugin.buildSubmitRequest({...c,authHeader:"Bearer token"}).headers.Authorization,"Bearer token");
  assert.equal(plugin.parseSubmitResponse(c,{body:{task_id:"middle",status:"NOT_START"}}).taskId,"middle");
  assert.equal(plugin.parseTaskResult(c,{status:"SUCCESS",duration_s:12}).status,"SUCCESS");
  assert.equal(plugin.parseTaskResult(c,{status:"FAILURE",error:source}).status,"FAILURE");
  assert.throws(()=>plugin.parseSubmitResponse(c,{body:{task_id:"../job"}}));
  assert.deepEqual(plugin.extractUsageOnComplete(c,{}, {duration_s:4000}),{seconds:3600});
  assert.equal(plugin.extractUsageOnComplete(c,{}, {duration_s:null}),null);
  assert.equal(plugin.extractUsage({...c,usagePurpose:"billing_ratios"}),null);
  assert.throws(()=>plugin.native.decodeLip({body:{kind:"json",value:{video_url:source}}}));
  assert.throws(()=>plugin.buildContentRequest({...c,artifactKey:"../secret"}));
});

test("dubbing input, project failure and conditional language failure", () => {
  const file = {field:"file",ref:"request_file:file",size:12};
  const intent = plugin.native.decodeDub({body:{kind:"multipart",fields:{target_language:["en-US"],priority:["0"],keyterms:["one","two"]},files:[file]}});
  const c={...ctx,...intent,files:[file]};
  assert.deepEqual(plugin.extractUsage(c),{minutes:180});
  assert.equal(plugin.parseTaskResult(c,{status:"rejected"}).status,"FAILURE");
  assert.equal(plugin.parseTaskResult(c,{status:"ready",language_ids:[]}).status,"IN_PROGRESS");
  assert.ok(plugin.buildSubmitRequest(c).parts.some(x=>x.name==="keyterms" && x.value==='["one","two"]'));
  globalThis.utils={fetch:()=>({status:200,body:{status:"failed",error:{message:source}}})};
  try {
    const r=plugin.parseTaskResult(c,{status:"ready",language_ids:["es"]});
    assert.equal(r.status,"FAILURE");
    assert.doesNotMatch(JSON.stringify(r),/example.org/);
  } finally {delete globalThis.utils;}
});

test("automatic preview billing counts one script and preserves MP3 format", () => {
  const body={kind:"json",value:{voice_description:"A slow and gentle narrator",auto_generate_text:true}};
  const c={...ctx,...plugin.native.decodeDesign({body,query:{output_format:["mp3_44100_64"]}})};
  assert.ok(plugin.buildSubmitRequest(c).url.endsWith("?output_format=mp3_44100_64"));
  assert.deepEqual(plugin.extractUsage(c),{characters:1000});
  assert.deepEqual(plugin.extractUsageOnComplete(c,{}, {text:"你好🌍"}),{characters:3});
  assert.throws(()=>plugin.native.decodeDesign({body,query:{output_format:["pcm_16000"]}}));
  assert.throws(()=>plugin.parseSubmitResponse(c,{body:{previews:[]}}));
});
