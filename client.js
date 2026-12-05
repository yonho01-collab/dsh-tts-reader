// Client 半：把 read_aloud 的结果渲染成一个音频播放器。
//
// 背景（为什么这么做）：DSH 目前不支持把音频作为"助手侧输出"推给浏览器
// —— dsh-attachment 明确写着 assistant-side audio output 属于未定方向。
// 所以音频由 Host 通过 /tts-reader/audio/<id> 提供，这里用 <audio> 播放。
//
// 挂载点：tool.call.toolview 是一个"按工具名 keyed"的 slot，
// 注册 { name: 'tool.call.toolview', key: 'read_aloud' } 就能接管该工具的
// 整张卡片渲染（不注册则走通用卡片）。
//
// 数据来源：工具结果的 content 文本块里带着音频 URL，这里解析出来播放。

window.__ModuleLoader__.load({
  id: '@local/dsh-tts-reader',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useRef, useCallback, useEffect, useMemo } = React;

    // 从结果文本里找出所有音频 URL。Host 的 render 里带了 "· 音频地址 <url>"，
    // 这里对任意文本做宽松匹配，避免依赖固定措辞。
    const AUDIO_RE = /\/tts-reader\/audio\/[A-Za-z0-9-]+/g;

    function extractUrls(text) {
      if (typeof text !== 'string' || !text) return [];
      const m = text.match(AUDIO_RE);
      return m ? Array.from(new Set(m)) : [];
    }

    // 模块级单播放器协调：同一时间只允许一张卡片出声，后点的会停掉先前的。
    let activeStop = null;

    function styles() {
      return h('style', null, `
        .ttsr-box {
          display: flex; align-items: center; gap: 10px;
          margin-top: 8px; padding: 8px 10px;
          border-radius: 8px;
          background: var(--dsw-alias-card-fill, rgba(127,127,127,.08));
          font-size: var(--dsh-content-font-size-secondary, 13px);
          color: var(--dsw-alias-label-secondary, #6b7280);
        }
        .ttsr-play {
          display: inline-flex; align-items: center; justify-content: center;
          width: 28px; height: 28px; flex: none;
          border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.28));
          border-radius: 50%; background: transparent; cursor: pointer;
          color: inherit; font-size: 13px; line-height: 1;
        }
        .ttsr-play:hover:not(:disabled) { background: var(--dsw-alias-card-fill-hover, rgba(127,127,127,.14)); }
        .ttsr-play:disabled { opacity: .4; cursor: default; }
        .ttsr-info { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ttsr-count { flex: none; font-variant-numeric: tabular-nums; }
      `);
    }

    /**
     * read_aloud 的工具卡片：一个播放/停止按钮 + 状态文字。
     * 只在 result 阶段渲染内容；准备/执行中不显示按钮。
     */
    function ReadAloudRow(props) {
      const { phase, block } = props;
      const audioRef = useRef(null);
      const [playing, setPlaying] = useState(false);
      const [idx, setIdx] = useState(0);
      const [stale, setStale] = useState(false); // 音频过期/加载失败

      // 结果就绪后才有 URL
      const urls = useMemo(() => {
        if (phase !== 'result' || !block || !Array.isArray(block.content)) return [];
        const texts = block.content
          .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text);
        return texts.flatMap(extractUrls);
      }, [phase, block]);

      // 失败原因：识别「朗读失败：…」和执行器异常「Error: …」两种落进文本的形态。
      // 部分失败时文本同时含 URL 和失败行，这里只摘失败行。
      const failReason = useMemo(() => {
        if (phase !== 'result' || !block || !Array.isArray(block.content)) return '';
        const text = block.content
          .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text)
          .join('\n');
        if (!text || !/朗读失败|Error:/.test(text)) return '';
        const m = text.match(/朗读失败：([^\n]*)/) || text.match(/Error: (.+)/);
        return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 90) : '';
      }, [phase, block]);

      const failed = phase === 'result' && urls.length === 0;
      const partial = phase === 'result' && urls.length > 0 && !!failReason;

      // 本卡片的停止器；activeStop 用于跨卡片互斥
      const stopRef = useRef(() => {});
      stopRef.current = () => {
        const el = audioRef.current;
        if (el) { el.pause(); el.currentTime = 0; }
        setPlaying(false);
        if (activeStop === stopRef) activeStop = null;
      };

      // 卸载时若自己是活动播放器，清掉互斥引用
      useEffect(() => () => {
        if (activeStop === stopRef) activeStop = null;
      }, []);

      const onEnded = useCallback(() => {
        // 顺序播放下一段；播完回到第 1 段，便于整篇重听
        setIdx((cur) => {
          const next = cur + 1;
          if (next >= urls.length) { setPlaying(false); return 0; }
          return next;
        });
      }, [urls.length]);

      // 切段时换源并继续播
      useEffect(() => {
        const el = audioRef.current;
        if (!el || !playing || !urls[idx]) return;
        if (el.src && el.src.endsWith(urls[idx])) return;
        el.src = urls[idx];
        el.play().catch(() => setPlaying(false));
      }, [idx, playing, urls]);

      const toggle = () => {
        const el = audioRef.current;
        if (!el) return;
        if (playing) { stopRef.current(); return; }
        if (!urls.length) return;
        // 跨卡片互斥：先停掉别的卡片正在播的
        if (activeStop && activeStop !== stopRef) {
          try { activeStop.current(); } catch { /* ignore */ }
        }
        activeStop = stopRef;
        const start = idx >= urls.length ? 0 : idx;
        setStale(false);
        setIdx(start);
        el.src = urls[start];
        setPlaying(true);
        el.play().catch(() => setPlaying(false));
      };

      if (phase !== 'result') {
        return h(React.Fragment, null, styles(),
          h('div', { className: 'ttsr-box' }, '正在合成语音…（长文约需十几秒，请稍候）'));
      }

      const info = stale
        ? '音频已过期或加载失败，请重新朗读'
        : failed
          ? (failReason || '没有产出音频')
          : partial
            ? ('部分段完成，点击播放已完成部分：' + failReason)
            : playing ? '朗读中' : '点击播放朗读';

      return h(React.Fragment, null,
        styles(),
        h('div', { className: 'ttsr-box' },
          h('button', {
            type: 'button',
            className: 'ttsr-play',
            disabled: !urls.length,
            'aria-label': playing ? '停止朗读' : '播放朗读',
            title: stale
              ? '音频缓存已过期（保留 30 分钟），请让 agent 重新朗读'
              : (failReason || (playing ? '停止朗读' : '播放朗读')),
            onClick: toggle,
          }, playing ? '■' : '▶'),
          h('span', { className: 'ttsr-info', title: failReason || stale ? info : undefined },
            info
          ),
          urls.length > 1
            ? h('span', { className: 'ttsr-count' }, `${Math.min(idx + 1, urls.length)}/${urls.length} 段`)
            : null,
        ),
        h('audio', {
          ref: audioRef,
          onEnded,
          onError: () => { setPlaying(false); setStale(true); },
          style: { display: 'none' },
        }),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        // key 必须与工具 wire name 完全一致，拼错就永远不会渲染。
        ctx.slots.inject('tool.call.toolview', function* () {
          yield ctx.slots.register({
            name: 'tool.call.toolview',
            key: 'read_aloud',
          }, ReadAloudRow);
        });
      },
    };
  },
});
