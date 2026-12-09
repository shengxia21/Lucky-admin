<template>
  <div class="markdown-body" v-html="html"></div>
</template>

<script setup name="MarkdownView" lang="ts">
import { marked } from 'marked';
import { sanitizeHtml } from '@/utils/sanitize';

/**
 * Markdown 正文渲染
 * <p>
 * 用于对话流式输出：内容按帧增量更新，这里只做「解析 + 白名单过滤」两件事。
 * 模型输出属于不可信内容，必须先经 sanitizeHtml 去掉脚本、内联事件与危险链接，
 * 再交给 v-html，否则等于把模型回复当代码执行。
 */
interface Props {
  /** Markdown 原文；流式场景传入累积到当前帧的文本 */
  content?: string;
  /** 生成中：末尾补一个闪烁光标，表达「还在输出」 */
  streaming?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  content: '',
  streaming: false
});

const html = computed(() => {
  const source = props.content || '';
  if (!source) {
    return '';
  }
  // breaks 让单个换行也成段，符合对话与模型输出的书写习惯；gfm 打开表格、删除线与自动链接
  const rendered = marked.parse(source, { async: false, gfm: true, breaks: true });
  const safe = sanitizeHtml(rendered);
  if (!props.streaming) {
    return safe;
  }
  // 光标插到最后一个段落末尾才能紧跟正文；直接拼在末尾会另起一行
  const lastParagraph = safe.lastIndexOf('</p>');
  return lastParagraph === -1
    ? `${safe}<span class="md-cursor"></span>`
    : `${safe.slice(0, lastParagraph)}<span class="md-cursor"></span>${safe.slice(lastParagraph)}`;
});
</script>

<style lang="scss" scoped>
.markdown-body {
  font-size: 14px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
  word-break: break-word;

  :deep(> *:first-child) {
    margin-top: 0;
  }

  :deep(> *:last-child) {
    margin-bottom: 0;
  }

  :deep(p) {
    margin: 0 0 8px;
  }

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: 14px 0 8px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--el-text-color-primary);
  }

  :deep(h1) {
    font-size: 20px;
  }

  :deep(h2) {
    font-size: 18px;
  }

  :deep(h3) {
    font-size: 16px;
  }

  :deep(h4),
  :deep(h5),
  :deep(h6) {
    font-size: 14px;
  }

  :deep(ul),
  :deep(ol) {
    margin: 0 0 8px;
    padding-left: 22px;
  }

  :deep(li) {
    margin: 2px 0;
  }

  :deep(li > p) {
    margin: 0;
  }

  :deep(code) {
    padding: 2px 5px;
    border-radius: 4px;
    background: var(--el-fill-color);
    font-family: var(--font-mono, monospace);
    font-size: 13px;
  }

  :deep(pre) {
    margin: 0 0 10px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--el-fill-color-light);
    overflow-x: auto;
  }

  :deep(pre code) {
    padding: 0;
    background: transparent;
    font-size: 12.5px;
    line-height: 1.6;
    white-space: pre;
  }

  :deep(blockquote) {
    margin: 0 0 10px;
    padding: 2px 0 2px 12px;
    border-left: 3px solid var(--el-color-primary-light-5);
    color: var(--el-text-color-secondary);
  }

  :deep(table) {
    display: block;
    width: 100%;
    margin: 0 0 10px;
    border-collapse: collapse;
    overflow-x: auto;
    font-size: 13px;
  }

  :deep(th),
  :deep(td) {
    padding: 6px 10px;
    border: 1px solid var(--el-border-color-lighter);
    text-align: left;
    white-space: nowrap;
  }

  :deep(th) {
    background: var(--el-fill-color-light);
    font-weight: 600;
  }

  :deep(a) {
    color: var(--el-color-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(hr) {
    margin: 12px 0;
    border: none;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  :deep(img) {
    max-width: 100%;
    border-radius: 6px;
  }

  :deep(.md-cursor) {
    display: inline-block;
    width: 2px;
    height: 1em;
    margin-left: 2px;
    vertical-align: text-bottom;
    background: var(--el-color-primary);
    animation: md-cursor-blink 1s steps(1) infinite;
  }
}

@keyframes md-cursor-blink {
  50% {
    opacity: 0;
  }
}
</style>
