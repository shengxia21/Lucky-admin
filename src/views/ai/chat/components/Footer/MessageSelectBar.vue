<template>
  <!-- 勾选模式操作栏：与输入框卡片同宽同高，左侧全选、右侧取消/删除 -->
  <div class="chat-footer-select-bar">
    <el-checkbox
      class="chat-footer-select-all"
      :model-value="allSelected"
      :indeterminate="indeterminate"
      @change="handleSelectAll"
    >
      全选
    </el-checkbox>
    <div class="chat-footer-select-actions">
      <el-button round @click="chatStore.exitMessageSelectMode()">取消</el-button>
      <el-button round color="#1a1a1a" :disabled="selectedCount === 0" @click="handleBatchDelete">
        删除
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance } from 'vue'
import { deleteMyChatMessageByIds } from '@/api/ai/chat/message'
import useChatStore from '@/store/modules/chat'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

// 全部组编号列表（每组即用户消息编号，占位/系统消息不参与勾选）
const allGroupIds = computed(() => chatStore.activeMessageGroupIds)

// 勾选的组数量
const selectedCount = computed(() => chatStore.selectedMessageIds.length)

// 是否全选（有组且全部勾选）
const allSelected = computed(
  () => allGroupIds.value.length > 0 && selectedCount.value === allGroupIds.value.length,
)

// 部分选中态（全选框的半选样式）
const indeterminate = computed(
  () => selectedCount.value > 0 && selectedCount.value < allGroupIds.value.length,
)

/** 全选/清空所有组 */
const handleSelectAll = selected => {
  chatStore.setMessageGroupsSelected(allGroupIds.value, selected)
}

/** 批量删除勾选的对话记录（一组仅提交用户消息编号，后端依据 reply_id 级联删除助手回复） */
const handleBatchDelete = () => {
  if (selectedCount.value === 0) return
  proxy.$modal
    .confirm(`删除选中${selectedCount.value}组对话记录？`)
    .then(async () => {
      const ids = [...chatStore.selectedMessageIds]
      await deleteMyChatMessageByIds(ids)
      proxy.$modal.msgSuccess('删除成功！')
      // 本地移除勾选组的消息（用户消息 + 其助手回复）并退出勾选模式
      chatStore.removeSelectedMessageGroups(chatStore.messageGroupMap)
    })
    .catch(() => {})
}
</script>

<style lang="scss" scoped>
.chat-footer-select-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  max-width: 774px;
  margin: 0 auto;
  padding: 9px 10px;
  // 与输入框卡片常规高度（122px）一致，避免模式切换时 footer 高度变化导致窗口整体偏移
  min-height: 122px;

  .chat-footer-select-all {
    height: auto;

    :deep(.el-checkbox__label) {
      font-size: 15px;
      color: var(--el-text-color-primary);
    }

    :deep(.el-checkbox__inner) {
      width: 18px;
      height: 18px;
      border-radius: 4px;

      // 只缩放对勾尺寸：EP 用 left/top 50% + translate(-45%, -60%) 居中，
      // 若改成像素定位会与它自带的 transform 叠加，导致选中时对勾偏移
      &::after {
        width: 4px;
        height: 9px;
      }
    }
  }

  .chat-footer-select-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}
</style>
