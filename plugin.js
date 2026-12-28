// ElevenLabs: serves the OpenAI-compatible POST /v1/audio/speech endpoint on a
// type-61 channel and answers with the audio bytes ElevenLabs returns. A task
// part (end of file) adds ElevenLabs' own text to speech with timestamps and a
// text to speech route whose audio downloads through the gateway.
//
// One client endpoint, three ElevenLabs APIs, chosen by the upstream model:
//   - Text to speech (eleven_v4, eleven_v4_turbo, eleven_v3,
//     eleven_v3_conversational, eleven_multilingual_v2, Flash, Turbo):
//     POST /v1/text-to-speech/{voice_id}
//   - Music (music_v2_5, music_v2): POST /v1/music
//   - Sound effects (eleven_text_to_sound_v3): POST /v1/sound-generation
//
// new-api parses /v1/audio/speech bodies into the OpenAI fields (model, input,
// voice, instructions, response_format, speed, stream_format, metadata), so
// ElevenLabs options travel in `metadata`. Billing is new-api's: the input
// characters for speech, and the requested length in metadata for music and
// sound effects, read by a billing expression with param(). Every
// price-determining value is required and validated here, so the audio
// delivered always matches what the expression charged.

export const meta = {
  "apiVersion": 1,
  "key": "byaiden_elevenlabs",
  "name": { "en": "ElevenLabs", "zh": "ElevenLabs" },
  "version": "1.2.0",
  "author": { "name": "ByAiden", "url": "https://github.com/ByAiden" },
  "description": {
    "en": "ElevenLabs speech, music and sound effects, timestamped TTS, lipsync, dubbing and voice previews",
    "zh": "ElevenLabs 文本转语音、音乐和音效，时间戳、口型同步、配音和声音设计试听"
  },
  "icon": "ElevenLabs",
  "website": "https://elevenlabs.io",
  "baseUrl": "https://api.elevenlabs.io",
  "models": [
    "eleven_v4",
    "eleven_v4_turbo",
    "eleven_v3",
    "eleven_v3_conversational",
    "eleven_multilingual_v2",
    "eleven_flash_v2_5",
    "eleven_flash_v2",
    "eleven_turbo_v2_5",
    "eleven_turbo_v2",
    "music_v2_5",
    "music_v2",
    "eleven_text_to_sound_v3",
    "eleven_lipsync_v1",
    "dubbing_v2.5",
    "eleven_ttv_v4"
  ],
  "fetchMode": "per_task",
  "upstreams": ["vendor", "new_api"],
  "usageSchema": {
    "characters": {
      "type": "number",
      "unit": "token",
      "description": { "en": "Text to speech character unit price", "zh": "文本转语音字符单价" }
    },
    "list_usd": {
      "type": "number",
      "unit": "credit",
      "description": { "en": "ElevenLabs list price in USD unit price", "zh": "ElevenLabs 官方列表价（美元）单价" }
    }
  },
  "usageExamples": [
    { "label": "1,000 characters", "facts": { "characters": 1000, "list_usd": 0.08 } }
  ],
  "usageProfiles": [
    {
      "models": ["eleven_v4", "eleven_v3", "eleven_multilingual_v2"],
      "schema": {
        "characters": {
          "type": "number",
          "unit": "token",
          "description": { "en": "Text to speech character unit price", "zh": "文本转语音字符单价" }
        },
        "list_usd": {
          "type": "number",
          "unit": "credit",
          "description": { "en": "ElevenLabs list price in USD unit price", "zh": "ElevenLabs 官方列表价（美元）单价" }
        }
      },
      "examples": [
        { "label": "1,000 characters", "facts": { "characters": 1000, "list_usd": 0.08 } }
      ]
    },
    {
      "models": [
        "eleven_v4_turbo",
        "eleven_v3_conversational",
        "eleven_flash_v2_5",
        "eleven_flash_v2",
        "eleven_turbo_v2_5",
        "eleven_turbo_v2"
      ],
      "schema": {
        "characters": {
          "type": "number",
          "unit": "token",
          "description": { "en": "Text to speech character unit price", "zh": "文本转语音字符单价" }
        },
        "list_usd": {
          "type": "number",
          "unit": "credit",
          "description": { "en": "ElevenLabs list price in USD unit price", "zh": "ElevenLabs 官方列表价（美元）单价" }
        }
      },
      "examples": [
        { "label": "1,000 characters", "facts": { "characters": 1000, "list_usd": 0.04 } }
      ]
    },
    {"models": ["eleven_lipsync_v1"], "schema": {"seconds": {"type": "number", "unit": "second", "description": {"en": "Source media second unit price", "zh": "源媒体每秒单价"}}}, "examples": [{"label": "60 seconds", "facts": {"seconds": 60}}]},
    {"models": ["dubbing_v2.5"], "schema": {"minutes": {"type": "number", "unit": "credit", "description": {"en": "Source media minute unit price", "zh": "源媒体每分钟单价"}}}, "examples": [{"label": "1 minute", "facts": {"minutes": 1}}]},
    {"models": ["eleven_ttv_v4"], "schema": {"characters": {"type": "number", "unit": "token", "description": {"en": "Preview text character unit price", "zh": "试听文本字符单价"}}}, "examples": [{"label": "200 characters", "facts": {"characters": 200}}]}
  ],
  "routes": [
    {
      "method": "POST",
      "path": "/v1/text-to-speech/:voice_id/with-timestamps",
      "type": "submit",
      "decode": "decodeTimestamps",
      "render": "presentTimestamps",
      "retainResult": false
    },
    {
      "method": "POST",
      "path": "/byaiden_elevenlabs/v1/text-to-speech/:voice_id",
      "type": "submit",
      "decode": "decodeAudio",
      "render": "presentAudio"
    },
    {
      "method": "POST",
      "path": "/elevenlabs/v1/text-to-speech/:voice_id/with-timestamps",
      "type": "submit",
      "decode": "decodeTimestamps",
      "render": "presentTimestamps",
      "retainResult": false
    },
    {
      "method": "POST",
      "path": "/elevenlabs/v1/text-to-speech/:voice_id",
      "type": "submit",
      "decode": "decodeAudio",
      "render": "presentAudio"
    },
    {"method": "POST", "path": "/elevenlabs/v1/lipsync", "type": "submit", "decode": "decodeLip", "render": "presentMedia"},
    {"method": "POST", "path": "/elevenlabs/v1/dubbing/project", "type": "submit", "decode": "decodeDub", "render": "presentMedia"},
    {"method": "POST", "path": "/elevenlabs/v1/text-to-voice/design", "type": "submit", "decode": "decodeDesign", "render": "presentDesign", "retainResult": false},
    {"method": "GET", "path": "/elevenlabs/v1/jobs/:id", "type": "query", "taskIdParam": "id", "render": "presentMedia"}
  ],
  "relay": [
    {
      "incoming_path": "/v1/audio/speech",
      "upstream_path": "/v1/text-to-speech",
      "converter": "plugin",
      "auth": { "type": "header", "name": "xi-api-key", "value": "{api_key}" }
    }
  ],
  "channelConfig": {
    "type": "object",
    "properties": {
      "defaultVoiceId": {
        "type": "string",
        "title": { "en": "Default voice ID", "zh": "默认音色 ID" },
        "description": {
          "en": "ElevenLabs voice used when the request names an OpenAI voice such as alloy or none at all",
          "zh": "请求使用 alloy 等 OpenAI 音色名或未指定音色时使用的 ElevenLabs 音色"
        },
        "default": "JBFqnCBsd6RMkjVDRZzb",
        "minLength": 1,
        "maxLength": 64,
        "pattern": "^[A-Za-z0-9]+$"
      },
      "zeroRetention": {
        "type": "boolean",
        "title": { "en": "Zero retention mode", "zh": "零保留模式" },
        "description": {
          "en": "Send enable_logging=false so ElevenLabs keeps no history; enterprise accounts only",
          "zh": "发送 enable_logging=false，ElevenLabs 不保留历史记录；仅企业账号可用"
        },
        "default": false
      }
    }
  },
  "keyHint": {
    "en": "ElevenLabs API key, sent as the xi-api-key header",
    "zh": "ElevenLabs API 密钥，以 xi-api-key 请求头发送"
  }
};

