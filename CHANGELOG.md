---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.0.3"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.0.3]

### Added

- Four text to speech models in the default model list: `eleven_v4_turbo` (up to 100,000 characters per request), `eleven_v3_conversational` (up to 5,000), `eleven_turbo_v2_5` (up to 40,000) and `eleven_turbo_v2` (up to 30,000). They use the same `POST /v1/text-to-speech/{voice_id}` call as the other speech models and all take `speed`. ElevenLabs lists them at USD 0.04 per 1,000 characters, so they share the Flash expression `tier("base", p * 40)`.
