---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.0.2"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.0.2]

### Changed

- `eleven_v4` now takes up to 100,000 characters per request (was 10,000), matching ElevenLabs' current limit; `metadata.previous_text` and `metadata.next_text` follow the same limit. `eleven_multilingual_v2` stays at 10,000 characters. Billing is unchanged: the gateway still bills every character of `input`.
