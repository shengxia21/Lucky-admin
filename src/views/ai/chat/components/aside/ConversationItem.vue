<template>
  <div
    class="chat-aside-item"
    :class="{ 'chat-aside-item--active': isActive }"
    @click="$emit('select', conversation.id)"
  >
    <div class="chat-aside-item-info">
      <img class="chat-aside-item-avatar" :src="avatarUrl" />
      <span class="chat-aside-item-title">
        {{ conversation.title }}
      </span>
      <div class="chat-aside-item-trigger">
        <el-dropdown trigger="click" placement="bottom-end" popper-class="chat-aside-popper" @command="(cmd) => $emit('command', cmd, conversation)">
          <el-button class="chat-aside-more-btn" link @click.stop>
            <el-icon><MoreFilled /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="conversation.pinned ? 'unpin' : 'pin'">
                <el-icon><Top v-if="!conversation.pinned" /><Bottom v-if="conversation.pinned" /></el-icon>
                {{ conversation.pinned ? '取消' : '置顶' }}
              </el-dropdown-item>
              <el-dropdown-item command="edit">
                <el-icon><Edit /></el-icon>
                编辑
              </el-dropdown-item>
              <el-dropdown-item command="delete" style="color: var(--el-color-danger)">
                <el-icon><Delete /></el-icon>
                删除
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </div>
</template>

<script setup>
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'

/**
 * 单条对话项：头像 + 标题 + 更多操作 dropdown
 * 通过 select / command 事件与父级通信，自身不持有业务逻辑。
 */
const props = defineProps({
  conversation: {
    type: Object,
    required: true
  },
  isActive: {
    type: Boolean,
    default: false
  }
})

defineEmits(['select', 'command'])

// 处理头像 URL：有 avatar 则拼接 base API，否则使用默认头像
const avatarUrl = computed(() => {
  return props.conversation.avatar
    ? import.meta.env.VITE_APP_BASE_API + props.conversation.avatar
    : roleAvatarDefaultImg
})
</script>

<style lang="scss" scoped>
.chat-aside-item {
  margin-top: 4px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  padding: 0 8px;
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: var(--chat-aside-item-hover-bg);

    .chat-aside-item-info {
      .chat-aside-item-trigger {
        opacity: 1;
        pointer-events: auto;
      }
    }
  }

  &.chat-aside-item--active {
    background-color: var(--chat-aside-item-active-bg);
    border: 1px solid var(--chat-aside-item-active-border);

    .chat-aside-item-info {
      .chat-aside-item-title {
        color: var(--chat-aside-item-active-title-color);
      }
    }
  }

  .chat-aside-item-info {
    display: flex;
    align-items: center;
    min-width: 0;
    flex: 1;

    .chat-aside-item-avatar {
      width: 24px;
      height: 24px;
      border-radius: var(--el-border-radius-base);
      flex-shrink: 0;
    }

    .chat-aside-item-title {
      flex: 1;
      min-width: 0;
      padding: 0 8px;
      font-size: 14px;
      font-weight: 400;
      color: var(--el-text-color-regular);
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .chat-aside-item-trigger {
      display: flex;
      align-items: center;
      flex-shrink: 0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;

      .chat-aside-more-btn {
        padding: 2px;
        z-index: 1;
      }
    }
  }
}
</style>