const SPEECH_PATH = "/v1/audio/speech";

// Character limit per request of each text to speech model.
const TTS_CHAR_LIMITS = {
  eleven_v4: 100000,
  eleven_v4_turbo: 100000,
  eleven_v3: 5000,
  eleven_v3_conversational: 5000,
  eleven_multilingual_v2: 10000,
  eleven_flash_v2_5: 40000,
  eleven_flash_v2: 30000,
  eleven_turbo_v2_5: 40000,
  eleven_turbo_v2: 30000
};
// Models without a speed control.
const NO_SPEED_MODELS = { eleven_v4: true };
const DEFAULT_TTS_CHAR_LIMIT = 40000;
const MUSIC_PROMPT_LIMIT = 4100;
const MUSIC_LYRICS_LIMIT = 4000;
const MUSIC_MIN_MS = 3000;
const MUSIC_MAX_MS = 600000;
const SFX_MIN_SECONDS = 0.5;
const SFX_MAX_SECONDS = 30;
const SPEED_MIN = 0.7;
const SPEED_MAX = 1.2;

const OPENAI_VOICES = [
  "alloy", "ash", "ballad", "cedar", "coral", "echo", "fable", "marin",
  "nova", "onyx", "sage", "shimmer", "verse"
];

const COMMON_FORMATS = [
  "mp3_22050_32", "mp3_24000_48", "mp3_44100_32", "mp3_44100_64", "mp3_44100_96",
  "mp3_44100_128", "mp3_44100_192",
  "pcm_8000", "pcm_16000", "pcm_22050", "pcm_24000", "pcm_32000", "pcm_44100", "pcm_48000",
  "ulaw_8000", "alaw_8000",
  "opus_48000_32", "opus_48000_64", "opus_48000_96", "opus_48000_128", "opus_48000_192"
];
const WAV_FORMATS = ["wav_8000", "wav_16000", "wav_22050", "wav_24000", "wav_32000", "wav_44100", "wav_48000"];
const MUSIC_EXTRA_FORMATS = ["mp3_48000_128", "mp3_48000_192", "mp3_48000_240", "mp3_48000_320"];

// OpenAI response_format -> ElevenLabs output_format. OpenAI pcm is 24 kHz
// 16-bit little-endian mono, the same as pcm_24000.
const RESPONSE_FORMATS = {
  mp3: "mp3_44100_128",
  opus: "opus_48000_128",
  wav: "wav_44100",
  pcm: "pcm_24000"
};

const KINDS = {
  tts: {
    label: "Text to speech",
    formats: COMMON_FORMATS.concat(WAV_FORMATS),
    options: [
      "voice_id", "output_format", "voice_settings", "language_code", "seed", "previous_text",
      "next_text", "apply_text_normalization", "apply_language_text_normalization", "use_pvc_as_ivc",
      "audio_effects"
    ]
  },
  music: {
    label: "Music",
    formats: COMMON_FORMATS.concat(MUSIC_EXTRA_FORMATS),
    options: ["music_length_ms", "output_format", "force_instrumental", "seed", "lyrics_text", "use_phonetic_names", "sign_with_c2pa"]
  },
  sfx: {
    label: "Sound effects",
    formats: COMMON_FORMATS.concat(WAV_FORMATS),
    options: ["duration_seconds", "output_format", "loop", "prompt_influence"]
  }
};

// Options that address resources of the ElevenLabs account behind the channel
// (history, dictionaries, finetunes, stored songs) or change how a song is
// priced. Rejected with a reason instead of dropped silently.
const REJECTED_OPTIONS = {
  previous_request_ids: "it references generations of the gateway's ElevenLabs account",
  next_request_ids: "it references generations of the gateway's ElevenLabs account",
  pronunciation_dictionary_locators: "it references dictionaries of the gateway's ElevenLabs account",
  finetune_id: "it references finetunes of the gateway's ElevenLabs account",
  finetune_strength: "it only applies to finetunes of the gateway's ElevenLabs account",
  store_for_inpainting: "it stores songs in the gateway's ElevenLabs account",
  composition_plan: "the song length is billed from metadata.music_length_ms; send a prompt in input",
  music_prompt: "it is deprecated by ElevenLabs; send a prompt in input",
  respect_sections_durations: "it only applies to composition plans",
  generation_mode: "it is not part of the public ElevenLabs music API",
  enable_logging: "zero retention mode is a channel setting",
  optimize_streaming_latency: "it only applies to streaming",
  text: "the text goes in input",
  prompt: "the prompt goes in input",
  model_id: "the model goes in model"
};

const VOICE_SETTINGS = {
  stability: [0, 1],
  similarity_boost: [0, 1],
  style: [0, 1],
  speed: [SPEED_MIN, SPEED_MAX],
  clone_strength: [0, 1],
  use_speaker_boost: "boolean"
};

