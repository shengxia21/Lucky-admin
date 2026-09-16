<template>
  <!-- 搜索弹层（Teleport 到 body，避免收起时随侧边栏隐藏） -->
  <Teleport to="body">
    <transition name="fade">
      <div v-if="visible" class="chat-search-mask" @click.self="close">
        <div class="chat-search-popup">
          <el-input
            v-model="searchKeyword"
            ref="searchInputRef"
            size="large"
            class="chat-search-input"
            placeholder="搜索"
            clearable
            @input="filterSearchList"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <div v-if="hasKeyword" class="chat-search-list">
            <template v-if="filteredSearchList.length">
              <div
                v-for="conversation in filteredSearchList"
                :key="conversation.id"
                class="chat-search-item"
                :class="{
                  'chat-search-item--active': conversation.id == activeConversationId,
                }"
                @click="handleSearchItemClick(conversation)"
              >
                {{ conversation.title }}
              </div>
            </template>
            <el-empty v-else description="暂无匹配的对话" :image-size="64" />
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  // 对话列表全集（用于搜索匹配）
  conversationList: {
    type: Array,
    required: true,
  },
  // 当前选中的对话 ID（高亮匹配项）
  activeConversationId: {
    type: [Number, String, null],
    default: null,
  },
})

const emit = defineEmits(['select'])

const visible = ref(false)
const searchKeyword = ref('')
const searchInputRef = ref()
const filteredSearchList = ref([])
// 是否已输入关键字（未输入时不展示消息列表）
const hasKeyword = computed(() => searchKeyword.value.trim().length > 0)

/** 打开搜索弹层（清空关键字 + 聚焦输入框） */
const open = () => {
  visible.value = true
  // 搜索结果
  filteredSearchList.value = []
  nextTick(() => {
    searchInputRef.value?.focus?.()
  })
}

/** 关闭搜索弹层 */
const close = () => {
  visible.value = false
  // 清空搜索关键字
  searchKeyword.value = ''
  // 重置过滤列表，避免下次打开时残留上次的搜索结果
  filteredSearchList.value = []
}

/** 根据关键字过滤搜索列表（不区分大小写、按标题包含匹配） */
const filterSearchList = () => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) {
    filteredSearchList.value = []
  } else {
    filteredSearchList.value = props.conversationList.filter(item => {
      return (item.title || '').toLowerCase().includes(keyword)
    })
  }
}

/** 点击搜索结果中的对话 */
const handleSearchItemClick = conversation => {
  // 关闭弹层
  close()
  // 通知父组件选中对话
  emit('select', conversation.id)
}

// 监听 ESC 关闭搜索弹层
const onKeydown = e => {
  if (e.key === 'Escape' && visible.value) {
    close()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

defineExpose({ open })
</script>

<style lang="scss" scoped>
.chat-search-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background-color: rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;

  .chat-search-popup {
    width: 520px;
    max-width: calc(100vw - 32px);
    max-height: 70vh;
    display: flex;
    flex-direction: column;
    background-color: var(--el-bg-color);
    border-radius: 15px;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
    overflow: hidden;
    padding: 12px 12px;

    .chat-search-input {
      flex-shrink: 0;
      --el-input-border-radius: 999px;
    }

    .chat-search-list {
      flex: 1;
      margin: 10px -8px 0;
      padding: 0 8px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--el-border-color) transparent;

      .chat-search-item {
        height: 40px;
        line-height: 40px;
        padding: 0 12px;
        border-radius: var(--el-border-radius-base);
        font-size: 14px;
        color: var(--el-text-color-regular);
        cursor: pointer;
        transition:
          background-color 0.15s ease,
          color 0.15s ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        &:hover {
          background-color: var(--el-fill-color-light);
          color: var(--el-text-color-primary);
        }

        &.chat-search-item--active {
          background-color: var(--el-color-primary-light-9);
          color: var(--el-color-primary);
        }
      }
    }
  }
}
</style>
