---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.1.1"
locale: "zh-CN"
---

# Changelog

## [1.1.1]

### Added

- 两条文本转语音任务路由新增 `/elevenlabs` 地址：`POST /elevenlabs/v1/text-to-speech/{voice_id}`（音频文件，从 `GET /v1/videos/{task_id}/content` 下载）和 `POST /elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`。它们与 `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}`、`POST /v1/text-to-speech/{voice_id}/with-timestamps` 完全等价：校验、长度上限、计费和响应都相同。原生 `/v1/text-to-speech/{voice_id}` 仍不提供，`/v1/audio/speech` 保持不变。