function fail(message) {
  throw new Error(message);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function present(value) {
  return value !== undefined && value !== null;
}

function charCount(text) {
  return Array.from(text).length;
}

function finiteNumber(value, name, min, max) {
  if (typeof value !== "number" || !isFinite(value)) fail(name + " must be a number.");
  if (value < min || value > max) fail(name + " must be between " + min + " and " + max + ".");
  return value;
}

function integer(value, name, min, max) {
  finiteNumber(value, name, min, max);
  if (Math.floor(value) !== value) fail(name + " must be an integer.");
  return value;
}

function bool(value, name) {
  if (typeof value !== "boolean") fail(name + " must be true or false.");
  return value;
}

function text(value, name, maxChars) {
  if (typeof value !== "string") fail(name + " must be a string.");
  if (maxChars && charCount(value) > maxChars) fail(name + " is limited to " + maxChars + " characters.");
  return value;
}

export function modelKind(model) {
  const m = String(model || "");
  if (m.indexOf("music_") === 0) return "music";
  if (m.indexOf("eleven_text_to_sound") === 0) return "sfx";
  if ([LIP, DUB, DESIGN].includes(m)) return "task";
  return "tts";
}

function readMetadata(body, kind, model) {
  const metadata = body.metadata;
  if (!present(metadata)) return {};
  if (!isObject(metadata)) fail("metadata must be an object of ElevenLabs options.");
  const allowed = KINDS[kind].options;
  Object.keys(metadata).forEach(function (name) {
    if (REJECTED_OPTIONS[name]) fail("metadata." + name + " is not supported: " + REJECTED_OPTIONS[name] + ".");
    if (allowed.indexOf(name) < 0) {
      fail("metadata." + name + " is not an option of " + KINDS[kind].label.toLowerCase() + " (" + model + "). Supported: " + allowed.join(", ") + ".");
    }
  });
  return metadata;
}

function outputFormat(body, metadata, kind) {
  const formats = KINDS[kind].formats;
  if (present(metadata.output_format)) {
    const f = metadata.output_format;
    if (typeof f !== "string" || formats.indexOf(f) < 0) {
      fail("metadata.output_format must be one of: " + formats.join(", ") + ".");
    }
    return f;
  }
  const rf = present(body.response_format) && body.response_format !== "" ? body.response_format : "mp3";
  const mapped = RESPONSE_FORMATS[rf];
  if (!mapped) fail("response_format " + JSON.stringify(rf) + " is not supported; use mp3, opus, wav or pcm, or set metadata.output_format.");
  if (formats.indexOf(mapped) < 0) fail("response_format " + rf + " is not available for " + KINDS[kind].label.toLowerCase() + "; use mp3, opus or pcm.");
  return mapped;
}

function checkCommon(body) {
  if (present(body.instructions) && body.instructions !== "") {
    fail("instructions is not supported by ElevenLabs; for eleven_v3 and eleven_v4 put audio tags such as [whispers] into input.");
  }
  if (body.stream_format === "sse") fail("stream_format sse is not supported; the audio is returned in one response.");
  if (present(body.stream_format) && body.stream_format !== "" && body.stream_format !== "audio") {
    fail("stream_format must be audio.");
  }
  if (typeof body.input !== "string" || body.input.trim() === "") fail("input is required.");
}

function speechVoice(body, metadata, config) {
  if (present(metadata.voice_id)) {
    const id = metadata.voice_id;
    if (typeof id !== "string" || !/^[A-Za-z0-9]{1,64}$/.test(id)) fail("metadata.voice_id must be an ElevenLabs voice ID.");
    return id;
  }
  const voice = typeof body.voice === "string" ? body.voice.trim() : "";
  if (voice === "" || OPENAI_VOICES.indexOf(voice.toLowerCase()) >= 0) {
    const fallback = String((config && config.defaultVoiceId) || "JBFqnCBsd6RMkjVDRZzb");
    if (!/^[A-Za-z0-9]{1,64}$/.test(fallback)) fail("The channel's default voice ID is invalid.");
    return fallback;
  }
  if (!/^[A-Za-z0-9]{1,64}$/.test(voice)) {
    fail("voice must be an ElevenLabs voice ID (letters and digits), such as JBFqnCBsd6RMkjVDRZzb.");
  }
  return voice;
}

function voiceSettings(value, model, prefix) {
  const p = prefix === undefined ? "metadata." : prefix;
  if (!isObject(value)) fail(p + "voice_settings must be an object.");
  const out = {};
  Object.keys(value).forEach(function (name) {
    const rule = VOICE_SETTINGS[name];
    if (!rule) fail(p + "voice_settings." + name + " is not supported. Supported: " + Object.keys(VOICE_SETTINGS).join(", ") + ".");
    const v = value[name];
    if (!present(v)) return;
    if (rule === "boolean") out[name] = bool(v, p + "voice_settings." + name);
    else out[name] = finiteNumber(v, p + "voice_settings." + name, rule[0], rule[1]);
  });
  if (present(out.speed) && NO_SPEED_MODELS[model]) fail(model + " has no speed control; leave speed unset.");
  return out;
}

function querySuffix(format, config) {
  let q = "?output_format=" + encodeURIComponent(format);
  if (config && config.zeroRetention === true) q += "&enable_logging=false";
  return q;
}

function buildSpeech(body, model, metadata, config) {
  const limit = TTS_CHAR_LIMITS[model] || DEFAULT_TTS_CHAR_LIMIT;
  text(body.input, "input", limit);
  const voice = speechVoice(body, metadata, config);
  const format = outputFormat(body, metadata, "tts");
  const out = { text: body.input, model_id: model };
  if (present(metadata.voice_settings)) out.voice_settings = voiceSettings(metadata.voice_settings, model);
  if (present(body.speed) && body.speed !== 1) {
    if (NO_SPEED_MODELS[model]) fail(model + " has no speed control; leave speed unset.");
    finiteNumber(body.speed, "speed", SPEED_MIN, SPEED_MAX);
    if (out.voice_settings && present(out.voice_settings.speed) && out.voice_settings.speed !== body.speed) {
      fail("speed and metadata.voice_settings.speed differ; set only one.");
    }
    out.voice_settings = Object.assign({}, out.voice_settings || {}, { speed: body.speed });
  }
  if (present(metadata.language_code)) {
    const code = metadata.language_code;
    if (typeof code !== "string" || !/^[a-z]{2,3}$/.test(code)) fail("metadata.language_code must be an ISO 639-1 or 639-3 code such as en.");
    out.language_code = code;
  }
  if (present(metadata.seed)) out.seed = integer(metadata.seed, "metadata.seed", 0, 4294967295);
  if (present(metadata.previous_text)) out.previous_text = text(metadata.previous_text, "metadata.previous_text", limit);
  if (present(metadata.next_text)) out.next_text = text(metadata.next_text, "metadata.next_text", limit);
  if (present(metadata.apply_text_normalization)) {
    const n = metadata.apply_text_normalization;
    if (["auto", "on", "off"].indexOf(n) < 0) fail("metadata.apply_text_normalization must be auto, on or off.");
    out.apply_text_normalization = n;
  }
  if (present(metadata.apply_language_text_normalization)) {
    out.apply_language_text_normalization = bool(metadata.apply_language_text_normalization, "metadata.apply_language_text_normalization");
  }
  if (present(metadata.use_pvc_as_ivc)) out.use_pvc_as_ivc = bool(metadata.use_pvc_as_ivc, "metadata.use_pvc_as_ivc");
  if (present(metadata.audio_effects)) {
    if (!isObject(metadata.audio_effects)) fail("metadata.audio_effects must be an object.");
    out.audio_effects = metadata.audio_effects;
  }
  return {
    path: "/v1/text-to-speech/" + encodeURIComponent(voice) + querySuffix(format, config),
    body: out,
    format: format
  };
}

function rejectSpeed(body, kind) {
  if (present(body.speed) && body.speed !== 1) fail("speed is not supported for " + KINDS[kind].label.toLowerCase() + ".");
}

function buildMusic(body, model, metadata, config) {
  rejectSpeed(body, "music");
  text(body.input, "input", MUSIC_PROMPT_LIMIT);
  if (!present(metadata.music_length_ms)) {
    fail("metadata.music_length_ms is required: the song length in milliseconds (" + MUSIC_MIN_MS + " to " + MUSIC_MAX_MS + "), which is also what the request is billed for.");
  }
  const format = outputFormat(body, metadata, "music");
  const out = {
    prompt: body.input,
    model_id: model,
    music_length_ms: integer(metadata.music_length_ms, "metadata.music_length_ms", MUSIC_MIN_MS, MUSIC_MAX_MS)
  };
  if (present(metadata.force_instrumental)) out.force_instrumental = bool(metadata.force_instrumental, "metadata.force_instrumental");
  if (present(metadata.seed)) out.seed = integer(metadata.seed, "metadata.seed", 0, 2147483647);
  if (present(metadata.lyrics_text)) out.lyrics_text = text(metadata.lyrics_text, "metadata.lyrics_text", MUSIC_LYRICS_LIMIT);
  if (present(metadata.use_phonetic_names)) out.use_phonetic_names = bool(metadata.use_phonetic_names, "metadata.use_phonetic_names");
  if (present(metadata.sign_with_c2pa)) {
    out.sign_with_c2pa = bool(metadata.sign_with_c2pa, "metadata.sign_with_c2pa");
    if (out.sign_with_c2pa && format.indexOf("mp3_") !== 0) fail("metadata.sign_with_c2pa needs an mp3 output format.");
  }
  return { path: "/v1/music" + querySuffix(format, config), body: out, format: format };
}

function buildSoundEffect(body, model, metadata, config) {
  rejectSpeed(body, "sfx");
  if (!present(metadata.duration_seconds)) {
    fail("metadata.duration_seconds is required: the sound length in seconds (" + SFX_MIN_SECONDS + " to " + SFX_MAX_SECONDS + "), which is also what the request is billed for.");
  }
  const format = outputFormat(body, metadata, "sfx");
  const out = {
    text: body.input,
    model_id: model,
    duration_seconds: finiteNumber(metadata.duration_seconds, "metadata.duration_seconds", SFX_MIN_SECONDS, SFX_MAX_SECONDS)
  };
  if (present(metadata.loop)) out.loop = bool(metadata.loop, "metadata.loop");
  if (present(metadata.prompt_influence)) out.prompt_influence = finiteNumber(metadata.prompt_influence, "metadata.prompt_influence", 0, 1);
  return { path: "/v1/sound-generation" + querySuffix(format, config), body: out, format: format };
}

// The upstream request for one /v1/audio/speech body. Exported for tests.
export function buildUpstream(body, model, config) {
  if (!isObject(body)) fail("A JSON body is required.");
  if (typeof model !== "string" || model === "") fail("model is required.");
  checkCommon(body);
  const kind = modelKind(model);
  if (kind === "task") fail("Use the media task route for this model.");
  const metadata = readMetadata(body, kind, model);
  if (kind === "music") return buildMusic(body, model, metadata, config || {});
  if (kind === "sfx") return buildSoundEffect(body, model, metadata, config || {});
  return buildSpeech(body, model, metadata, config || {});
}

export function convertRequest(ctx, request) {
  if (ctx.path !== SPEECH_PATH) fail("This plugin only serves " + SPEECH_PATH + ".");
  if (!request || !isObject(request.body)) fail("A JSON body is required.");
  const model = request.model || request.body.model;
  const built = buildUpstream(request.body, model, ctx.config);
  return {
    path: built.path,
    method: "POST",
    body: built.body,
    stream: false,
    state: { model: model, kind: modelKind(model), format: built.format }
  };
}

const FORMAT_TYPES = {
  mp3: "audio/mpeg",
  opus: "audio/ogg",
  wav: "audio/wav",
  pcm: "audio/pcm",
  ulaw: "audio/basic",
  alaw: "audio/basic"
};

export function contentTypeFor(format) {
  return FORMAT_TYPES[String(format || "").split("_")[0]] || "application/octet-stream";
}

function header(headers, name) {
  const want = name.toLowerCase();
  const keys = Object.keys(headers || {});
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === want) return headers[keys[i]];
  }
  return "";
}

