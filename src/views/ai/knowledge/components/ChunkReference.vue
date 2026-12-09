<template>
  <div class="chunk-card" :class="{ 'is-clamped': clamp }">
    <div class="chunk-head">
      <span class="chunk-index">#{{ index + 1 }}</span>
      <span class="chunk-doc">{{ chunk.docName }}</span>
      <span class="chunk-meta">第 {{ chunk.chunkIndex + 1 }} 段</span>
      <span class="chunk-score">融合 {{ Number(chunk.score || 0).toFixed(4) }}</span>
      <span class="chunk-meta">向量 {{ Number(chunk.vectorScore || 0).toFixed(3) }}</span>
      <el-tag v-if="chunk.keywordScore > 0" size="small" type="warning">关键词命中</el-tag>
    </div>
    <pre class="chunk-content">{{ chunk.content }}</pre>
  </div>
</template>

<script setup name="ChunkReference" lang="ts">
import type { RetrievedChunk } from '@/api/ai/knowledge/types';

/**
 * 检索命中分片
 * <p>
 * 知识库「检索测试」与对话页的「引用资料」展示的是同一组字段，
 * 集中一处避免两侧口径与样式漂移；clamp 用于对话气泡内的窄区域，只保留三行正文。
 */
interface Props {
  chunk: RetrievedChunk;
  /** 在结果列表中的序号，从 0 开始 */
  index: number;
  /** 正文是否截断为三行 */
  clamp?: boolean;
}

withDefaults(defineProps<Props>(), {
  clamp: false
});
</script>

<style lang="scss" scoped>
.chunk-card {
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.chunk-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 8px;
}

.chunk-index {
  font-size: 12px;
  font-weight: 500;
  color: var(--el-color-primary);
}

.chunk-doc {
  font-size: 13px;
  font-weight: 500;
}

.chunk-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.chunk-score {
  font-size: 12px;
  color: var(--el-color-success);
}

.chunk-content {
  margin: 0;
  font-family: var(--font-sans, inherit);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--el-text-color-regular);
}

.is-clamped .chunk-content {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
