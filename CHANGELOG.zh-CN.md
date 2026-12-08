---
changelogVersion: 1
plugin: byaiden_elevenlabs
version: "1.1.0"
locale: "zh-CN"
---

# Changelog

## [1.1.0]

### Added

- 在 ElevenLabs 原生路径上提供带时间戳的文本转语音：`POST /v1/text-to-speech/{voice_id}/with-timestamps` 接收 ElevenLabs 请求体和 `output_format` 查询参数，响应为 ElevenLabs 原样 JSON（`audio_base64`、`alignment`、`normalized_alignment`），不含 ElevenLabs 请求 ID 或历史记录 ID。校验规则与 `/v1/audio/speech` 相同：按模型限制字符数，`model_id` 默认 `eleven_multilingual_v2`，零保留模式取自渠道设置，涉及渠道背后 ElevenLabs 账号资源的选项会被拒绝。
- 以可下载文件提供文本转语音：`POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` 接收同样的请求体，返回已完成的任务，音频可从 `GET /v1/videos/{task_id}/content` 下载，Content-Type 与输出格式一致。由于网关对每个保留任务最多保存 1 MiB 响应，该路由按 `output_format` 和语速设有长度上限（按偏慢语速估算，默认 `mp3_44100_128` 为 332 个拉丁字母或 135 个中日韩字符）：超出的文本在发往 ElevenLabs 之前即以 HTTP 400 拒绝，因此不会出现客户端已退款、ElevenLabs 却已扣费的超大结果。原生 `/v1/text-to-speech/{voice_id}` 路径保持空闲，ElevenLabs SDK 在该路径上不会收到任务 JSON。
- 两条路由按任务计费，用量为 `characters`（`text` 的字符数）和 `list_usd`（ElevenLabs 官方列表价），请求到达时预扣、交付后结算。任务价格设在插件专属标签页 `byaiden_elevenlabs::MODEL`：v4、v3 和 Multilingual v2 用 `tier("base", u("characters") * 80 / 1000000)`，v4 Turbo、v3 Conversational、Flash 和 Turbo 用 `tier("base", u("characters") * 40 / 1000000)`。网关之间的价格同步不会复制插件标签页价格，请在每个网关上分别设置。
- 两条任务路由也可经过第二个网关：外层 New API 渠道（类型 60）选择本插件作为上游任务插件后转发到内层网关。`/v1/audio/speech` 保持不变。
