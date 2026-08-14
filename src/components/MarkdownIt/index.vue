<template>
  <div ref="rootRef" class="markdown-it" v-html="renderedMarkdown" @click="handleClick"></div>
</template>

<!-- 普通 script：模块级代码，仅首次加载时执行一次，用于存放共享单例（md 实例等） -->
<script>
import MarkdownIt from 'markdown-it'
// 按需引入 highlight.js 核心，避免全量引入导致打包体积过大
import hljs from 'highlight.js/lib/core'
import "highlight.js/styles/github.css"
// 按需注册高频语言（vue/html 共享 xml 高亮规则）
import xml from 'highlight.js/lib/languages/xml'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import java from 'highlight.js/lib/languages/java'
import json from 'highlight.js/lib/languages/json'
import bash from 'highlight.js/lib/languages/bash'
import sql from 'highlight.js/lib/languages/sql'
import css from 'highlight.js/lib/languages/css'
import yaml from 'highlight.js/lib/languages/yaml'
import markdown from 'highlight.js/lib/languages/markdown'

// 数学公式渲染：引入 KaTeX 引擎及样式，配合 markdown-it-texmath 实现行内 $...$ 与块级 $$...$$ 渲染
import katex from 'katex'
import 'katex/dist/katex.min.css'
import texmath from 'markdown-it-texmath'

hljs.registerLanguage("vue", xml)
hljs.registerLanguage("html", xml)
hljs.registerLanguage("xml", xml)
hljs.registerLanguage("javascript", javascript)
hljs.registerLanguage("js", javascript)
hljs.registerLanguage("typescript", typescript)
hljs.registerLanguage("ts", typescript)
hljs.registerLanguage("python", python)
hljs.registerLanguage("py", python)
hljs.registerLanguage("java", java)
hljs.registerLanguage("json", json)
hljs.registerLanguage("bash", bash)
hljs.registerLanguage("shell", bash)
hljs.registerLanguage("sh", bash)
hljs.registerLanguage("sql", sql)
hljs.registerLanguage("css", css)
hljs.registerLanguage("yaml", yaml)
hljs.registerLanguage("yml", yaml)
hljs.registerLanguage("markdown", markdown)
hljs.registerLanguage("md", markdown)

// 以 raw 形式引入 SVG 图标（保留 currentColor 与内联样式，由 CSS 控制尺寸与颜色）
import copySvgIcon from '@/assets/images/chat/copy.svg?raw'
import downloadSvgIcon from '@/assets/images/chat/download.svg?raw'

// 创建 markdown-it 实例（单例，避免每个组件实例重复创建）
// html:false 显式禁止原始 HTML 标签，作为 XSS 第一道防线
// linkify:true 自动识别裸 URL 转为链接
// breaks:true 换行符转为 <br>
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true
})

// 注册 texmath 插件：使用 $...$ 与 $$...$$ 作为公式定界符
// throwOnError:false 避免语法错误时抛异常导致整段渲染崩溃，错误以红色文本提示
md.use(texmath, {
  engine: katex,
  delimiters: 'dollars',
  katexOptions: { throwOnError: false, errorColor: '#f56c6c' }
})

/** 代码块（fence）渲染规则：mermaid 走占位符由异步逻辑接管，其余走顶部 banner + 代码区结构 */
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx]
  // 解析代码块语言（fence 首行的语言标识）
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : ''
  const lang = (info.split(/\s+/g)[0] || 'text').toLowerCase()
  const code = token.content

  // mermaid 图表：输出占位结构，由 setup 中的动态加载逻辑渲染（避免在同步渲染中阻塞）
  // 同时把源码存入 data-source 属性，便于暗黑模式切换时重建占位符触发重新渲染
  if (lang === 'mermaid') {
    const safeSource = md.utils.escapeHtml(code)
    return `<div class="md-mermaid" data-source="${safeSource}">` +
      `<pre class="mermaid">${safeSource}</pre>` +
      `<div class="md-mermaid-loading">图表渲染中…</div>` +
      `<div class="md-mermaid-error" hidden></div>` +
    `</div>`
  }

  // 语言合法则做语法高亮，否则转义原文
  const highlighted = (lang && hljs.getLanguage(lang))
    ? hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
    : md.utils.escapeHtml(code)

  // 转义 lang 防止 XSS（AI 可能返回恶意语言标识构造注入）
  const safeLang = md.utils.escapeHtml(lang)

  // 代码块结构
  return `<div class="md-code-block">` +
    `<div class="md-code-block-banner">` +
      `<span class="md-code-block-lang">${safeLang}</span>` +
      `<div class="md-code-block-actions">` +
        `<span class="md-code-block-action md-code-copy" role="button">${copySvgIcon}<span>复制</span></span>` +
        `<span class="md-code-block-action md-code-download" role="button">${downloadSvgIcon}<span>下载</span></span>` +
      `</div>` +
    `</div>` +
    `<pre><code class="hljs">${highlighted}</code></pre>` +
  `</div>`
}
</script>

