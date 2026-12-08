// Size cap of the downloadable audio route: text whose with-timestamps reply
// could exceed the gateway's 1 MiB limit is refused before ElevenLabs is called.
import { test } from "node:test";
import assert from "node:assert/strict";

const plugin = await import("../plugin.js");
const { native, buildSubmitRequest, audioRouteCharCap, estimateAudioReplyBytes, formatKbps, checkAudioRouteSize } = plugin;

const MIB = 1048576;
const BUDGET = Math.floor(MIB * 0.72);
const FORMATS = [
  "mp3_22050_32", "mp3_24000_48", "mp3_44100_32", "mp3_44100_64", "mp3_44100_96", "mp3_44100_128", "mp3_44100_192",
  "pcm_8000", "pcm_16000", "pcm_22050", "pcm_24000", "pcm_32000", "pcm_44100", "pcm_48000",
  "ulaw_8000", "alaw_8000",
  "opus_48000_32", "opus_48000_64", "opus_48000_96", "opus_48000_128", "opus_48000_192",
  "wav_8000", "wav_16000", "wav_22050", "wav_24000", "wav_32000", "wav_44100", "wav_48000",
];

function decodeCtx(body, format) {
  return {
    method: "POST",
    path: "/byaiden_elevenlabs/v1/text-to-speech/VoiceAbc123",
    params: { voice_id: "VoiceAbc123" },
    query: format ? { output_format: [format] } : {},
    requestHeaders: {},
    body: { kind: "json", value: body },
  };
}

function driverCtx(action, text, format, extra) {
  return Object.assign({
    requestBody: { voice_id: "VoiceAbc123", output_format: format, body: { text: text, model_id: "eleven_flash_v2_5" } },
    requestHeaders: {}, action: action, model: "eleven_flash_v2_5", upstreamModel: "eleven_flash_v2_5",
    baseUrl: "https://api.elevenlabs.io", apiKey: "sk_test", authHeader: "sk_test", upstream: { kind: "vendor" },
    config: {}, files: [], publicTaskId: "task_pub_1",
  }, extra || {});
}

// The with-timestamps reply ElevenLabs would send for this text if every
// character took the plugin's assumed time: audio of bitrate x seconds plus
// alignment and normalized_alignment, serialized like Python's json (escaped
// Unicode, ", " separators), times with three decimals.
function worstReplyBytes(text, format, speed) {
  const chars = Array.from(text);
  const s = speed && speed < 1 ? speed : 1;
  const secs = chars.map((c) => (/[0-9]/.test(c) ? 0.5 : /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(c) ? 0.25 : 0.1) / s);
  const total = secs.reduce((a, b) => a + b, 0) + 1;
  const audio = Math.ceil(total * formatKbps(format) * 1000 / 8);
  let t = 0.5;
  const starts = [], ends = [];
  for (const d of secs) { starts.push(+t.toFixed(3)); t += d; ends.push(+t.toFixed(3)); }
  const align = { characters: chars, character_start_times_seconds: starts, character_end_times_seconds: ends };
  const json = JSON.stringify({ alignment: align, normalized_alignment: align }, null, 0)
    .replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))
    .replace(/,/g, ", ");
  return Math.ceil(audio / 3) * 4 + json.length + 40;
}

test("bitrate per output format; unknown formats get the highest", () => {
  assert.equal(formatKbps("mp3_44100_128"), 128);
  assert.equal(formatKbps("mp3_22050_32"), 32);
  assert.equal(formatKbps("pcm_24000"), 384);
  assert.equal(formatKbps("pcm_44100"), 705.6);
  assert.equal(formatKbps("wav_44100"), 705.6);
  assert.equal(formatKbps("ulaw_8000"), 64);
  assert.equal(formatKbps("alaw_8000"), 64);
  assert.ok(Math.abs(formatKbps("opus_48000_128") - 147.2) < 1e-9, "opus nominal + 15%");
  for (const f of ["", "flac_44100", "mp3_44100", "pcm", undefined]) assert.equal(formatKbps(f), 768, String(f));
  for (const f of FORMATS) assert.ok(formatKbps(f) <= 768, f);
});

