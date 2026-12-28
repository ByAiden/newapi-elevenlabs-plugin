---
locale: zh-CN
---

# ElevenLabs

[English](README.md) | **简体中文**

通过 OpenAI 兼容的 `POST /v1/audio/speech` 接口提供 ElevenLabs 文本转语音、音乐生成和音效生成。与 OpenAI 语音接口一样，响应就是音频文件本身。插件按模型选择 ElevenLabs 接口：

- 文本转语音：`eleven_v4`、`eleven_v4_turbo`、`eleven_v3`、`eleven_v3_conversational`、`eleven_multilingual_v2`、`eleven_flash_v2_5`、`eleven_flash_v2`、`eleven_turbo_v2_5`、`eleven_turbo_v2` 调用 `POST /v1/text-to-speech/{voice_id}`。
- 音乐：`music_v2_5`、`music_v2` 调用 `POST /v1/music`。
- 音效：`eleven_text_to_sound_v3` 调用 `POST /v1/sound-generation`。

1.2.0 新增口型同步、配音 v2.5 和声音设计 v4 试听。原有两条文本转语音任务路由继续使用 ElevenLabs 原生请求格式（见「ElevenLabs 原生路径的文本转语音」）：`POST /v1/text-to-speech/{voice_id}/with-timestamps` 的响应与 ElevenLabs 完全一致；`POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` 生成的音频可通过网关下载为文件。自 1.1.1 起两条路由也可通过 `/elevenlabs` 访问：`https://your-gateway.example/elevenlabs/v1/text-to-speech/{voice_id}`（音频文件）和 `https://your-gateway.example/elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`。

`/v1/audio/speech` 需要 new-api v1.0.0-rc.50 或更高版本（provider 插件）；任务路由已在 v1.0.0-rc.51 及更高版本上测试。插件标识为 `byaiden_elevenlabs`。

## 渠道设置

1. 安装插件后，新建类型为「任务插件」（Task Plugin）的渠道并绑定本插件。
2. 密钥：ElevenLabs 控制台（Developers → API keys）中的 API 密钥，以 `xi-api-key` 请求头发送。请按需为密钥开启文本转语音、音乐和音效权限。
3. Base URL：`https://api.elevenlabs.io`（默认值）。数据驻留账号请改用对应地区地址，例如 `https://api.eu.residency.elevenlabs.io`、`https://api.in.residency.elevenlabs.io` 或 `https://api.sg.residency.elevenlabs.io`。
4. 模型：上面列出的任意模型。可以用模型映射对外发布其他名称，例如把 `tts-1` 映射到 `eleven_flash_v2_5`；插件会把映射后的名称发给 ElevenLabs。只有启用的渠道列出某个模型后，它才会出现在定价页面上。
5. 渠道配置：
   - 默认音色 ID：请求使用 OpenAI 音色名（`alloy`、`nova` 等）或未指定音色时使用的 ElevenLabs 音色，默认 `JBFqnCBsd6RMkjVDRZzb`。
   - 零保留模式：发送 `enable_logging=false`，ElevenLabs 不保留请求历史。ElevenLabs 仅允许企业账号使用。
6. 为每个模型设置价格（见「计费」）。new-api 的渠道测试按钮只测试对话类接口，对本渠道会失败；请用一次真实的语音请求检查渠道，并且不要让这些渠道参与自动渠道测试。

## 模型与接口

