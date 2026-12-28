<template>
  <el-drawer v-model="visible" :title="`检索测试 · ${kb.kbName || ''}`" size="60%" append-to-body>
    <div class="search-bar">
      <el-input v-model="searchQuery" placeholder="输入问题，查看召回的分片" clearable @keyup.enter="handleSearch" />
      <el-button type="primary" icon="Search" :loading="searching" @click="handleSearch">检索</el-button>
    </div>
    <div v-if="searchResults.length" class="search-summary">共召回 {{ searchResults.length }} 个分片</div>
    <div class="search-list">
      <chunk-reference v-for="(item, index) in searchResults" :key="item.chunkId" :chunk="item" :index="index" />
    </div>
    <el-empty v-if="!searching && !searchResults.length" description="输入问题后点击检索" />
  </el-drawer>
</template>

<script setup name="KbSearchDrawer" lang="ts">
import type { KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import type { RetrievedChunk } from '@/api/ai/types';
import { searchKb } from '@/api/ai/knowledge';
import modal from '@/plugins/modal';
import ChunkReference from '@/views/ai/components/ChunkReference.vue';

/**
 * 知识库检索测试抽屉
 * <p>
 * 每次打开都清空上一次的检索结果，避免串味；命中分片交给共享的 ChunkReference 渲染，
 * 与对话页的引用资料保持同一套展示口径。
 */
interface Props {
  visible: boolean;
  kb: Partial<KnowledgeBaseVO>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
}>();

const visible = computed({
  get: () => props.visible,
  set: value => emit('update:visible', value)
});

const searchResults = ref<RetrievedChunk[]>([]);
const searchQuery = ref('');
const searching = ref(false);

const handleSearch = async () => {
  if (!searchQuery.value.trim()) {
    modal.msgError('请输入检索内容');
    return;
  }
  searching.value = true;
  try {
    const res = await searchKb(props.kb.kbId, searchQuery.value.trim(), props.kb.topK || 5);
    searchResults.value = res.data || [];
  } catch (e: any) {
    modal.msgError(e?.message || '检索失败');
    searchResults.value = [];
  } finally {
    searching.value = false;
  }
};

watch(
  () => props.visible,
  opened => {
    if (!opened) {
      return;
    }
    searchResults.value = [];
    searchQuery.value = '';
  }
);
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.search-summary {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.search-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
