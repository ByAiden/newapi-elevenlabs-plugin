---
locale: en
translations:
  zh-CN: README.zh-CN.md
---

# ElevenLabs

**English** | [简体中文](README.zh-CN.md)

Serves ElevenLabs text to speech, music and sound effects on the OpenAI-compatible `POST /v1/audio/speech` endpoint. The reply is the audio file itself, as with OpenAI speech. The plugin picks the ElevenLabs API from the model:

- Text to speech: `eleven_v4`, `eleven_v4_turbo`, `eleven_v3`, `eleven_v3_conversational`, `eleven_multilingual_v2`, `eleven_flash_v2_5`, `eleven_flash_v2`, `eleven_turbo_v2_5`, `eleven_turbo_v2` call `POST /v1/text-to-speech/{voice_id}`.
- Music: `music_v2_5`, `music_v2` call `POST /v1/music`.
- Sound effects: `eleven_text_to_sound_v3` calls `POST /v1/sound-generation`.

Version 1.2.0 adds Lipsync, Dubbing v2.5 and Voice Design v4 previews. Two existing task routes provide text to speech on ElevenLabs' own request format (see "Text to speech on ElevenLabs paths"): `POST /v1/text-to-speech/{voice_id}/with-timestamps`, which answers exactly like ElevenLabs, and `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}`, whose audio downloads as a file through the gateway. Since version 1.1.1 both are also served under `/elevenlabs`: `https://your-gateway.example/elevenlabs/v1/text-to-speech/{voice_id}` (audio file) and `https://your-gateway.example/elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`.

Requires new-api v1.0.0-rc.50 or later for `/v1/audio/speech` (provider plugins); the task routes were tested on v1.0.0-rc.51 and later. The plugin key is `byaiden_elevenlabs`.

## Channel setup

1. Install the plugin, then add a channel of type Task Plugin and bind it to this plugin.
2. Key: an ElevenLabs API key from the ElevenLabs dashboard (Developers, API keys). It is sent as the `xi-api-key` header. Give the key access to Text to Speech, Music and Sound Effects as needed.
3. Base URL: `https://api.elevenlabs.io` (the default). Data residency accounts use their regional address instead, such as `https://api.eu.residency.elevenlabs.io`, `https://api.in.residency.elevenlabs.io` or `https://api.sg.residency.elevenlabs.io`.
4. Models: any of the models listed above. Use model mapping to publish other names, such as `tts-1` for `eleven_flash_v2_5`; the plugin sends the mapped name to ElevenLabs. A model appears on the pricing pages only after an enabled channel lists it.
5. Channel settings:
   - Default voice ID: the ElevenLabs voice used when a request names an OpenAI voice (`alloy`, `nova` and the others) or no voice. The default is `JBFqnCBsd6RMkjVDRZzb`.
   - Zero retention mode: sends `enable_logging=false`, so ElevenLabs keeps no history of the requests. ElevenLabs allows it for enterprise accounts only.
6. Set a price for each model (see Billing). The channel test button of new-api only tests chat-style endpoints and fails for this channel; check the channel with a real speech request instead, and leave these channels out of automatic channel tests.

## Models and endpoints

