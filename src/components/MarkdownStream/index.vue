<template>
  <!--
    MarkdownRender 组件配置说明：
    - mode="chat": 渲染模式，chat 模式适用于聊天场景，优化流式内容展示
    - :content: Markdown 源文本内容，绑定父组件传入的 content 属性
    - :final: 是否为最终内容，流式传输结束时置为 true，渲染器据此结束增量解析与动画
    - :is-dark: 是否暗黑模式，自动跟随 html 上的 .dark 类，控制代码块等组件的主题样式
    - html-policy="escape": HTML 安全策略，escape 表示转义 HTML 标签，防止 XSS 攻击
    - :smooth-streaming="'auto'": 平滑流式渲染效果，auto 表示自动启用平滑的字符级动画过渡
    - :fade="false": 是否启用淡入效果，false 表示禁用内容淡入动画
    - code-renderer="shiki": 代码高亮渲染器，使用 shiki 提供语法高亮，支持更多语言和主题
  -->
  <MarkdownRender
    mode="chat"
    :content="content"
    :final="final"
    :is-dark="isDark"
    html-policy="escape"
    :smooth-streaming="'auto'"
    :fade="false"
    code-renderer="shiki"
  />
</template>

<script>
// 普通 script 块：仅在组件模块首次加载时执行一次（等价于模块顶层副作用）
// 在此启用 markstream-vue 的 KaTeX 公式与 Mermaid 图表能力，
// 使其全局配置随组件一起被引入，无需在 main.js 中额外配置
import { enableKatex, enableMermaid } from 'markstream-vue'
enableKatex()
enableMermaid()
</script>

<script setup>
import MarkdownRender from 'markstream-vue'
import { useDark } from '@vueuse/core'
// 引入 markstream-vue 渲染器样式（迁移自 main.js，随组件一起加载）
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