function vendorMessage(raw) {
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return { message: String(raw || "").slice(0, 512) || "empty response" };
  }
  const detail = parsed && parsed.detail !== undefined ? parsed.detail : parsed;
  if (typeof detail === "string") return { message: detail };
  if (Array.isArray(detail)) {
    const parts = detail.slice(0, 5).map(function (d) {
      const loc = Array.isArray(d && d.loc) ? d.loc.filter(function (x) { return x !== "body"; }).join(".") : "";
      return (loc ? loc + ": " : "") + String((d && (d.msg || d.message)) || "invalid value");
    });
    return { message: parts.join("; "), code: "invalid_request" };
  }
  if (isObject(detail)) {
    const code = typeof detail.status === "string" ? detail.status : (typeof detail.code === "string" ? detail.code : undefined);
    const message = typeof detail.message === "string" ? detail.message : JSON.stringify(detail).slice(0, 512);
    return code ? { message: message, code: code } : { message: message };
  }
  return { message: String(raw).slice(0, 512) };
}

export function convertResponse(ctx, response) {
  const state = ctx.state || {};
  const status = response.status;
  if (status < 200 || status >= 300) {
    const raw = response.body !== undefined ? response.body : "";
    const v = vendorMessage(raw);
    const error = { status: status >= 400 && status <= 599 ? status : 502, message: "ElevenLabs: " + v.message, type: "upstream_error" };
    if (v.code) error.code = v.code;
    return { error: error };
  }
  if (response.bodyBase64 === undefined || response.bodyBase64 === "") {
    const v = vendorMessage(response.body || "");
    return { error: { status: 502, message: "ElevenLabs returned no audio: " + v.message, type: "upstream_error" } };
  }
  const upstreamType = header(response.headers, "Content-Type");
  const type = upstreamType && upstreamType.indexOf("audio/") === 0 ? upstreamType : contentTypeFor(state.format);
  return { bodyBase64: response.bodyBase64, contentType: type };
}

// Requests are always sent with stream: false, so the host reads the audio
// whole; a stream only arrives if ElevenLabs answers with an event stream.
export function convertStreamEvent(ctx, input) {
  return { error: { status: 502, message: "ElevenLabs answered with an unexpected stream.", type: "upstream_error" } };
}

// --- Task part: ElevenLabs text to speech on its own paths -----------------------
//
// POST /v1/text-to-speech/:voice_id/with-timestamps answers with ElevenLabs'
// own JSON ({audio_base64, alignment, normalized_alignment}). The route keeps
// nothing (retainResult: false): the task completes on submission.
//
// POST /byaiden_elevenlabs/v1/text-to-speech/:voice_id takes the same body and
// answers with a task whose audio downloads as a file from
// GET /v1/videos/{task_id}/content. The plugin calls with-timestamps upstream
// and hands the decoded audio to the gateway as a data: URL result, so the
// whole ElevenLabs reply must stay within the gateway's 1 MiB limit for
// retained task replies. Over that limit the gateway refunds the client but
// ElevenLabs has already charged, so this route refuses text whose reply
// could get that large before calling ElevenLabs (see the size cap below).
//
// Both routes bill the characters of `text` (usage fact `characters`) and the
// ElevenLabs list price of those characters (`list_usd`).
//
// Both are also served under /elevenlabs (POST
// /elevenlabs/v1/text-to-speech/:voice_id/with-timestamps and POST
// /elevenlabs/v1/text-to-speech/:voice_id), with the same decoders and
// presenters, so they behave exactly like the routes above. The plain
// /v1/text-to-speech/:voice_id stays unserved.

const PLUGIN_KEY = "byaiden_elevenlabs";
const DEFAULT_TTS_MODEL = "eleven_multilingual_v2";
const DEFAULT_OUTPUT_FORMAT = "mp3_44100_128";
const ACTION_TIMESTAMPS = "tts_timestamps";
const ACTION_AUDIO = "tts_audio";

// ElevenLabs list price in USD per 1,000 characters.
const TTS_PRICE_PER_1K = {
  eleven_v4: 0.08,
  eleven_v3: 0.08,
  eleven_multilingual_v2: 0.08,
  eleven_v4_turbo: 0.04,
  eleven_v3_conversational: 0.04,
  eleven_flash_v2_5: 0.04,
  eleven_flash_v2: 0.04,
  eleven_turbo_v2_5: 0.04,
  eleven_turbo_v2: 0.04
};
const DEFAULT_PRICE_PER_1K = 0.08;

const TASK_FIELDS = [
  "text", "model_id", "voice_settings", "language_code", "seed", "previous_text", "next_text",
  "apply_text_normalization", "apply_language_text_normalization", "use_pvc_as_ivc", "audio_effects"
];

// Body fields refused with a reason instead of dropped silently.
const TASK_REJECTED_FIELDS = {
  previous_request_ids: "it references generations of the gateway's ElevenLabs account",
  next_request_ids: "it references generations of the gateway's ElevenLabs account",
  pronunciation_dictionary_locators: "it references dictionaries of the gateway's ElevenLabs account",
  enable_logging: "zero retention mode is a channel setting",
  optimize_streaming_latency: "it only applies to streaming",
  model: "the model goes in model_id",
  voice_id: "the voice ID goes in the path",
  output_format: "output_format is a query parameter"
};

const TASK_REJECTED_QUERY = {
  enable_logging: "zero retention mode is a channel setting",
  optimize_streaming_latency: "it only applies to streaming"
};

const VOICE_ID_PATTERN = /^[A-Za-z0-9]{1,64}$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

function ttsFormats() {
  return KINDS.tts.formats;
}