| Model | ElevenLabs API | `input` | Required in `metadata` | Output formats |
| --- | --- | --- | --- | --- |
| `eleven_v4` | Text to speech | Text, up to 100,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_v4_turbo` | Text to speech | Text, up to 100,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_v3` | Text to speech | Text, up to 5,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_v3_conversational` | Text to speech | Text, up to 5,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_multilingual_v2` | Text to speech | Text, up to 10,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_flash_v2_5` | Text to speech | Text, up to 40,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_flash_v2` | Text to speech | Text, up to 30,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_turbo_v2_5` | Text to speech | Text, up to 40,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `eleven_turbo_v2` | Text to speech | Text, up to 30,000 characters | none | mp3, opus, wav, pcm, ulaw, alaw |
| `music_v2_5` | Music | Prompt, up to 4,100 characters | `music_length_ms` (3000 to 600000) | mp3, opus, pcm, ulaw, alaw |
| `music_v2` | Music | Prompt, up to 4,100 characters | `music_length_ms` (3000 to 600000) | mp3, opus, pcm, ulaw, alaw |
| `eleven_text_to_sound_v3` | Sound effects | Description of the sound | `duration_seconds` (0.5 to 30) | mp3, opus, wav, pcm, ulaw, alaw |

Request fields:

- `model`, `input`: as in OpenAI speech.
- `voice`: an ElevenLabs voice ID for text to speech, from the ElevenLabs voice library or `GET /v1/voices` on the ElevenLabs API. OpenAI voice names and an empty voice use the channel's default voice. Music and sound effects ignore it.
- `response_format`: `mp3` (default, `mp3_44100_128`), `opus` (`opus_48000_128`), `wav` (`wav_44100`) or `pcm` (`pcm_24000`, the same 24 kHz 16-bit format as OpenAI). `metadata.output_format` takes any ElevenLabs output format instead, such as `mp3_44100_192` or `pcm_44100`; some formats need a higher ElevenLabs account tier.
- `speed`: text to speech only, 0.7 to 1.2, sent as `voice_settings.speed`. `eleven_v4` has no speed control.
- `metadata`: the ElevenLabs options. new-api passes only the OpenAI speech fields to the plugin, so every other option goes here:
  - Text to speech: `voice_id`, `voice_settings` (`stability`, `similarity_boost`, `style`, `speed`, `use_speaker_boost`, `clone_strength`), `language_code`, `seed`, `previous_text`, `next_text`, `apply_text_normalization`, `apply_language_text_normalization`, `use_pvc_as_ivc`, `audio_effects`, `output_format`.
  - Music: `music_length_ms` (required), `force_instrumental`, `seed`, `lyrics_text`, `use_phonetic_names`, `sign_with_c2pa` (mp3 only), `output_format`.
  - Sound effects: `duration_seconds` (required), `loop`, `prompt_influence` (0 to 1), `output_format`.

Rejected with an error: `instructions` (use audio tags such as `[whispers]` in `input` with `eleven_v3` and `eleven_v4`), `stream_format: "sse"`, the formats `aac` and `flac`, unknown `metadata` keys, and options that reach into the ElevenLabs account behind the channel or change how a song is priced: `previous_request_ids`, `next_request_ids`, `pronunciation_dictionary_locators`, `finetune_id`, `store_for_inpainting` and `composition_plan`.

## Text to speech on ElevenLabs paths

Two routes take the ElevenLabs text to speech body (`text`, `model_id`, `voice_settings`, `language_code`, `seed`, `previous_text`, `next_text`, `apply_text_normalization`, `apply_language_text_normalization`, `use_pvc_as_ivc`, `audio_effects`) and the `output_format` query parameter. `model_id` defaults to `eleven_multilingual_v2`, as at ElevenLabs. They serve the text to speech models only; music and sound effects stay on `/v1/audio/speech`.

| Route | Reply |
| --- | --- |
| `POST /elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`, also `POST /v1/text-to-speech/{voice_id}/with-timestamps` and `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps` | ElevenLabs' own JSON: `audio_base64`, `alignment`, `normalized_alignment` |
| `POST /elevenlabs/v1/text-to-speech/{voice_id}`, also `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` | A finished task: `task_id`, `status`, `content` (the download path), `content_type`, `output_format`, `bytes`, `characters`; the audio file comes from `GET /v1/videos/{task_id}/content` |

The plain ElevenLabs path `POST /v1/text-to-speech/{voice_id}` is deliberately not served: the gateway cannot send audio bytes from a task route, and an ElevenLabs SDK calling that path would get task JSON instead of audio. The download route therefore lives under a prefix.

The `/elevenlabs` and `/byaiden_elevenlabs` prefixes are equivalent: the same route, validation, size cap, billing and reply under either address. Use whichever you prefer. If another installed plugin has the key `elevenlabs`, the gateway does not serve this plugin's `/elevenlabs` addresses (the plugin list names them under skipped routes); the `/byaiden_elevenlabs` addresses keep working.

ElevenLabs SDKs: with the base URL `https://your-gateway.example` (no path), only the with-timestamps call works, because the SDK's plain text to speech call goes to `/v1/text-to-speech/{voice_id}`, which is not served, and the download route answers with task JSON rather than audio. The SDK must send `Authorization: Bearer NEWAPI_KEY` as a custom header.

Authentication: send the gateway token as `Authorization: Bearer YOUR_TOKEN`. The gateway does not accept the token in the `xi-api-key` header on these routes (401), so ElevenLabs SDKs need a custom Authorization header and the gateway as base URL.