test("caps per format (speed 1 and 0.7) are what the README tables show", () => {
  const want = {
    mp3_22050_32: [1251, 535, 905, 379],
    mp3_44100_64: [656, 271, 467, 191],
    mp3_44100_128: [332, 135, 235, 95],
    mp3_44100_192: [220, 89, 155, 62],
    opus_48000_64: [573, 236, 407, 166],
    opus_48000_128: [289, 117, 204, 82],
    ulaw_8000: [656, 271, 467, 191],
    pcm_16000: [164, 66, 115, 46],
    pcm_24000: [106, 42, 74, 30],
    wav_44100: [53, 21, 37, 15],
    wav_48000: [48, 19, 34, 13],
  };
  for (const [f, [l1, c1, l7, c7]] of Object.entries(want)) {
    const a = audioRouteCharCap(f, 1), b = audioRouteCharCap(f, 0.7);
    assert.deepEqual([a.latin, a.cjk, b.latin, b.cjk], [l1, c1, l7, c7], f);
    assert.equal(a.budget_bytes, BUDGET);
  }
});

test("boundaries: the cap passes, one more character is refused before upstream", () => {
  for (const f of FORMATS) {
    const c = audioRouteCharCap(f, 1);
    assert.ok(c.latin >= 40 && c.cjk >= 15, f + " leaves a usable cap");
    assert.doesNotThrow(() => native.decodeAudio(decodeCtx({ text: "a".repeat(c.latin), model_id: "eleven_flash_v2_5" }, f)), f);
    assert.throws(() => native.decodeAudio(decodeCtx({ text: "a".repeat(c.latin + 1), model_id: "eleven_flash_v2_5" }, f)), /text is too long for the downloadable audio route/, f);
    assert.doesNotThrow(() => native.decodeAudio(decodeCtx({ text: "中".repeat(c.cjk), model_id: "eleven_flash_v2_5" }, f)), f);
    assert.throws(() => native.decodeAudio(decodeCtx({ text: "中".repeat(c.cjk + 1), model_id: "eleven_flash_v2_5" }, f)), /too long/, f);
    assert.ok(estimateAudioReplyBytes("a".repeat(c.latin), f, 1) <= BUDGET, f);
    assert.ok(estimateAudioReplyBytes("a".repeat(c.latin + 1), f, 1) > BUDGET, f);
  }
  // Default format is mp3_44100_128.
  assert.doesNotThrow(() => native.decodeAudio(decodeCtx({ text: "a".repeat(332) })));
  assert.throws(() => native.decodeAudio(decodeCtx({ text: "a".repeat(333) })), /mp3_44100_128/);
});

test("the refusal names the cap, the alternatives and that nothing was charged", () => {
  assert.throws(() => checkAudioRouteSize("a".repeat(400), "mp3_44100_128", 1), (e) => {
    assert.match(e.message, /about 332 Latin-script or 135 Chinese, Japanese or Korean characters/);
    assert.match(e.message, /1 MiB/);
    assert.match(e.message, /POST \/v1\/text-to-speech\/\{voice_id\}\/with-timestamps/);
    assert.match(e.message, /POST \/v1\/audio\/speech/);
    assert.match(e.message, /not sent to ElevenLabs and not charged/);
    return true;
  });
});

test("speed below 1 lowers the cap; faster speech does not raise it; unset speed counts as 1", () => {
  const f = "mp3_44100_128";
  const c1 = audioRouteCharCap(f, 1), c7 = audioRouteCharCap(f, 0.7), c9 = audioRouteCharCap(f, 0.9);
  assert.ok(c7.latin < c9.latin && c9.latin < c1.latin);
  assert.deepEqual(audioRouteCharCap(f, 1.2), c1);
  assert.deepEqual(audioRouteCharCap(f, undefined), c1);
  const slow = { text: "a".repeat(c7.latin + 1), model_id: "eleven_flash_v2_5", voice_settings: { speed: 0.7 } };
  assert.throws(() => native.decodeAudio(decodeCtx(slow, f)), /speed 0.7 it takes about 235 Latin-script/);
  assert.doesNotThrow(() => native.decodeAudio(decodeCtx(Object.assign({}, slow, { voice_settings: { speed: 1 } }), f)));
  assert.doesNotThrow(() => native.decodeAudio(decodeCtx(Object.assign({}, slow, { voice_settings: { stability: 0.5 } }), f)));
});