// Validates an ElevenLabs text to speech body for one model and returns the
// body sent upstream, with model_id set to that model.
export function taskSpeechBody(body, model) {
  if (!isObject(body)) fail("A JSON object body is required.");
  if (typeof model !== "string" || model.trim() === "") fail("model_id must be a model name such as " + DEFAULT_TTS_MODEL + ".");
  Object.keys(body).forEach(function (name) {
    if (TASK_REJECTED_FIELDS[name]) fail(name + " is not supported: " + TASK_REJECTED_FIELDS[name] + ".");
    if (TASK_FIELDS.indexOf(name) < 0) fail(name + " is not a text to speech field. Supported: " + TASK_FIELDS.join(", ") + ".");
  });
  if (modelKind(model) !== "tts") {
    fail(model + " is not a text to speech model; music and sound effects are served on POST /v1/audio/speech.");
  }
  if (typeof body.text !== "string" || body.text.trim() === "") fail("text is required.");
  const limit = TTS_CHAR_LIMITS[model] || DEFAULT_TTS_CHAR_LIMIT;
  text(body.text, "text", limit);
  const out = { text: body.text, model_id: model };
  if (present(body.voice_settings)) out.voice_settings = voiceSettings(body.voice_settings, model, "");
  if (present(body.language_code)) {
    const code = body.language_code;
    if (typeof code !== "string" || !/^[a-z]{2,3}$/.test(code)) fail("language_code must be an ISO 639-1 or 639-3 code such as en.");
    out.language_code = code;
  }
  if (present(body.seed)) out.seed = integer(body.seed, "seed", 0, 4294967295);
  if (present(body.previous_text)) out.previous_text = text(body.previous_text, "previous_text", limit);
  if (present(body.next_text)) out.next_text = text(body.next_text, "next_text", limit);
  if (present(body.apply_text_normalization)) {
    const n = body.apply_text_normalization;
    if (["auto", "on", "off"].indexOf(n) < 0) fail("apply_text_normalization must be auto, on or off.");
    out.apply_text_normalization = n;
  }
  if (present(body.apply_language_text_normalization)) {
    out.apply_language_text_normalization = bool(body.apply_language_text_normalization, "apply_language_text_normalization");
  }
  if (present(body.use_pvc_as_ivc)) out.use_pvc_as_ivc = bool(body.use_pvc_as_ivc, "use_pvc_as_ivc");
  if (present(body.audio_effects)) {
    if (!isObject(body.audio_effects)) fail("audio_effects must be an object.");
    out.audio_effects = body.audio_effects;
  }
  return out;
}

function taskVoice(value) {
  if (typeof value !== "string" || !VOICE_ID_PATTERN.test(value)) fail("The voice ID in the path must be an ElevenLabs voice ID (letters and digits).");
  return value;
}

function taskFormat(value) {
  if (typeof value !== "string" || ttsFormats().indexOf(value) < 0) {
    fail("output_format must be one of: " + ttsFormats().join(", ") + ".");
  }
  return value;
}

function taskQueryFormat(query) {
  let format = DEFAULT_OUTPUT_FORMAT;
  Object.keys(query || {}).forEach(function (name) {
    if (TASK_REJECTED_QUERY[name]) fail("Query parameter " + name + " is not supported: " + TASK_REJECTED_QUERY[name] + ".");
    if (name !== "output_format") fail("Query parameter " + name + " is not supported; only output_format is.");
    const values = query[name];
    if (!Array.isArray(values) || values.length !== 1) fail("output_format must be given once.");
    format = taskFormat(values[0]);
  });
  return format;
}

function decodeSpeech(ctx, action) {
  if (!ctx || !ctx.body || ctx.body.kind !== "json") fail("JSON body required.");
  const body = ctx.body.value;
  if (!isObject(body)) fail("A JSON object body is required.");
  const model = present(body.model_id) ? body.model_id : DEFAULT_TTS_MODEL;
  const voice = taskVoice(ctx.params && ctx.params.voice_id);
  const format = taskQueryFormat(ctx.query);
  taskSpeechBody(body, model);
  if (action === ACTION_AUDIO) checkAudioRouteSize(body.text, format, requestSpeed(body));
  return {
    kind: "submit",
    model: model,
    action: action,
    requestBody: { voice_id: voice, output_format: format, body: body }
  };
}

// Media type of the downloadable file. pcm is raw 16-bit little-endian mono
// and alaw has no common file type, so both download as octet streams.
const AUDIO_MIME_TYPES = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  opus: "audio/ogg",
  ulaw: "audio/basic",
  pcm: "application/octet-stream",
  alaw: "application/octet-stream"
};

export function audioMimeType(format) {
  return AUDIO_MIME_TYPES[String(format || DEFAULT_OUTPUT_FORMAT).split("_")[0]] || "application/octet-stream";
}

function base64Bytes(value) {
  const pad = value.endsWith("==") ? 2 : (value.endsWith("=") ? 1 : 0);
  return (value.length / 4) * 3 - pad;
}

function pricePer1K(model) {
  return TTS_PRICE_PER_1K[model] || DEFAULT_PRICE_PER_1K;
}

export function speechUsage(characters, model) {
  return {
    characters: characters,
    list_usd: Math.round(characters * pricePer1K(model) * 1000) / 1000000
  };
}

function alignmentCount(data) {
  const a = isObject(data) && isObject(data.alignment) ? data.alignment : null;
  return a && Array.isArray(a.characters) ? a.characters.length : null;
}

// --- Size cap of the audio route ------------------------------------------------
//
// The audio route keeps its result, and the gateway refuses a retained task
// reply over 1 MiB with 502 (and refunds the client) only after ElevenLabs has
// generated, and charged for, the audio. So the route estimates the
// with-timestamps reply before anything is sent and refuses text whose
// estimate exceeds 72% of that limit.
//
// Estimate = base64 of the audio (4/3 of bitrate x seconds) + alignment JSON.
// Seconds per character are deliberately slow (real speech is faster):
//   - letters, spaces, punctuation and other scripts: 0.1 s (10 per second)
//   - Chinese, Japanese and Korean characters: 0.25 s (4 per second)
//   - digits: 0.5 s (text normalization reads 1234 as words)
// divided by the speed when it is below 1, plus 1 second of padding. Each
// character adds 64 bytes of alignment JSON (alignment plus
// normalized_alignment: character, start and end time, escaped Unicode
// included); a digit adds 400, as its normalized alignment spells it out.

const TASK_REPLY_LIMIT_BYTES = 1048576;
const AUDIO_ROUTE_BUDGET_BYTES = Math.floor(TASK_REPLY_LIMIT_BYTES * 0.72);
const AUDIO_ROUTE_FIXED_BYTES = 2048;
const AUDIO_ROUTE_PADDING_SECONDS = 1;
const SECONDS_PER_CHAR = { other: 0.1, cjk: 0.25, digit: 0.5 };
const JSON_BYTES_PER_CHAR = { other: 64, cjk: 64, digit: 400 };
// Highest bitrate any output format reaches (pcm_48000 / wav_48000).
const MAX_AUDIO_KBPS = 768;
// Opus is variable bitrate in an Ogg container: allow 15% above nominal.
const OPUS_FACTOR = 1.15;
const CJK_PATTERN = /[\u1100-\u11ff\u2e80-\u2fdf\u3000-\u30ff\u3100-\u31ff\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\uff00-\uffef]|[\ud840-\ud87f][\udc00-\udfff]/;
const DIGIT_PATTERN = /^[0-9\uff10-\uff19]$/;