With timestamps:

```bash
curl "https://your-gateway.example/elevenlabs/v1/text-to-speech/$VOICE_ID/with-timestamps?output_format=mp3_44100_128" \
  -H "Authorization: Bearer $NEWAPI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello from the gateway.", "model_id": "eleven_flash_v2_5"}'
```

```json
{
  "audio_base64": "SUQzBAAAAAAA...",
  "alignment": {
    "characters": ["H", "e", "l", "l", "o"],
    "character_start_times_seconds": [0, 0.07, 0.12, 0.16, 0.21],
    "character_end_times_seconds": [0.07, 0.12, 0.16, 0.21, 0.3]
  },
  "normalized_alignment": {
    "characters": [" ", "H", "e", "l", "l", "o"],
    "character_start_times_seconds": [0, 0, 0.07, 0.12, 0.16, 0.21],
    "character_end_times_seconds": [0, 0.07, 0.12, 0.16, 0.21, 0.3]
  }
}
```

The reply carries no ElevenLabs request or history IDs. Nothing is kept in the gateway for this route: the task cannot be queried or downloaded later.

Audio file:

```bash
curl "https://your-gateway.example/elevenlabs/v1/text-to-speech/$VOICE_ID?output_format=mp3_44100_128" \
  -H "Authorization: Bearer $NEWAPI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello from the gateway.", "model_id": "eleven_flash_v2_5"}'
```

```json
{
  "task_id": "task_3kQ...",
  "status": "SUCCESS",
  "content": "/v1/videos/task_3kQ.../content",
  "content_type": "audio/mpeg",
  "output_format": "mp3_44100_128",
  "bytes": 23450,
  "characters": 23
}
```

```bash
curl "https://your-gateway.example/v1/videos/$TASK_ID/content" \
  -H "Authorization: Bearer $NEWAPI_KEY" --output hello.mp3
```

The task is finished when the submit call returns. The download needs the same account's token and serves the bytes with the type of the output format: mp3 `audio/mpeg`, wav `audio/wav`, opus `audio/ogg`, ulaw `audio/basic`; pcm (raw 16-bit little-endian mono at the rate in the format name) and alaw download as `application/octet-stream`. Behind the scenes the plugin calls ElevenLabs' with-timestamps endpoint and keeps the decoded audio in the gateway's task record.

