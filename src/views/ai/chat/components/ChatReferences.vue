<template>
  <div class="chat-references">
    <div class="references-title">引用资料（{{ chunks.length }}）</div>
    <chunk-reference v-for="(chunk, index) in chunks" :key="chunk.chunkId" :chunk="chunk" :index="index" clamp />
  </div>
</template>

<script setup name="ChatReferences" lang="ts">
import type { RetrievedChunk } from '@/api/ai/knowledge/types';
import ChunkReference from '@/views/ai/knowledge/components/ChunkReference.vue';

/**
 * 对话气泡下方的引用资料
 * <p>
 * 只负责标题与列表排布，单条分片的展示交给共享的 ChunkReference，
 * 与知识库「检索测试」用同一份渲染，避免两处字段口径不一致。
 */
defineProps<{
  chunks: RetrievedChunk[];
}>();
</script>

<style lang="scss" scoped>
.chat-references {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.references-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
