<template>
  <div class="markdown-it" v-html="renderedMarkdown" @click="handleClick"></div>
</template>

<!-- 普通 script：模块级代码，仅首次加载时执行一次，用于存放共享单例（md 实例等） -->
<script>
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import "highlight.js/styles/github.css"
import xml from 'highlight.js/lib/languages/xml'

// 注册 hljs 语言（vue/html 共享 xml 高亮规则）
hljs.registerLanguage("vue", xml)
hljs.registerLanguage("html", xml)

// SVG 复制图标
const copySvgIcon = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6.14929 4.02032C7.11197 4.02032 7.87983 4.02016 8.49597 4.07598C9.12128 4.13269 9.65792 4.25188 10.1415 4.53106C10.7202 4.8653 11.2008 5.3459 11.535 5.92462C11.8142 6.40818 11.9334 6.94481 11.9901 7.57012C12.0459 8.18625 12.0458 8.95419 12.0458 9.9168C12.0458 10.8795 12.0459 11.6473 11.9901 12.2635C11.9334 12.8888 11.8142 13.4254 11.535 13.909C11.2008 14.4877 10.7202 14.9683 10.1415 15.3025C9.65792 15.5817 9.12128 15.7009 8.49597 15.7576C7.87984 15.8134 7.11196 15.8133 6.14929 15.8133C5.18667 15.8133 4.41874 15.8134 3.80261 15.7576C3.1773 15.7009 2.64067 15.5817 2.1571 15.3025C1.5784 14.9683 1.09778 14.4877 0.76355 13.909C0.484366 13.4254 0.365184 12.8888 0.308472 12.2635C0.252649 11.6473 0.252808 10.8795 0.252808 9.9168C0.252808 8.95418 0.252664 8.18625 0.308472 7.57012C0.365184 6.94481 0.484366 6.40818 0.76355 5.92462C1.09777 5.34589 1.57839 4.86529 2.1571 4.53106C2.64067 4.25188 3.1773 4.13269 3.80261 4.07598C4.41874 4.02017 5.18666 4.02032 6.14929 4.02032ZM6.14929 5.37774C5.16181 5.37774 4.46634 5.37761 3.92566 5.42657C3.39434 5.47472 3.07859 5.56574 2.83582 5.70587C2.4632 5.92106 2.15354 6.2307 1.93835 6.60333C1.79823 6.8461 1.70721 7.16185 1.65906 7.69317C1.6101 8.23385 1.61023 8.92933 1.61023 9.9168C1.61023 10.9043 1.61009 11.5998 1.65906 12.1404C1.70721 12.6717 1.79823 12.9875 1.93835 13.2303C2.15356 13.6029 2.46321 13.9126 2.83582 14.1277C3.07859 14.2679 3.39434 14.3589 3.92566 14.407C4.46634 14.456 5.16182 14.4559 6.14929 14.4559C7.13682 14.4559 7.83224 14.456 8.37292 14.407C8.90425 14.3589 9.21999 14.2679 9.46277 14.1277C9.83535 13.9126 10.145 13.6029 10.3602 13.2303C10.5004 12.9875 10.5914 12.6717 10.6395 12.1404C10.6885 11.5998 10.6884 10.9043 10.6884 9.9168C10.6884 8.92934 10.6885 8.23384 10.6395 7.69317C10.5914 7.16185 10.5004 6.8461 10.3602 6.60333C10.1451 6.23071 9.83536 5.92107 9.46277 5.70587C9.21999 5.56574 8.90424 5.47472 8.37292 5.42657C7.83224 5.3776 7.13682 5.37774 6.14929 5.37774ZM9.80164 0.367975C10.7638 0.367975 11.5314 0.36788 12.1473 0.423639C12.7726 0.480307 13.3093 0.598759 13.7928 0.877741C14.3717 1.21192 14.8521 1.69355 15.1864 2.27227C15.4655 2.75574 15.5857 3.29164 15.6425 3.9168C15.6983 4.53301 15.6971 5.3016 15.6971 6.26446V7.82989C15.6971 8.29264 15.6989 8.58993 15.6649 8.84844C15.4668 10.3525 14.401 11.5738 12.9833 11.9988V10.5467C13.6973 10.1903 14.2105 9.49662 14.3192 8.67169C14.3387 8.52347 14.3407 8.3358 14.3407 7.82989V6.26446C14.3407 5.27706 14.3398 4.58149 14.2909 4.04083C14.2428 3.50968 14.1526 3.19372 14.0126 2.95098C13.7974 2.57849 13.4876 2.26869 13.1151 2.05352C12.8724 1.91347 12.5564 1.82237 12.0253 1.77423C11.4847 1.72528 10.7888 1.7254 9.80164 1.7254H7.71472C6.7562 1.72558 5.92665 2.27697 5.52332 3.07891H4.07019C4.54221 1.51132 5.9932 0.368186 7.71472 0.367975H9.80164Z" fill="currentColor"></path></svg>`

