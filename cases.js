// 测试用例集：把"该关注哪些要素"变成可一键跑的对照实验
// 分两类：
//   offline —— 不需要 API Key，本地就能验证（计费/标签/校验规则）
//   live    —— 需要 API Key，真实调用，观察效果与指标

import { VOICES, DEFAULT_VOICE } from './voices.js';

const v = (id) => VOICES.find((x) => x.name.startsWith(id))?.id || DEFAULT_VOICE;

export const CASES = [
  // ———————— A. 效果对照：情绪标签到底有没有用 ————————
  {
    id: 'A1-no-tag',
    group: 'A 情感标签对照',
    focus: '基线：不加任何标签',
    why: '和 A2 对照，才能证明提升来自标签本身，而不是文本差异。',
    req: { voiceId: v('团子'), text: '项目已经交付了。今晚一起吃饭吧。', languageCode: 'zh' },
  },
  {
    id: 'A2-happy-mid',
    group: 'A 情感标签对照',
    focus: '情绪标签：整段 [happy]',
    why: '标签作用于其后所有文本，整段一个情绪＝最省事的用法。',
    req: { voiceId: v('团子'), text: '[happy] 项目已经交付了。今晚一起吃饭吧。', languageCode: 'zh' },
  },
  {
    id: 'A3-turn',
    group: 'A 情感标签对照',
    focus: '情绪转折：在转折处切换标签（官方推荐）',
    why: '官方最佳实践 4.1：不切换标签，转折处情绪表达不充分。这条就是那条反例的修正版。',
    req: {
      voiceId: v('团子'),
      text: '[sad] 原以为这次没机会了。[happy] 刚收到通知，我们入选了！',
      languageCode: 'zh',
    },
  },
  {
    id: 'A4-paralinguistic',
    group: 'A 情感标签对照',
    focus: '副语言标签：插入拟声且不重复写拟声词',
    why: '官方最佳实践 4.2：写了 [laughs] 就不要再写"哈哈哈"，会重复。同时标签不影响前后情感。',
    req: {
      voiceId: v('团子'),
      text: '[happy] 这个主意太好了！[laughs] 我们今晚就试试。',
      languageCode: 'zh',
    },
  },
  {
    id: 'A5-zh-alias',
    group: 'A 情感标签对照',
    focus: '中文标签等价性：[开心] vs [happy]',
    why: '官方说明中文/英文标签均生效。客户端会把中文归一再发请求，用于验证这条。',
    req: { voiceId: v('团子'), text: '[开心] 项目已经交付了。今晚一起吃饭吧。', languageCode: 'zh' },
  },
  {
    id: 'A6-invalid-tag',
    group: 'A 情感标签对照',
    focus: '非法标签会被静默过滤（不报错也不朗读）',
    why: '这是最容易踩的坑：自造标签不会有任何报错，只是没效果。对照 A2 听差异。',
    req: { voiceId: v('团子'), text: '[开心到飞起] 项目已经交付了。今晚一起吃饭吧。', languageCode: 'zh' },
  },
  {
    id: 'A7-attr-tag',
    group: 'A 情感标签对照',
    focus: '属性类标签：语速/音量/音高',
    why: '注意标签是"相对偏移"语义，且和 voice_settings 参数是两套控制手段，可叠加。',
    req: { voiceId: v('团子'), text: '[very slow][very quiet] 请慢一点，把这句话轻轻地说完。', languageCode: 'zh' },
  },

  // ———————— B. 参数要素 ————————
  {
    id: 'B1-voice-settings',
    group: 'B 参数要素',
    focus: 'voice_settings：speed / pitch / volume',
    why: 'speed 0.5–2.0、pitch -12–12、volume 0.5–2.0。与句内标签叠加时注意效果会复利。',
    req: {
      voiceId: v('团子'), text: '这是一段用于对比参数的测试文本。', languageCode: 'zh',
      speed: 1.5, pitch: 2, volume: 1.2,
    },
  },
  {
    id: 'B2-instructions',
    group: 'B 参数要素',
    focus: 'instructions 表达指令数组',
    why: '指令遵循是 3.0 的卖点之一。和 inline tag 是两个不同的控制入口，可用于对比。',
    req: {
      voiceId: v('团子'), text: '欢迎使用语音合成服务，希望这次体验让你满意。', languageCode: 'zh',
      instructions: ['温柔自然', '像在跟朋友聊天'],
    },
  },
  {
    id: 'B3-format',
    group: 'B 参数要素',
    focus: '输出格式：ogg_opus 固定 48000Hz',
    why: '格式约束是硬性的：ogg_opus 只能 48000Hz，mp3@8000Hz 只能 64000bps。选错直接报错。',
    req: {
      voiceId: v('团子'), text: '测试输出格式与采样率。', languageCode: 'zh',
      outputFormat: 'ogg_opus', sampleRate: 48000,
    },
  },
  {
    id: 'B4-markdown',
    group: 'B 参数要素',
    focus: 'Markdown 过滤 + LaTeX 朗读',
    why: '开了 enable_markdown_filter 才会解析 Markdown；朗读 LaTeX 也必须开它。',
    req: {
      voiceId: v('团子'),
      text: '# 小标题\n\n这是一段 **加粗** 的文字，还有公式 $E = mc^2$。',
      languageCode: 'zh', enableMarkdownFilter: true,
    },
  },
  {
    id: 'B5-pronunciation',
    group: 'B 参数要素',
    focus: '发音词典：tone 规则（多音字/文本转写）',
    why: '两个用法：原词/(拼音音节) 修发音；原词/目标文本 做合成前替换（如 omg -> oh my god）。',
    req: {
      voiceId: v('团子'), text: '欢迎来到北京，这里的重工业很发达。', languageCode: 'zh',
      pronunciationRules: ['北京/(bei3)(jing1)', '重工业/zhòng gōng yè'],
    },
  },
  {
    id: 'B6-normalization',
    group: 'B 参数要素',
    focus: '文本归一化开关：数字/日期读法',
    why: 'text_normalization 默认 true。关掉可对比 2026/12/05、¥1,280 这类内容的读法差异。',
    req: {
      voiceId: v('团子'), text: '订单号 20261205，金额 ¥1,280，预计 12月5日 送达。', languageCode: 'zh',
      textNormalization: false,
    },
  },
  {
    id: 'B7-silence',
    group: 'B 参数要素',
    focus: '尾部静音 silence_duration',
    why: '范围 0–30000ms，且只追加在整段文本最后一句末尾——不是句间停顿。',
    req: {
      voiceId: v('团子'), text: '这段话结束后会留一段空白。', languageCode: 'zh',
      silenceDuration: 2000, outputFormat: 'mp3', sampleRate: 24000,
    },
  },

  // ———————— C. 工程要素 ————————
  {
    id: 'C1-subtitle',
    group: 'C 工程要素',
    focus: '字幕时间戳：enable_subtitle',
    why: '返回 alignment 事件（字词级）。必须显式指定 language_code，用 auto 会被整次拒绝。',
    req: {
      voiceId: v('团子'), text: '今天天气不错，我们去公园散步吧。', languageCode: 'zh',
      enableSubtitle: true,
    },
  },
  {
    id: 'C2-long-text',
    group: 'C 工程要素',
    focus: '长文本与切轮（round）行为',
    why: '控制类标签只作用到句子被自动切分为止。长文本下同一情绪可能中途失效——这是隐性陷阱。',
    req: {
      voiceId: v('团子'),
      text:
        '[sad] 到今天我也没能想明白，我们究竟是从哪一步开始，把原本好端端的两个人一点一点弄丢的。' +
        '那些说好要一起去看的海、一起走过的老街、一起完成的一长串计划，如今再翻出来，只剩满满一页写好却再也用不上的安排。',
      languageCode: 'zh',
    },
  },
  {
    id: 'C3-dialect',
    group: 'C 工程要素',
    focus: '方言口音：language_code 指定 vs 方言音色',
    why: '两条路径：用普通话音色 + 方言 language_code（如 zh-CN-x-sichuan），或用方言音色本身。',
    req: {
      voiceId: v('安逸川妹'),
      text: '[happy] 今天这个天气巴适得很，走，出去耍一哈！',
      languageCode: 'zh-CN-x-sichuan',
    },
  },
  {
    id: 'C4-cross-lingual',
    group: 'C 工程要素',
    focus: '跨语种：中文音色念英文',
    why: '官方说明中文音色亦具备英文能力，但英文场景更推荐英文音色。可横向对比清晰度。',
    req: {
      voiceId: v('团子'),
      text: 'Welcome to Volcano Engine text to speech service. [excited] This voice speaks English too!',
      languageCode: 'en',
    },
  },
  {
    id: 'C5-session',
    group: 'C 工程要素',
    focus: 'session_id：多轮上下文关联',
    why: '同一段对话的多次请求传相同 session_id，可让上下文连贯；但服务端有轮数和超时限制。',
    req: {
      voiceId: v('团子'), text: '我们接着刚才的话题继续说。', languageCode: 'zh',
      sessionId: 'demo-session-0001',
    },
  },
  {
    id: 'C6-repeat',
    group: 'C 工程要素',
    focus: '稳定性：同一请求重复 3 次比较首包延迟',
    why: '流式接口的核心体验指标是 TTFA（首包音频延迟），重复跑才能看出稳定性。',
    repeat: 3,
    req: { voiceId: v('团子'), text: '[happy] 这是一段用于测稳定性的文本。', languageCode: 'zh' },
  },
];

export const OFFLINE_CASES = [
  { input: '你好，world!', expect: 11, why: '官方示例：2 汉字×2 + 5 字母 + 2 标点 = 11' },
  { input: '日本のアニメ', expect: 8, why: '官方示例：汉字"日本"×2 + 假名"のアニメ"4 = 8' },
  { input: 'Hello', expect: 5, why: '5 个英文字母 = 5' },
  { input: '你好', expect: 4, why: '2 个汉字 = 4（中文稿预算要×2）' },
];
