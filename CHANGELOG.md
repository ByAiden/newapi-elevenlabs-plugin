---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.1.1"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.1.1]

### Added

- `/elevenlabs` addresses for both text to speech task routes: `POST /elevenlabs/v1/text-to-speech/{voice_id}` (audio file, downloaded from `GET /v1/videos/{task_id}/content`) and `POST /elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`. They are equivalent to `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` and `POST /v1/text-to-speech/{voice_id}/with-timestamps`: the same validation, size cap, billing and replies. The plain `/v1/text-to-speech/{voice_id}` stays unserved, and `/v1/audio/speech` is unchanged.