test("Chinese, Japanese and Korean characters and digits count as slower than letters", () => {
  const f = "mp3_44100_128";
  const a = estimateAudioReplyBytes("abcd", f, 1);
  for (const t of ["中文字符", "かなカナ", "한국어요", "𠀀𠀁𠀂𠀃", "ＡＢＣＤ"]) {
    assert.equal(estimateAudioReplyBytes(t, f, 1), estimateAudioReplyBytes("中中中中", f, 1), t);
    assert.ok(estimateAudioReplyBytes(t, f, 1) > a, t);
  }
  assert.ok(estimateAudioReplyBytes("1234", f, 1) > estimateAudioReplyBytes("中中中中", f, 1));
  // Other scripts and emoji count like letters.
  for (const t of ["äöüß", "абвг", "αβγδ", "😀😀😀😀", "    "]) assert.equal(estimateAudioReplyBytes(t, f, 1), a, t);
  // Mixed text adds up per character.
  const c = audioRouteCharCap(f, 1);
  const mixed = "中".repeat(Math.floor(c.cjk / 2)) + "a".repeat(Math.floor(c.latin / 2) - 2);
  assert.doesNotThrow(() => checkAudioRouteSize(mixed, f, 1));
  assert.throws(() => checkAudioRouteSize(mixed + "中".repeat(10), f, 1), /too long/);
  assert.throws(() => checkAudioRouteSize("2026".repeat(20), f, 1), /too long/);
});

test("a worst-case reply at the cap stays under 75% of 1 MiB for every format", () => {
  for (const f of FORMATS) {
    for (const speed of [1, 0.7]) {
      const c = audioRouteCharCap(f, speed);
      for (const t of ["a".repeat(c.latin), "中".repeat(c.cjk), "7".repeat(c.digits)]) {
        const worst = worstReplyBytes(t, f, speed);
        const est = estimateAudioReplyBytes(t, f, speed);
        assert.ok(worst <= est, f + " estimate covers the serialized reply: " + worst + " > " + est);
        assert.ok(worst < 0.75 * MIB, f + " " + speed + ": " + worst);
      }
    }
  }
});

test("only the audio route is capped; with-timestamps keeps its own limits", () => {
  const long = { text: "a".repeat(5000), model_id: "eleven_flash_v2_5" };
  assert.doesNotThrow(() => native.decodeTimestamps(decodeCtx(long, "wav_48000")));
  assert.doesNotThrow(() => buildSubmitRequest(driverCtx("tts_timestamps", long.text, "wav_48000")));
});

test("buildSubmitRequest re-checks the cap on both upstream kinds, before any request is built", () => {
  const text = "a".repeat(200);
  assert.throws(() => buildSubmitRequest(driverCtx("tts_audio", text, "pcm_24000")), /too long/);
  assert.throws(() => buildSubmitRequest(driverCtx("tts_audio", text, "pcm_24000", { upstream: { kind: "new_api" }, baseUrl: "https://middle.example", authHeader: "Bearer sk-mid" })), /too long/);
  assert.equal(buildSubmitRequest(driverCtx("tts_audio", text, "mp3_44100_128")).method, "POST");
  const slow = driverCtx("tts_audio", "a".repeat(300), "mp3_44100_128");
  slow.requestBody.body.voice_settings = { speed: 0.7 };
  assert.throws(() => buildSubmitRequest(slow), /speed 0.7/);
});

test("both READMEs carry the cap table as the code computes it", async () => {
  const { readFileSync } = await import("node:fs");
  for (const name of ["README.md", "README.zh-CN.md"]) {
    const text = readFileSync(new URL("../" + name, import.meta.url), "utf8");
    const rows = text.split("\n").filter((l) => /^\| `(mp3|opus|pcm|ulaw)_/.test(l));
    assert.equal(rows.length, 11, name);
    for (const row of rows) {
      const cells = row.split("|").map((c) => c.trim()).filter(Boolean);
      const nums = cells.slice(1).map(Number);
      for (const f of cells[0].match(/`([a-z0-9_]+)`/g).map((x) => x.slice(1, -1))) {
        const a = audioRouteCharCap(f, 1), b = audioRouteCharCap(f, 0.7);
        assert.deepEqual(nums, [a.latin, a.cjk, b.latin, b.cjk], name + " " + f);
      }
    }
  }
});