<!-- script setup：每个组件实例创建时执行，存放实例级响应式逻辑（props、computed、事件处理等） -->
<script setup>
import { useClipboard, useDark } from '@vueuse/core'

const { proxy } = getCurrentInstance()
// useClipboard 为组合式函数，须在 setup 内调用，返回复制方法与浏览器支持状态
const { copy, isSupported } = useClipboard()
// 响应式暗黑模式状态：用于切换 mermaid 主题（dark/default）
const isDark = useDark()

// 定义组件属性
const props = defineProps({
  content: {
    type: String,
    required: true
  }
})

// 根节点引用，用于查询 mermaid 占位符进行异步渲染
const rootRef = ref(null)

// 语言 -> 文件扩展名映射（用于下载时生成文件名）
const langExtMap = {
  javascript: 'js',
  typescript: 'ts',
  python: 'py',
  java: 'java',
  csharp: 'cs',
  cpp: 'cpp',
  c: 'c',
  go: 'go',
  rust: 'rs',
  php: 'php',
  ruby: 'rb',
  swift: 'swift',
  kotlin: 'kt',
  shell: 'sh',
  bash: 'sh',
  sql: 'sql',
  json: 'json',
  yaml: 'yml',
  xml: 'xml',
  html: 'html',
  vue: 'vue',
  css: 'css',
  scss: 'scss',
  markdown: 'md',
  text: 'txt'
}

/** 渲染 markdown */
const renderedMarkdown = computed(() => {
  return md.render(props.content)
})

