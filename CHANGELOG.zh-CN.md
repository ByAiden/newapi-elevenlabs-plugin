---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.0.2"
locale: "zh-CN"
---

# Changelog

## [1.0.2]

### Changed

- `eleven_v4` 每次请求最多可接受 100,000 字符（原为 10,000），与 ElevenLabs 当前的上限一致；`metadata.previous_text` 和 `metadata.next_text` 使用同样的上限。`eleven_multilingual_v2` 仍为 10,000 字符。计费不变：网关仍按 `input` 的字符数计费。