// SVG 下载图标
const downloadSvgIcon = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15.3695 11.411L15.1234 12.8866C14.8869 14.3042 13.6603 15.3436 12.223 15.3436H3.77673C2.33958 15.3434 1.1128 14.3042 0.876343 12.8866L0.630249 11.411L2.05408 11.1747L2.29919 12.6493C2.41973 13.3713 3.04475 13.9001 3.77673 13.9003H12.223C12.9551 13.9002 13.58 13.3713 13.7006 12.6493L13.9457 11.1747L15.3695 11.411ZM8.72205 8.994C8.77717 8.93934 8.83792 8.88106 8.90271 8.81627L12.4828 5.23424L13.5043 6.25572L9.92224 9.8358C9.6395 10.1185 9.38763 10.3732 9.15857 10.5575C8.91892 10.7503 8.63953 10.9224 8.2865 10.9784C8.09711 11.0083 7.90363 11.0083 7.71423 10.9784C7.36106 10.9224 7.0809 10.7503 6.84119 10.5575C6.61215 10.3732 6.36022 10.1185 6.07751 9.8358L2.49646 6.25572L3.51697 5.23424L7.09705 8.81627C7.16219 8.88142 7.22331 8.94006 7.27869 8.99498V1.3065H8.72205V8.994Z" fill="currentColor"></path></svg>`

// 创建 markdown-it 实例（单例，避免每个组件实例重复创建）
const md = new MarkdownIt()

/** 代码块（fence）渲染规则，风格结构：顶部 banner + 代码区 */
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx]
  // 解析代码块语言（fence 首行的语言标识）
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : ''
  const lang = (info.split(/\s+/g)[0] || 'text').toLowerCase()
  const code = token.content

  // 语言合法则做语法高亮，否则转义原文
  const highlighted = (lang && hljs.getLanguage(lang))
    ? hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
    : md.utils.escapeHtml(code)

  // 代码块结构
  return `<div class="md-code-block">` +
    `<div class="md-code-block-banner">` +
      `<span class="md-code-block-lang">${lang}</span>` +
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
import { useClipboard } from '@vueuse/core'

const { proxy } = getCurrentInstance()
// useClipboard 为组合式函数，须在 setup 内调用，返回复制方法与浏览器支持状态
const { copy, isSupported } = useClipboard()

// 定义组件属性
const props = defineProps({
  content: {
    type: String,
    required: true
  }
})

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
        font: 14px/22px Menlo, Monaco, Consolas, "Cascadia Mono", "Ubuntu Mono", "DejaVu Sans Mono", "Liberation Mono", "JetBrains Mono", "Fira Code", Cousine, "Roboto Mono", "Courier New", Courier, sans-serif, system-ui;
        line-height: 1.6;
        color: var(--el-text-color-primary);
        background-color: transparent;
      }
    }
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
    font-size: 0.85em;
    border-radius: 4px;
    background-color: var(--el-fill-color-light);
    color: var(--el-color-danger);
  }
}
</style>
