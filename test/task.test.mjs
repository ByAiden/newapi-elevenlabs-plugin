// Task part (1.1.0): runs the native-route hooks the way new-api calls them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const plugin = await import("../plugin.js");
const {
  meta, native, buildSubmitRequest, parseSubmitResponse, buildQueryRequest, parseTaskResult,
  extractUsage, extractUsageOnComplete, taskSpeechBody, audioMimeType, speechUsage,
} = plugin;

const KEY = meta.key;
const BASE = "https://api.elevenlabs.io";
const AUDIO = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0xff, 0xfb, 0x90, 0x64, 0x00]);
const AUDIO_B64 = AUDIO.toString("base64");
const ALIGN = { characters: ["H", "i"], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] };
const NORM = { characters: [" ", "H", "i"], character_start_times_seconds: [0, 0, 0.1], character_end_times_seconds: [0, 0.1, 0.2] };

function deepFreeze(value) {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function decodeCtx(body, opts) {
  const o = opts || {};
  return {
    method: "POST",
    path: o.path || "/v1/text-to-speech/" + (o.voice || "VoiceAbc123") + "/with-timestamps",
    params: { voice_id: o.voice === undefined ? "VoiceAbc123" : o.voice },
    query: o.query || {},
    requestHeaders: {},
    body: o.kind ? { kind: o.kind } : { kind: "json", value: body },
  };
}

function driverCtx(intent, opts) {
  const o = opts || {};
  return {
    requestBody: intent.requestBody,
    requestHeaders: {},
    action: intent.action,
    model: intent.model,
    upstreamModel: o.upstreamModel || intent.model,
    baseUrl: o.baseUrl || BASE,
    apiKey: "sk_test",
    authHeader: o.authHeader || "sk_test",
    upstream: { kind: o.upstream || "vendor" },
    config: o.config || {},
    files: [],
    publicTaskId: "task_pub_1",
  };
}

// --- manifest -----------------------------------------------------------------

test("task routes: with-timestamps on the vendor path, the audio route under the plugin prefix, both again under /elevenlabs", () => {
  assert.deepEqual(meta.routes.slice(0,4), [
    { method: "POST", path: "/v1/text-to-speech/:voice_id/with-timestamps", type: "submit", decode: "decodeTimestamps", render: "presentTimestamps", retainResult: false },
    { method: "POST", path: "/" + KEY + "/v1/text-to-speech/:voice_id", type: "submit", decode: "decodeAudio", render: "presentAudio" },
    { method: "POST", path: "/elevenlabs/v1/text-to-speech/:voice_id/with-timestamps", type: "submit", decode: "decodeTimestamps", render: "presentTimestamps", retainResult: false },
    { method: "POST", path: "/elevenlabs/v1/text-to-speech/:voice_id", type: "submit", decode: "decodeAudio", render: "presentAudio" },
  ]);
  // The bare ElevenLabs audio path stays free, so SDK calls there never get task JSON.
  assert.ok(!meta.routes.some((r) => r.path === "/v1/text-to-speech/:voice_id"));
  // Each /elevenlabs alias is the same route as its original apart from the path.
  const byPath = Object.fromEntries(meta.routes.map((r) => [r.path, r]));
  for (const [alias, original] of [
    ["/elevenlabs/v1/text-to-speech/:voice_id/with-timestamps", "/v1/text-to-speech/:voice_id/with-timestamps"],
    ["/elevenlabs/v1/text-to-speech/:voice_id", "/" + KEY + "/v1/text-to-speech/:voice_id"],
  ]) {
    assert.deepEqual({ ...byPath[alias], path: original }, byPath[original], alias);
  }
  for (const r of meta.routes) {
    if (r.type === "submit") assert.equal(typeof native[r.decode], "function", r.decode);
    assert.equal(typeof native[r.render], "function", r.render);
  }
  assert.equal(meta.fetchMode, "per_task");
  assert.deepEqual(meta.upstreams, ["vendor", "new_api"]);
});

test("usage: characters (token) and list_usd (credit); profiles cover every speech model with complete examples", () => {
  const schema = { characters: { type: "number", unit: "token" }, list_usd: { type: "number", unit: "credit" } };
  for (const [k, v] of Object.entries(schema)) {
    assert.equal(meta.usageSchema[k].type, v.type);
    assert.equal(meta.usageSchema[k].unit, v.unit);
  }
  const covered = {};
  for (const p of meta.usageProfiles.filter(p => p.schema.list_usd)) {
    assert.deepEqual(Object.keys(p.schema).sort(), ["characters", "list_usd"]);
    for (const ex of p.examples) assert.deepEqual(Object.keys(ex.facts).sort(), ["characters", "list_usd"]);
    for (const m of p.models) {
      assert.ok(meta.models.includes(m), m);
      assert.equal(covered[m], undefined, m + " in one profile only");
      covered[m] = p.examples[0].facts.list_usd;
      // Example list price matches the plugin's own rate.
      assert.deepEqual(speechUsage(1000, m), p.examples[0].facts, m);
    }
  }
  const tts = meta.models.filter((m) => !["eleven_lipsync_v1", "dubbing_v2.5", "eleven_ttv_v4"].includes(m) && !m.startsWith("music_") && !m.startsWith("eleven_text_to_sound"));
  assert.deepEqual(Object.keys(covered).sort(), tts.sort());
  for (const ex of meta.usageExamples) assert.deepEqual(Object.keys(ex.facts).sort(), ["characters", "list_usd"]);
});

test("PLUGIN_KEY is not read from meta anywhere outside the meta literal", () => {
  const source = readFileSync(new URL("../plugin.js", import.meta.url), "utf8");
  const rest = source.replace(/export const meta = \{[\s\S]*?\n\};/, "").replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/[^\n]*/g, "");
  assert.ok(!/\bmeta\b/.test(rest), "no meta identifier outside the literal");
  assert.ok(source.includes('const PLUGIN_KEY = "' + KEY + '";'));
});