// Audio bitrate of an output format in kbit/s; unknown formats get the highest.
export function formatKbps(format) {
  const parts = String(format || "").split("_");
  const rate = Number(parts[1]);
  if (parts[0] === "mp3" && parts.length === 3 && Number(parts[2]) > 0) return Number(parts[2]);
  if (parts[0] === "opus" && parts.length === 3 && Number(parts[2]) > 0) return Number(parts[2]) * OPUS_FACTOR;
  if ((parts[0] === "pcm" || parts[0] === "wav") && parts.length === 2 && rate > 0) return rate * 16 / 1000;
  if ((parts[0] === "ulaw" || parts[0] === "alaw") && parts.length === 2 && rate > 0) return rate * 8 / 1000;
  return MAX_AUDIO_KBPS;
}

function charClass(ch) {
  if (DIGIT_PATTERN.test(ch)) return "digit";
  if (CJK_PATTERN.test(ch)) return "cjk";
  return "other";
}

function effectiveSpeed(speed) {
  return typeof speed === "number" && isFinite(speed) && speed > 0 && speed < 1 ? speed : 1;
}

function base64PerSecond(format) {
  return formatKbps(format) * 1000 / 8 * 4 / 3;
}

function charBytes(cls, format, speed) {
  return SECONDS_PER_CHAR[cls] / effectiveSpeed(speed) * base64PerSecond(format) + JSON_BYTES_PER_CHAR[cls];
}

function fixedBytes(format) {
  return AUDIO_ROUTE_PADDING_SECONDS * base64PerSecond(format) + AUDIO_ROUTE_FIXED_BYTES;
}

// Estimated size in bytes of the with-timestamps reply for this text.
export function estimateAudioReplyBytes(value, format, speed) {
  const counts = { other: 0, cjk: 0, digit: 0 };
  Array.from(String(value || "")).forEach(function (ch) {
    counts[charClass(ch)] += 1;
  });
  let total = fixedBytes(format);
  Object.keys(counts).forEach(function (cls) {
    total += counts[cls] * charBytes(cls, format, speed);
  });
  return Math.ceil(total);
}

// Most characters of one kind the audio route takes for a format and speed.
export function audioRouteCharCap(format, speed) {
  const room = AUDIO_ROUTE_BUDGET_BYTES - fixedBytes(format);
  const cap = function (cls) {
    return Math.max(0, Math.floor(room / charBytes(cls, format, speed)));
  };
  return {
    output_format: format,
    speed: effectiveSpeed(speed),
    kbps: formatKbps(format),
    budget_bytes: AUDIO_ROUTE_BUDGET_BYTES,
    latin: cap("other"),
    cjk: cap("cjk"),
    digits: cap("digit")
  };
}

// Throws when the audio route's reply could exceed the gateway's limit.
export function checkAudioRouteSize(value, format, speed) {
  const estimate = estimateAudioReplyBytes(value, format, speed);
  if (estimate <= AUDIO_ROUTE_BUDGET_BYTES) return estimate;
  const c = audioRouteCharCap(format, speed);
  fail("text is too long for the downloadable audio route: at output_format " + format + " and speed " + c.speed +
    " it takes about " + c.latin + " Latin-script or " + c.cjk + " Chinese, Japanese or Korean characters (fewer with digits)," +
    " because the gateway keeps at most 1 MiB per stored task reply (estimated " + estimate + " bytes, limit used " + AUDIO_ROUTE_BUDGET_BYTES + ")." +
    " Shorten the text or choose a smaller output_format, or use POST /v1/text-to-speech/{voice_id}/with-timestamps or POST /v1/audio/speech, which have no such limit." +
    " This request was not sent to ElevenLabs and not charged.");
}

function requestSpeed(body) {
  return isObject(body) && isObject(body.voice_settings) && typeof body.voice_settings.speed === "number" ? body.voice_settings.speed : 1;
}

export const native = {
  decodeLip(ctx) { return decodeMedia(ctx, "lipsync"); },
  decodeDub(ctx) { return decodeMedia(ctx, "dub"); },
  decodeDesign(ctx) { return decodeMedia(ctx, "design"); },
  presentDesign(ctx, task) {
    const d = task.data || {};
    if (task.status !== "SUCCESS" || !Array.isArray(d.previews)) fail("Preview generation failed.");
    return {previews:d.previews, text:d.text};
  },
  presentMedia(ctx, task) {
    const outputs = {};
    const data = task.data || {};
    const action = data.media || data.project_id || (data.outputs && data.outputs.lossless_audio) ? "dub"
      : data.lipsync_id || (data.outputs && data.outputs.synced_video) ? "lipsync" : "";
    for (const a of listArtifacts({action, status:task.status})) {
      outputs[a.key] = "/v1/tasks/" + task.task_id + "/artifacts/" + a.key + "/content";
    }
    return {task_id:task.task_id, status:task.status, duration_s:duration(task.data), outputs};
  },
  decodeTimestamps(ctx) {
    return decodeSpeech(ctx, ACTION_TIMESTAMPS);
  },
  decodeAudio(ctx) {
    return decodeSpeech(ctx, ACTION_AUDIO);
  },
  // ElevenLabs' own with-timestamps reply, without anything else.
  presentTimestamps(ctx, task) {
    const d = isObject(task && task.data) ? task.data : {};
    if (!task || task.status !== "SUCCESS" || typeof d.audio_base64 !== "string") {
      return { __status: 502, __body: { detail: { status: "generation_failed", message: (task && task.fail_reason) || "ElevenLabs returned no audio." } } };
    }
    return {
      audio_base64: d.audio_base64,
      alignment: present(d.alignment) ? d.alignment : null,
      normalized_alignment: present(d.normalized_alignment) ? d.normalized_alignment : null
    };
  },
  presentAudio(ctx, task) {
    const d = isObject(task && task.data) ? task.data : {};
    if (!task || task.status !== "SUCCESS") {
      return { __status: 502, __body: { task_id: task ? task.task_id : null, status: task ? task.status : "FAILURE", error: (task && task.fail_reason) || "ElevenLabs returned no audio." } };
    }
    return {
      task_id: task.task_id,
      status: task.status,
      content: "/v1/videos/" + task.task_id + "/content",
      content_type: typeof d.content_type === "string" ? d.content_type : null,
      output_format: typeof d.output_format === "string" ? d.output_format : null,
      bytes: typeof d.bytes === "number" ? d.bytes : null,
      characters: typeof d.characters === "number" ? d.characters : null
    };
  }
};


// Model selection is fixed by the native operation on both gateways.
const LIP = "eleven_lipsync_v1";
const DUB = "dubbing_v2.5";
const DESIGN = "eleven_ttv_v4";
const MEDIA_PATH = "/elevenlabs/v1";
const OPERATIONS = {
  lipsync: {model: LIP, path: "/lipsync"},
  dub: {model: DUB, path: "/dubbing/project"},
  design: {model: DESIGN, path: "/text-to-voice/design"}
};

function operation(ctx) {
  const action = String(ctx.action || "").toLowerCase();
  return Object.prototype.hasOwnProperty.call(OPERATIONS, action) ? OPERATIONS[action] : null;
}

function middle(ctx) {
  return ctx.upstream && ctx.upstream.kind === "new_api";
}

function mediaHeaders(ctx) {
  if (!middle(ctx)) return {"xi-api-key": ctx.apiKey};
  const token = String(ctx.authHeader || ctx.apiKey || "").replace(/^Bearer\s+/i, "");
  return {Authorization: "Bearer " + token};
}

function onlyFields(body, fields) {
  if (!isObject(body)) fail("Expected an object.");
  for (const key of Object.keys(body)) {
    if (!fields.includes(key)) fail("Unsupported field: " + key);
  }
}