| 模型 | ElevenLabs 接口 | `input` | `metadata` 必填项 | 输出格式 |
| --- | --- | --- | --- | --- |
| `eleven_v4` | 文本转语音 | 文本，最多 100,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_v4_turbo` | 文本转语音 | 文本，最多 100,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_v3` | 文本转语音 | 文本，最多 5,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_v3_conversational` | 文本转语音 | 文本，最多 5,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_multilingual_v2` | 文本转语音 | 文本，最多 10,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_flash_v2_5` | 文本转语音 | 文本，最多 40,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_flash_v2` | 文本转语音 | 文本，最多 30,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_turbo_v2_5` | 文本转语音 | 文本，最多 40,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `eleven_turbo_v2` | 文本转语音 | 文本，最多 30,000 字符 | 无 | mp3、opus、wav、pcm、ulaw、alaw |
| `music_v2_5` | 音乐 | 提示词，最多 4,100 字符 | `music_length_ms`（3000 到 600000） | mp3、opus、pcm、ulaw、alaw |
| `music_v2` | 音乐 | 提示词，最多 4,100 字符 | `music_length_ms`（3000 到 600000） | mp3、opus、pcm、ulaw、alaw |
| `eleven_text_to_sound_v3` | 音效 | 声音描述 | `duration_seconds`（0.5 到 30） | mp3、opus、wav、pcm、ulaw、alaw |

请求字段：

- `model`、`input`：与 OpenAI 语音接口相同。
- `voice`：文本转语音使用的 ElevenLabs 音色 ID，可在 ElevenLabs 音色库或 ElevenLabs API 的 `GET /v1/voices` 中查到。OpenAI 音色名和空值使用渠道的默认音色。音乐和音效忽略该字段。
- `response_format`：`mp3`（默认，`mp3_44100_128`）、`opus`（`opus_48000_128`）、`wav`（`wav_44100`）或 `pcm`（`pcm_24000`，与 OpenAI 相同的 24 kHz 16 位格式）。也可以用 `metadata.output_format` 指定任意 ElevenLabs 输出格式，例如 `mp3_44100_192` 或 `pcm_44100`；部分格式需要更高等级的 ElevenLabs 账户。
- `speed`：仅文本转语音，0.7 到 1.2，作为 `voice_settings.speed` 发送。`eleven_v4` 不支持语速调节。
- `metadata`：ElevenLabs 选项。new-api 只把 OpenAI 语音字段传给插件，其余选项都放在这里：
  - 文本转语音：`voice_id`、`voice_settings`（`stability`、`similarity_boost`、`style`、`speed`、`use_speaker_boost`、`clone_strength`）、`language_code`、`seed`、`previous_text`、`next_text`、`apply_text_normalization`、`apply_language_text_normalization`、`use_pvc_as_ivc`、`audio_effects`、`output_format`。
  - 音乐：`music_length_ms`（必填）、`force_instrumental`、`seed`、`lyrics_text`、`use_phonetic_names`、`sign_with_c2pa`（仅 mp3）、`output_format`。
  - 音效：`duration_seconds`（必填）、`loop`、`prompt_influence`（0 到 1）、`output_format`。

以下内容会被拒绝并返回错误：`instructions`（`eleven_v3` 和 `eleven_v4` 请在 `input` 中使用 `[whispers]` 等音频标签）、`stream_format: "sse"`、`aac` 和 `flac` 格式、未知的 `metadata` 字段，以及会访问渠道背后 ElevenLabs 账号资源或改变歌曲计价方式的选项：`previous_request_ids`、`next_request_ids`、`pronunciation_dictionary_locators`、`finetune_id`、`store_for_inpainting` 和 `composition_plan`。

## ElevenLabs 原生路径的文本转语音

两条路由都接收 ElevenLabs 文本转语音请求体（`text`、`model_id`、`voice_settings`、`language_code`、`seed`、`previous_text`、`next_text`、`apply_text_normalization`、`apply_language_text_normalization`、`use_pvc_as_ivc`、`audio_effects`）和查询参数 `output_format`。`model_id` 默认 `eleven_multilingual_v2`，与 ElevenLabs 相同。它们只服务文本转语音模型；音乐和音效仍走 `/v1/audio/speech`。

| 路由 | 响应 |
| --- | --- |
| `POST /elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps`，也可用 `POST /v1/text-to-speech/{voice_id}/with-timestamps` 或 `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}/with-timestamps` | ElevenLabs 原样 JSON：`audio_base64`、`alignment`、`normalized_alignment` |
| `POST /elevenlabs/v1/text-to-speech/{voice_id}`，也可用 `POST /byaiden_elevenlabs/v1/text-to-speech/{voice_id}` | 已完成的任务：`task_id`、`status`、`content`（下载路径）、`content_type`、`output_format`、`bytes`、`characters`；音频文件从 `GET /v1/videos/{task_id}/content` 下载 |

插件有意不占用 ElevenLabs 原生路径 `POST /v1/text-to-speech/{voice_id}`：网关的任务路由无法直接返回音频字节，ElevenLabs SDK 调用该路径时会拿到任务 JSON 而不是音频。因此下载路由放在前缀下。

`/elevenlabs` 与 `/byaiden_elevenlabs` 两种前缀完全等价：同一条路由，校验、长度上限、计费和响应都相同，任选其一即可。如果网关上另有插件的 key 为 `elevenlabs`，网关不会为本插件提供 `/elevenlabs` 地址（插件列表会在跳过的路由中列出），`/byaiden_elevenlabs` 地址仍然可用。

ElevenLabs SDK：base URL 设为 `https://your-gateway.example`（不带路径）时只有带时间戳的调用可用，因为 SDK 的普通文本转语音调用会发到未提供的 `/v1/text-to-speech/{voice_id}`，而下载路由返回的是任务 JSON 而不是音频。SDK 需要以自定义请求头发送 `Authorization: Bearer NEWAPI_KEY`。