// --- decoders -------------------------------------------------------------------

test("decode: ElevenLabs body, voice from the path, output_format from the query, model_id default", () => {
  const body = { text: "Hello there", voice_settings: { stability: 0.5 } };
  assert.deepEqual(native.decodeTimestamps(decodeCtx(body)), {
    kind: "submit", model: "eleven_multilingual_v2", action: "tts_timestamps",
    requestBody: { voice_id: "VoiceAbc123", output_format: "mp3_44100_128", body: body },
  });
  const a = native.decodeAudio(decodeCtx({ text: "Hi", model_id: "eleven_flash_v2_5" }, { query: { output_format: ["wav_16000"] } }));
  assert.equal(a.action, "tts_audio");
  assert.equal(a.model, "eleven_flash_v2_5");
  assert.equal(a.requestBody.output_format, "wav_16000");
});

test("decode: rejections name the reason (account resources, query options, unknown fields)", () => {
  const cases = [
    [{ text: "Hi", previous_request_ids: ["x"] }, {}, /previous_request_ids is not supported: it references generations/],
    [{ text: "Hi", next_request_ids: ["x"] }, {}, /next_request_ids is not supported/],
    [{ text: "Hi", pronunciation_dictionary_locators: [] }, {}, /dictionaries of the gateway's ElevenLabs account/],
    [{ text: "Hi", enable_logging: false }, {}, /zero retention mode is a channel setting/],
    [{ text: "Hi", model: "eleven_v3" }, {}, /the model goes in model_id/],
    [{ text: "Hi", foo: 1 }, {}, /foo is not a text to speech field/],
    [{ text: "Hi" }, { query: { enable_logging: ["false"] } }, /Query parameter enable_logging is not supported: zero retention/],
    [{ text: "Hi" }, { query: { optimize_streaming_latency: ["1"] } }, /only applies to streaming/],
    [{ text: "Hi" }, { query: { foo: ["1"] } }, /only output_format is/],
    [{ text: "Hi" }, { query: { output_format: ["aac_44100"] } }, /output_format must be one of/],
    [{ text: "Hi" }, { query: { output_format: ["mp3_44100_128", "wav_44100"] } }, /given once/],
    [{ text: "Hi" }, { voice: "../v1/user" }, /voice ID in the path/],
    [{ text: "  " }, {}, /text is required/],
    [{ text: 5 }, {}, /text is required/],
    [{ text: "Hi", model_id: "music_v2" }, {}, /not a text to speech model; music and sound effects are served on POST \/v1\/audio\/speech/],
    [{ text: "Hi", model_id: "eleven_text_to_sound_v3" }, {}, /not a text to speech model/],
    [{ text: "Hi", model_id: "" }, {}, /model_id must be a model name/],
    [{ text: "Hi", voice_settings: { pitch: 1 } }, {}, /^Error: voice_settings.pitch is not supported/],
    [{ text: "Hi", model_id: "eleven_v4", voice_settings: { speed: 1.1 } }, {}, /eleven_v4 has no speed control/],
    [{ text: "Hi", language_code: "English" }, {}, /language_code must be an ISO 639/],
    [{ text: "Hi", seed: -1 }, {}, /seed must be between/],
  ];
  for (const [body, opts, re] of cases) {
    assert.throws(() => native.decodeTimestamps(decodeCtx(body, opts)), re, JSON.stringify([body, opts]));
    assert.throws(() => native.decodeAudio(decodeCtx(body, opts)), re, JSON.stringify([body, opts]));
  }
  assert.throws(() => native.decodeTimestamps(decodeCtx(null, { kind: "multipart" })), /JSON body required/);
  assert.throws(() => native.decodeTimestamps(decodeCtx([1])), /JSON object body is required/);
});

test("decode: per-model character limits count characters, as on /v1/audio/speech", () => {
  const limits = { eleven_v4: 100000, eleven_v3: 5000, eleven_multilingual_v2: 10000, eleven_flash_v2_5: 40000, eleven_turbo_v2: 30000, eleven_v3_conversational: 5000 };
  for (const [model, limit] of Object.entries(limits)) {
    assert.doesNotThrow(() => native.decodeTimestamps(decodeCtx({ text: "a".repeat(limit), model_id: model })), model);
    assert.throws(() => native.decodeTimestamps(decodeCtx({ text: "a".repeat(limit + 1), model_id: model })), new RegExp("text is limited to " + limit + " characters"), model);
    assert.throws(() => native.decodeAudio(decodeCtx({ text: "Hi", model_id: model, previous_text: "a".repeat(limit + 1) })), new RegExp("previous_text is limited to " + limit), model);
  }
  assert.doesNotThrow(() => native.decodeTimestamps(decodeCtx({ text: "😀".repeat(5000), model_id: "eleven_v3" })));
});

// --- driver -----------------------------------------------------------------------

test("buildSubmitRequest: with-timestamps upstream for both routes, model_id = upstream model", () => {
  for (const decode of ["decodeTimestamps", "decodeAudio"]) {
    const intent = native[decode](decodeCtx({ text: "Hi there", model_id: "tts-fast", seed: 3 }, { query: { output_format: ["pcm_24000"] } }));
    const r = buildSubmitRequest(driverCtx(intent, { upstreamModel: "eleven_flash_v2_5" }));
    assert.deepEqual(r, {
      url: BASE + "/v1/text-to-speech/VoiceAbc123/with-timestamps?output_format=pcm_24000",
      method: "POST",
      headers: { "xi-api-key": "sk_test", "Content-Type": "application/json", Accept: "application/json" },
      body: { text: "Hi there", model_id: "eleven_flash_v2_5", seed: 3 },
    });
    assert.equal(r.model, undefined, "no descriptor model");
  }
});

test("buildSubmitRequest: zero retention adds enable_logging=false on the vendor only", () => {
  const intent = native.decodeTimestamps(decodeCtx({ text: "Hi" }));
  assert.ok(buildSubmitRequest(driverCtx(intent, { config: { zeroRetention: true } })).url.endsWith("?output_format=mp3_44100_128&enable_logging=false"));
  const up = buildSubmitRequest(driverCtx(intent, { config: { zeroRetention: true }, upstream: "new_api", baseUrl: "https://middle.example", authHeader: "Bearer sk-mid" }));
  assert.equal(up.url, "https://middle.example/" + KEY + "/v1/text-to-speech/VoiceAbc123/with-timestamps?output_format=mp3_44100_128");
  assert.deepEqual(up.headers, { Authorization: "Bearer sk-mid", "Content-Type": "application/json", Accept: "application/json" });
  assert.deepEqual(up.body, { text: "Hi", model_id: "eleven_multilingual_v2" });
});

test("buildSubmitRequest re-validates for the upstream model (mapping to eleven_v4 drops speed, v3 limit)", () => {
  const intent = native.decodeAudio(decodeCtx({ text: "Hi", model_id: "alias", voice_settings: { speed: 1.1 } }));
  assert.throws(() => buildSubmitRequest(driverCtx(intent, { upstreamModel: "eleven_v4" })), /eleven_v4 has no speed control/);
  // (with-timestamps: the audio route would refuse this length by its size cap first)
  const long = native.decodeTimestamps(decodeCtx({ text: "a".repeat(6000), model_id: "alias" }));
  assert.throws(() => buildSubmitRequest(driverCtx(long, { upstreamModel: "eleven_v3" })), /text is limited to 5000 characters/);
});

test("parseSubmitResponse (with-timestamps): immediate SUCCESS, taskData is ElevenLabs' JSON only", () => {
  const intent = native.decodeTimestamps(decodeCtx({ text: "Hi" }));
  const ctx = driverCtx(intent);
  const r = parseSubmitResponse(ctx, { statusCode: 200, headers: { "Request-Id": ["vendor-1"] }, body: { audio_base64: AUDIO_B64, alignment: ALIGN, normalized_alignment: NORM } });
  assert.deepEqual(r, {
    taskId: "task_pub_1",
    taskData: { audio_base64: AUDIO_B64, alignment: ALIGN, normalized_alignment: NORM },
    immediate: { status: "SUCCESS", progress: "100%" },
    state: { characters: 2 },
  });
  const view = { task_id: "task_pub_1", status: "SUCCESS", data: r.taskData };
  assert.deepEqual(native.presentTimestamps({}, view), { audio_base64: AUDIO_B64, alignment: ALIGN, normalized_alignment: NORM });
  // Extra vendor members never reach the client.
  assert.deepEqual(Object.keys(native.presentTimestamps({}, { task_id: "t", status: "SUCCESS", data: Object.assign({ request_id: "vendor-1", history_item_id: "h" }, r.taskData) })).sort(), ["alignment", "audio_base64", "normalized_alignment"]);
  assert.equal(native.presentTimestamps({}, { task_id: "t", status: "FAILURE", fail_reason: "boom" }).__status, 502);
});

test("parseSubmitResponse (audio route): data: URL result with the format's media type, compact taskData", () => {
  const formats = { mp3_44100_128: "audio/mpeg", wav_16000: "audio/wav", pcm_24000: "application/octet-stream", opus_48000_64: "audio/ogg", ulaw_8000: "audio/basic", alaw_8000: "application/octet-stream" };
  for (const [fmt, mime] of Object.entries(formats)) {
    assert.equal(audioMimeType(fmt), mime);
    const intent = native.decodeAudio(decodeCtx({ text: "Héllo 😀" }, { query: { output_format: [fmt] } }));
    const r = parseSubmitResponse(driverCtx(intent), { statusCode: 200, headers: {}, body: { audio_base64: AUDIO_B64, alignment: ALIGN, normalized_alignment: NORM } });
    assert.deepEqual(r, {
      taskId: "task_pub_1",
      taskData: { characters: 7, output_format: fmt, content_type: mime, bytes: AUDIO.length },
      immediate: { status: "SUCCESS", progress: "100%", url: "data:" + mime + ";base64," + AUDIO_B64 },
      state: { characters: 7 },
    });
    assert.deepEqual(native.presentAudio({}, { task_id: "task_pub_1", status: "SUCCESS", data: r.taskData }), {
      task_id: "task_pub_1", status: "SUCCESS", content: "/v1/videos/task_pub_1/content", content_type: mime, output_format: fmt, bytes: AUDIO.length, characters: 7,
    });
  }
  for (const n of [1, 2, 3, 4, 5]) {
    const b64 = Buffer.alloc(n, 7).toString("base64");
    const intent = native.decodeAudio(decodeCtx({ text: "Hi" }));
    assert.equal(parseSubmitResponse(driverCtx(intent), { statusCode: 200, headers: {}, body: { audio_base64: b64 } }).taskData.bytes, n);
  }
});

test("parseSubmitResponse fails (refund) without audio or with broken base64", () => {
  const intent = native.decodeAudio(decodeCtx({ text: "Hi" }));
  for (const body of [null, "text", {}, { audio_base64: "" }, { detail: { status: "x" } }]) {
    assert.throws(() => parseSubmitResponse(driverCtx(intent), { statusCode: 200, headers: {}, body }), /ElevenLabs returned no audio/);
  }
  assert.throws(() => parseSubmitResponse(driverCtx(intent), { statusCode: 200, headers: {}, body: { audio_base64: "ab$d" } }), /not valid base64/);
  assert.throws(() => parseSubmitResponse(driverCtx(intent), { statusCode: 200, headers: {}, body: { audio_base64: "abcde" } }), /not valid base64/);
});

test("tasks are never polled", () => {
  assert.throws(() => buildQueryRequest({}), /complete on submission/);
  assert.deepEqual(parseTaskResult({}, {}), { status: "UNKNOWN" });
});

// --- billing ------------------------------------------------------------------------

test("extractUsage reserves the text's characters at the model's list price", () => {
  const intent = native.decodeTimestamps(decodeCtx({ text: "你好，世界 hello" }));
  assert.deepEqual(extractUsage(driverCtx(intent)), { characters: 11, list_usd: 0.00088 });
  assert.deepEqual(extractUsage(driverCtx(intent, { upstreamModel: "eleven_flash_v2_5" })), { characters: 11, list_usd: 0.00044 });
  assert.equal(extractUsage(Object.assign(driverCtx(intent), { usagePurpose: "billing_ratios" })), null);
  assert.deepEqual(speechUsage(40000, "eleven_flash_v2_5"), { characters: 40000, list_usd: 1.6 });
  assert.deepEqual(speechUsage(100000, "eleven_v4"), { characters: 100000, list_usd: 8 });
  assert.deepEqual(speechUsage(5, "unknown-model"), { characters: 5, list_usd: 0.0004 });
});

test("extractUsageOnComplete settles on the characters sent, alignment as fallback, null without data", () => {
  const q = { taskId: "t", publicTaskId: "t", action: "tts_timestamps", model: "alias", upstreamModel: "eleven_flash_v2_5", state: { characters: 20 } };
  const data = { audio_base64: AUDIO_B64, alignment: ALIGN };
  assert.deepEqual(extractUsageOnComplete(q, { status: "SUCCESS" }, data), { characters: 20, list_usd: 0.0008 });
  assert.deepEqual(extractUsageOnComplete(Object.assign({}, q, { state: null }), { status: "SUCCESS" }, data), { characters: 2, list_usd: 0.00008 });
  assert.deepEqual(extractUsageOnComplete(Object.assign({}, q, { state: null }), { status: "SUCCESS" }, { characters: 9 }), { characters: 9, list_usd: 0.00036 });
  assert.equal(extractUsageOnComplete(q, { status: "SUCCESS" }, undefined), null);
  assert.equal(extractUsageOnComplete(Object.assign({}, q, { state: null }), { status: "SUCCESS" }, {}), null);
});

test("task hooks do not mutate their arguments", () => {
  const dctx = deepFreeze(decodeCtx({ text: "Hi", voice_settings: { stability: 0.4 } }, { query: { output_format: ["wav_44100"] } }));
  const intent = native.decodeAudio(dctx);
  const ctx = deepFreeze(driverCtx(intent, { config: { zeroRetention: true } }));
  buildSubmitRequest(ctx);
  extractUsage(ctx);
  const resp = deepFreeze({ statusCode: 200, headers: {}, body: { audio_base64: AUDIO_B64, alignment: ALIGN } });
  const r = parseSubmitResponse(ctx, resp);
  extractUsageOnComplete(deepFreeze({ upstreamModel: "eleven_v3", state: r.state }), deepFreeze({ status: "SUCCESS" }), deepFreeze(r.taskData));
  native.presentAudio({}, deepFreeze({ task_id: "t", status: "SUCCESS", data: r.taskData }));
  assert.deepEqual(taskSpeechBody(deepFreeze({ text: "x", audio_effects: { pan: 0 } }), "eleven_v3"), { text: "x", model_id: "eleven_v3", audio_effects: { pan: 0 } });
});

test("both READMEs document the task routes, prices on the plugin tab and Bearer-only auth", () => {
  for (const name of ["README.md", "README.zh-CN.md"]) {
    const text = readFileSync(new URL("../" + name, import.meta.url), "utf8");
    for (const needle of [
      "/v1/text-to-speech/{voice_id}/with-timestamps",
      "/" + KEY + "/v1/text-to-speech/{voice_id}",
      "/elevenlabs/v1/text-to-speech/{voice_id}",
      "/elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps",
      "https://your-gateway.example/elevenlabs/v1/text-to-speech/",
      "/v1/videos/{task_id}/content",
      'tier("base", u("characters") * 80 / 1000000)',
      'tier("base", u("characters") * 40 / 1000000)',
      KEY + "::",
      "Authorization: Bearer",
      "xi-api-key",
    ]) {
      assert.ok(text.includes(needle), name + " has " + needle);
    }
  }
});