function validateDesign(b) {
  onlyFields(b, ["model_id", "output_format", "voice_description", "text", "auto_generate_text", "loudness", "seed",
    "guidance_scale", "should_enhance", "quality", "reference_audio_base64", "prompt_strength", "stream_previews"]);
  if ("output_format" in b && !taskFormat(b.output_format).startsWith("mp3_")) fail("Choose an MP3 preview format.");
  if (charCount(text(b.voice_description, "voice_description", 1000).trim()) < 20) fail("Describe the voice in at least 20 characters.");
  for (const k of ["auto_generate_text", "should_enhance", "stream_previews"]) if (k in b) bool(b[k], k);
  if (b.stream_previews) fail("Only inline previews are supported.");
  if (b.auto_generate_text) {
    if ("text" in b) fail("Omit text when auto_generate_text is true.");
  } else if (charCount(text(b.text, "text", 1000).trim()) < 100) fail("Provide at least 100 preview characters.");
  if ("seed" in b) integer(b.seed, "seed", 0, 2147483647);
  for (const k of ["quality", "loudness"]) if (k in b) finiteNumber(b[k], k, -1, 1);
  if ("guidance_scale" in b) finiteNumber(b.guidance_scale, "guidance_scale", 0, 100);
  if ("prompt_strength" in b) finiteNumber(b.prompt_strength, "prompt_strength", 0, 1);
  if ("reference_audio_base64" in b) {
    const audio = text(b.reference_audio_base64, "reference_audio_base64");
    if (!audio || audio.length % 4 || !BASE64_PATTERN.test(audio)) fail("Invalid reference audio.");
  }
}