鉴权：以 `Authorization: Bearer YOUR_TOKEN` 发送网关令牌。这些路由不接受放在 `xi-api-key` 请求头里的令牌（返回 401），因此 ElevenLabs SDK 需要把网关设为 base URL 并自定义 Authorization 请求头。

带时间戳：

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

响应不含 ElevenLabs 的请求 ID 或历史记录 ID。该路由在网关中不保留任何内容：之后无法查询或下载该任务。

音频文件：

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

提交请求返回时任务即已完成。下载需要同一账号的令牌，返回的 Content-Type 取决于输出格式：mp3 为 `audio/mpeg`，wav 为 `audio/wav`，opus 为 `audio/ogg`，ulaw 为 `audio/basic`；pcm（16 位小端单声道裸数据，采样率见格式名）和 alaw 以 `application/octet-stream` 下载。插件在后台调用 ElevenLabs 的 with-timestamps 接口，并把解码后的音频保存在网关的任务记录中。

音频路由的长度上限：网关对每个需要保留的任务最多保存 1 MiB 的 ElevenLabs 响应，因此本路由每个请求可接受的字符数有限，取决于 `output_format` 和语速（默认 `mp3_44100_128` 为 332 个拉丁字母或 135 个中日韩字符）。超出的文本在发往 ElevenLabs 之前即以 HTTP 400 拒绝，上限表见[音频路由的长度上限](#音频路由的长度上限)。较长的文本请使用带时间戳路由（响应上限为网关的 `MAX_FILE_DOWNLOAD_MB`，默认 64 MB），在客户端解码 `audio_base64`。

以下请求在发往 ElevenLabs 之前即以 HTTP 400 拒绝，不计费：缺少 `text`、文本超过模型字符上限（与 `/v1/audio/speech` 相同，包括 `previous_text` 和 `next_text`）、文本超过音频路由的长度上限、音乐和音效模型、未知字段、涉及渠道背后 ElevenLabs 账号资源的字段和查询参数（`previous_request_ids`、`next_request_ids`、`pronunciation_dictionary_locators`）、`enable_logging`（零保留模式是渠道设置，同样作用于这些路由）、`optimize_streaming_latency`、未知查询参数和未知输出格式。ElevenLabs 返回的错误会原样转给客户端，不计费。

## 口型同步、配音和声音设计

升级后在渠道添加所需模型。客户端使用网关 Bearer 令牌，渠道负责发送 `xi-api-key`。模型出现在列表中不代表已获授权，请核对工作区和密钥权限。

| 任务模型 | POST 路径 | 密钥权限 |
| --- | --- | --- |
| `eleven_lipsync_v1` | `/elevenlabs/v1/lipsync` | `lipsync_write`、`lipsync_read` 和工作区 Lipsync 权限 |
| `dubbing_v2.5` | `/elevenlabs/v1/dubbing/project` | `dubbing_write`、`dubbing_read` |
| `eleven_ttv_v4` | `/elevenlabs/v1/text-to-voice/design` | `voice_generation` |

各路由自动指定 `model_id`，可省略或填写对应的完整 ID。两条异步路由都用 multipart 表单，即使只传公网 HTTP(S) 地址也一样。实际上传大小、处理时限还受网关限制。

- 口型同步必填 `video_file` 或 `video_url`，可选 `audio_file` 或 `audio_url`，不另传音频时使用视频原声。视频上限 3 GiB，1080p 及以下最多 60 分钟，更高分辨率至 4K 最多 15 分钟。下载 `synced_video`（MP4）。
- 配音必填 `file` 或 `source_url`，另填一种 `target_language`（BCP 47）。可选 `source_language`、重复传入或用 JSON 数组传入的 `keyterms`、`priority`（0–9）、`disable_voice_cloning` 和 `transcript` 转写文件（需相应权限）。项目就绪后继续查询目标语言。可下载 `lossless_audio`（FLAC）和 `subtitles`（WebVTT，缺少字幕轨时该下载不可用）。口型同步请单独提交。不开放工作区回调及项目编辑。
- 两者均可传最多 500 字符的 `reference`，请勿填写敏感信息。每隔 10–30 秒查询 `GET /elevenlabs/v1/jobs/{task_id}`，直到 `SUCCESS` 或 `FAILURE`。成功后使用相同的 Bearer 令牌对 `outputs` 中的相对路径发起 GET。任务有效期内，网关会在下载时刷新签名链接。请在网关下载策略中允许所需的输出域名。

```bash
curl "$BASE/elevenlabs/v1/lipsync" -H "Authorization: Bearer $TOKEN" -F video_file=@video.mp4 -F audio_file=@audio.wav
curl "$BASE/elevenlabs/v1/dubbing/project" -H "Authorization: Bearer $TOKEN" -F file=@audio.wav -F target_language=fr
curl "$BASE/elevenlabs/v1/jobs/$TASK_ID" -H "Authorization: Bearer $TOKEN"
```

声音设计用 JSON 提交 `voice_description`（20–1,000 字符）以及 `text`（100–1,000 字符）或 `auto_generate_text: true`。可选 `loudness`、`seed`、`guidance_scale`、`should_enhance`、`quality`、`reference_audio_base64` 和 `prompt_strength`。可用 `?output_format=mp3_44100_128`（默认）或其他支持的 MP3 格式。同步响应含 `text` 和 `previews[].audio_base_64`，逐条解码为 MP3。仅提供试听，不开放流式试听、音色保存、厂商音色 ID 或工作区混音会话。只使用已获授权的媒体和声音。TTS 零保留选项不适用于上述操作。

### 媒体任务定价

双层网关请在两层的 ElevenLabs 任务页签分别定价。[API 价表](https://elevenlabs.io/pricing/api) 以美元计价。[口型同步 API](https://elevenlabs.io/docs/eleven-api/guides/cookbooks/lipsync) 返回源时长，不返回分辨率。每个部署选一个费率。混用分辨率的渠道无法自动加收 4K 差价。标准价适合来源可控且不超过 1080p 的素材，否则需自行承担差额。

| 模型 | 每分钟单价 | 表达式 |
| --- | --- | --- |
| `eleven_lipsync_v1` 1080p 及以下 | $3.30 | `tier("base", u("seconds") * 0.055)` |
| `eleven_lipsync_v1` 4K | $4.95 | `tier("base", u("seconds") * 0.0825)` |
| `dubbing_v2.5` | $2.20 | `tier("base", u("minutes") * 2.2)` |

口型同步预扣 3,600 秒，[配音](https://elevenlabs.io/docs/api-reference/dubbing/projects/create)预扣 180 分钟。两者均为插件计费上限。完成后按上限内的源媒体实际时长结算，保留小数。若缺少时长则保留预扣金额。两层网关均需足够余额，按列表价预扣 180 分钟配音需要 396 美元。

`eleven_ttv_v4` 按每百万[试听文本字符](https://elevenlabs.io/docs/help-center/product/voices/voice-design/how-much-does-voice-design-cost)自行定价。使用 `tier("base", u("characters") * RATE / 1000000)` 前先把 `RATE` 替换为实际数字。未核实 v4 的官方美元单价。多条试听只计算一次文本。自动生成文本预扣 1,000 字符，按返回的文本结算。

## 计费

这些请求由 new-api 根据请求本身计费：文本转语音按 `input` 的字符数（记为输入 token，即计费表达式中的 `p`），音乐和音效按 `metadata` 中的时长；插件要求必须提供时长，并原样发给 ElevenLabs。请使用表达式计费模式和下面的表达式，它们按 ElevenLabs API 标价收费（v4、v3 和 Multilingual v2 每 1,000 字符 0.08 美元，v4 Turbo、v3 Conversational、Flash 和 Turbo 每 1,000 字符 0.04 美元，音乐每分钟 0.15 美元，音效每分钟 0.12 美元）。把系数乘以你的加价倍数即可。

| 模型 | 表达式 |
| --- | --- |
| `eleven_v4`、`eleven_v3`、`eleven_multilingual_v2` | `tier("base", p * 80)` |
| `eleven_v4_turbo`、`eleven_v3_conversational`、`eleven_flash_v2_5`、`eleven_flash_v2`、`eleven_turbo_v2_5`、`eleven_turbo_v2` | `tier("base", p * 40)` |
| `music_v2_5`、`music_v2` | `tier("base", float(param("metadata.music_length_ms") ?? 0) * 2.5)` |
| `eleven_text_to_sound_v3` | `tier("base", float(param("metadata.duration_seconds") ?? 0) * 2000)` |

系数是每百万单位的美元价格：语音为字符，音乐为毫秒，音效为秒。例如 30 秒的歌曲计费 30000 × 2.5 / 1,000,000 = 0.075 美元，5 秒的音效计费 0.01 美元。`?? 0` 只是为了让表达式能够保存；缺少时长的请求在发往 ElevenLabs 之前就会被拒绝。

模型广场会把文本转语音的表达式显示为每百万字符的价格。音乐和音效的表达式从请求中读取时长（`param`），价格表无法展示，页面会显示为「特殊计费表达式」并列出原文；计费本身完全准确。价格表只认输入和输出 token，而网关按音乐或音效请求的 `input` 文本而不是时长计算输入 token，所以不存在既按时长计费又能显示成价格表的写法。

文本转语音也可以使用模型倍率：v4、v3 和 Multilingual v2 设为 40，v4 Turbo、v3 Conversational、Flash 和 Turbo 设为 20，按字符收费结果相同，另外每次请求多计 1 个字符。

被拒绝的请求和 ElevenLabs 返回的错误不计费。ElevenLabs 没有幂等键：客户端对超时请求重试时会再次计费。

### 任务路由

两条任务路由按网关的任务计费，依据插件上报的用量，而不是上面的语音表达式：`characters` 为 `text` 的字符数（即 ElevenLabs 的计费字符），`list_usd` 为这些字符的 ElevenLabs 官方列表价。插件在请求到达时按字符数预扣，音频交付后按同一字符数结算；失败的请求会退款。

同一个模型名因此有两个价格：模型级的语音表达式，以及插件专属标签页上的任务价格，键为 `byaiden_elevenlabs::MODEL`，MODEL 为模型名（在模型定价页打开该模型，切到 ElevenLabs 标签，为此服务方单独设置价格，选择表达式模式）。未设置任务价格时，任务路由返回 400 `has no task price for plugin`。

| 模型 | `byaiden_elevenlabs::MODEL` 标签页上的任务价格 |
| --- | --- |
| `eleven_v4`、`eleven_v3`、`eleven_multilingual_v2` | `tier("base", u("characters") * 80 / 1000000)` |
| `eleven_v4_turbo`、`eleven_v3_conversational`、`eleven_flash_v2_5`、`eleven_flash_v2`、`eleven_turbo_v2_5`、`eleven_turbo_v2` | `tier("base", u("characters") * 40 / 1000000)` |

以上为 ElevenLabs 官方列表价（每百万字符 80 或 40 美元），按你的利润率把数字相乘即可。模型页的 ElevenLabs 标签会把它们显示为价格表（每百万字符单价，附 1,000 字符示例）。也可以用一个表达式 `tier("base", u("list_usd") * 1)` 按列表价为所有模型计费，同样显示为价格表；把 `1` 乘以你的利润率。

双层网关：网关的价格同步只复制模型级价格，不会复制插件标签页上的价格。双层部署时，请在两个网关上分别手动设置这些任务价格。

## 示例

```bash
curl https://your-gateway.example/v1/audio/speech \
  -H "Authorization: Bearer $NEWAPI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "music_v2_5", "input": "Warm lo-fi hip hop with soft rain and vinyl crackle", "voice": "alloy", "metadata": {"music_length_ms": 30000, "force_instrumental": true}}' \
  --output song.mp3
```

使用 OpenAI SDK 时，把 ElevenLabs 选项放进 `extra_body`：

```python
client.audio.speech.create(model="eleven_v3", voice="JBFqnCBsd6RMkjVDRZzb", input="[whispers] Hello there.",
                           extra_body={"metadata": {"voice_settings": {"stability": 0.5}, "language_code": "en"}})
```

## 双层网关

任务路由可以经过第二个网关：在外层网关添加一个 New API 渠道（类型 60），Base URL 填内层网关地址，密钥填内层网关的令牌，并在上游任务插件中选择本插件。两个网关都要安装本插件并设置任务价格。对于文本转语音，外层插件把两条路由都转发到内层网关 `/byaiden_elevenlabs/` 前缀下的带时间戳路由，再自行生成可下载文件，因此音频路由的长度上限在外层网关检查：超出上限的文本以 HTTP 400 拒绝，请求不会到达内层网关，两个网关都不会调用 ElevenLabs，也都不计费。内层网关对直接发到其音频路由的请求同样检查该上限。外层网关的客户端可使用 `/elevenlabs` 或 `/byaiden_elevenlabs` 地址；外层插件始终通过 `/byaiden_elevenlabs/` 调用内层网关。

new-api 的 New API 渠道类型不支持 `/v1/audio/speech`。外层网关如需语音、音乐和音效，请另加一个指向内层网关的普通 OpenAI 渠道（类型 1），并列出这些模型。

## 限制

- 每个请求返回一个完整读取的音频文件；不支持流式输出（`stream_format: "sse"`）。长歌曲生成较慢，客户端超时请设为一分钟以上。
- 音乐仅支持提示词生成，不支持作曲方案（composition plan）、微调模型和局部重绘。
- `eleven_v4_turbo` 和 `eleven_v3_conversational` 通过同一个 HTTP 文本转语音接口提供，不支持它们的 WebSocket 流式输出。已弃用的 `music_v1` 和 `eleven_text_to_sound_v2` 未列出；在 ElevenLabs 下线之前，渠道列出它们时仍可透传。
- 任务路由：一次请求返回一个完整结果；不支持流式（不提供 `/stream` 和 `/stream/with-timestamps`），ElevenLabs 也没有幂等键，重试的请求会再次计费。音频路由把音频文件保存在网关的任务记录中；带时间戳路由不保留任何内容。
- 对话生成（Text to Dialogue）、语音转文字、变声和配音不在本插件范围内。

### 音频路由的长度上限

网关对需要保留的任务，最多保存 1 MiB 的 ElevenLabs 响应（base64 音频加时间戳）。响应更大时返回 HTTP 502 `Task request failed`，客户端的费用会退回，但 ElevenLabs 此时已经按生成的音频向渠道账号扣费。因此音频路由在调用 ElevenLabs 之前先估算响应大小，估算超过该限制 72% 的文本直接以 HTTP 400 拒绝：不发往 ElevenLabs，也不计费。错误信息会给出该请求格式和语速下的字符上限。

估算按偏慢的语速：字母、空格、标点及下文未列出的文字每秒 10 个字符，中文、日文、韩文字符每秒 4 个，数字每秒 2 个（文本规范化会把数字读成单词），另加 1 秒；`voice_settings.speed` 小于 1 时再除以语速（加快语速不会提高上限）。码率取自 `output_format`：mp3 和 opus 按其 kbps（opus 为可变码率，另加 15%），pcm 和 wav 按采样率 × 16 位，ulaw 和 alaw 为 64 kbps。base64 再增加三分之一，每个字符另计 64 字节时间戳（数字计 400 字节）。混合文本按每个字符的类别累加。实际语速通常更快，所以达到上限的请求，响应一般远小于 1 MiB。

每个请求可接受的最多字符数：

| `output_format` | 拉丁字母，语速 1 | 中日韩字符，语速 1 | 拉丁字母，语速 0.7 | 中日韩字符，语速 0.7 |
|---|---:|---:|---:|---:|
| `mp3_22050_32` | 1251 | 535 | 905 | 379 |
| `mp3_44100_64` | 656 | 271 | 467 | 191 |
| `mp3_44100_128` (默认) | 332 | 135 | 235 | 95 |
| `mp3_44100_192` | 220 | 89 | 155 | 62 |
| `opus_48000_64` | 573 | 236 | 407 | 166 |
| `opus_48000_128` | 289 | 117 | 204 | 82 |
| `ulaw_8000`, `alaw_8000` | 656 | 271 | 467 | 191 |
| `pcm_16000`, `wav_16000` | 164 | 66 | 115 | 46 |
| `pcm_24000`, `wav_24000` | 106 | 42 | 74 | 30 |
| `pcm_44100`, `wav_44100` | 53 | 21 | 37 | 15 |
| `pcm_48000`, `wav_48000` | 48 | 19 | 34 | 13 |

更长的文本请使用带时间戳路由（响应上限为网关的 `MAX_FILE_DOWNLOAD_MB`，默认 64 MB）并在客户端解码 `audio_base64`，或使用 `/v1/audio/speech`；两者都没有这个上限。网关的 502 并退款仅作为最后的兜底。