Size cap of the audio route: the gateway stores at most 1 MiB of ElevenLabs reply per kept task, so this route takes a limited number of characters per request, depending on `output_format` and speed (332 Latin-script or 135 Chinese, Japanese or Korean characters with the default `mp3_44100_128`). Longer text is refused with HTTP 400 before anything reaches ElevenLabs; see [Size cap of the audio route](#size-cap-of-the-audio-route) for the table. For longer texts use the with-timestamps route, which takes replies up to the gateway's `MAX_FILE_DOWNLOAD_MB` (64 MB by default), and decode `audio_base64` in the client.

Rejected with HTTP 400 before anything reaches ElevenLabs, and not billed: missing `text`, texts over the model's character limit (the same limits as on `/v1/audio/speech`, `previous_text` and `next_text` included), texts over the audio route's size cap, music and sound effect models, unknown fields, fields and query parameters that reach into the ElevenLabs account behind the channel (`previous_request_ids`, `next_request_ids`, `pronunciation_dictionary_locators`), `enable_logging` (zero retention mode is the channel setting, applied to these routes too), `optimize_streaming_latency`, unknown query parameters and unknown output formats. ElevenLabs errors are passed on and not billed.

## Lipsync, dubbing and voice design

Add the desired models to the channel after upgrading. Use a gateway Bearer token. The channel supplies `xi-api-key` and needs the workspace permissions below. Listing a model does not confirm access.

| Task model | POST path | Key permissions |
| --- | --- | --- |
| `eleven_lipsync_v1` | `/elevenlabs/v1/lipsync` | `lipsync_write`, `lipsync_read` and workspace Lipsync access |
| `dubbing_v2.5` | `/elevenlabs/v1/dubbing/project` | `dubbing_write`, `dubbing_read` |
| `eleven_ttv_v4` | `/elevenlabs/v1/text-to-voice/design` | `voice_generation` |

Each route selects its own `model_id`. Omit it or supply the exact ID. Use multipart form data for both asynchronous routes, including URL-only requests. Use public HTTP(S) URLs. Gateway upload and timeout limits still apply.

- Lipsync takes `video_file` or `video_url` and optionally `audio_file` or `audio_url`. Without separate audio it uses the video's own track. Video limits are 3 GiB and 60 minutes through 1080p, or 15 minutes above 1080p through 4K. The result is `synced_video` (MP4).
- Dubbing takes `file` or `source_url` and one `target_language` (BCP 47). Optional fields include `source_language`, repeated `keyterms` or one JSON array, `priority` (0–9), `disable_voice_cloning` and a transcript file (`transcript`, subject to access). Project readiness starts the language check. Download `lossless_audio` (FLAC) and `subtitles` (WebVTT when available). A missing subtitle track can make the subtitle download unavailable. Submit lipsync separately. Workspace webhooks and project editing are excluded.
- Both accept `reference` up to 500 characters. Keep secrets out of references. Poll `GET /elevenlabs/v1/jobs/{task_id}` every 10–30 seconds until `SUCCESS` or `FAILURE`. On success use the same Bearer token to GET the relative paths in `outputs`. The gateway refreshes signed URLs at download time while the job remains available. Allow the output hosts in the gateway download policy.

```bash
curl "$BASE/elevenlabs/v1/lipsync" -H "Authorization: Bearer $TOKEN" -F video_file=@video.mp4 -F audio_file=@audio.wav
curl "$BASE/elevenlabs/v1/dubbing/project" -H "Authorization: Bearer $TOKEN" -F file=@audio.wav -F target_language=fr
curl "$BASE/elevenlabs/v1/jobs/$TASK_ID" -H "Authorization: Bearer $TOKEN"
```

Voice design accepts JSON with `voice_description` (20–1,000 characters) and either `text` (100–1,000 characters) or `auto_generate_text: true`. Optional controls are `loudness`, `seed`, `guidance_scale`, `should_enhance`, `quality`, `reference_audio_base64` and `prompt_strength`. Use `?output_format=mp3_44100_128` (default) or another supported MP3 format. The synchronous reply contains `text` and `previews[].audio_base_64`. Decode each as MP3. No streaming, saved voices, generated voice IDs or workspace remix sessions. Only use media and voices you have rights to use. The TTS zero-retention option does not apply to these operations.

### Media task prices

Configure both gateways on the ElevenLabs task tab. [API list prices](https://elevenlabs.io/pricing/api) are in USD. The [Lipsync API](https://elevenlabs.io/docs/eleven-api/guides/cookbooks/lipsync) reports source duration without dimensions. Choose one rate per deployment. A mixed-resolution channel cannot automatically surcharge 4K. Use the standard rate only for controlled sources through 1080p or accept the cost difference.

| Model | Rate per minute | Expression |
| --- | --- | --- |
| `eleven_lipsync_v1` through 1080p | $3.30 | `tier("base", u("seconds") * 0.055)` |
| `eleven_lipsync_v1` 4K | $4.95 | `tier("base", u("seconds") * 0.0825)` |
| `dubbing_v2.5` | $2.20 | `tier("base", u("minutes") * 2.2)` |

Lipsync reserves 3,600 seconds and [dubbing](https://elevenlabs.io/docs/api-reference/dubbing/projects/create) reserves 180 minutes. These are plugin billing caps. Completion settles on reported source duration up to the cap, including fractions. A missing duration leaves the hold in place. Check available quota on both gateways. The 180-minute hold is $396 at list price.

For `eleven_ttv_v4`, set your own rate per million [preview text characters](https://elevenlabs.io/docs/help-center/product/voices/voice-design/how-much-does-voice-design-cost). Use `tier("base", u("characters") * RATE / 1000000)` after replacing `RATE` with your numeric price. No verified v4 USD rate was available. Count the script once across all previews. Automatic text reserves 1,000 characters and settles on the returned script.

## Billing

new-api bills these requests itself, from the request: text to speech by the number of characters in `input` (counted as prompt tokens, so `p` in a billing expression), music and sound effects by the length in `metadata`, which the plugin requires and sends to ElevenLabs unchanged. Use the expression billing mode with these expressions; they charge the ElevenLabs API list prices (USD 0.08 per 1,000 characters for v4, v3 and Multilingual v2, USD 0.04 per 1,000 characters for v4 Turbo, v3 Conversational, Flash and Turbo, USD 0.15 per minute of music, USD 0.12 per minute of sound effects). Multiply the factor by your margin.

| Model | Expression |
| --- | --- |
| `eleven_v4`, `eleven_v3`, `eleven_multilingual_v2` | `tier("base", p * 80)` |
| `eleven_v4_turbo`, `eleven_v3_conversational`, `eleven_flash_v2_5`, `eleven_flash_v2`, `eleven_turbo_v2_5`, `eleven_turbo_v2` | `tier("base", p * 40)` |
| `music_v2_5`, `music_v2` | `tier("base", float(param("metadata.music_length_ms") ?? 0) * 2.5)` |
| `eleven_text_to_sound_v3` | `tier("base", float(param("metadata.duration_seconds") ?? 0) * 2000)` |

The factor is the price in USD per million units: characters for speech, milliseconds of music, seconds of sound. For example a 30-second song bills 30000 x 2.5 / 1,000,000 = USD 0.075, and a 5-second sound bills USD 0.01. The `?? 0` only keeps the expression valid when it is saved; requests without the length are rejected before they reach ElevenLabs.

The gateway's model page shows the text to speech expressions as a price per million characters. The music and sound effect expressions read the length from the request (`param`), which the price table cannot show, so the page lists them as a special billing expression with the raw text; billing is exact either way. No expression that the price table can show charges by length: the table knows only prompt and completion tokens, and the gateway counts the prompt tokens of a music or sound request from its `input` text, not from its length.

For text to speech, a model ratio works too: ratio 40 for v4, v3 and Multilingual v2 and ratio 20 for v4 Turbo, v3 Conversational, Flash and Turbo charge the same per character, plus one character per request.

Rejected requests and ElevenLabs errors are not billed. ElevenLabs has no idempotency key: a client that retries a request that timed out is charged again.

### Task routes

The two task routes are billed by the gateway's task pricing from the usage the plugin reports, not by the speech expressions above: `characters`, the characters of `text` (what ElevenLabs charges), and `list_usd`, the ElevenLabs list price of those characters. The plugin reserves the characters when the request arrives and settles on the same count when the audio is delivered; a failed request is refunded.

The same model names carry two prices: the speech expression at model level and a task price on the plugin's own tab, key `byaiden_elevenlabs::MODEL`, where MODEL is the model name (in the model pricing page, open the model, the ElevenLabs tab, set a separate price for this plugin, expression mode). Without a task price the task routes answer 400 `has no task price for plugin`.

| Model | Task price on the `byaiden_elevenlabs::MODEL` tab |
| --- | --- |
| `eleven_v4`, `eleven_v3`, `eleven_multilingual_v2` | `tier("base", u("characters") * 80 / 1000000)` |
| `eleven_v4_turbo`, `eleven_v3_conversational`, `eleven_flash_v2_5`, `eleven_flash_v2`, `eleven_turbo_v2_5`, `eleven_turbo_v2` | `tier("base", u("characters") * 40 / 1000000)` |

These are the ElevenLabs list prices (USD 80 or 40 per million characters); multiply the number by your margin. The model page shows them on the ElevenLabs tab as a price table (character unit price per million, with a 1,000 characters example). `tier("base", u("list_usd") * 1)` charges the list price for every model with one expression and also shows as a table; multiply the `1` by your margin.

Two gateways: the gateway's price sync copies model-level prices only, never the plugin-tab prices. In a two-layer setup set these task prices on both gateways yourself.

## Example

```bash
curl https://your-gateway.example/v1/audio/speech \
  -H "Authorization: Bearer $NEWAPI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "music_v2_5", "input": "Warm lo-fi hip hop with soft rain and vinyl crackle", "voice": "alloy", "metadata": {"music_length_ms": 30000, "force_instrumental": true}}' \
  --output song.mp3
```

With the OpenAI SDK, put the ElevenLabs options in `extra_body`:

```python
client.audio.speech.create(model="eleven_v3", voice="JBFqnCBsd6RMkjVDRZzb", input="[whispers] Hello there.",
                           extra_body={"metadata": {"voice_settings": {"stability": 0.5}, "language_code": "en"}})
```

## Two gateways

The task routes work through a second gateway: on the outer gateway add a New API channel (type 60) whose Base URL is the inner gateway and whose key is an inner gateway token, and pick this plugin under upstream task plugins. Install the plugin on both gateways and give both the task prices. For text to speech, the outer plugin sends both routes to the inner gateway's with-timestamps route under `/byaiden_elevenlabs/` and builds the downloadable file itself, so the size cap of the audio route is checked on the outer gateway: text over the cap is refused with HTTP 400 before the request reaches the inner gateway, so neither gateway calls ElevenLabs or bills it. The inner gateway applies the same cap to requests sent to its own audio route. Clients of the outer gateway may use `/elevenlabs` or `/byaiden_elevenlabs` addresses; the outer plugin always calls the inner gateway under `/byaiden_elevenlabs/`.

new-api's New API channel type does not serve `/v1/audio/speech`. For speech, music and sound effects on the outer gateway, add an ordinary OpenAI channel (type 1) pointing at the inner gateway with those models.

## Limits

- One request returns one audio file, read whole; streaming (`stream_format: "sse"`) is not supported. Long songs take a while: keep the client timeout above a minute.
- Music is limited to prompts; composition plans, finetunes and inpainting are not available.
- `eleven_v4_turbo` and `eleven_v3_conversational` are served over the same HTTP text to speech endpoint; their WebSocket streaming is not. The deprecated `music_v1` and `eleven_text_to_sound_v2` are not listed; they still pass through if a channel lists them, until ElevenLabs removes them.
- Task routes: one request, one complete result; no streaming (`/stream` and `/stream/with-timestamps` are not served) and no ElevenLabs idempotency, so a retried request is billed again. The audio route keeps the audio file in the gateway's task record; the with-timestamps route keeps nothing.
- Text to dialogue, speech to text, voice changer and dubbing are not part of this plugin.

### Size cap of the audio route

The gateway keeps at most 1 MiB of ElevenLabs reply per stored task (the audio as base64 plus the timestamps). A larger reply fails with HTTP 502 `Task request failed` and the client is refunded, but by then ElevenLabs has already charged the channel's account for the audio. So the audio route estimates the reply before calling ElevenLabs and refuses text whose estimate exceeds 72% of that limit with HTTP 400: nothing is sent to ElevenLabs and nothing is billed. The message names the cap for the request's format and speed.

The estimate assumes slow speech: 10 characters per second for letters, spaces, punctuation and every script not listed next, 4 per second for Chinese, Japanese and Korean characters, 2 per second for digits (text normalization reads numbers out as words), plus one second; divided by `voice_settings.speed` when it is below 1 (faster speech does not raise the cap). The bitrate comes from `output_format`: mp3 and opus by their kbps (opus plus 15% for its variable bitrate), pcm and wav 16 bits per sample at the sample rate, ulaw and alaw 64 kbps. Base64 adds a third, and every character adds 64 bytes of timestamps (400 for a digit). Mixed text counts each character by its kind. Real speech is usually faster, so a reply at the cap mostly stays far below 1 MiB.

Most characters accepted per request:

| `output_format` | Latin, speed 1 | CJK, speed 1 | Latin, speed 0.7 | CJK, speed 0.7 |
|---|---:|---:|---:|---:|
| `mp3_22050_32` | 1251 | 535 | 905 | 379 |
| `mp3_44100_64` | 656 | 271 | 467 | 191 |
| `mp3_44100_128` (default) | 332 | 135 | 235 | 95 |
| `mp3_44100_192` | 220 | 89 | 155 | 62 |
| `opus_48000_64` | 573 | 236 | 407 | 166 |
| `opus_48000_128` | 289 | 117 | 204 | 82 |
| `ulaw_8000`, `alaw_8000` | 656 | 271 | 467 | 191 |
| `pcm_16000`, `wav_16000` | 164 | 66 | 115 | 46 |
| `pcm_24000`, `wav_24000` | 106 | 42 | 74 | 30 |
| `pcm_44100`, `wav_44100` | 53 | 21 | 37 | 15 |
| `pcm_48000`, `wav_48000` | 48 | 19 | 34 | 13 |

For longer texts use the with-timestamps route (replies up to the gateway's `MAX_FILE_DOWNLOAD_MB`, 64 MB by default) and decode `audio_base64` in the client, or `/v1/audio/speech`; neither has this cap. The gateway's 502 with refund remains only as a last resort.
