---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.0.3"
locale: "zh-CN"
---

# Changelog

## [1.0.3]

### Added

- 默认模型列表新增四个文本转语音模型：`eleven_v4_turbo`（每次请求最多 100,000 字符）、`eleven_v3_conversational`（最多 5,000）、`eleven_turbo_v2_5`（最多 40,000）和 `eleven_turbo_v2`（最多 30,000）。它们与其他语音模型一样调用 `POST /v1/text-to-speech/{voice_id}`，并且都支持 `speed`。ElevenLabs 标价为每 1,000 字符 0.04 美元，因此与 Flash 共用表达式 `tier("base", p * 40)`。