// ===== Mermaid 图表异步渲染 =====
// 内容中是否包含 mermaid 代码块，决定是否触发 mermaid 库的动态加载与渲染
const hasMermaid = computed(() => /```mermaid\b/i.test(props.content))

// mermaid 库实例缓存：首次使用后复用，避免重复加载（约 1MB+ 体积）
let mermaidInstance = null

/** 懒加载 mermaid 库：仅在内容含 mermaid 代码块时加载，避免无图场景的体积浪费 */
async function ensureMermaid() {
  if (mermaidInstance) return mermaidInstance
  const mod = await import('mermaid')
  mermaidInstance = mod.default
  // 首次初始化时按当前暗黑模式选择主题
  initializeMermaidTheme()
  return mermaidInstance
}

/** 根据 isDark 配置 mermaid 主题与安全级别（暗黑用 dark 主题，浅色用 default） */
function initializeMermaidTheme() {
  if (!mermaidInstance) return
  // startOnLoad:false 关闭自动渲染，统一由 run() 控制
  // securityLevel:'strict' 禁止 mermaid 文本中执行任意 HTML/JS（XSS 防护）
  mermaidInstance.initialize({
    startOnLoad: false,
    theme: isDark.value ? 'dark' : 'default',
    securityLevel: 'strict',
    fontFamily: 'Menlo, Monaco, Consolas, system-ui, sans-serif'
  })
}

/** 渲染当前 DOM 中所有未处理的 mermaid 占位符 */
async function renderMermaid() {
  const nodes = rootRef.value?.querySelectorAll('pre.mermaid:not([data-processed])')
  if (!nodes || nodes.length === 0) return
  try {
    const mermaid = await ensureMermaid()
    await mermaid.run({ nodes: Array.from(nodes) })
    // 渲染成功后隐藏 loading 提示
    nodes.forEach(node => {
      node.closest('.md-mermaid')?.querySelector('.md-mermaid-loading')?.setAttribute('hidden', '')
    })
  } catch (err) {
    // 渲染失败：显示错误信息，隐藏源码与 loading
    nodes.forEach(node => {
      if (node.getAttribute('data-processed')) return
      const block = node.closest('.md-mermaid')
      if (!block) return
      const errEl = block.querySelector('.md-mermaid-error')
      if (errEl) {
        errEl.textContent = '图表渲染失败：' + (err?.message || String(err))
        errEl.removeAttribute('hidden')
      }
      block.querySelector('.md-mermaid-loading')?.setAttribute('hidden', '')
      node.style.display = 'none'
    })
  }
}

// 内容变化或组件挂载后，若含 mermaid 代码块则触发异步渲染
watch([renderedMarkdown, hasMermaid], () => {
  if (!hasMermaid.value) return
  nextTick(renderMermaid)
}, { immediate: true })

// 暗黑模式切换：重新初始化 mermaid 主题，并用原始源码重建所有占位符以触发重新渲染
watch(isDark, async (dark) => {
  if (!hasMermaid.value) return
  // 若 mermaid 尚未加载，则在内容变化时 ensureMermaid 会按当前 isDark 选择主题，此处无需处理
  if (!mermaidInstance) return
  // 重新初始化以应用新主题（dark ↔ default）
  initializeMermaidTheme()
  // 用 data-source 中的原始源码重建占位结构，使 mermaid 重新渲染 SVG
  const blocks = rootRef.value?.querySelectorAll('.md-mermaid')
  blocks?.forEach(block => {
    const source = block.getAttribute('data-source') || ''
    block.innerHTML = `<pre class="mermaid">${source}</pre>` +
      `<div class="md-mermaid-loading">图表渲染中…</div>` +
      `<div class="md-mermaid-error" hidden></div>`
  })
  await nextTick()
  renderMermaid()
})

/** 代码块操作：通过事件委托统一处理复制与下载按钮点击 */
function handleClick(e) {
  // 命中复制按钮
  const copyBtn = e.target.closest('.md-code-copy')
  if (copyBtn) {
    handleCopy(copyBtn)
    return
  }
  // 命中下载按钮
  const downloadBtn = e.target.closest('.md-code-download')
  if (downloadBtn) {
    handleDownload(downloadBtn)
  }
}

/** 复制代码：从所属代码块内的 code 元素取文本写入剪贴板 */
function handleCopy(btn) {
  const code = btn.closest('.md-code-block')?.querySelector('code')
  if (!code) return
  if (isSupported) {
    copy(code.innerText)
    proxy.$modal.msgSuccess("复制成功")
  } else {
    proxy.$modal.msgError("您的浏览器不支持剪贴板API")
  }
}

/** 下载代码：将代码内容生成 Blob 并触发浏览器下载 */
function handleDownload(btn) {
  const block = btn.closest('.md-code-block')
  const code = block?.querySelector('code')
  if (!code) return
  // 依据语言推断文件扩展名
  const lang = block.querySelector('.md-code-block-lang')?.textContent?.trim() || 'text'
  const ext = langExtMap[lang] || 'txt'
  // 生成日期戳（YYYYMMDD 格式）
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  // 生成 6 位十六进制随机字符，作为文件名后缀以避免重复
  const random = Array.from({ length: 6 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  // 按 lucky_ai_扩展名_日期_随机6位.扩展名 规则生成文件名
  const fileName = `lucky_ai_${ext}_${date}_${random}.${ext}`
  // 构建 Blob 并通过临时 a 标签触发下载
  const blob = new Blob([code.innerText], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/mixin.scss' as *;

.markdown-it {
  font-size: 0.95rem;
  line-height: 1.4rem;
  color: var(--el-text-color-primary);
  padding: 12px 12px 0 12px;

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin-top: 24px;
    margin-bottom: 16px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--el-text-color-primary);
  }

  :deep(h1) {
    font-size: 2em;
    padding-bottom: 0.3em;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  :deep(h2) {
    font-size: 1.5em;
    padding-bottom: 0.3em;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  :deep(h3) {
    font-size: 1.25em;
  }

  :deep(h4) {
    font-size: 1em;
  }

  :deep(h5) {
    font-size: 0.875em;
  }

  :deep(h6) {
    font-size: 0.85em;
    color: var(--el-text-color-secondary);
  }

  :deep(p) {
    margin-top: 0;
    margin-bottom: 12px;
  }

  :deep(ul),
  :deep(ol) {
    margin-top: 0;
    margin-bottom: 12px;
    padding-left: 2em;
  }

  :deep(ul) {
    list-style-type: disc;
  }

  :deep(ol) {
    list-style-type: decimal;
  }

  :deep(li) {
    margin-bottom: 4px;
    line-height: 1.6;

    > ul,
    > ol {
      margin-top: 4px;
      margin-bottom: 4px;
    }
  }

  // 代码块容器
  :deep(.md-code-block) {
    margin: 0 0 12px 0;
    border-radius: 12px;
    overflow: hidden;
    background-color: #f9fafb;
    border: 1px solid var(--el-border-color-lighter);

    // 顶部 banner：左侧语言名 + 右侧操作按钮
    .md-code-block-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 12px;
      background-color: var(--el-fill-color-light);
      border-bottom: 1px solid var(--el-border-color-lighter);
    }

    // 语言名称
    .md-code-block-lang {
      font-size: 0.8rem;
      color: var(--el-text-color-secondary);
      text-transform: lowercase;
    }

    // 操作按钮容器
    .md-code-block-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    // 单个操作按钮（复制/下载）
    .md-code-block-action {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      font-size: 0.8rem;
      color: var(--el-text-color-secondary);
      cursor: pointer;
      border-radius: 6px;
      user-select: none;
      transition: background-color 0.2s ease, color 0.2s ease;

      svg {
        flex-shrink: 0;
        width: 14px;
        height: 14px;
      }

      &:hover {
        color: var(--el-color-primary);
        background-color: var(--el-fill-color);
      }
    }

    // 代码区
    pre {
      margin: 0;
      padding: 0;
      overflow-x: auto;

      code {
        display: block;
        padding: 14px 16px;
        @include code-font;
        line-height: 1.6;
        color: var(--el-text-color-primary);
        background-color: transparent;
      }
    }
  }

  // mermaid 图表容器：占位符由 setup 中异步加载的 mermaid.run() 渲染为 SVG
  :deep(.md-mermaid) {
    margin: 0 0 12px 0;
    text-align: center;
    // 使用 overlay 背景：浅色模式为白色，暗黑模式为深色，保证 mermaid 主题文字清晰可读
    background-color: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    padding: 16px;
    overflow-x: auto;

    // mermaid 渲染前后的源码占位元素（不显示为代码块）
    pre.mermaid {
      margin: 0;
      padding: 0;
      font-family: inherit;
      background-color: transparent;
      display: flex;
      justify-content: center;
    }

    .md-mermaid-loading {
      font-size: 0.85rem;
      color: var(--el-text-color-secondary);
      padding: 4px 0;
    }

    .md-mermaid-error {
      color: var(--el-color-danger);
      font-size: 0.85rem;
      padding: 8px;
      text-align: left;
      white-space: pre-wrap;
    }

    // mermaid 渲染后的 SVG 居中显示且响应式
    svg {
      max-width: 100%;
      height: auto;
    }
  }

  // KaTeX 块级公式容器：横向可滚动避免溢出
  :deep(.katex-display) {
    margin: 12px 0;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 4px 0;
  }

  // 行内公式与块级公式统一字号
  :deep(.katex) {
    font-size: 1.05em;
  }

  :deep(table) {
    border-spacing: 0;
    border-collapse: collapse;
    margin-bottom: 12px;
    width: 100%;
    overflow: auto;
    display: block;

    th,
    td {
      padding: 6px 13px;
      border: 1px solid var(--el-border-color-lighter);
    }

    th {
      font-weight: 600;
      background-color: var(--el-fill-color-light);
    }

    tr {
      background-color: var(--el-bg-color);
      border-top: 1px solid var(--el-border-color-lighter);

      &:nth-child(2n) {
        background-color: var(--el-fill-color-lighter);
      }
    }
  }

  :deep(a) {
    color: var(--el-color-primary);
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover {
      color: var(--el-color-primary-light-3);
      text-decoration: underline;
    }
  }

  :deep(img) {
    max-width: 100%;
    height: auto;
    box-sizing: content-box;
    background-color: var(--el-bg-color);
    border-radius: 8px;
    margin: 8px 0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  :deep(hr) {
    height: 0.25em;
    padding: 0;
    margin: 24px 0;
    background-color: var(--el-border-color-lighter);
    border: 0;
    border-radius: 2px;
  }

  :deep(strong) {
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  // 行内代码（非代码块）
  :deep(code:not(.hljs)) {
    padding: 2px 6px;
    margin: 0 2px;
    @include code-font;
    border-radius: 4px;
    background-color: var(--el-fill-color-light);
    color: var(--el-color-danger);
  }
}
</style>
