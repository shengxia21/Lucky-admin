<template>
  <!--
    MarkdownRender 组件配置说明：
    - mode="chat": 渲染模式，chat 模式适用于聊天场景，优化流式内容展示
    - :content: Markdown 源文本内容，绑定父组件传入的 content 属性
    - :final: 是否为最终内容，流式传输结束时置为 true，渲染器据此结束增量解析与动画
    - :is-dark: 是否暗黑模式，自动跟随 html 上的 .dark 类，控制代码块等组件的主题样式
    - html-policy="escape": HTML 安全策略，escape 表示转义 HTML 标签，防止 XSS 攻击
    - smooth-streaming="auto": 平滑流式渲染效果，auto 表示自动启用平滑的字符级动画过渡
    - :fade: 是否启用淡入效果，流式期间启用新节点淡入动画，final 后关闭避免重挂载时整段内容重播淡入动画
    - code-renderer="shiki": 代码高亮渲染器，经由 stream-diffs 运行时使用 shiki 提供语法高亮
    - code-block-light-theme / code-block-dark-theme: 亮/暗模式各自使用的 shiki 主题，is-dark 切换时自动重渲染
  -->
  <MarkdownRender
    mode="chat"
    :content="content"
    :final="final"
    :is-dark="isDark"
    html-policy="escape"
    smooth-streaming="auto"
    :fade="!final"
    code-renderer="shiki"
    code-block-light-theme="github-light"
    code-block-dark-theme="github-dark"
  />
</template>

<script>
// 普通 script 块：仅在组件模块首次加载时执行一次
// 在此启用 markstream-vue 的 KaTeX 公式与 Mermaid 图表能力
import { enableKatex, enableMermaid } from 'markstream-vue'
enableKatex()
enableMermaid()
</script>

<script setup>
import MarkdownRender from 'markstream-vue'
import { useDark } from '@vueuse/core'
// 引入 markstream-vue 渲染器样式
import 'markstream-vue/index.css'
// 引入 KaTeX 官方样式（公式渲染必需，缺少会导致公式无排版效果）
import 'katex/dist/katex.min.css'

// 是否暗黑模式（自动跟随 html 上的 .dark 类）
const isDark = useDark()

defineProps({
  /** Markdown 源文本 */
  content: {
    type: String,
    default: ''
  },
  /** 是否为最终内容：流式传输结束时置为 true，渲染器据此结束增量解析与动画 */
  final: {
    type: Boolean,
    default: false
  }
})
</script>