function validateMedia(model, b, files) {
  if (!isObject(b) || ("model_id" in b && b.model_id !== model)) fail("Incorrect model_id for this operation.");
  if (model === DESIGN) return validateDesign(b);
  const lip = model === LIP;
  onlyFields(b, ["model_id", "reference"].concat(lip ? ["video_url", "audio_url"] :
    ["source_url", "source_language", "target_language", "priority", "keyterms", "disable_voice_cloning", "lipsync"]));
  const seen = [];
  for (const f of files) {
    if (!(lip ? ["video_file", "audio_file"] : ["file", "transcript"]).includes(f.field) || seen.includes(f.field)) fail("Unexpected or duplicate file.");
    if (!(f.size > 0 && f.size <= 3221225472)) fail("Invalid media size.");
    seen.push(f.field);
  }
  for (const pair of (lip ? [["video_file", "video_url"], ["audio_file", "audio_url"]] : [["file", "source_url"]])) {
    const file = seen.includes(pair[0]), url = pair[1];
    if ((file && url in b) || (!file && !(url in b) && url !== "audio_url")) fail("Choose one file or URL for " + url);
    if (url in b && !/^https?:\/\/[^\s/@?#]+(?:[/?][^\s#]*)?$/i.test(text(b[url], url))) fail("Expected a public HTTP(S) URL.");
  }
  if ("reference" in b) text(b.reference, "reference", 500);
  if (lip) return;
  for (const k of ["source_language", "target_language"]) {
    if (k === "source_language" && !(k in b)) continue;
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/i.test(text(b[k], k))) fail("Invalid language tag.");
  }
  if ("priority" in b) integer(b.priority, "priority", 0, 9);
  if ("disable_voice_cloning" in b) bool(b.disable_voice_cloning, "disable_voice_cloning");
  if ("lipsync" in b && b.lipsync !== false) fail("Submit lipsync separately.");
  if ("keyterms" in b) {
    if (!Array.isArray(b.keyterms) || b.keyterms.length > 1000) fail("Expected up to 1000 keyterms.");
    for (const term of b.keyterms) {
      if (!text(term, "keyterm", 50).trim() || term.trim().split(/\s+/).length > 5 || /[<>{}\[\]\\]/.test(term)) fail("Invalid keyterm.");
    }
  }
}

function decodeMedia(ctx, action) {
  const model = OPERATIONS[action].model;
  const input = ctx.body || {};
  let b = input.value;
  if (input.kind === "multipart" && model !== DESIGN) {
    b = {};
    for (const k of Object.keys(input.fields || {})) {
      const values = input.fields[k];
      if (k === "keyterms") {
        b.keyterms = values.length === 1 && /^\s*\[/.test(values[0]) ? JSON.parse(values[0]) : values;
        continue;
      }
      if (values.length !== 1 || k === "__proto__") fail("Invalid form field.");
      const v = values[0];
      if (k === "priority" && /^[0-9]$/.test(v)) b[k] = Number(v);
      else if (["disable_voice_cloning", "lipsync"].includes(k) && /^(true|false)$/.test(v)) b[k] = v === "true";
      else b[k] = v;
    }
  } else if (model !== DESIGN || input.kind !== "json") fail("Use multipart for media and JSON for voice design.");
  if (Object.keys(ctx.query || {}).length) {
    if (model !== DESIGN || !isObject(b) || "output_format" in b) fail("Unexpected query parameter.");
    b = Object.assign({}, b, {output_format:taskQueryFormat(ctx.query)});
  }
  validateMedia(model, b, input.files || []);
  return {kind:"submit", action, model, requestBody:b, originTaskIds:[]};
}

function mediaSubmit(ctx, op) {
  if ((ctx.upstreamModel || ctx.model) !== op.model) fail("Incompatible model mapping.");
  const files = ctx.files || [];
  validateMedia(op.model, ctx.requestBody, files);
  const body = Object.assign({}, ctx.requestBody, {model_id:op.model});
  const url = ctx.baseUrl + (middle(ctx) ? "/" + PLUGIN_KEY + MEDIA_PATH : "/v1") + op.path;
  const headers = mediaHeaders(ctx);
  if (op.model === DESIGN) {
    headers["Content-Type"] = "application/json";
    const format = body.output_format || DEFAULT_OUTPUT_FORMAT;
    delete body.output_format;
    return {method:"POST", url:url + "?output_format=" + format, headers, body};
  }
  const parts = Object.keys(body).map(name => ({name, value:name === "keyterms" ? JSON.stringify(body[name]) : String(body[name])}));
  for (const f of files) parts.push({name:f.field, fileRef:f.ref});
  return {method:"POST", url, headers, bodyType:"multipart", parts};
}

function designResult(ctx, b) {
  if (!b || !Array.isArray(b.previews) || !b.previews.length) fail("Missing previews.");
  const previews = b.previews.map(p => {
    const audio = p && p.audio_base_64;
    if (typeof audio !== "string" || !audio || audio.length % 4 || !BASE64_PATTERN.test(audio)) fail("Invalid preview audio.");
    const clean = {audio_base_64:audio, media_type:"audio/mpeg"};
    if (typeof p.duration_secs === "number") clean.duration_secs = p.duration_secs;
    if (typeof p.language === "string" && /^[a-z-]{2,20}$/i.test(p.language)) clean.language = p.language;
    return clean;
  });
  const script = text(b.text || ctx.requestBody.text, "text", 1000);
  if (!script) fail("Missing preview text.");
  return {taskId:ctx.publicTaskId, taskData:{previews, text:script}, immediate:{status:"SUCCESS", progress:"100%"}};
}

function safeId(id) {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(id)) fail("Invalid job identifier.");
  return id;
}

function mediaQuery(ctx, op) {
  const id = safeId(ctx.upstreamTaskId || ctx.taskId);
  const path = middle(ctx) ? "/" + PLUGIN_KEY + MEDIA_PATH + "/jobs" : "/v1" + op.path;
  return {method:"GET", url:ctx.baseUrl + path + "/" + id, headers:mediaHeaders(ctx)};
}

function readJob(request) {
  const response = utils.fetch(request);
  if (response.status !== 200 || !isObject(response.body)) fail("Unable to read media status.");
  return response.body;
}

function languageResult(ctx, project) {
  const request = mediaQuery(ctx, OPERATIONS.dub);
  request.url += "/language/" + safeId(project.language_ids && project.language_ids[0]);
  return readJob(request);
}

function mediaStatus(ctx, op, b) {
  if (!isObject(b)) return {status:"UNKNOWN"};
  if (!middle(ctx) && op.model === DUB && b.status === "ready") {
    if (!b.language_ids || !b.language_ids.length) return {status:"IN_PROGRESS"};
    b = languageResult(ctx, b);
  }
  switch (b.status) {
    case "queued": case "SUBMITTED": case "NOT_START": case "QUEUED": return {status:"QUEUED"};
    case "preparing": case "processing": case "IN_PROGRESS": return {status:"IN_PROGRESS"};
    case "failed": case "rejected": case "FAILURE": return {status:"FAILURE", reason:"Media processing failed."};
    case "completed": case "stale":
      if (!b.outputs || !b.outputs[op.model === LIP ? "synced_video" : "lossless_audio"]) return {status:"UNKNOWN"};
      return {status:"SUCCESS", progress:"100%"};
    case "SUCCESS": if (middle(ctx)) return {status:"SUCCESS", progress:"100%"};
  }
  return {status:"UNKNOWN"};
}

function duration(data) {
  const n = data && (data.media ? data.media.duration_s : data.duration_s);
  return typeof n === "number" && isFinite(n) && n > 0 ? n : null;
}

export function listArtifacts(task) {
  const op = operation(task);
  if (task.status !== "SUCCESS" || !op) return [];
  if (op.model === LIP) return [{key:"synced_video", type:"video", mimeType:"video/mp4"}];
  if (op.model === DUB) return [{key:"lossless_audio", type:"audio", mimeType:"audio/flac"}, {key:"subtitles", type:"file", mimeType:"text/vtt"}];
  return [];
}

export function buildContentRequest(ctx) {
  const key = ctx.artifactKey;
  if (!listArtifacts({action:ctx.action, status:"SUCCESS"}).some(a => a.key === key)) fail("artifact_not_found");
  if (middle(ctx)) {
    return {url:ctx.baseUrl + "/v1/tasks/" + safeId(ctx.upstreamTaskId) + "/artifacts/" + key + "/content", headers:mediaHeaders(ctx)};
  }
  const op = operation(ctx);
  const job = op.model === DUB ? languageResult(ctx, ctx.data) : readJob(mediaQuery(ctx, op));
  const url = job.outputs && job.outputs[key];
  if (typeof url !== "string" || !/^https?:\/\//.test(url)) fail("artifact_not_found");
  return {url, credentialless:true};
}

export function buildSubmitRequest(ctx) {
  const op = operation(ctx);
  if (op) return mediaSubmit(ctx, op);
  const rb = isObject(ctx.requestBody) ? ctx.requestBody : {};
  const model = ctx.upstreamModel || ctx.model;
  const body = taskSpeechBody(rb.body, model);
  const voice = taskVoice(rb.voice_id);
  const format = taskFormat(rb.output_format);
  if (ctx.action === ACTION_AUDIO) checkAudioRouteSize(body.text, format, requestSpeed(body));
  const path = "/v1/text-to-speech/" + encodeURIComponent(voice) + "/with-timestamps";
  if (ctx.upstream && ctx.upstream.kind === "new_api") {
    // The same plugin on the upstream gateway: its with-timestamps route
    // under the plugin prefix, with the gateway token.
    return {
      url: ctx.baseUrl + "/" + PLUGIN_KEY + path + "?output_format=" + encodeURIComponent(format),
      method: "POST",
      headers: { Authorization: ctx.authHeader, "Content-Type": "application/json", Accept: "application/json" },
      body: body
    };
  }
  return {
    url: ctx.baseUrl + path + querySuffix(format, ctx.config),
    method: "POST",
    headers: { "xi-api-key": ctx.apiKey, "Content-Type": "application/json", Accept: "application/json" },
    body: body
  };
}

export function parseSubmitResponse(ctx, response) {
  const b = response ? response.body : null;
  const op = operation(ctx);
  if (op) {
    if (op.model === DESIGN) return designResult(ctx, b);
    if (!isObject(b) || ["failed", "rejected", "FAILURE"].includes(b.status)) fail("Media submission failed.");
    const id = middle(ctx) ? b.task_id : op.model === LIP ? b.lipsync_id : b.project_id;
    return {taskId:safeId(id), taskData:{duration_s:duration(b)}};
  }
  if (!isObject(b) || typeof b.audio_base64 !== "string" || b.audio_base64 === "") {
    fail("ElevenLabs returned no audio.");
  }
  if (!BASE64_PATTERN.test(b.audio_base64) || b.audio_base64.length % 4 !== 0) fail("ElevenLabs returned audio that is not valid base64.");
  const rb = isObject(ctx.requestBody) ? ctx.requestBody : {};
  const sent = isObject(rb.body) && typeof rb.body.text === "string" ? charCount(rb.body.text) : null;
  const characters = sent !== null ? sent : alignmentCount(b);
  const state = { characters: characters };
  if (ctx.action === ACTION_AUDIO) {
    const format = typeof rb.output_format === "string" ? rb.output_format : DEFAULT_OUTPUT_FORMAT;
    const mime = audioMimeType(format);
    return {
      taskId: ctx.publicTaskId,
      taskData: { characters: characters, output_format: format, content_type: mime, bytes: base64Bytes(b.audio_base64) },
      immediate: { status: "SUCCESS", progress: "100%", url: "data:" + mime + ";base64," + b.audio_base64 },
      state: state
    };
  }
  return {
    taskId: ctx.publicTaskId,
    taskData: {
      audio_base64: b.audio_base64,
      alignment: present(b.alignment) ? b.alignment : null,
      normalized_alignment: present(b.normalized_alignment) ? b.normalized_alignment : null
    },
    immediate: { status: "SUCCESS", progress: "100%" },
    state: state
  };
}

export function buildQueryRequest(ctx) {
  const op = operation(ctx);
  if (op && op.model !== DESIGN) return mediaQuery(ctx, op);
  fail("ElevenLabs speech tasks complete on submission; there is nothing to query.");
}

export function parseTaskResult(ctx, body) {
  const op = operation(ctx);
  if (op && op.model !== DESIGN) return mediaStatus(ctx, op, (body && body.body) || body);
  return { status: "UNKNOWN" };
}

export function extractUsage(ctx) {
  if (ctx.usagePurpose === "billing_ratios") return null;
  const op = operation(ctx);
  if (op) {
    if (op.model === DESIGN) return {characters:ctx.requestBody.auto_generate_text ? 1000 : charCount(ctx.requestBody.text)};
    return op.model === LIP ? {seconds:3600} : {minutes:180};
  }
  const rb = isObject(ctx.requestBody) ? ctx.requestBody : {};
  const t = isObject(rb.body) && typeof rb.body.text === "string" ? rb.body.text : "";
  return speechUsage(charCount(t), ctx.upstreamModel || ctx.model);
}

// Settles on the characters of the text sent, which is what ElevenLabs
// charges; the alignment's character count is the fallback.
export function extractUsageOnComplete(task, result, data) {
  if (!present(data)) return null;
  const op = operation(task || {});
  if (op) {
    if (op.model === DESIGN) return typeof data.text === "string" ? {characters:charCount(data.text)} : null;
    const seconds = duration(data);
    if (!seconds) return null;
    return op.model === LIP ? {seconds:Math.min(seconds, 3600)} : {minutes:Math.min(seconds / 60, 180)};
  }
  const state = isObject(task && task.state) ? task.state : {};
  let n = typeof state.characters === "number" ? state.characters : null;
  if (n === null && isObject(data) && typeof data.characters === "number") n = data.characters;
  if (n === null) n = alignmentCount(data);
  if (n === null) return null;
  return speechUsage(n, (task && (task.upstreamModel || task.model)) || "");
}
