---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.1.0"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.1.0]

### Added

- Text to speech with timestamps on ElevenLabs' own path: `POST /v1/text-to-speech/{voice_id}/with-timestamps` takes the ElevenLabs request body and `output_format` query and answers with ElevenLabs' JSON (`audio_base64`, `alignment`, `normalized_alignment`), without ElevenLabs request or history IDs. The same validation as `/v1/audio/speech` applies: per-model character limits, `model_id` defaulting to `eleven_multilingual_v2`, zero retention mode from the channel, and options that reach into the ElevenLabs account behind the channel are refused.
- Text to speech as a downloadable file: `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` takes the same body and returns a finished task whose audio downloads from `GET /v1/videos/{task_id}/content` with the output format's content type. Because the gateway keeps at most 1 MiB of reply per stored task, the route has a size cap per `output_format` and speed (332 Latin-script or 135 Chinese, Japanese or Korean characters with the default `mp3_44100_128`, assuming slow speech): longer text is refused with HTTP 400 before anything is sent to ElevenLabs, so an oversized result can never cost ElevenLabs credit while the client is refunded. The plain `/v1/text-to-speech/{voice_id}` path is left free so ElevenLabs SDKs never receive task JSON there.
- Task billing for both routes with the usage facts `characters` (characters of `text`) and `list_usd` (ElevenLabs list price), reserved on arrival and settled on delivery. Set the task prices on the plugin's own tab, `byaiden_elevenlabs::MODEL`: `tier("base", u("characters") * 80 / 1000000)` for v4, v3 and Multilingual v2, `tier("base", u("characters") * 40 / 1000000)` for v4 Turbo, v3 Conversational, Flash and Turbo. Price sync between gateways does not copy plugin-tab prices; set them on every gateway.
- Both task routes also work through a second gateway: a New API channel (type 60) with this plugin as upstream task plugin forwards them to the inner gateway. `/v1/audio/speech` is unchanged.
