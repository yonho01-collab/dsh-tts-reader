# dsh-tts-reader · 语音朗读（火山引擎 Seed TTS 3.0）

DeepSeek Harness（DSH）插件：把内容直接交给 agent 朗读。粘贴一段文本，说「读一下」，
agent 调用 `read_aloud` 工具合成语音，聊天里的工具卡片出现 ▶ 播放按钮，点一下就能听。

## 功能

- **说话即朗读**：对话里直接说「读一下：…」「用悬疑解说的音色读这段，语速快一点」
- **火山引擎 Seed TTS 3.0**：音色 ID 以 `_v3_uranus_bigtts` 结尾的 3.0 音色，支持行内情感标签（`[happy]`、`[sighs]`…）
- **聊天卡片播放器**：`read_aloud` 工具卡片内置播放/停止按钮，多段音频顺序播放，播完自动接下段
- **自动分段**：超长文本按段落自动切分合成，更快出声
- **朗读前清洗 Markdown**：标题符号、加粗、表格竖线、图片和 URL 都不会念出来，代码块直接跳过
- **计费透明**：卡片上显示字符数与计费字符（汉字每字按 2 个计费字符）
- **对照实验集**：`cases.js` 内置离线/在线测试用例，验证情绪标签、转折、副语言等效果

## 安装到其他电脑

本插件以 DSH profile 依赖的方式安装。

### 方式 A：GitHub 依赖（推荐）

1. 编辑 `~/.dsh/profiles/desktop/package.json`，在 `dependencies` 里加一行：

   ```json
   "@local/dsh-tts-reader": "github:<你的用户名>/dsh-tts-reader"
   ```

   > 依赖名必须与仓库内 `package.json` 的 `name`（`@local/dsh-tts-reader`）保持一致。

2. 安装并重启：

   ```bash
   cd ~/.dsh/profiles/desktop && pnpm install
   ```

   然后重启 DeepSeek Harness。

### 方式 B：本地 clone + link

```bash
git clone https://github.com/<你的用户名>/dsh-tts-reader.git
```

然后编辑 `~/.dsh/profiles/desktop/package.json`：

```json
"@local/dsh-tts-reader": "link:<clone 的绝对路径>"
```

`cd ~/.dsh/profiles/desktop && pnpm install`，重启 DeepSeek Harness 即可。

## 配置 API Key

需要火山引擎语音合成的 API Key（模型需为 **Seed TTS 3.0**，接口
`/api/v3/text-to-speech/{voice_id}/streaming`）。按 DSH 约定，密钥不写进配置文件：

1. **环境变量（推荐）**：终端执行后**重启 DeepSeek Harness**

   ```bash
   launchctl setenv VOLC_TTS_API_KEY <你的Key>
   ```

2. **凭据存储**：把键名 `VOLC_TTS_API_KEY` 写入 DSH 凭据存储，轮换后下次请求即生效。

未配置 Key 时调用会明确报错，不会静默失败。

## 使用

在对话里直接说：

- 「读一下：今天天气不错，我们出门散步吧」
- 「用温柔小雅 3.0 念这段，语速 1.2」
- 「把上面那段英文念出来」

### 参数

| 参数 | 说明 |
|---|---|
| `text` | 要朗读的文本。支持行内情感标签（如 `[happy]`、`[sighs]`）。超长自动分段，按实际字符计费。 |
| `voice` | 音色名称或 voice_type，例如「温柔小雅 3.0」「悬疑解说 3.0」。默认温柔小雅 3.0。 |
| `speed` | 语速 0.5–2.0，默认 1。 |
| `lang` | 语种代码，如 `zh`、`en`。默认 `zh`。 |

## 已知限制

- **首次播放需要点一下**：浏览器不允许未经用户操作自动播放音频，且 DSH 暂不支持
  助手侧音频输出，所以音频由本地服务（`/tts-reader/audio/<id>`）提供、由卡片按钮触发。
- **音频缓存在 Host 内存**：保留最近 40 段 / 30 分钟，过期后重新朗读即可。
- **计费按输入字符**：汉字每字按 2 个计费字符，标点、空格也计费。
- **嵌入浏览器（侧栏）打不开音频直链**：DSH 侧栏浏览器禁止打开应用自身 origin 的地址，
  这是安全设计。请用聊天卡片上的 ▶ 或系统浏览器。
- 音频质量取决于所选音色与文本；方言、跨语种朗读请显式指定 `lang`。

## 开发与测试

`cases.js` 内置两类对照实验：

- **offline**：不需要 API Key，本地验证计费、标签清洗、校验规则
- **live**：需要 API Key，真实调用，观察首包/合成耗时等指标

## Changelog

- **1.0.1** 修复音频路由 404：DSH webserver 的 prefix 匹配规则是「p 或 p/<任意>」，
  注册路径不能带尾斜杠（此前 `/tts-reader/audio/<id>` 永远匹配不上）。
- **1.0.0** 首个版本：read_aloud 工具 + 聊天卡片播放器 + 对照实验集。

## License

MIT
